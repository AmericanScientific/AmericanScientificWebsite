"""
Rewrite the placeholder link targets inside the 2027 catalog PDFs to their final URLs.

The print layouts link "View the full 2027 catalog", the section tabs and the
home link to placeholders on www.am-sci.com (which doesn't resolve). This
rewrites ONLY the link annotations' target URIs; the visible page is untouched.
Originals are never modified: output goes to a sibling folder "<src> - linked".

    python scripts/relink-catalogs.py "C:/Users/trevor/Desktop/2027 Catalog/Website Handoff/Catalogs"

Re-run after every re-export from the layout files (or fix the links in the source).
Requires PyMuPDF.
"""
import shutil
import sys
from pathlib import Path

import fitz  # PyMuPDF

SITE = "https://www.american-scientific.com"
PLACEHOLDER = "https://www.am-sci.com/"
TARGETS = {
    "": f"{SITE}/",
    "FULL-CATALOG-LINK": f"{SITE}/catalogs/2027-wholesale-catalog.pdf",
    "CHEMISTRY-CATALOG-LINK": f"{SITE}/catalogs/2027-chemistry-catalog.pdf",
    "LABORATORY-CATALOG-LINK": f"{SITE}/catalogs/2027-laboratory-catalog.pdf",
    "PLASTICWARE-CATALOG-LINK": f"{SITE}/catalogs/2027-plasticware-catalog.pdf",
    "LIFE-SCIENCES-CATALOG-LINK": f"{SITE}/catalogs/2027-life-sciences-catalog.pdf",
    "PHYSICS-CATALOG-LINK": f"{SITE}/catalogs/2027-physics-catalog.pdf",
}


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    out_dir = src.parent / f"{src.name} - linked"
    out_dir.mkdir(exist_ok=True)
    for pdf in sorted(src.glob("*.pdf")):
        # Copy, then save as an INCREMENTAL update: the original bytes stay as-is
        # and only the changed link objects are appended (a full rewrite re-packs
        # the whole file and grew the master catalog by ~3 MB).
        out = out_dir / pdf.name
        shutil.copyfile(pdf, out)
        doc = fitz.open(out)
        changed = 0
        unknown: set[str] = set()
        for page in doc:
            for link in page.get_links():
                uri = link.get("uri") or ""
                if not uri.startswith(PLACEHOLDER):
                    continue
                key = uri[len(PLACEHOLDER):]
                if key not in TARGETS:
                    unknown.add(uri)
                    continue
                link["uri"] = TARGETS[key]
                page.update_link(link)
                changed += 1
        doc.saveIncr()
        doc.close()
        left = sum(1 for p in fitz.open(out) for l in p.get_links() if (l.get("uri") or "").startswith(PLACEHOLDER))
        print(f"{pdf.name}: {changed} links rewritten, {left} placeholders left"
              + (f", UNKNOWN: {sorted(unknown)}" if unknown else ""))
    print(f"\nWrote {out_dir}")


if __name__ == "__main__":
    main()
