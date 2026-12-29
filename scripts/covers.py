#!/usr/bin/env python3
"""Draw a cover picture for each note of a vault shelf on the local image model.

    HAI_IMAGE_DOOR=https://<door>/v1/images/generations \
    scripts/covers.py "Shared/TV" "Library" [--limit N] [--plan] [--redo NOTE ...] [--rescene NOTE ...]

A shelf is a vault folder: its own notes, plus every note elsewhere whose
`categories:` names it (as the site lists them). The folder note and any
note with "template" in its name are left out, and so is a note whose
`cover:` is a picture of its own (a photo, a URL), or that has no cover but
embeds a picture in its text: only covers this script drew are ever replaced.

The shelf's `Attachments/covers.json` holds the prompts: {"style": "...",
"notes": {"Note name": "scene"}}. They live in the vault, not in this public
repo, because private notes are named in them. A note with no scene gets one
written by the chat model already loaded on the box (never one it would have
to load); with none loaded it waits for a later run. For each note without
its cover file the script draws `Attachments/cover-<note>.webp` and sets the
note's `cover:` and `cover-by:` frontmatter, which the site renders
(quartz/plugins/transformers/cover.ts). Before it changes any note it writes
the run's line in the vault's ledger, `Agent Log/log.md`.
"""

import argparse, base64, datetime, fcntl, json, os, re, sys, unicodedata, urllib.parse, urllib.request
from io import BytesIO
from pathlib import Path

import yaml
from PIL import Image

SIZE = "1024x576"
# shown under the picture on hover (cover.ts), so a reader knows it is not a still or the book's real cover
CREDIT = "Drawn by a local AI (Z-Image-Turbo), run on my own machine"
# the hall every picture is set in: a new shelf starts from it, then its covers.json is the one to edit
STYLE = (
    "Set inside a vast white Carrara marble rotunda with a coffered dome and an open oculus, the same hall "
    "throughout. Photorealistic cinematic still, wide shot, soft daylight, muted palette of white marble with "
    "the scene's own light. Any person is seen from behind or in silhouette, face never visible, not a "
    "recognisable actor. No text, no letters, no logos."
)
LEDGER = "Agent Log/log.md"


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def door() -> str:
    # the door's address names the owner's tailnet, so it stays out of this public repo
    url = os.environ.get("HAI_IMAGE_DOOR")
    if not url:
        raise SystemExit("set HAI_IMAGE_DOOR to the door's /v1/images/generations URL")
    return url


def post(url: str, body: dict, timeout: int) -> dict:
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=timeout))


def draw(prompt: str, size: str = SIZE) -> Image.Image:
    d = post(door(), {"prompt": prompt, "size": size, "n": 1}, 900)["data"][0]
    raw = base64.b64decode(d["b64_json"]) if "b64_json" in d else urllib.request.urlopen(d["url"]).read()
    return Image.open(BytesIO(raw)).convert("RGB")


def loaded_chat_model() -> str | None:
    """The box's chat model that is already running, or None: a run never makes the box load one."""
    base = door().split("/v1/")[0]
    for m in json.load(urllib.request.urlopen(base + "/v1/models", timeout=30)).get("data", []):
        box = m.get("pronis_box") or {}
        if box.get("loaded") and box.get("chat"):
            return m["id"]
    return None


def words(text: str) -> set[str]:
    plain = unicodedata.normalize("NFKD", re.sub(r"\(.*?\)", "", text)).encode("ascii", "ignore").decode().lower()
    return {w for w in re.findall(r"[a-z0-9]+", plain) if len(w) > 2}


def same_work(asked: str, found: str) -> bool:
    """A search hit names the note's work: one title's words hold the other's, or they share two."""
    a, f = words(asked), words(found)
    return bool(a and f) and (a <= f or f <= a or len(a & f) >= 2)


def fetch(url: str, timeout: int = 20) -> dict:
    # a generic client name: the request carries a book title and nothing about its reader
    req = urllib.request.Request(url, headers={"User-Agent": "loci-covers/1.0"})
    return json.load(urllib.request.urlopen(req, timeout=timeout))


