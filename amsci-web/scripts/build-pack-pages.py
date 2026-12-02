"""
Pull each Classroom Pack's graphics out of the master catalog PDF for the web pack pages.

For every pack page (found by kit SKU, so it survives page renumbering) this writes:
  public/classroom-packs/art/<slug>-setup.webp    the "Set up the stations" illustration
  public/classroom-packs/art/<slug>-diagram.webp  the smaller panel next to it (pH scale, circuit diagram...)
  public/classroom-packs/items/<sku>.webp          each "In the box" product photo (transparent)
and src/data/pack-catalog-pages.json with the page number and image sizes.

The text on the pack pages lives in src/data/classroom-packs.ts (copied from the same
catalog pages); this script only handles the pictures.

Re-run whenever the master catalog is re-exported:
    python scripts/build-pack-pages.py "C:/Users/trevor/Desktop/2027 Catalog/Website Handoff/Catalogs/AMSCI-2027-Catalog-Full.pdf"

Requires PyMuPDF and Pillow.
"""
import io
import json
import re
import sys
from pathlib import Path

import fitz  # PyMuPDF
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "public" / "classroom-packs" / "art"
ITEM_DIR = ROOT / "public" / "classroom-packs" / "items"
OUT_JSON = ROOT / "src" / "data" / "pack-catalog-pages.json"

# Standard kit SKU -> pack slug (must match src/data/classroom-packs.ts).
PACKS = {
    "AMS-HL": "heart-lungs",
    "AMS-ABP": "acids-bases-ph",
    "AMS-LHP": "liquid-handling-pipetting",
    "AMS-MCP": "magnetism",
    "AMS-SC": "simple-circuits",
    "AMS-IF": "insects-field-study",
}
ITEM_SKU = re.compile(r"\b\d{3,4}-\d{2}[A-Z]?\b")
ART_WIDTH = 1400  # px for the setup illustration
DIAGRAM_WIDTH = 900


def section_y(page: fitz.Page, title: str) -> float:
    hits = page.search_for(title)
    if not hits:
        raise SystemExit(f"page {page.number + 1}: heading {title!r} not found")
    return hits[0].y0


def render_clip(page: fitz.Page, rect: fitz.Rect, width: int) -> Image.Image:
    # Render (not extract) so labels and number markers drawn over the art come along.
    zoom = width / rect.width
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=rect)
    return Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")


def extract_image(doc: fitz.Document, xref: int) -> Image.Image:
    info = doc.extract_image(xref)
    img = Image.open(io.BytesIO(info["image"]))
    smask = info.get("smask") or 0
    if smask:
        mask = Image.open(io.BytesIO(doc.extract_image(smask)["image"])).convert("L")
        if mask.size != img.size:
            mask = mask.resize(img.size)
        img = img.convert("RGB")
        img.putalpha(mask)
    return img.convert("RGBA")


def clean_photo(img: Image.Image) -> Image.Image:
    """Product photos sit on white. Several carry a small stray mark in the top-left
    corner (a leftover crop/tick mark): whiten that corner when it is nearly empty,
    then trim the white margins."""
    rgb = img.convert("RGB")
    w, h = rgb.size
    # The mark is a thin blue-gray stroke; where it touches the product, flooding
    # can't separate them, so first whiten neutral mid-grays in the corner itself.
    px = rgb.load()
    for y in range(int(h * 0.2)):
        for x in range(int(w * 0.08)):
            r, g, b = px[x, y]
            if max(r, g, b) - min(r, g, b) < 50 and b >= r and 110 < (r + g + b) / 3 < 230:
                px[x, y] = (255, 255, 255)
    ink = rgb.convert("L").point(lambda v: 255 if v < 235 else 0)
    total = ink.histogram()[255] or 1
    # Any small blob of ink touching the top-left corner region is the mark: flood it.
    for y in range(int(h * 0.2)):
        for x in range(int(w * 0.15)):
            if ink.getpixel((x, y)) != 255:
                continue
            probe = ink.copy()
            ImageDraw.floodfill(probe, (x, y), 128)
            blob = probe.point(lambda v: 255 if v == 128 else 0)
            if blob.histogram()[255] < total * 0.02:
                rgb.paste((255, 255, 255), mask=blob)
                ink.paste(0, mask=blob)
            else:
                ink = probe.point(lambda v: 64 if v == 128 else v)  # keep, don't revisit
    ink = ink.point(lambda v: 255 if v else 0)
    bbox = ink.getbbox()
    if bbox:
        pad = 6
        rgb = rgb.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad)))
    return rgb


