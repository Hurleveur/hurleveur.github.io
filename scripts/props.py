#!/usr/bin/env python3
"""Fill a vault shelf's empty properties from the public record.

    HAI_IMAGE_DOOR=https://<door>/v1/images/generations \
    scripts/props.py "Library" "Shared/TV" "Shared/Clippings" [--plan] [--limit N]

A shelf is a vault folder with its sub-folders, plus the notes elsewhere whose
`categories:` names one of them (covers.py's `members`). What a note is comes
from its own keys: `isbn`/`pages` make it a book, `director`/`imdbId`/`cast` a
film or series, an http `url` a clipping. Only these facts are ever written:

    book      author, pages, isbn, isbn13, year, publisher   (Open Library)
    screen    director, cast, runtime, year, imdbId, genre   (Wikidata)
    clipping  author, published                              (the link's own page)
    front     link, front: where the book or film case on a note's page leads and its picture
              (quartz/plugins/transformers/bookFront.ts). A film or series with an `imdbId`:
              its page and poster on TMDB. A book: every note with an `isbn13` key,
              guests included. `link` is Bookshop.org when that shop lists the book, else
              Wikipedia's page on the book, else on its author. Editions and pictures: Bookshop, Inventaire, Open Library's covers.

A key is filled only while empty. A note in the shelf's folder may gain a key its
folder's template lists; a guest from elsewhere only has its existing keys filled.
The owner's own keys (rating, last, via, created, tags, topics, a book's genre) are
never in these lists. A lookup that finds several works gives the box's already
loaded chat model the note and the candidates; with no model, or no clear answer,
the note is left and named in the output. Lookups run first, then the run's ledger
entry, listing every value, is written before any note changes.
"""

import argparse, datetime, fcntl, html, json, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from pathlib import Path

from covers import door, fetch, ledger, loaded_chat_model, members, post, set_key, split_note, words

STOP = {"the", "and", "for", "with", "les", "des", "une", "of", "a"}
BOOK = ("author", "pages", "isbn", "isbn13", "year", "publisher")
SCREEN = ("director", "cast", "runtime", "year", "imdbId", "genre")
CLIP = ("author", "published")
FRONT = ("link", "front")
WIKIDATA = "https://www.wikidata.org/w/api.php"
MINUTE = "http://www.wikidata.org/entity/Q7727"


def empty(v) -> bool:
    return v is None or v == "" or v == [] or v == {}


def kind(keys: set[str], url: str) -> str | None:
    if keys & {"isbn", "isbn13", "pages"}:
        return "book"
    if keys & {"director", "imdbId", "cast", "runtime"}:
        return "screen"
    if "url" in keys and url.startswith("http"):
        return "clipping"
    return None


def isbn13_of(isbn10: str) -> str:
    core = "978" + isbn10[:9]
    return core + str((10 - sum(int(c) * (1 if i % 2 == 0 else 3) for i, c in enumerate(core)) % 10) % 10)


def isbn10_of(isbn13: str) -> str | None:
    if not isbn13.startswith("978"):
        return None  # 979 numbers have no ten-digit form
    core = isbn13[3:12]
    check = (11 - sum(int(c) * (10 - i) for i, c in enumerate(core)) % 11) % 11
    return core + ("X" if check == 10 else str(check))


def render(value) -> str:
    """The YAML text after `key:`, in the forms the vault's notes already use."""
    if isinstance(value, list):
        return "".join(f"\n  - {json.dumps(v, ensure_ascii=False)}" for v in value)
    if isinstance(value, int) or re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(value)):
        return str(value)
    return json.dumps(value, ensure_ascii=False)


def template_keys(shelf: Path) -> set[str]:
    for t in sorted(shelf.glob("*template*.md")):
        # read as text: a template's `{{date}}` placeholders are not valid YAML
        m = re.match(r"---\n(.*?)\n---", t.read_text(errors="replace"), re.S)
        return set(re.findall(r"^([A-Za-z][\w-]*):", m.group(1), re.M)) if m else set()
    return set()