def research(title: str) -> str:
    """What the public record says the work is: Open Library's entry, then Wikipedia's summary.
    Only the title leaves the machine; a hit naming another work is dropped."""
    q = urllib.parse.quote
    found, author = [], ""
    try:
        docs = fetch(f"https://openlibrary.org/search.json?q={q(title)}&limit=1&fields=key,title,author_name,subject")["docs"]
        if docs and same_work(title, docs[0]["title"]):
            d = docs[0]
            author = (d.get("author_name") or [""])[0]
            work = fetch(f"https://openlibrary.org{d['key']}.json").get("description") or ""
            work = work.get("value", "") if isinstance(work, dict) else work
            subjects = ", ".join((d.get("subject") or [])[:8])
            found.append(f"{d['title']} by {author}." + (f" Subjects: {subjects}." if subjects else "") + f" {work[:1200]}".rstrip())
    except (OSError, ValueError, KeyError) as e:
        print(f"open library, {title}: {e}", file=sys.stderr)
    for lang, word in (("en", "book"), ("fr", "livre")):
        try:
            hits = fetch(f"https://{lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=1"
                         f"&srsearch={q(f'{title} {author or word}')}")["query"]["search"]
            if hits and (same_work(title, hits[0]["title"]) or (author and words(author) == words(hits[0]["title"]))):
                page = q(hits[0]["title"].replace(" ", "_"))
                found.append(f"Wikipedia: {fetch(f'https://{lang}.wikipedia.org/api/rest_v1/page/summary/{page}').get('extract', '')[:1500]}")
                break
        except (OSError, ValueError, KeyError) as e:
            print(f"wikipedia {lang}, {title}: {e}", file=sys.stderr)
    return "\n".join(found)


def clean_scene(reply: str) -> str:
    """The model's reply cut to the scene: no reasoning block, idea line, quotes or label."""
    s = re.sub(r"<think>.*?</think>", "", reply, flags=re.S).strip()
    s = re.split(r"(?i)\bscene\s*\**\s*:\s*\**", s)[-1]
    s = re.sub(r"^(scene|prompt)\s*:\s*", "", s, flags=re.I).strip().strip('"“”').strip()
    return " ".join(s.split())


# public books, so the model sees what a good scene is without a private note's name
EXAMPLES = (
    "- Moby-Dick: the hall half flooded with dark green sea water, a colossal white whale's tail rising out of "
    "it under the oculus, spray catching gold light, seen low from the waterline.\n"
    "- The Odyssey: a small red-sailed ship caught in a ring of storm clouds that swirl inside the dome, "
    "lightning on the marble, seen from the gallery above.\n"
    "- A Brief History of Time: a slowly turning spiral galaxy of blue and violet light hangs where the "
    "floor should be, the marble edge cracking into it, no one in the hall."
)


def write_scene(model: str, title: str, body: str, about: str | None, style: str = STYLE) -> str:
    """about None: the shelf holds the owner's own writing (poems), so nothing was looked up and the body is the work."""
    ask = (
        "You write one scene for an image model that draws a cover picture for a book (or other work) in a "
        f"personal library. Every picture shares this setting: {style}\n\nThe hall is only the stage. The "
        "picture shows the whole work in one image: its central image or idea, large in the frame, in its own "
        "vivid colour and light, so someone who knows the work recognises it. No person unless the work is "
        "about one, and never a lone figure standing in the middle. Vary the camera: low, close, from above, "
        f"from the gallery. Examples:\n{EXAMPLES}\n\n"
        f'The work: "{title}".\n'
        + (
            f"The work itself, written by the owner:\n{body[:3000]}\n\n"
            if about is None
            else "What the public record says about it (it may be wrong or about something else; ignore what "
            f"does not fit the notes):\n{about or '(nothing found)'}\n\n"
            f"The owner's own notes on it, which weigh most:\n{body[:3000]}\n\n"
        )
        + "Reply in two lines. IDEA: the work's central image or idea, in a few words. SCENE: the scene, one or "
        "two sentences, about 40 words. Never the work's real cover, no writing of any kind, no faces."
    )
    reply = post(
        door().split("/v1/")[0] + "/v1/chat/completions",
        {"model": model, "messages": [{"role": "user", "content": ask}], "max_tokens": 1500, "temperature": 0.7},
        600,
    )["choices"][0]["message"]["content"]
    scene = clean_scene(reply)
    if not 40 <= len(scene) <= 600:
        raise ValueError(f"unusable scene for {title}: {scene[:80]!r}")
    return scene


