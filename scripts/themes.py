#!/usr/bin/env python3
"""Label every published note by what it is about, from one shared list, so the site can connect them.

    HAI_IMAGE_DOOR=https://<door>/v1/images/generations \
    scripts/themes.py [--limit N] [--dry] [--only NOTE ...] [--relabel NOTE ...]

Two frontmatter keys, each filled only while it is empty: `topics:` (the broad field, Psychology) and
`themes:` (the specific idea). "Walk on" at the foot of a page leads to the notes that share a theme
(local-plugins/content-index/src/kin.ts). Read: notes with `publish: true` and not `unlisted`, minus
folder notes and notes with too little text; so no theme ever comes from a private note.

The list is the vault's `Themes.md`: a `## Topic` heading, then its themes as
`- name — what it means (also: other wordings)`. The box's already loaded chat model picks from it, and may
propose a theme when none fits; a second question checks that the list does not already hold it in other
words. The list is the owner's to edit, and each run carries his edits into the notes:

    a name moved into another theme's `(also: ...)`   the notes get that other theme
    a line moved under `## Dropped`                   it leaves the notes and is never used again

A themed note is not read again; empty its `themes:` (or --relabel it) after rewriting it.
"""

import argparse, datetime, fcntl, json, re, sys, tarfile, unicodedata
from pathlib import Path

from covers import door, ledger, loaded_chat_model, post, set_key, split_note, write_atomic
from props import empty, render

LIST = "Themes.md"
DROPPED = "Dropped"
MIN_WORDS = 25
LINE = re.compile(r"^- (?P<name>[^—(]+?)(?:\s+—\s+(?P<gloss>.*?))?(?:\s*\(also: (?P<also>[^)]*)\))?\s*$")


def norm(name: str) -> str:
    plain = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode().lower()
    return " ".join(re.findall(r"[a-z0-9]+", plain))


class Themes:
    """The list note: `topics` {topic: [(theme, gloss)]}, `names` {any wording, normalised: theme or None when dropped}."""

    def __init__(self, text: str):
        self.text, self.topics, self.names = text, {}, {}
        topic = None
        for line in text.splitlines():
            if line.startswith("## "):
                topic = line[3:].strip()
                if topic != DROPPED:
                    self.topics.setdefault(topic, [])
            elif topic and line.startswith("- "):
                m = LINE.match(line)
                if not m:
                    raise SystemExit(f"{LIST}: cannot read the line {line!r}")
                name = m["name"].strip()
                for wording in [name, *(m["also"] or "").split(",")]:
                    if not norm(wording):
                        continue
                    kept = None if topic == DROPPED else name
                    if self.names.setdefault(norm(wording), kept) != kept:
                        raise SystemExit(f"{LIST}: {wording.strip()!r} is listed twice")
                if topic != DROPPED:
                    self.topics[topic].append((name, m["gloss"] or ""))

    def add(self, topic: str, name: str, gloss: str) -> None:
        """Put a new theme at the end of its topic, touching no other line."""
        lines = self.text.splitlines()
        at = lines.index(f"## {topic}") + 1
        end = next((i for i in range(at, len(lines)) if lines[i].startswith("## ")), len(lines))
        while end > at and not lines[end - 1].strip():
            end -= 1
        lines.insert(end, f"- {name} — {gloss}" if gloss else f"- {name}")
        self.__init__("\n".join(lines) + "\n")

    def topic(self, name: str) -> str:
        return next(t for t, rows in self.topics.items() if any(n == name for n, _ in rows))

    def carried(self, values: list) -> list:
        """A note's themes after the owner's edits to the list; one the list does not know is his own, and stays."""
        out = [self.names.get(norm(v), v) for v in values]
        return list(dict.fromkeys(v for v in out if v))

    def shown(self) -> str:
        return "\n".join(f"{t}\n" + "\n".join(f"- {n}" + (f": {g}" if g else "") for n, g in rows)
                         for t, rows in self.topics.items())


def as_list(v) -> list:
    return [] if empty(v) else v if isinstance(v, list) else [v]


def published(vault: Path) -> list[Path]:
    out = []
    for p in sorted(vault.rglob("*.md")):
        r = p.relative_to(vault)
        if len(r.parts) == 1 or r.parts[0] == "Templates" or any(x.startswith(".") for x in r.parts):
            continue
        if p.stem != p.parent.name and "template" not in p.stem.lower() and ".sync-conflict-" not in p.stem and is_public(split_note(p.read_text(errors="replace"))[0]):
            out.append(p)
    return out