def notes(vault: Path, shelf: Path) -> list[tuple[Path, set[str]]]:
    """(note, keys its template adds) for the shelf, its sub-folders and their guests."""
    out: dict[Path, set[str]] = {}
    dirs = [shelf, *(d for d in shelf.rglob("*") if d.is_dir() and d.name != "Attachments" and not d.name.startswith("."))]
    inherited: dict[Path, set[str]] = {}
    for d in sorted(dirs, key=lambda p: len(p.parts)):
        inherited[d] = template_keys(d) or inherited.get(d.parent, set())
        for n in members(vault, d):
            out.setdefault(n, inherited[d] if n.parent == d else set())
    return sorted(out.items())


# ---------- lookups: each returns {key: value} for what the record says, or raises Unsure


class Unsure(Exception):
    pass


def choose(title: str, body: str, options: list[str], model: str | None, famous: bool = False) -> int:
    """Index of the option the note is about. Options come most famous first; `famous` says the first is
    three times better known than the next. The box's loaded model reads the note: a note about several of
    them together (a franchise, every series) gets none, one that does not say goes to the famous one."""
    if len(options) == 1:
        return 0
    if not model:
        if famous:
            return 0
        raise Unsure(f"{len(options)} works match and no chat model is loaded to choose")
    listing = "\n".join(f"{i + 1}. {o}" for i, o in enumerate(options))
    prompt = (f'A note titled "{title}" is about one of these works. Its text:\n{body[:1500]}\n\n'
              f"The works:\n{listing}\n\nAnswer with the number of the work the note is about. Answer ALL if the note is "
              "about several of them together (a whole franchise, every series and film), 0 if the note does not say. "
              "Only the number or ALL.")
    base = door().split("/v1/")[0]
    reply = post(base + "/v1/chat/completions",
                 {"model": model, "messages": [{"role": "user", "content": prompt}], "max_tokens": 3000, "temperature": 0},
                 600)["choices"][0]["message"]["content"]
    said = re.sub(r"<think>.*?</think>", "", reply, flags=re.S).strip()
    if re.search(r"\bALL\b", said):
        raise Unsure("the note is about several works together")
    nums = re.findall(r"\d+", said)
    pick = int(nums[-1]) if nums else 0
    if pick == 0 and famous:
        return 0
    if not 1 <= pick <= len(options):
        raise Unsure("the chat model could not tell which work it is")
    return pick - 1


def titled(asked: str, found: str) -> bool:
    """The book's main title is the note's, or holds it with one word more ("Qur'an" is not
    "What the Qur'an Meant"); the note may carry the subtitle too."""
    asked, found = (re.sub(r"(?<=\d),(?=\d{3})", "", t) for t in (asked, found))
    if (number := re.match(r"\d+", asked)) and number.group() not in words(found) | set(re.findall(r"\d+", found)):
        return False  # "80,000 Hours" is not "The Hours"
    a, f = words(asked) - STOP, words(found.split(":")[0]) - STOP
    if len(a) <= 1:
        return a == f  # one word leaves no room: "Qur'an" is not "The Story of the Qur'an"
    return bool(f) and (f <= a or (a <= f and len(f - a) <= 1))


