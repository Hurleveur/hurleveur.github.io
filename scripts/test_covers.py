"""python3 scripts/test_covers.py — set_key rewrites only its own frontmatter key."""

import os
import subprocess
import sys
import tempfile
from pathlib import Path

from covers import CREDIT, category_names, clean_scene, same_work, ledger, members, own_cover, plan, set_key, slug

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

# category values as the vault writes them, each naming its folder by the last segment
assert category_names(["[[Library]]", "[[Shared/Clippings/Clippings|Clippings]]", " [[TV|shows]] "]) == {"Library", "Clippings", "TV"}
assert category_names("[[Library]]") == {"Library"} and category_names(None) == set()

# a shelf: own notes and guests, never its folder note, a template, a hidden folder or a sub-folder note
with tempfile.TemporaryDirectory() as d:
    v = Path(d)
    (v / "Library" / "Sub").mkdir(parents=True)
    (v / "Work").mkdir()
    (v / ".trash").mkdir()
    notes = {
        "Library/Library.md": "", "Library/template_note.md": 'categories: ["[[Library]]"]',
        "Library/Circe.sync-conflict-20261228-102657-MJ2WAV5.md": "publish: false",
        "Library/Circe.md": "publish: false", "Library/Sub/Deep.md": "",
        "Work/Hooked.md": 'categories:\n  - "[[Library]]"\npublish: true', "Work/Other.md": "",
        ".trash/Gone.md": 'categories: ["[[Library]]"]',
        "Library/Wonder tales.md": "cover: IMG_1.jpg",
    }
    for rel, fm in notes.items():
        (v / rel).write_text(f"---\n{fm}\n---\nbody\n")
    got = [p.relative_to(v).as_posix() for p in members(v, v / "Library")]
    assert got == ["Library/Circe.md", "Library/Wonder tales.md", "Work/Hooked.md"], got

    # a note that already shows a photo of its own is not drawn over
    (v / "Library/Greys.md").write_text("---\npublish: false\n---\n![[IMG_2.jpg]]\nThe erosion of giants\n")
    assert "Greys" not in [t[1].stem for t in plan(v, [v / "Library"], set())]
    (v / "Library/Greys.md").unlink()

    # a note with no frontmatter at all gets a block, its text untouched
    bare = v / "Library/Bare.md"
    bare.write_text("As I stroll through the nights\n")
    os.utime(bare, (1_700_000_000, 1_700_000_000))
    set_key(bare, "cover", "[[cover-bare.webp]]")
    assert bare.read_text() == '---\ncover: "[[cover-bare.webp]]"\n---\nAs I stroll through the nights\n', bare.read_text()
    # the site dates a note by its file: a job's write is not an edit of the owner's
    assert bare.stat().st_mtime == 1_700_000_001, bare.stat().st_mtime
    set_key(bare, "cover", "[[cover-bore.webp]]")
    assert bare.stat().st_mtime == 1_700_000_002, bare.stat().st_mtime
    bare.unlink()

    # a photo cover is kept; published notes come first; a finished cover is not drawn again
    todo = [(t[1].stem, t[3]) for t in plan(v, [v / "Library"], set())]
    assert todo == [("Hooked", "cover-hooked.webp"), ("Circe", "cover-circe.webp")], todo
    (v / "Library" / "Attachments").mkdir()
    (v / "Library" / "Attachments" / "cover-circe.webp").write_bytes(b"x")
    set_key(v / "Library/Circe.md", "cover", "[[cover-circe.webp]]")
    set_key(v / "Library/Circe.md", "cover-by", CREDIT)
    assert [t[1].stem for t in plan(v, [v / "Library"], set())] == ["Hooked"]
    # a note asked for by name goes before the published ones, so --limit reaches it
    assert [t[1].stem for t in plan(v, [v / "Library"], {"Circe"})] == ["Circe", "Hooked"]

    # the ledger entry goes on top, under its heading, the older ones kept
    (v / "Agent Log").mkdir()
    (v / "Agent Log/log.md").write_text("---\npublish: false\n---\n# Vault Update Log\n\n## old\n")
    ledger(v, "## new\n\n")
    assert (v / "Agent Log/log.md").read_text().endswith("# Vault Update Log\n\n## new\n\n\n## old\n")

