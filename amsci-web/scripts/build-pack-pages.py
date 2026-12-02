"""
Render each Classroom Pack's page from the master catalog PDF for the web pack pages.

Finds every pack's page by its kit SKU (so it survives catalog page renumbering),
renders it to public/classroom-packs/catalog/<slug>.webp and writes
src/data/pack-catalog-pages.json ({slug: {page, width, height}}). The pack page
shows the image and links to the same page in the live master catalog PDF.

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
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "classroom-packs" / "catalog"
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
WIDTH = 1600  # px; displayed at up to ~1000 css px, so sharp on 1.5x screens


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    doc = fitz.open(sys.argv[1])
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    found: dict[str, dict] = {}
    for page in doc:
        text = page.get_text()
        if "Classroom Pack" not in text:
            continue
        for sku, slug in PACKS.items():
            if slug in found or not re.search(rf"(?<![\w-]){re.escape(sku)}(?![\w-])", text):
                continue
            zoom = WIDTH / page.rect.width
            pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
            img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
            out = OUT_DIR / f"{slug}.webp"
            img.save(out, "WEBP", quality=82, method=6)
            found[slug] = {"page": page.number + 1, "width": img.width, "height": img.height}
            print(f"{slug:28} page {page.number + 1:3}  {out.stat().st_size / 1024:5.0f} KB")
    missing = sorted(set(PACKS.values()) - set(found))
    if missing:
        sys.exit(f"Pack page not found in the catalog for: {missing}")
    OUT_JSON.write_text(json.dumps(found, indent="\t") + "\n", encoding="utf-8")
    print(f"Wrote {OUT_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
