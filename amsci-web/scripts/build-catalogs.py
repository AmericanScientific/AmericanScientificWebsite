"""
Build the Catalogs page data from the catalog PDFs (local, read-only on the PDFs).

For each PDF it renders page 1 to a WebP cover in public/catalogs/covers/, counts
pages, records the file size and samples the cover's accent color, then writes
src/data/catalogs.json. The PDFs themselves are NOT committed: they are uploaded
to the R2 bucket `amsci-downloads` under the `key` written here (see the
`upload` lines this script prints) and served by src/app/catalogs/[file]/route.ts.

Re-run whenever a catalog PDF is rebuilt. First fix the placeholder links (writes
"<folder> - linked"), then build from the linked copies and upload those:
    python scripts/relink-catalogs.py "C:/Users/trevor/Desktop/2027 Catalog/Website Handoff/Catalogs"
    python scripts/build-catalogs.py "C:/Users/trevor/Desktop/2027 Catalog/Website Handoff/Catalogs - linked"

Requires PyMuPDF (fitz) and Pillow.
"""
import io
import json
import sys
from pathlib import Path

import fitz  # PyMuPDF
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
COVERS = ROOT / "public" / "catalogs" / "covers"
OUT = ROOT / "src" / "data" / "catalogs.json"

# Display order: the master catalog first, then the 5 sections as listed on the page.
# `match` is a filename substring; the newest matching PDF in the folder wins.
CATALOGS = [
    {"id": "full", "title": "2027 Wholesale Catalog", "file": "2027-wholesale-catalog.pdf",
     "match": "AMSCI-2027-Catalog-Full"},
    {"id": "chemistry", "title": "Chemistry", "file": "2027-chemistry-catalog.pdf",
     "match": "AMSCI-2027-Catalog-Chemistry"},
    {"id": "laboratory", "title": "Laboratory", "file": "2027-laboratory-catalog.pdf",
     "match": "AMSCI-2027-Catalog-Laboratory"},
    {"id": "plasticware", "title": "Plasticware", "file": "2027-plasticware-catalog.pdf",
     "match": "AMSCI-2027-Catalog-Plasticware"},
    {"id": "life-sciences", "title": "Life Sciences", "file": "2027-life-sciences-catalog.pdf",
     "match": "AMSCI-2027-Catalog-Life-Sciences"},
    {"id": "physics", "title": "Physics & Physical Science", "file": "2027-physics-catalog.pdf",
     "match": "AMSCI-2027-Catalog-Physics"},
]


def newest(folder: Path, match: str) -> Path:
    hits = sorted((p for p in folder.glob("*.pdf") if match in p.name), key=lambda p: p.stat().st_mtime)
    if not hits:
        sys.exit(f"No PDF matching {match!r} in {folder}")
    return hits[-1]


def accent_color(img: Image.Image) -> str:
    """Most common saturated color in the cover's top color band (ignores white/grey/near-black).

    Only the top ~22% is sampled: below it is a shared classroom photo whose skin
    and wood tones would otherwise win."""
    band = img.convert("RGB").crop((0, 0, img.width, int(img.height * 0.22)))
    small = band.resize((80, 24))
    buckets: dict[tuple[int, int, int], int] = {}
    for r, g, b in (small.getpixel((x, y)) for y in range(small.height) for x in range(small.width)):
        mx, mn = max(r, g, b), min(r, g, b)
        if mx < 60 or mx - mn < 60:  # too dark or too grey
            continue
        key = (r // 24 * 24 + 12, g // 24 * 24 + 12, b // 24 * 24 + 12)
        buckets[key] = buckets.get(key, 0) + 1
    if not buckets:
        return "#1e3a8a"
    r, g, b = max(buckets.items(), key=lambda kv: kv[1])[0]
    return f"#{min(r,255):02x}{min(g,255):02x}{min(b,255):02x}"


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    COVERS.mkdir(parents=True, exist_ok=True)
    out = []
    for c in CATALOGS:
        pdf = newest(src, c["match"])
        doc = fitz.open(pdf)
        pix = doc[0].get_pixmap(matrix=fitz.Matrix(1.5, 1.5))  # ~900px tall for a letter page
        img = Image.open(io.BytesIO(pix.tobytes("png")))
        img.thumbnail((640, 840))
        cover_name = f"{c['id']}.webp"
        img.save(COVERS / cover_name, "WEBP", quality=80, method=6)
        out.append({
            "id": c["id"],
            "title": c["title"],
            "key": f"catalogs/{c['file']}",
            "href": f"/catalogs/{c['file']}",
            "pages": doc.page_count,
            "bytes": pdf.stat().st_size,
            "cover": f"/catalogs/covers/{cover_name}",
            "coverWidth": img.width,
            "coverHeight": img.height,
            "color": accent_color(img),
            "source": pdf.name,
        })
        print(f"{c['id']:14} {doc.page_count:4} pages  {pdf.stat().st_size/1e6:5.1f} MB  {out[-1]['color']}  <- {pdf.name}")
        print(f"   upload: npx wrangler r2 object put amsci-downloads/catalogs/{c['file']} "
              f"--file \"{pdf}\" --content-type application/pdf --remote")
    OUT.write_text(json.dumps(out, indent="\t") + "\n", encoding="utf-8")
    print(f"\nWrote {OUT.relative_to(ROOT)} and {len(out)} covers.")


if __name__ == "__main__":
    main()
