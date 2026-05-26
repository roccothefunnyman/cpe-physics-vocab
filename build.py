"""Build app/vocab.json from source/Physics_Vocab.md.

Run from the cpe-physics-vocab/ folder:
    py build.py

Output: cpe-physics-vocab/app/vocab.json
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
SOURCE = ROOT / "source" / "Physics_Vocab.md"
OUTPUT = ROOT / "app" / "vocab.json"

UNIT_HEADER_RE = re.compile(r"^##\s+Unit\s+(\d+)\s*:\s*(.+?)\s*$", re.MULTILINE)
TERM_HEADER_RE = re.compile(r"^###\s+(.+?)\s*$", re.MULTILINE)


def slugify(text):
    s = text.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s


def parse(text):
    unit_matches = list(UNIT_HEADER_RE.finditer(text))
    if not unit_matches:
        raise SystemExit("No '## Unit N:' headers found.")

    units = []
    cards = []

    for i, um in enumerate(unit_matches):
        unit_num = int(um.group(1))
        unit_label = um.group(2).strip()
        unit_start = um.end()
        unit_end = unit_matches[i + 1].start() if i + 1 < len(unit_matches) else len(text)
        unit_body = text[unit_start:unit_end]

        units.append({"n": unit_num, "label": unit_label})

        term_matches = list(TERM_HEADER_RE.finditer(unit_body))
        for j, tm in enumerate(term_matches):
            term = tm.group(1).strip()
            body_start = tm.end()
            body_end = term_matches[j + 1].start() if j + 1 < len(term_matches) else len(unit_body)
            definition = unit_body[body_start:body_end].strip()
            definition = re.sub(r"\n---\s*$", "", definition).strip()

            cards.append({
                "id": f"u{unit_num}-{slugify(term)}",
                "term": term,
                "definition": definition,
                "unit": unit_num,
                "unit_label": unit_label,
            })

    return units, cards


def main():
    text = SOURCE.read_text(encoding="utf-8")
    units, cards = parse(text)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT, "w", encoding="utf-8") as f:
        json.dump({
            "units": units,
            "cards": cards,
            "total": len(cards),
        }, f, indent=2, ensure_ascii=False)

    print(f"Wrote {len(cards)} flashcards across {len(units)} units to {OUTPUT.relative_to(ROOT)}\n")
    for u in units:
        count = sum(1 for c in cards if c["unit"] == u["n"])
        print(f"  Unit {u['n']}: {u['label']} ({count} cards)")


if __name__ == "__main__":
    main()