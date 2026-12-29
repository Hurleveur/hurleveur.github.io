"""python3 scripts/test_themes.py — themes.py labels published notes from one list, and carries the owner's edits to it."""

import contextlib, io, sys, tarfile, tempfile
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent))
import themes
from themes import Themes, field, split_note

LIST = """---
publish: false
---
My own words above the list.

## Psychology
- letting go — releasing what you cannot steer (also: surrender, Trusting the process)
- being heard — listening before answering

## Society
- crowd pressure

## Dropped
- being human — too wide
"""

# the list note: wordings lead to their theme, a dropped one to nothing, an unknown one stays the owner's
t = Themes(LIST)
assert t.topics == {"Psychology": [("letting go", "releasing what you cannot steer"), ("being heard", "listening before answering")],
                    "Society": [("crowd pressure", "")]}, t.topics
assert t.carried(["Surrender", "letting go", "being human", "his own"]) == ["letting go", "his own"]
assert "being human" not in t.shown() and "surrender" not in t.shown()
# a new theme lands at the end of its topic and no other line moves
t.add("Psychology", "fear of loss", "holding on too hard")
assert t.text == LIST.replace("before answering\n", "before answering\n- fear of loss — holding on too hard\n")
t.add("Society", "shared rules", "")
assert t.text.index("- shared rules") < t.text.index("## Dropped") and t.names["shared rules"] == "shared rules"
for broken in ("## A\n- one (also: two\n", "## A\n- one\n- two (also: One)\n", "## A\n- one\n## Dropped\n- one\n"):
    try:
        Themes(broken)
    except SystemExit:
        continue
    raise AssertionError(f"accepted {broken!r}")

# a reply's lines are found through the bold and the "none" models add
assert field("**THEMES:** letting go; being heard", "THEMES") == "letting go; being heard"
assert field("NEW: none\nNEW TOPIC: Society", "NEW") == "" and field("NEW: none\nNEW TOPIC: Society", "NEW TOPIC") == "Society"

WORDS = "word " * 30


class Vault:
    """A vault on disk and a model that answers by note title; everything between them is the real script."""

    def __init__(self, d: str, replies: dict):
        self.v, self.replies, self.asked = Path(d), replies, []
        (self.v / "Agent Log").mkdir()
        (self.v / "Agent Log/log.md").write_text("# Vault Update Log\n\n## older entry\n")
        (self.v / "Themes.md").write_text(LIST)
        (self.v / "Room").mkdir()

    def note(self, name: str, fm: str = "publish: true", body: str = WORDS) -> Path:
        p = self.v / "Room" / f"{name}.md"
        p.write_text(f"---\n{fm}\n---\n{body}")
        return p

    def fm(self, name: str) -> dict:
        return split_note((self.v / "Room" / f"{name}.md").read_text())[0]

    def ask(self, model: str, prompt: str) -> str:
        key = next(k for k in self.replies if (f"Title: {k}\n" in prompt or f"wants to add: {k}:" in prompt))
        self.asked.append(key)
        reply = self.replies[key]
        return reply() if callable(reply) else reply

    def run(self, *args: str, model: str | None = "m") -> str:
        out = io.StringIO()
        with mock.patch.object(themes, "ask", self.ask), mock.patch.object(themes, "loaded_chat_model", lambda: model), \
                mock.patch.object(themes, "fcntl"), mock.patch.object(sys, "argv", ["themes.py", "--vault", str(self.v), *args]), \
                contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            themes.main()
        return out.getvalue()


@contextlib.contextmanager
def vault(replies: dict):
    with tempfile.TemporaryDirectory() as d:
        yield Vault(d, replies)


PICK = "THEMES: Surrender: releasing what you cannot steer; made up; being human\nNEW: none\nNEW TOPIC: none\nNEW MEANS: none"
NEW = "THEMES: none\nNEW: Joining a [[crowd]]\nNEW TOPIC: Society\nNEW MEANS: how groups (form)"

