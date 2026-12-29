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
assert titled("80000 hours", "80,000 Hours") and not titled("80000 hours", "The Hours")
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

# where a book's front leads: the shop when it holds a front for the ISBN, else another edition it sells,
# else Wikipedia; its picture is the note's own edition first
def fronted(fm: dict, on_sale: set[str], known=(), wiki="https://en.wikipedia.org/wiki/B", covers=()) -> dict:
    there = lambda url: any(props.shop_front(i) == url for i in on_sale) or any(c in url for c in covers)
    with mock.patch.object(props, "pictured", there), mock.patch.object(props, "editions", lambda *a: list(known)), \
            mock.patch.object(props, "wikipedia", lambda *a: wiki):
        return props.front("B", fm, "", None)
A1, A2 = "9780316556347", "9780735211292"
shop = lambda i: {"link": f"https://bookshop.org/book/{i}", "front": props.shop_front(i)}
assert fronted({"isbn13": int(A1)}, {A1}) == shop(A1)
assert fronted({"isbn13": None}, {A2}, [(A1, ""), (A2, "")]) == shop(A2)
got = fronted({"isbn13": A1}, {A2}, [(A1, ""), (A2, "")], covers=[f"b/isbn/{A1}"])
assert got["link"] == shop(A2)["link"] and "covers.openlibrary.org" in got["front"], got
assert fronted({"isbn13": A1}, set(), [(A1, "https://inv/x")], covers=["inv/x"]) == \
    {"link": "https://en.wikipedia.org/wiki/B", "front": "https://inv/x"}
assert fronted({"isbn13": None}, set(), wiki=None) == {}
assert props.written_by("Chris Voss, Tahl Raz", "a book by Christopher Voss") and not props.written_by("Will Storr", "by Dan Ariely")
assert props.written_by("Anonymous", "the holy book")
assert not props.written_by("Mark Manson", "a film by Mark Smith"), "a first name is no author"

# a film leads to its TMDB page, with the poster that page names; one TMDB lacks, to Wikipedia
def filmed(claims: dict, name: str = "Fight Club") -> dict:
    page = mock.Mock(read=lambda n: b'<meta property="og:title" content="Fight Club"><meta property="og:image" content="https://media.themoviedb.org/t/p/w500/x.jpg">')
    with mock.patch.object(props, "by_imdb", lambda *a: {"claims": claims, "labels": {"en": {"value": name}}, "sitelinks": {"enwiki": {"title": "Fight Club"}}}), \
            mock.patch.object(props.urllib.request, "urlopen", lambda *a, **k: page), mock.patch.object(props, "pictured", lambda u: True):
        return props.front("Fight club", {"imdbId": "tt0137523"}, "", None)
assert filmed({"P4947": [snak("550", "string")]}) == \
    {"link": "https://www.themoviedb.org/movie/550", "front": "https://media.themoviedb.org/t/p/w500/x.jpg"}
assert filmed({"P4983": [snak("1399", "string")]})["link"] == "https://www.themoviedb.org/tv/1399"
assert "wikipedia" in filmed({"P4947": [snak("1", "string")]}, "Helluva Boss")["link"], "a wrong id is another film's page"
assert filmed({}) == {"link": "https://en.wikipedia.org/wiki/Fight_Club"}

# a site that asks for half an hour of quiet is asked once, not once a note
calls = []
def refuse(url, timeout):
    calls.append(url)
    raise props.urllib.error.HTTPError(url, 429, "Too Many Requests", {"Retry-After": "1800"}, None)
with mock.patch.object(props, "fetch", refuse), mock.patch.object(props.time, "sleep", lambda s: None):
    for _ in range(3):
        try:
            props.ask("https://inventaire.io/api/search")
            raise AssertionError("a refusal must not read as an empty answer")
        except OSError:
            pass
assert len(calls) == 1, calls
props.REFUSED.clear()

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
