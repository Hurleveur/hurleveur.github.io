"""python3 scripts/test_props.py — props.py fills only empty facts, and only ones it is sure of."""

import sys, tempfile
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent))
import props
from props import gaps, isbn10_of, isbn13_of, kind, names_it, notes, page_facts, render, screen_fields, split_note, titled

# ISBN forms convert both ways; a 979 number has no ten-digit form
assert isbn13_of("0316556343") == "9780316556347"
assert isbn10_of("9780316556347") == "0316556343"
assert isbn10_of("9780306406157") == "0306406152"
assert isbn10_of("9791032305690") is None

# values come out in the forms the vault's notes already use
assert render(["Tom Ellis", "Lauren German"]) == '\n  - "Tom Ellis"\n  - "Lauren German"'
assert render(1999) == "1999" and render("2026-07-15") == "2026-07-15"
assert render("0062315005") == '"0062315005"' and render("Little, Brown") == '"Little, Brown"'

# what a note is comes from its keys
assert kind({"isbn", "author"}, "") == "book"
assert kind({"director", "cast"}, "") == "screen"
assert kind({"url", "author"}, "https://youtu.be/x") == "clipping"
assert kind({"url", "author"}, "#482 – Pavel Durov") is None  # a title typed where the link goes

# a book's title must be the note's, not merely contain its one word
assert titled("Hooked", "Hooked: How to Build Habit-Forming Products")
assert titled("The Art of Conversation A Guided Tour of a Neglected Pleasure", "The Art of Conversation")
assert not titled("The Qur'an", "What the Qur'an Meant")
assert not titled("The Qur'an", "The Story of the Qur'an")

# a screen title matches its label through spacing, articles and a plural, never a longer name
assert names_it("helluvaboss", "Helluva Boss")
assert names_it("Matrix", "The Matrix")
assert names_it("Cyberpunk edgerunner", "Cyberpunk: Edgerunners")
assert not names_it("Fight club", "Jurassic Fight Club Extended Edition")

# a Wikidata entity, shaped as wbgetentities returns it (runtime in minutes, names resolved separately)
snak = lambda v, t="wikibase-entityid": {"mainsnak": {"datavalue": {"value": v, "type": t}}}
entity = {"claims": {
    "P345": [snak("tt0137523", "string")],
    "P577": [snak({"time": "+1999-09-10T00:00:00Z"}, "time"), snak({"time": "+1999-10-15T00:00:00Z"}, "time")],
    "P57": [snak({"id": "Q200396"})],
    "P161": [snak({"id": f"Q{i}"}) for i in range(1, 8)],
    "P2047": [snak({"amount": "+139", "unit": "http://www.wikidata.org/entity/Q7727"}, "quantity")],
    "P136": [snak({"id": "Q130232"}), snak({"id": "Q2484376"})],
}}
names = {"Q200396": "David Fincher", "Q130232": "drama film", "Q2484376": "thriller film",
         **{f"Q{i}": f"Actor {i}" for i in range(1, 8)}}
got = screen_fields(entity, names)
assert got == {"imdbId": "tt0137523", "year": 1999, "director": "David Fincher", "cast": [f"Actor {i}" for i in range(1, 6)],
               "runtime": 139, "genre": ["drama", "thriller"]}, got

# a clipping's author and date as its page states them
yt = '<meta itemprop="datePublished" content="2009-09-11T07:00:00-07:00">..."ownerChannelName":"Monty Python",...'
assert page_facts(yt, "https://www.youtube.com/watch?v=x") == {"author": "Monty Python", "published": "2009-09-11"}
art = ('<meta name="author" content="Big Think"><meta property="article:published_time" content="2024-03-02T10:00:00Z">')
assert page_facts(art, "https://bigthink.substack.com/p/x") == {"author": "Big Think", "published": "2024-03-02"}
assert page_facts('<meta name="author" content="https://x.com/me">', "https://a.b/c") == {}