assert own_cover({}, "cover-a.webp") and own_cover({"cover": "[[cover-a.webp]]"}, "cover-a.webp")
assert not own_cover({"cover": "https://x/y.jpg"}, "cover-a.webp")

# a model reply with its reasoning, a label and quotes comes back as the scene alone
assert clean_scene('<think>hm\nok</think>\nScene: "A loom of light\n stands."') == "A loom of light stands."
assert clean_scene("<think>x</think>IDEA: habits compound\nSCENE: A tower of tiny gears rises.") == "A tower of tiny gears rises."
assert clean_scene("**IDEA:** a fall\n**SCENE:** A marble arch crumbles.") == "A marble arch crumbles."

# a search hit is kept only when it names the same work
assert same_work("Models Attract Women Through Honesty", "Models")
assert same_work("Circe", "Circe (novel)") and same_work("atomic habits", "Atomic Habits")
assert same_work("PIEDS NUS SUR LA TERRE SACRÉE", "Pieds nus sur la terre sacrée")
assert not same_work("Burn out militant", "The Emergence of Pakistan  444 pages")
assert not same_work("Magium", "List of Cistercian abbeys in Ireland")
assert clean_scene("IDEA: the gaze. SCENE: A giant screen glows.") == "A giant screen glows."
# a misspelt --redo or --rescene name stops the run instead of being skipped
with tempfile.TemporaryDirectory() as d:
    (Path(d) / "Library").mkdir()
    (Path(d) / "Library" / "Circe.md").write_text("")
    run = lambda *a: subprocess.run([sys.executable, Path(__file__).parent / "covers.py", "Library", "--vault", d, "--plan", *a], capture_output=True, text=True)
    bad = run("--rescene", "circe", "Circe")
    assert bad.returncode == 1 and "not on these shelves: circe" in bad.stderr, bad
    assert run("--redo", "Circe").returncode == 0

# a shelf of the owner's own poems ("research": false) looks nothing up, writes its scene from the poem
# under its page title, and draws it with the shelf's own style
import covers
from PIL import Image

with tempfile.TemporaryDirectory() as d:
    v = Path(d)
    (v / "Poems" / "Attachments").mkdir(parents=True)
    (v / "Agent Log").mkdir()
    (v / "Agent Log" / "log.md").write_text("# Vault Update Log\n")
    (v / "Poems" / "Poems.md").write_text("")
    (v / "Poems" / "Life (poem).md").write_text('---\npublish: false\ntitle: "Life"\n---\nA river runs\nto the sea\n')
    (v / "Poems" / "Attachments" / "covers.json").write_text('{"style": "IN THE HALL", "research": false, "notes": {}}')
    asked, drawn = [], []

    def no_lookup(title):
        raise AssertionError(f"looked up {title}")

    os.environ["HAI_IMAGE_DOOR"] = "http://door.invalid/v1/images/generations"
    covers.research = no_lookup
    covers.loaded_chat_model = lambda: "m"
    covers.post = lambda url, body, timeout: asked.append(body["messages"][0]["content"]) or {
        "choices": [{"message": {"content": "IDEA: flow\nSCENE: A silver river pours from the oculus into a wide marble basin."}}]
    }
    covers.draw = lambda prompt: drawn.append(prompt) or Image.new("RGB", (8, 8))
    sys.argv = ["covers.py", "Poems", "--vault", d]
    covers.main()
    assert len(asked) == 1 and 'The work: "Life"' in asked[0] and "A river runs" in asked[0], asked
    assert "public record" not in asked[0] and "IN THE HALL" in asked[0]
    assert drawn == ["A silver river pours from the oculus into a wide marble basin. IN THE HALL"], drawn
    assert (v / "Poems" / "Attachments" / "cover-life-poem.webp").exists()
    assert 'cover: "[[cover-life-poem.webp]]"' in (v / "Poems" / "Life (poem).md").read_text()

print("ok")
