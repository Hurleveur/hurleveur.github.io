#!/usr/bin/env python3
"""Compose Virusion's background music on the Tiiny's ACE-Step model.

    scripts/virusion_songs.py OUT_DIR [--take SEED] [NAME ...]

Writes OUT_DIR/<name>-<seed>.wav for each song below (all, or the ones named).
The seed makes a take repeatable. The model must already be loaded on the box;
address and key come from the owner's PRONIS config and go to the box alone.
The game's own copies are the chosen takes, as mp3 (quartz/static/virusion/song/):

    ffmpeg -i x.wav -af areverse,silenceremove=start_periods=1:start_threshold=-50dB,afade=d=3,areverse,loudnorm=I=-16:TP=-1.5 -ar 44100 -b:a 128k x.mp3

Reversed, the silence the model leaves at the end is trimmed and the fade-in becomes a fade-out.
"""

import argparse, json, time, urllib.error, urllib.request
from pathlib import Path

MODEL = "ACE-Step/AceStep-XL-Turbo"
SECONDS = 90
CONFIG = Path.home() / ".config/pronis"
# name: (beats per minute, key, style)
SONGS = {
    "invasion": (128, "F minor", "energetic electro house, driving four on the floor kick, bright plucked synth arpeggio, soaring saw lead melody, side-chained pads, space arcade game"),
    "orbite": (128, "D major", "uplifting melodic progressive house, warm supersaw chords, playful catchy synth lead, light claps, weightless breakdown then a euphoric drop, floating above the Earth"),
    "pixels": (140, "C major", "cheerful fast chiptune, 8-bit square wave melody, bouncy triangle bass, noise channel drums, retro arcade shooter, humorous and catchy"),
    "trou-noir": (140, "E minor", "dark melodic dubstep, half-time drums, deep growling bass, eerie space ambience, haunting synth bells, tense build-up and heavy drop, black hole"),
    "hardcore": (174, "A minor", "relentless neurofunk drum and bass, fast breakbeat, rolling distorted reese bass, urgent alarm synth stabs, adrenaline, last stand in space"),
    "assimilation": (110, "C minor", "menacing hybrid boss battle music, pounding industrial drums, low brass, mechanical ostinato strings, cold choir pads, distorted synth bass, giant alien cube approaching"),
}


def compose(name: str, seed: int) -> bytes:
    bpm, key, style = SONGS[name]
    config = {
        "caption": f"{style}, instrumental, no vocals, {bpm} bpm, polished mix",
        "lyrics": "[instrumental]",
        "seconds_total": SECONDS,
        "seed": seed,
        "ace_step": {"bpm": bpm, "key_scale": key, "time_signature": "4"},
    }
    box = json.loads((CONFIG / "boxes.json").read_text())["boxes"]["tiiny"]
    req = urllib.request.Request(
        box["url"] + "/v1/music/generate/wav",
        data=json.dumps({"model": MODEL, "config": config}).encode(),
        headers={
            "Content-Type": "application/json",
            "Authorization": "Bearer " + (CONFIG / "credentials/box-tiiny").read_text().strip(),
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=900) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{name}: the box answered {e.code}: {e.read().decode(errors='replace')[:500]}")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("out", type=Path)
    p.add_argument("names", nargs="*", metavar="NAME", help=", ".join(SONGS))
    p.add_argument("--take", type=int, default=1, metavar="SEED")
    a = p.parse_args()
    if unknown := set(a.names) - set(SONGS):
        p.error(f"no such song: {', '.join(sorted(unknown))}")
    a.out.mkdir(parents=True, exist_ok=True)
    for name in a.names or SONGS:
        start = time.time()
        wav = compose(name, a.take)
        (a.out / f"{name}-{a.take}.wav").write_bytes(wav)
        print(f"{name}-{a.take}.wav {len(wav) / 1e6:.1f} MB in {time.time() - start:.0f} s", flush=True)


if __name__ == "__main__":
    main()