def is_public(fm: dict) -> bool:
    return fm.get("publish") is True and fm.get("unlisted") is not True


def ask(model: str, prompt: str) -> str:
    reply = post(door().split("/v1/")[0] + "/v1/chat/completions",
                 {"model": model, "messages": [{"role": "user", "content": prompt}], "max_tokens": 600, "temperature": 0,
                  "chat_template_kwargs": {"enable_thinking": False}}, 300)["choices"][0]["message"]["content"]
    return re.sub(r"<think>.*?</think>", "", reply, flags=re.S).strip()


def field(reply: str, name: str) -> str:
    m = re.search(rf"^\W*{name}\W*:\s*(.*)$", reply, re.M | re.I)
    value = m[1].strip().strip("*`\"'").strip() if m else ""
    return "" if norm(value) in ("", "none", "n a") else value


def label(model: str, title: str, fm: dict, body: str, themes: Themes) -> tuple[list[str], tuple | None]:
    """(themes, proposed theme or None). Lines, not JSON: the model broke JSON in 1 reply of 8."""
    reply = ask(model, (
        "You file a note under a shared list of themes, so that notes on the same idea find each other.\n\n"
        f"THE LIST, topics with their themes:\n{themes.shown()}\n\n"
        f"THE NOTE\nTitle: {title}\nAuthor: {fm.get('author') or ''}\nDescription: {fm.get('description') or ''}\n"
        f"Text:\n{body[:7000]}\n(end of the note)\n\n"
        "Pick the 1 to 4 themes that are what the note is really about, the closest first. A theme the note only "
        "mentions, or that you have to argue for, is left out; one right theme beats three loose ones. Copy names "
        "exactly from its \"- \" lines, never a topic.\n"
        "Only when the note's central idea is nowhere in the list, propose one new theme: a lowercase English phrase of "
        "2 to 5 words that notes in other fields could share, never a title, person, place or tool.\n\n"
        "Reply in exactly these lines:\nTHEMES: a; b; c (or none)\nNEW: the phrase (or none)\n"
        "NEW TOPIC: the topic it belongs under\nNEW MEANS: what it covers, under 12 words"))
    headings = {norm(t): t for t in themes.topics}
    # the model sometimes copies a theme's meaning along, after a colon
    said = [norm(t.split(":")[0]) for t in field(reply, "THEMES").split(";")]
    picked = list(dict.fromkeys(themes.names[t] for t in said if themes.names.get(t)))[:4]
    new, under = re.sub(r"[^\w' -]", "", field(reply, "NEW")).strip().lower(), headings.get(norm(field(reply, "NEW TOPIC")))
    gloss = re.sub(r"[()\[\]—\n]", "", field(reply, "NEW MEANS")).strip(" .")[:90]
    proposed = (under, new, gloss) if under and 2 <= len(new.split()) <= 5 and len(new) <= 48 else None
    if not picked and not proposed and (field(reply, "THEMES") or "THEMES:" not in reply):
        raise ValueError(f"unusable reply {reply[:80]!r}")
    return picked, proposed


