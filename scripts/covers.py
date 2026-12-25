#!/usr/bin/env python3
"""Draw a cover picture for each note of a vault folder on the local image model.

    HAI_IMAGE_DOOR=https://<door>/v1/images/generations \
    scripts/covers.py ~/Documents/private/Shared/TV [--redo NOTE ...]

The folder's `Attachments/covers.json` holds the prompts: {"style": "...",
"notes": {"Note name": "scene"}}. The prompts live in the vault, not in this
public repo, because private notes are named in them. For each note without a
cover file the script asks the Tiiny (through the HAI door) for a picture,
saves `Attachments/cover-<note>.webp`, sets the note's `cover:` frontmatter
to that file and `cover-by:` to the credit line. The site renders `cover:` (quartz/plugins/transformers/cover.ts).
"""

import argparse, base64, json, os, re, sys, urllib.request
from io import BytesIO
from pathlib import Path

from PIL import Image

SIZE = "1024x576"
# shown under the picture on hover (cover.ts), so a reader knows it is not a still from the film
CREDIT = "Drawn by a local AI (Z-Image-Turbo), run on my own machine"


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def draw(prompt: str) -> Image.Image:
    # the door's address names the owner's tailnet, so it stays out of this public repo
    door = os.environ.get("HAI_IMAGE_DOOR")
    if not door:
        raise SystemExit("set HAI_IMAGE_DOOR to the door's /v1/images/generations URL")
    req = urllib.request.Request(
        door,
        data=json.dumps({"prompt": prompt, "size": SIZE, "n": 1}).encode(),
        headers={"Content-Type": "application/json"},
    )
    d = json.load(urllib.request.urlopen(req, timeout=900))["data"][0]
    raw = base64.b64decode(d["b64_json"]) if "b64_json" in d else urllib.request.urlopen(d["url"]).read()
    return Image.open(BytesIO(raw)).convert("RGB")


def set_key(note: Path, key: str, value: str) -> None:
    """Write `key:` in the note's frontmatter, touching no other line."""
    text = note.read_text()
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not m:
        raise SystemExit(f"{note.name}: no frontmatter")
    lines = m.group(1).split("\n")
    line = f'{key}: "{value}"'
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
    note.write_text("---\n" + "\n".join(lines) + "\n---\n" + text[m.end():])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", type=Path)
    ap.add_argument("--redo", nargs="*", default=[], help="notes to draw again")
    args = ap.parse_args()
    spec = json.loads((args.folder / "Attachments" / "covers.json").read_text())
    for name, scene in spec["notes"].items():
        note = args.folder / f"{name}.md"
        if not note.exists():
            print(f"skip {name}: no such note", file=sys.stderr)
            continue
        file = f"cover-{slug(name)}.webp"
        out = args.folder / "Attachments" / file
        if not out.exists() or name in args.redo:
            print(f"drawing {name} …", flush=True)
            draw(f"{scene} {spec['style']}").save(out, "WEBP", quality=84, method=6)
        set_key(note, "cover", f"[[{file}]]")
        set_key(note, "cover-by", CREDIT)
        print(f"ok {name} -> {file}", flush=True)


if __name__ == "__main__":
    main()
