"""python3 scripts/test_covers.py — set_key rewrites only its own frontmatter key."""

import tempfile
from pathlib import Path

from covers import set_key, slug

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
        set_key(note, "cover", "[[c.webp]]")
        assert note.read_text() == f"---\n{after}\n---\nbody: kept\n---\n", note.read_text()

# cover-by is its own key: writing it leaves cover: alone, and the reverse
with tempfile.TemporaryDirectory() as d:
    note = Path(d) / "n.md"
    note.write_text('---\ncover: "[[c.webp]]"\n---\n')
    set_key(note, "cover-by", "AI")
    set_key(note, "cover-by", "local AI")
    assert note.read_text() == '---\ncover: "[[c.webp]]"\ncover-by: "local AI"\n---\n', note.read_text()

assert slug("Hackers (1995)") == "hackers-1995"
assert slug("The gods must be crazy") == "the-gods-must-be-crazy"
print("ok")