# the model reads the note: a franchise note gets nothing, a silent one the famous work, a reasoning block is cut
def asked(reply: str, famous: bool, model: str | None = "m") -> int | str:
    with mock.patch.object(props, "post", lambda *a: {"choices": [{"message": {"content": reply}}]}), \
            mock.patch.object(props, "door", lambda: "https://door/v1/images/generations"):
        try:
            return props.choose("Star Trek", "every series and film", ["2009 film", "1966 series"], model, famous)
        except props.Unsure as e:
            return str(e)
assert asked("ALL", famous=True) == "the note is about several works together"
assert asked("<think>1 or 2? the film</think>\n0", famous=True) == 0
assert asked("0", famous=False) == "the chat model could not tell which work it is"
assert asked("<think>maybe 1</think>2", famous=False) == 1
assert asked("", famous=True, model=None) == 0
assert asked("", famous=False, model=None) == "2 works match and no chat model is loaded to choose"

with tempfile.TemporaryDirectory() as d:
    v = Path(d)
    (v / "Shared/TV").mkdir(parents=True)
    (v / "Agent Log").mkdir()
    (v / "Agent Log/log.md").write_text("# Vault Update Log\n\n## older entry\n")
    # the vault's own template, `{{date}}` and all
    (v / "Shared/TV/template_note.md").write_text(
        "---\npublish: false\ncategories: [\"[[TV]]\"]\ncover:\ngenre: []\ndirector:\ncast: []\nruntime:\nrating:\nyear:\n"
        "last: {{date}}\nimdbId:\nvia:\n---\n")
    (v / "Shared/TV/Fight club.md").write_text(
        "---\npublish: false\ncategories: []\ngenre: []\ndirector:\ncast: []\nrating:\nyear: 1999\nlast: 2026-08-06\n---\nTruly interesting\n")
    (v / "Shared/TV/Elementary.md").write_text("---\npublish: true\ncast: []\nrating:\n---\nSherlock\n")
    (v / "Elsewhere.md").write_text("---\ncategories: [\"[[TV]]\"]\ncast: []\n---\na guest\n")

    # a note in the folder gains the template's keys; a guest only has its own filled; a filled key is never asked for
    plan = {n.stem: gaps(n, adds)[1] for n, adds in notes(v, v / "Shared/TV")}
    assert plan == {"Elementary": ["director", "cast", "runtime", "year", "imdbId", "genre"],
                    "Elsewhere": ["cast"],
                    "Fight club": ["director", "cast", "runtime", "imdbId", "genre"]}, plan

    # the run end to end: network lookups stubbed, everything else real
    def fake_screen(title, fm, body, model):
        if title == "Elementary":
            raise props.Unsure("two works match and no chat model is loaded to choose")
        if title == "Fight club":
            # the owner types a director while the lookup runs: his value stays
            p = v / "Shared/TV/Fight club.md"
            p.write_text(p.read_text().replace("director:\n", "director: Me\n"))
        return {"director": "David Fincher", "cast": ["Edward Norton", "Brad Pitt"], "runtime": 139, "year": 2001,
                "imdbId": "tt0137523", "genre": ["drama"], "rating": "10"}
    with mock.patch.dict(props.LOOKUP, {"screen": (fake_screen, props.SCREEN)}), \
            mock.patch.object(props, "loaded_chat_model", lambda: None), \
            mock.patch.object(sys, "argv", ["props.py", "Shared/TV", "--vault", str(v)]), \
            mock.patch.object(props, "fcntl"):
        props.main()
    fm, body = split_note((v / "Shared/TV/Fight club.md").read_text())
    assert fm["director"] == "Me" and fm["year"] == 1999 and fm["rating"] is None and fm["last"].isoformat() == "2026-08-06", fm
    assert fm["cast"] == ["Edward Norton", "Brad Pitt"] and fm["runtime"] == 139 and fm["imdbId"] == "tt0137523", fm
    assert body == "Truly interesting\n"
    assert split_note((v / "Shared/TV/Elementary.md").read_text())[0] == {"publish": True, "cast": [], "rating": None}
    log = (v / "Agent Log/log.md").read_text()
    assert log.index("Properties filled by the props job") < log.index("older entry")
    assert "[[Fight club]]" in log and "[[Elementary]]" not in log and "`runtime` 139" in log, log

print("ok")
