"""python3 scripts/test_covers.py — set_cover rewrites only the cover key."""

import tempfile
from pathlib import Path

from covers import set_cover, slug

CASES = {
    # key present and empty (the TV template), a block list under it, a URL, absent
    "publish: true\ncover:\ngenre: []": "publish: true\ncover: \"[[c.webp]]\"\ngenre: []",
    "cover:\n  - a\n  - b\nyear: 1": "cover: \"[[c.webp]]\"\nyear: 1",
    "cover: https://x/y.jpg\nrating: \"7\"": "cover: \"[[c.webp]]\"\nrating: \"7\"",
    "publish: false": "publish: false\ncover: \"[[c.webp]]\"",
}

for before, after in CASES.items():
    with tempfile.TemporaryDirectory() as d:
        note = Path(d) / "n.md"
        note.write_text(f"---\n{before}\n---\nbody: kept\n---\n")
        set_cover(note, "[[c.webp]]")
        assert note.read_text() == f"---\n{after}\n---\nbody: kept\n---\n", note.read_text()

assert slug("Hackers (1995)") == "hackers-1995"
assert slug("The gods must be crazy") == "the-gods-must-be-crazy"
print("ok")