def book(title: str, fm: dict, body: str, model: str | None) -> dict:
    q = urllib.parse.quote
    have13 = str(fm.get("isbn13") or "").replace("-", "")
    have10 = str(fm.get("isbn") or "").replace("-", "")
    found: dict = {}
    if have13 or have10:
        # the note already names its edition: everything else follows from it
        found["isbn13"] = have13 or isbn13_of(have10)
        if isbn10_of(found["isbn13"]):
            found["isbn"] = have10 or isbn10_of(found["isbn13"])
        try:
            ed = fetch(f"https://openlibrary.org/isbn/{found['isbn13']}.json")
        except OSError:
            ed = {}
        if ed.get("number_of_pages"):
            found["pages"] = int(ed["number_of_pages"])
        if ed.get("publishers"):
            found["publisher"] = ed["publishers"][0]
        if ed.get("publish_date") and (y := re.search(r"\b(1[5-9]|20)\d\d\b", ed["publish_date"])):
            found["year"] = int(y.group(0))
        return found
    author = fm.get("author")
    author = ", ".join(author) if isinstance(author, list) else str(author or "")
    url = (f"https://openlibrary.org/search.json?q={q(title)}&limit=10"
           "&fields=title,author_name,first_publish_year,edition_count,number_of_pages_median,editions,editions.isbn,"
           "editions.publishers,editions.number_of_pages")
    if author:
        url += f"&author={q(author)}"
    docs = [d for d in fetch(url).get("docs", []) if titled(title, d.get("title", ""))]
    if not docs:
        raise Unsure("Open Library knows no such book")
    # one work per author: the same book listed twice is not a choice
    by_author: dict[str, dict] = {}
    for d in docs:
        by_author.setdefault(", ".join(d.get("author_name") or ["?"]), d)
    options = sorted(by_author.items(), key=lambda o: o[1].get("edition_count", 0), reverse=True)
    # the book people mean has three times the editions of the next one by that name
    famous = len(options) > 1 and options[0][1].get("edition_count", 0) >= 3 * max(options[1][1].get("edition_count", 0), 1)
    d = options[choose(title, body, [f"{d['title']} by {a} ({d.get('first_publish_year', '?')})" for a, d in options], model, famous)][1]
    if not d.get("author_name") or d["author_name"][0].lower() in ("anonymous", "unknown"):
        # a scripture or an anthology: its "first published" is some edition's year, not the work's
        raise Unsure("Open Library names no author for it")
    found["author"] = ", ".join(a.strip() for a in d["author_name"][:3])
    if d.get("first_publish_year"):
        found["year"] = int(d["first_publish_year"])
    ed = ((d.get("editions") or {}).get("docs") or [{}])[0]
    isbns = ed.get("isbn") or []
    if i13 := next((i for i in isbns if len(i) == 13), None):
        found["isbn13"] = i13
        if i10 := isbn10_of(i13):
            found["isbn"] = i10
    elif i10 := next((i for i in isbns if len(i) == 10), None):
        found["isbn"], found["isbn13"] = i10, isbn13_of(i10)
    pages = ed.get("number_of_pages") or d.get("number_of_pages_median")
    if pages:
        found["pages"] = int(pages)
    if ed.get("publishers"):
        found["publisher"] = ed["publishers"][0]
    return found