def split_note(text: str) -> tuple[dict, str]:
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not m:
        return {}, text
    try:
        fm = yaml.safe_load(m.group(1))
    except yaml.YAMLError:
        fm = None
    return (fm if isinstance(fm, dict) else {}), text[m.end():]


def category_names(cats) -> set[str]:
    """`categories:` values as folder names: "[[Shared/Clippings/Clippings|Clippings]]" is Clippings."""
    if isinstance(cats, str):
        cats = [cats]
    names = set()
    for c in cats or []:
        if isinstance(c, str):
            names.add(c.strip().strip("[]").split("|")[0].split("/")[-1].strip())
    return names


def members(vault: Path, shelf: Path) -> list[Path]:
    """The shelf's notes as the site shows them: its own, then guests that name it in `categories:`."""
    found = set(shelf.glob("*.md"))
    for p in vault.rglob("*.md"):
        if any(part.startswith(".") for part in p.relative_to(vault).parts):
            continue
        if shelf.name in category_names(split_note(p.read_text(errors="replace"))[0].get("categories")):
            found.add(p)
    return sorted(p for p in found if p.stem != shelf.name and "template" not in p.stem.lower()
                  and ".sync-conflict-" not in p.stem)


def write_atomic(path: Path, text: str, mtime: float | None = None) -> None:
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text)
    if mtime is not None:
        os.utime(tmp, (mtime, mtime))
    tmp.replace(path)


def set_key(note: Path, key: str, value: str, raw: bool = False) -> None:
    """Write `key:` in the note's frontmatter, touching no other line. `raw` takes the value as YAML text."""
    line = (f"{key}:{value}" if value.startswith("\n") else f"{key}: {value}") if raw else f'{key}: "{value}"'
    # the site dates a note by its file ("Edited", Recent Notes), and a job's write is no edit of the owner's;
    # the one second is for rsync, which skips a file whose date and size are both unchanged
    mtime = note.stat().st_mtime + 1
    text = note.read_text()
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not m:
        # a note written without properties (Obsidian lets it) gets a block of its own
        write_atomic(note, f"---\n{line}\n---\n" + text, mtime)
        return
    lines = m.group(1).split("\n")
    for i, l in enumerate(lines):
        if l.startswith(key + ":"):
            # a list or block value under the old key goes with it
            j = i + 1
            while j < len(lines) and lines[j][:1] in (" ", "-"):
                j += 1
            lines[i:j] = [line]
            break
    else:
        lines.append(line)
    write_atomic(note, "---\n" + "\n".join(lines) + "\n---\n" + text[m.end():], mtime)


def own_cover(fm: dict, file: str) -> bool:
    """True when the note has no cover, or the one this script draws for it."""
    cover = fm.get("cover")
    return not cover or str(cover).strip() == f"[[{file}]]"


def ledger(vault: Path, entry: str) -> None:
    """Add the run's entry at the top of the ledger (newest first), before any note changes."""
    path = vault / LEDGER
    text = path.read_text()
    head = "# Vault Update Log\n"
    if head not in text:
        raise SystemExit(f"{LEDGER}: no '{head.strip()}' heading to write under")
    write_atomic(path, text.replace(head, head + "\n" + entry, 1))


IMAGE_EMBED = re.compile(r"!\[[^\]]*\]\([^)]+\.(?:jpe?g|png|webp|gif|avif)\)|!\[\[[^\]|]+\.(?:jpe?g|png|webp|gif|avif)", re.I)