def settle(model: str, proposed: tuple, themes: Themes) -> tuple[str | None, bool]:
    """(the theme to use, whether it is new): a proposal the list already holds in other words becomes that theme."""
    topic, name, gloss = proposed
    if norm(name) in themes.names:
        return themes.names[norm(name)], False  # None when the owner dropped it
    reply = ask(model, (
        f"A list of themes:\n{themes.shown()}\n\nSomeone wants to add: {name}: {gloss}\n\n"
        "If a theme in the list already covers that idea, even in other words or a little more broadly, reply with that "
        "theme's exact name. Otherwise reply NEW. Only the name or NEW."))
    same = themes.names.get(norm(reply.split(":")[0]))
    return (same, False) if same else (name, True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--vault", type=Path, default=Path("~/Documents/private").expanduser())
    ap.add_argument("--limit", type=int, default=60, help="most notes one run reads")
    ap.add_argument("--only", nargs="*", default=[], help="label these notes and no other")
    ap.add_argument("--relabel", nargs="*", default=[], help="label these notes again, replacing their themes")
    ap.add_argument("--dry", action="store_true", help="ask the model and print, writing nothing")
    args = ap.parse_args()
    lock = open(Path("~/.cache/loci-themes.lock").expanduser(), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit("another themes run is going; this one stops")

    path = args.vault / LIST
    before = path.read_text()
    themes = Themes(before)
    if not themes.topics:
        raise SystemExit(f"{LIST}: no '## Topic' heading to file themes under")
    notes = published(args.vault)
    if unknown := {*args.only, *args.relabel} - {n.stem for n in notes}:
        raise SystemExit(f"no published note named {', '.join(sorted(unknown))}")

    changes: list[tuple[Path, dict, dict]] = []  # note, the values it had, the values it gets
    todo = []
    for note in notes:
        fm, body = split_note(note.read_text(errors="replace"))
        had = as_list(fm.get("themes"))
        kept = themes.carried(had)
        if note.stem in args.relabel or (not kept and (not args.only or note.stem in args.only)):
            if len(body.split()) >= MIN_WORDS or fm.get("description"):
                todo.append((note, {**fm, "themes": kept if kept != had else fm.get("themes")}, body))
        if kept != had:
            changes.append((note, {"themes": fm.get("themes")}, {"themes": kept}))

    model = loaded_chat_model() if todo else None
    if todo and not model:
        print(f"no chat model is loaded on the box; {len(todo)} notes wait", file=sys.stderr)
        todo = []
    added, failed = [], 0
    for note, fm, body in todo[: args.limit]:
        try:
            picked, proposed = label(str(model), str(fm.get("title") or note.stem), fm, body, themes)
            coined = ""
            if proposed:
                name, new = settle(str(model), proposed, themes)
                if name and new:
                    themes.add(proposed[0], name, proposed[2])
                    added.append(name)
                    coined = f" | new: {name}"
                if name:
                    picked = list(dict.fromkeys([*picked, name]))[:4]
        except (OSError, ValueError, KeyError, IndexError) as e:
            print(f"skip {note.stem}: {e}", file=sys.stderr)
            failed += 1
            continue
        old = {"themes": fm.get("themes"), "topics": fm.get("topics")}
        # the broad level needs no question of its own: it is where the list files the themes
        topics = list(dict.fromkeys(themes.topic(n) for n in picked))[:2]
        fill = {"themes": picked} if picked else {}
        if topics and empty(old["topics"]):
            fill["topics"] = topics
        print(f"{note.relative_to(args.vault)}: {'; '.join(picked)} | {', '.join(topics)}" + coined, flush=True)
        if fill:
            changes.append((note, old, fill))
    if failed and failed == len(todo[: args.limit]):
        raise SystemExit("every note failed")
    if not changes or args.dry:
        print("nothing to label" if not changes else f"dry run: {len(changes)} notes would change, {len(added)} new themes")
        return

    if added and path.read_text() != before:
        raise SystemExit(f"{LIST} was edited during the run; nothing written, the next run starts from the new list")
    lines = "\n".join(f"  * [[{n.relative_to(args.vault).with_suffix('')}|{n.stem}]]: "
                      + "; ".join(f"`{k}` {json.dumps(v, ensure_ascii=False)}"
                                  + (f" (was {json.dumps(old[k], ensure_ascii=False)})" if not empty(old[k]) else "") for k, v in f.items())
                      for n, old, f in changes)
    # the vault's rule: what a script is about to change is packed first ("x" never replaces an older pack)
    pack = args.vault / "Agent Log" / f"{datetime.datetime.now():%Y-%m-%d %H%M%S-%f} themes.tar.gz"
    with tarfile.open(pack, "x:gz") as tar:
        for file in dict.fromkeys([path, *(n for n, _, _ in changes)]):
            tar.add(file, file.relative_to(args.vault))
    ledger(args.vault, (
        f"## {datetime.date.today()} — Notes labelled by the themes job\n\n"
        f"* **Update (bulk, {len(changes)} notes)**: `themes:` and empty `topics:` filled from [[Themes]] by "
        f"`loci/scripts/themes.py`; no other line changes. New in the list: {', '.join(added) or 'nothing'}. The notes as they were: `{pack.name}`.\n{lines}\n\n"
    ))
    if added:
        write_atomic(path, themes.text)
    for note, old, fill in changes:
        for key, value in fill.items():
            # re-read on every write: the owner may have typed a value, or unpublished the note, since
            now = split_note(note.read_text(errors="replace"))[0]
            if is_public(now) and now.get(key) == old[key]:
                set_key(note, key, render(value) if value else "[]", raw=True)
    print(f"{len(changes)} notes labelled, {len(added)} new themes")


if __name__ == "__main__":
    main()