def pictured(url: str) -> bool:
    """The address answers with a real picture (a missing cover is a 404, an SVG or a dot)."""
    req = urllib.request.Request(url, headers={"User-Agent": "loci-props/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.headers.get_content_type() in ("image/jpeg", "image/png", "image/webp") and len(r.read()) > 2000
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return False
        raise  # a refusal is not "no such book": the note waits for the next run


def shop_front(isbn: str) -> str:
    # the shop's pages turn scripts away, its picture server does not, and it holds a front only for a book on sale
    return f"https://images-us.bookshop.org/ingram/{isbn}.jpg?height=500"


INVENTAIRE = "https://inventaire.io"


def written_by(author: str, text: str) -> bool:
    """The first author's surname is in the text; a note with no real author has nothing to check."""
    names = [w for w in re.findall(r"\w+", author.split(",")[0]) if words(w) - {"anonymous", "god", "unknown"}]
    return not names or words(names[-1]) <= words(text)


def editions(title: str, author: str, isbn: str) -> list[tuple[str, str]]:
    """(isbn13, picture address) of the book's editions on Inventaire, the note's own first."""
    ents = lambda uris: ask(f"{INVENTAIRE}/api/entities", action="by-uris", uris="|".join(uris))["entities"]
    claim = lambda e, p: (e.get("claims", {}).get(p) or [""])[0]
    own, work = [], ""
    if isbn:
        for e in ents([f"isbn:{isbn}"]).values():
            own, work = [e], claim(e, "wdt:P629")
    if not work:
        hits = ask(f"{INVENTAIRE}/api/search", types="works", search=f"{title} {author.split(',')[0]}", lang="en", limit=5)["results"]
        for h in (h for h in hits if titled(title, h["label"])):
            e = next(iter(ents([h["uri"]]).values()))
            writers = ents(e["claims"]["wdt:P50"]) if e.get("claims", {}).get("wdt:P50") else {}
            if writers and written_by(author, " ".join(v for w in writers.values() for v in w.get("labels", {}).values())):
                work = h["uri"]
                break
    if work:
        uris = ask(f"{INVENTAIRE}/api/entities", action="reverse-claims", property="wdt:P629", value=work)["uris"]
        own += [e for e in ents(uris[:30]).values() if e not in own] if uris else []
    # a translation is another front and another shop page: keep the editions whose title is the note's
    return [(claim(e, "wdt:P212").replace("-", ""), f"{INVENTAIRE}{e['image']['url']}" if e.get("image", {}).get("url") else "")
            for i, e in enumerate(own) if (isbn and i == 0) or titled(title, claim(e, "wdt:P1476"))]


def wikipedia(title: str, author: str) -> str | None:
    """The page on the book, else on its author; a page counts only when it names both."""
    q = urllib.parse.quote
    about = None
    for lang in ("en", "fr"):
        hits = ask(f"https://{lang}.wikipedia.org/w/api.php", action="query", list="search", srlimit=5,
                        srsearch=f"{title} {author.split(',')[0]}")["query"]["search"]
        for h in hits:
            page = f"https://{lang}.wikipedia.org/wiki/{q(h['title'].replace(' ', '_'))}"
            if titled(title, h["title"]):
                summary = fetch(f"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{q(h['title'].replace(' ', '_'), safe='')}")
                if summary.get("type") != "disambiguation" and written_by(author, summary.get("extract", "")):
                    return page
            # the search holds every word of the title, so this page of the author's name lists the book
            if author and words(h["title"]) == words(author.split(",")[0]):
                about = about or page
    return about


def by_imdb(imdb: str, props: str) -> dict:
    hits = wikidata(action="query", list="search", srlimit=2, srsearch=f"haswbstatement:P345={imdb}")["query"]["search"]
    if len(hits) != 1:
        raise Unsure(f"Wikidata has {len(hits)} works with IMDb id {imdb}")
    return wikidata(action="wbgetentities", ids=hits[0]["title"], props=props, languages="en|mul")["entities"][hits[0]["title"]]


def screen_front(imdb: str) -> dict:
    """The film's or series' page on TMDB, a catalogue its viewers write, and the poster that page shows."""
    e = by_imdb(imdb, "claims|sitelinks|labels")
    names = [words(l["value"]) for l in e.get("labels", {}).values()]
    for prop, shelf in (("P4947", "movie"), ("P4983", "tv")):
        for c in e.get("claims", {}).get(prop, [])[:3]:
            link = f"https://www.themoviedb.org/{shelf}/{c['mainsnak']['datavalue']['value']}"
            req = urllib.request.Request(link, headers={"User-Agent": "loci-props/1.0"})
            try:
                page = urllib.request.urlopen(req, timeout=20).read(2_000_000).decode("utf-8", "replace")
            except urllib.error.HTTPError as err:
                if err.code == 404:
                    continue
                raise
            # Wikidata's id can be another work's: Helluva Boss carried a 1998 film's
            called = re.search(r'property="og:title" content="([^"]+)"', page)
            if not called or words(html.unescape(called.group(1))) not in names:
                continue
            poster = re.search(r'property="og:image" content="(https://media\.themoviedb\.org/t/p/w500/[^"]+)"', page)
            return {"link": link, **({"front": poster.group(1)} if poster and pictured(poster.group(1)) else {})}
    wiki = e.get("sitelinks", {}).get("enwiki", {}).get("title")
    return {"link": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(wiki.replace(' ', '_'))}"} if wiki else {}


def front(title: str, fm: dict, body: str, model: str | None) -> dict:
    if "isbn13" not in fm:
        return screen_front(str(fm["imdbId"]).strip())
    author = fm.get("author")
    author = ", ".join(author) if isinstance(author, list) else str(author or "")
    isbn = str(fm.get("isbn13") or "").replace("-", "")
    if isbn and pictured(shop_front(isbn)):
        return {"link": f"https://bookshop.org/book/{isbn}", "front": shop_front(isbn)}
    known = editions(title, author, isbn)
    isbns = list(dict.fromkeys(i for i, _ in known if len(i) == 13 and i != isbn))
    sold = next((i for i in isbns[:12] if pictured(shop_front(i))), None)
    found: dict = {}
    if link := f"https://bookshop.org/book/{sold}" if sold else wikipedia(title, author):
        found["link"] = link
    # the note's own edition first, then the one on sale, then any other
    pictures = [f"https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg?default=false"] if isbn else []
    pictures += ([shop_front(sold)] if sold else []) + [p for _, p in known if p]
    if pic := next((p for p in pictures if pictured(p)), None):
        found["front"] = pic
    return found


REFUSED: set[str] = set()  # the sites that asked this run to stay away for longer than a minute


def ask(api: str, **params) -> dict:
    # these catalogues answer 429 to a burst: one call a second, and their Retry-After honoured
    host = urllib.parse.urlsplit(api).netloc
    if host in REFUSED:
        raise OSError(f"{host} asked for a pause; the next run tries again")
    for attempt in range(4):
        time.sleep(1)
        try:
            got = fetch(api + "?" + urllib.parse.urlencode({"format": "json", **params}), timeout=60)  # Inventaire's search can take 30 s
            if "error" in got and "too busy" in str(got["error"].get("info", "")) and attempt < 3:
                time.sleep(10)  # its search cluster sheds load for a while; a later try gets through
                continue
            if "error" in got:
                # an error reply is not an empty search: reading it as one would call a known film unknown
                raise ValueError(f"{api}: {got['error'].get('info', got['error'])}")
            return got
        except urllib.error.HTTPError as e:
            pause = int(e.headers.get("Retry-After") or 10) if e.code == 429 else 0
            if pause > 60:
                REFUSED.add(host)
            if not 0 < pause <= 60 or attempt == 3:
                raise
            time.sleep(pause)
    raise AssertionError("unreachable")


def wikidata(**params) -> dict:
    return ask(WIKIDATA, **params)


def label(e: dict) -> str:
    # Wikidata now keeps a name every language shares (most people, many films) under "mul", not "en"
    ls = e.get("labels", {})
    return (ls.get("en") or ls.get("mul") or {}).get("value", "")


def labels(ids: list[str]) -> dict[str, str]:
    out = {}
    for i in range(0, len(ids), 50):
        ents = wikidata(action="wbgetentities", ids="|".join(ids[i:i + 50]), props="labels", languages="en|mul")["entities"]
        out.update({k: label(e) for k, e in ents.items()})
    return out


def claim_ids(e: dict, prop: str) -> list[str]:
    return [c["mainsnak"]["datavalue"]["value"]["id"] for c in e.get("claims", {}).get(prop, [])
            if c["mainsnak"].get("datavalue")]


def first_year(e: dict) -> int | None:
    years = [int(c["mainsnak"]["datavalue"]["value"]["time"][1:5]) for p in ("P577", "P580")
             for c in e.get("claims", {}).get(p, []) if c["mainsnak"].get("datavalue")]
    return min(years) if years else None


def screen_fields(e: dict, names: dict[str, str]) -> dict:
    """What a Wikidata film or series entity says, in the note's keys."""
    c = e.get("claims", {})
    found: dict = {}
    if imdb := [x["mainsnak"]["datavalue"]["value"] for x in c.get("P345", []) if x["mainsnak"].get("datavalue")]:
        found["imdbId"] = imdb[0]
    if y := first_year(e):
        found["year"] = y
    if d := [names[i] for i in claim_ids(e, "P57") if names.get(i)]:
        found["director"] = ", ".join(d[:2])
    if cast := [names[i] for i in claim_ids(e, "P161") if names.get(i)][:5]:
        found["cast"] = cast
    for x in c.get("P2047", []):
        v = x["mainsnak"].get("datavalue", {}).get("value", {})
        if v.get("unit") == MINUTE:
            found["runtime"] = int(float(v["amount"]))
            break
    genres = [re.sub(r" (film|television series|series|anime)$", "", names[i]) for i in claim_ids(e, "P136") if names.get(i)]
    if genres:
        found["genre"] = list(dict.fromkeys(genres))[:3]
    return found


def squash(text: str) -> str:
    plain = unicodedata.normalize("NFKD", re.sub(r"\(.*?\)", "", text)).encode("ascii", "ignore").decode().lower()
    # "Matrix" is The Matrix: a leading article is not part of the name
    return re.sub(r"[^a-z0-9]", "", re.sub(r"^(the|a|an|le|la|les)\s+", "", plain.strip()))


def names_it(title: str, name: str) -> bool:
    """A Wikidata label or alias that names the note's title: "helluvaboss" is Helluva Boss, "Cyberpunk
    edgerunner" is Cyberpunk: Edgerunners, "Star Trek" may be Star Trek: The Original Series."""
    t, n = squash(title), squash(name)
    tw, nw = words(title), words(name)
    return bool(t and n) and (t == n or (t in n and len(n) - len(t) <= 3) or (bool(tw) and tw <= nw and len(nw - tw) <= 1))


def screen(title: str, fm: dict, body: str, model: str | None) -> dict:
    bare = re.sub(r"\(.*?\)", "", title).strip()
    hint = re.search(r"\((\d{4})\)", title)
    year = int(hint.group(1)) if hint else fm.get("year") if isinstance(fm.get("year"), int) else None
    if imdb := str(fm.get("imdbId") or "").strip():
        # the note already names its work: no search, no choice
        e = by_imdb(imdb, "claims")
        refs = claim_ids(e, "P57") + claim_ids(e, "P161")[:8] + claim_ids(e, "P136")
        return screen_fields(e, labels(list(dict.fromkeys(refs))) if refs else {})
    # the label search knows aliases ("Mister Robot"), the full-text one spelling slips ("helluvaboss")
    ids = [h["id"] for h in wikidata(action="wbsearchentities", search=bare, language="en", type="item", limit=12).get("search", [])]
    ids += [h["title"] for h in wikidata(action="query", list="search", srlimit=20,
                                         srsearch=f"{bare} haswbstatement:P345").get("query", {}).get("search", [])]
    ids = list(dict.fromkeys(ids))
    if not ids:
        raise Unsure("Wikidata knows no such title")
    ents = {}
    for i in range(0, len(ids), 50):
        ents.update(wikidata(action="wbgetentities", ids="|".join(ids[i:i + 50]), props="labels|aliases|claims|descriptions|sitelinks",
                             languages="en|mul")["entities"])
    def named(e: dict) -> bool:
        al = e.get("aliases", {})
        names = [label(e)] + [a["value"] for a in al.get("en", []) + al.get("mul", [])]
        return any(names_it(title, n) for n in names if n)
    # a film or series has an IMDb id; a novel, a character or a franchise of the same name has none, nor does an
    # episode of it (it has one, and is never what a note on the show is about)
    works = [e for i in ids if (e := ents.get(i)) and e.get("claims", {}).get("P345") and named(e)
             and not e.get("descriptions", {}).get("en", {}).get("value", "").startswith("episode")]
    if year:
        works = [w for w in works if first_year(w) == year] or works
    if not works:
        raise Unsure("no film or series of that name on Wikidata")
    # a work named exactly like the note beats one that only holds its words (Fight Club, not Zombie Fight Club)
    works = [w for w in works if squash(label(w)) == squash(bare)] or works
    # by fame, its Wikipedia articles: one known in three times more languages than the next is the one people mean
    fame = lambda w: len(w.get("sitelinks", {}))
    works.sort(key=fame, reverse=True)
    famous = len(works) > 1 and fame(works[0]) >= 3 * max(fame(works[1]), 1)
    opts = [f"{label(w) or '?'} ({first_year(w) or '?'}): "
            f"{w.get('descriptions', {}).get('en', {}).get('value', '')}" for w in works]
    e = works[choose(title, body, opts, model, famous)]
    refs = claim_ids(e, "P57") + claim_ids(e, "P161")[:8] + claim_ids(e, "P136")
    return screen_fields(e, labels(list(dict.fromkeys(refs))) if refs else {})


def page_facts(page: str, url: str) -> dict:
    """Author and date as the page itself states them: YouTube's channel, an article's meta tags."""
    found: dict = {}
    meta = lambda *names: next((html.unescape(m.group(1)) for n in names for m in [re.search(
        rf'<meta[^>]+(?:property|name|itemprop)="{re.escape(n)}"[^>]+content="([^"]+)"', page)] if m), None)
    if "youtube.com" in url or "youtu.be" in url:
        if m := re.search(r'"ownerChannelName":"([^"]+)"', page):
            found["author"] = json.loads(f'"{m.group(1)}"')
        date = meta("datePublished", "uploadDate") or (m.group(1) if (m := re.search(r'"publishDate":"([^"]+)"', page)) else None)
    else:
        if a := meta("author", "article:author", "parsely-author", "twitter:creator"):
            if not a.startswith("http"):
                found["author"] = a.lstrip("@")
        date = meta("article:published_time", "datePublished", "pubdate", "date", "og:published_time")
    if date and (d := re.match(r"\d{4}-\d{2}-\d{2}", date)):
        found["published"] = d.group(0)
    return found


def clipping(title: str, fm: dict, body: str, model: str | None) -> dict:
    url = str(fm["url"])
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) loci-props/1.0",
                                               "Accept-Language": "en"})
    page = urllib.request.urlopen(req, timeout=20).read(2_000_000).decode("utf-8", "replace")
    return page_facts(page, url)