def plan(vault: Path, shelves: list[Path], redo: set[str]) -> list[tuple[Path, Path, dict, str]]:
    """(shelf, note, its frontmatter, cover file) for every note that gets a picture this run."""
    todo = []
    for shelf in shelves:
        for note in members(vault, shelf):
            fm, body = split_note(note.read_text(errors="replace"))
            file = f"cover-{slug(note.stem)}.webp"
            if not own_cover(fm, file):
                print(f"keep {note.stem}: it has its own cover", file=sys.stderr)
                continue
            if not fm.get("cover") and IMAGE_EMBED.search(body):
                print(f"keep {note.stem}: it shows a picture of its own", file=sys.stderr)
                continue
            done = (shelf / "Attachments" / file).exists() and fm.get("cover-by") == CREDIT
            if not done or note.stem in redo:
                todo.append((shelf, note, fm, file))
    # notes asked for by name first, then published ones: they are the ones the site shows
    return sorted(todo, key=lambda t: (t[1].stem not in redo, t[2].get("publish") is not True))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("shelves", nargs="+", help="vault folders, relative to --vault")
    ap.add_argument("--vault", type=Path, default=Path("~/Documents/private").expanduser())
    ap.add_argument("--limit", type=int, default=30, help="most pictures one run draws (about 100 s each)")
    ap.add_argument("--plan", action="store_true", help="list what would be drawn and stop")
    ap.add_argument("--redo", nargs="*", default=[], help="notes to draw again from their scene")
    ap.add_argument("--rescene", nargs="*", default=[], help="notes to draw again from a new scene")
    args = ap.parse_args()
    shelves = [args.vault / s for s in args.shelves]
    for shelf in shelves:
        if not shelf.is_dir():
            raise SystemExit(f"{shelf}: no such folder")

    # the job and a hand run would draw the same notes twice and both write the ledger
    lock = open(Path("~/.cache/loci-covers.lock").expanduser(), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit("another covers run is drawing; this one stops")

    named = set(args.redo) | set(args.rescene)
    # a misspelt name would otherwise be skipped without a word
    unknown = named - {n.stem for shelf in shelves for n in members(args.vault, shelf)}
    if unknown:
        raise SystemExit(f"not on these shelves: {', '.join(sorted(unknown))}")
    todo = plan(args.vault, shelves, named)
    if args.plan:
        for shelf, note, _, file in todo:
            print(f"{shelf.name}: {note.relative_to(args.vault)} -> {file}")
        return
    specs = {}
    for shelf in shelves:
        f = shelf / "Attachments" / "covers.json"
        specs[shelf] = json.loads(f.read_text()) if f.exists() else {"style": STYLE, "notes": {}}

    model = None
    rescene = set(args.rescene)
    if any(note.stem not in specs[shelf]["notes"] or note.stem in rescene for shelf, note, _, _ in todo):
        model = loaded_chat_model()
        if not model:
            print("no chat model loaded on the box: notes with no scene wait for a later run", file=sys.stderr)
    ready = [t for t in todo if model or (t[1].stem in specs[t[0]]["notes"] and t[1].stem not in rescene)][: args.limit]
    if not ready:
        print("nothing to draw")
        return

    names = ", ".join(f"[[{note.stem}]]" for _, note, _, _ in ready)
    ledger(args.vault, (
        f"## {datetime.date.today()} — Covers drawn by the covers job\n\n"
        f"* **Update (bulk, {len(ready)} notes, in this order; a run cut short leaves the rest for the next)**: "
        f"frontmatter `cover:` set to `\"[[cover-<note>.webp]]\"` and `cover-by:` to the credit line by "
        f"`loci/scripts/covers.py`, picture saved in the shelf's `Attachments/`; scenes the box's chat model "
        f"writes are added to the shelf's `covers.json`. No other line touched. {names}\n\n"
    ))

    for shelf, note, _, file in ready:
        att = shelf / "Attachments"
        att.mkdir(exist_ok=True)
        spec = specs[shelf]
        # a scene is replaced only here, with its picture, so a run cut short loses no scene
        if (note.stem not in spec["notes"] or note.stem in rescene) and model:
            fm, body = split_note(note.read_text(errors="replace"))
            title = str(fm.get("title") or note.stem)
            # a shelf of the owner's own writing ("research": false) sends nothing out, not even a title
            about = research(title) if spec.get("research", True) else None
            try:
                spec["notes"][note.stem] = write_scene(model, title, body, about, spec["style"])
            except (ValueError, KeyError, OSError) as e:
                print(f"skip {note.stem}: {e}", file=sys.stderr)
                continue
            write_atomic(att / "covers.json", json.dumps(spec, ensure_ascii=False, indent=2) + "\n")
            print(f"scene {note.stem}: {spec['notes'][note.stem]}", flush=True)
        print(f"drawing {note.stem} …", flush=True)
        draw(f"{spec['notes'][note.stem]} {spec['style']}").save(att / file, "WEBP", quality=84, method=6)
        set_key(note, "cover", f"[[{file}]]")
        set_key(note, "cover-by", CREDIT)
        print(f"ok {note.stem} -> {file}", flush=True)


if __name__ == "__main__":
    main()