def item_tiles(doc: fitz.Document, page: fitz.Page, top: float, bottom: float) -> dict[str, dict]:
    """Product photos in the "In the box" band, keyed by the item number printed under each."""
    blocks = [b for b in page.get_text("blocks") if top < b[1] < bottom and ITEM_SKU.search(b[4])]
    out: dict[str, dict] = {}
    for info in page.get_image_info(xrefs=True):
        x0, y0, x1, y1 = info["bbox"]
        if not info["xref"] or not (top < y0 and y1 < bottom):
            continue
        cx = (x0 + x1) / 2
        below = [b for b in blocks if b[0] - 4 <= cx <= b[2] + 4 and b[1] >= y1 - 2]
        if not below:
            continue
        block = min(below, key=lambda b: b[1])
        sku = ITEM_SKU.findall(block[4])[0]
        img = clean_photo(extract_image(doc, info["xref"]))
        img.thumbnail((480, 480))
        img.save(ITEM_DIR / f"{sku}.webp", "WEBP", quality=85, method=6)
        out[sku] = {"width": img.width, "height": img.height}
    return out


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    doc = fitz.open(sys.argv[1])
    ART_DIR.mkdir(parents=True, exist_ok=True)
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    found: dict[str, dict] = {}
    for page in doc:
        text = page.get_text()
        if "Classroom Pack" not in text or "In the box" not in text:
            continue
        for sku, slug in PACKS.items():
            if slug in found or not re.search(rf"(?<![\w-]){re.escape(sku)}(?![\w-])", text):
                continue
            box_top = section_y(page, "In the box")
            # Section 2 is "Set up the ..." or "Build the ..."; section 3 is always "Run the activities".
            sec2 = min(r.y0 for t in ("Set up the", "Build the") for r in page.search_for(t))
            sec3 = section_y(page, "Run the activities")
            items = item_tiles(doc, page, box_top, sec2)

            # The two largest images between sections 2 and 3: setup art, then the side panel.
            art = sorted(
                (i for i in page.get_image_info(xrefs=True) if sec2 < i["bbox"][1] < sec3),
                key=lambda i: (i["bbox"][2] - i["bbox"][0]) * (i["bbox"][3] - i["bbox"][1]),
                reverse=True,
            )[:2]
            if len(art) < 2:
                sys.exit(f"{slug}: expected 2 setup images on page {page.number + 1}")
            art.sort(key=lambda i: i["bbox"][0])
            sizes = {}
            for name, info, width in (("setup", art[0], ART_WIDTH), ("diagram", art[1], DIAGRAM_WIDTH)):
                img = render_clip(page, fitz.Rect(info["bbox"]), width)
                img.save(ART_DIR / f"{slug}-{name}.webp", "WEBP", quality=84, method=6)
                sizes[name] = {"width": img.width, "height": img.height}

            found[slug] = {"page": page.number + 1, **sizes, "items": items}
            print(f"{slug:28} page {page.number + 1:3}  items: {', '.join(items)}")
    missing = sorted(set(PACKS.values()) - set(found))
    if missing:
        sys.exit(f"Pack page not found in the catalog for: {missing}")
    OUT_JSON.write_text(json.dumps(found, indent="\t") + "\n", encoding="utf-8")
    print(f"Wrote {OUT_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