LOOKUP = {"book": (book, BOOK), "screen": (screen, SCREEN), "clipping": (clipping, CLIP), "front": (front, FRONT)}


def gaps(note: Path, adds: set[str]) -> tuple[str | None, list[str], dict, str]:
    fm, body = split_note(note.read_text(errors="replace"))
    k = kind(set(fm) | adds, str(fm.get("url") or ""))
    if not k:
        return None, [], fm, body
    keys = [key for key in LOOKUP[k][1] if (key in fm and empty(fm[key])) or (key in adds and key not in fm)]
    return k, keys, fm, body


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("shelves", nargs="+", help="vault folders, relative to --vault")
    ap.add_argument("--vault", type=Path, default=Path("~/Documents/private").expanduser())
    ap.add_argument("--limit", type=int, default=60, help="most notes one run looks up")
    ap.add_argument("--plan", action="store_true", help="list the empty keys and stop, sending nothing out")
    ap.add_argument("--dry", action="store_true", help="look everything up and print it, writing nothing")
    args = ap.parse_args()
    shelves = [args.vault / s for s in args.shelves]
    for shelf in shelves:
        if not shelf.is_dir():
            raise SystemExit(f"{shelf}: no such folder")
    lock = open(Path("~/.cache/loci-props.lock").expanduser(), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit("another props run is going; this one stops")

    todo = []
    for shelf in shelves:
        for note, adds in notes(args.vault, shelf):
            k, keys, fm, body = gaps(note, adds)
            if keys:
                todo.append((note, k, keys, fm, body))
            if ("isbn13" in fm or fm.get("imdbId")) and (missing := [key for key in FRONT if empty(fm.get(key))]):
                todo.append((note, "front", missing, fm, body))
    if args.plan:
        for note, k, keys, _, _ in todo:
            print(f"{k}: {note.relative_to(args.vault)}: {', '.join(keys)}")
        return

    model = loaded_chat_model() if any(k in ("book", "screen") for _, k, _, _, _ in todo) else None
    changes = []
    for note, k, keys, fm, body in todo[: args.limit]:
        title = str(fm.get("title") or note.stem)
        try:
            found = LOOKUP[k][0](title, fm, body, model)
        except Unsure as e:
            print(f"skip {note.stem}: {e}", file=sys.stderr)
            continue
        except (OSError, ValueError, KeyError, IndexError) as e:
            print(f"skip {note.stem}: lookup failed, {e}", file=sys.stderr)
            continue
        fill = {key: found[key] for key in keys if not empty(found.get(key))}
        if fill:
            fm.update(fill)  # an ISBN found now serves the note's front next
            changes.append((note, fill))
            print(f"found {note.stem}: {fill}", flush=True)
    if not changes or args.dry:
        print("nothing to fill" if not changes else f"dry run: {len(changes)} notes would change")
        return

    lines = "\n".join(f"  * [[{n.stem}]]: " + "; ".join(f"`{k}` {json.dumps(v, ensure_ascii=False)}" for k, v in f.items())
                      for n, f in changes)
    ledger(args.vault, (
        f"## {datetime.date.today()} — Properties filled by the props job\n\n"
        f"* **Update (bulk, {len(changes)} notes)**: empty frontmatter keys filled from Open Library, Wikidata, Bookshop.org, "
        f"Inventaire, TMDB, Wikipedia or the clipping's own page by `loci/scripts/props.py`; a key that had a value is never touched, no other line "
        f"changes.\n{lines}\n\n"
    ))
    for note, fill in changes:
        for key, value in fill.items():
            # re-read on every write: the owner may have typed the value since the lookup
            if not empty(split_note(note.read_text(errors="replace"))[0].get(key)):
                continue
            set_key(note, key, render(value), raw=True)
        print(f"ok {note.stem}", flush=True)


if __name__ == "__main__":
    main()