# the daily run: published notes only, only names from the list, only empty keys, ledger before notes
with vault({"plain": PICK, "typed": PICK}) as w:
    w.note("plain", "publish: true\nrating: 7\ntopics: []")
    w.note("typed", "publish: true\ntopics:\n  - Mine")
    w.note("private", "publish: false")
    w.note("unlisted", "publish: true\nunlisted: true")
    w.note("plain.sync-conflict-20261228-102657-MJ2WAV5")
    w.note("quoted", 'publish: "true"')
    w.note("done", 'publish: true\nthemes:\n  - "his own"')
    w.note("short", body="two words")
    w.note("Room")
    before = {p: p.read_text() for p in (w.v / "Room").glob("*.md")}
    w.run()
    assert sorted(w.asked) == ["plain", "typed"], w.asked
    assert w.fm("plain") == {"publish": True, "rating": 7, "topics": ["Psychology"], "themes": ["letting go"]}, w.fm("plain")
    assert w.fm("typed") == {"publish": True, "topics": ["Mine"], "themes": ["letting go"]}, w.fm("typed")
    assert (w.v / "Room/plain.md").read_text().endswith("---\n" + WORDS)
    for p, text in before.items():
        assert p.stem in ("plain", "typed") or p.read_text() == text, p
    log = (w.v / "Agent Log/log.md").read_text()
    assert log.index("labelled by the themes job") < log.index("older entry") and "[[Room/plain|plain]]" in log
    # the notes as they were are packed beside the ledger, which names the pack
    [pack] = (w.v / "Agent Log").glob("*.tar.gz")
    with tarfile.open(pack) as tar:
        assert sorted(tar.getnames()) == ["Room/plain.md", "Room/typed.md", "Themes.md"], tar.getnames()
        assert tar.extractfile("Room/plain.md").read().decode() == before[w.v / "Room/plain.md"]
    assert pack.name in log
    # a second run has nothing to do, asks nothing and packs nothing
    w.asked.clear()
    assert "nothing to label" in w.run() and not w.asked
    assert len(list((w.v / "Agent Log").glob("*.tar.gz"))) == 1

# a new theme: added once, a second wording of it becomes the first, a dropped one stays out
with vault({"a": NEW, "b": NEW.replace("Joining a [[crowd]]", "being part of groups"), "c": NEW.replace("Joining a [[crowd]]", "being human"),
            "joining a crowd": "NEW", "being part of groups": "Joining a crowd."}) as w:
    for n in "abc":
        w.note(n)
    w.run()
    assert w.fm("a")["themes"] == ["joining a crowd"] == w.fm("b")["themes"], (w.fm("a"), w.fm("b"))
    assert "themes" not in w.fm("c")
    assert (w.v / "Themes.md").read_text() == LIST.replace("- crowd pressure\n", "- crowd pressure\n- joining a crowd — how groups form\n")

# the owner's edits reach the notes with no model at all; a note left with nothing then gets a label
with vault({}) as w:
    w.note("merged", 'publish: true\nthemes:\n  - "surrender"\n  - "letting go"\n  - "his own"')
    w.note("emptied", 'publish: true\nthemes:\n  - "being human"')
    assert "1 notes wait" in w.run(model=None)
    assert w.fm("merged")["themes"] == ["letting go", "his own"] and w.fm("emptied")["themes"] == []
    w.replies["emptied"] = PICK
    w.run()
    assert w.fm("emptied")["themes"] == ["letting go"]
    w.note("again", 'publish: true\nthemes:\n  - "being human"')
    w.replies["again"] = PICK
    w.run()  # dropped and labelled in one run
    assert w.fm("again")["themes"] == ["letting go"]

# what changes while the model answers wins: a typed theme, a note unpublished, the list edited
with vault({}) as w:
    typed, hidden = w.note("typed"), w.note("hidden")
    w.replies = {"typed": lambda: typed.write_text(f"---\npublish: true\nthemes: [mine]\n---\n{WORDS}") and PICK,
                 "hidden": lambda: hidden.write_text(f"---\npublish: false\n---\n{WORDS}") and PICK}
    w.run()
    assert w.fm("typed")["themes"] == ["mine"] and w.fm("hidden") == {"publish": False}
with vault({"a": NEW, "joining a crowd": lambda: (w.v / "Themes.md").write_text(LIST + "- mine\n") and "NEW"}) as w:
    w.note("a")
    try:
        w.run()
        raise AssertionError("overwrote the owner's edit")
    except SystemExit as e:
        assert "edited during the run" in str(e)
    assert w.fm("a") == {"publish": True} and (w.v / "Themes.md").read_text() == LIST + "- mine\n"


# one bad reply skips its note, a box that never answers fails the run, --dry and --relabel do what they say
def down():
    raise OSError("refused")
with vault({"bad": "I cannot", "good": PICK}) as w:
    w.note("bad"), w.note("good")
    assert "skip bad" in w.run() and w.fm("good")["themes"] == ["letting go"] and "themes" not in w.fm("bad")
    w.replies["good"] = PICK.replace("Surrender", "being heard")
    assert "dry run: 1" in w.run("--dry", "--relabel", "good", "--only", "good") and w.fm("good")["themes"] == ["letting go"]
    w.run("--relabel", "good", "--only", "good")
    assert w.fm("good")["themes"] == ["being heard"]
with vault({"a": down}) as w:
    w.note("a")
    try:
        w.run()
        raise AssertionError("a dead box read as a good run")
    except SystemExit as e:
        assert "every note failed" in str(e)

print("ok")
