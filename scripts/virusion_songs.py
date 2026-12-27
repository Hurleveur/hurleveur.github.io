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
    # between bosses, in random order
    "invasion": (126, "A minor", "melodic electro house, warm analog bass, four on the floor kick, clean emotional synth lead, wide smooth chords, confident and uplifting, night flight over a city seen from space"),
    "orbite": (128, "D major", "uplifting melodic progressive house, warm supersaw chords, playful catchy synth lead, light claps, weightless breakdown then a euphoric drop, floating above the Earth"),
    "pixels": (118, "F# minor", "cool retro synthwave, driving analog bassline, gated snare, sleek arpeggiator, soaring lead synth, neon arcade at night, stylish and mature"),
    "hardcore": (174, "A minor", "relentless neurofunk drum and bass, fast breakbeat, rolling distorted reese bass, urgent alarm synth stabs, adrenaline, last stand in space"),
    # one per boss: "boss-" and the boss's colour in clearsketch.js
    "boss-rainbow": (150, "E major", "euphoric trance boss battle, shimmering fast arpeggios, driving rolling bass, bright shifting synth colours, triumphant and urgent"),
    "boss-growing": (140, "E minor", "dark melodic dubstep, half-time drums, deep growling bass, eerie space ambience, haunting synth bells, tense build-up and heavy drop, black hole"),
    "boss-divide": (128, "G minor", "bouncy bass house boss battle, elastic squelching acid bass, punchy kick, groovy syncopated stabs, thick and rubbery, confident swagger"),
    "boss-invincible": (100, "D minor", "heroic epic orchestral boss battle, massive brass fanfare, thunderous taiko drums, marching strings, golden armour, unstoppable"),
    "boss-assembling": (110, "C minor", "menacing hybrid boss battle music, pounding industrial drums, low brass, mechanical ostinato strings, cold choir pads, distorted synth bass, giant alien cube approaching"),
    "boss-away": (165, "B minor", "high-speed chase music, breakbeat and funky slap bass, racing staccato strings, quick brass hits, playful cat and mouse pursuit, breathless"),
    "boss-multiply": (135, "C# minor", "driving industrial techno boss battle, metallic percussion, relentless mechanical sequencer that keeps adding layers, swarm of machine insects, growing intensity"),
    "boss-tp": (122, "F minor", "sleek futuristic electro, glitchy stutter edits, clean laboratory synths, rubbery sub bass, sudden panning echoes, clever and suspenseful science fiction puzzle"),
    "boss-cake": (124, "Bb minor", "electro swing boss battle, jazzy muted brass, walking double bass, crisp house beat, mischievous elegant melody, a trap behind a party"),
    "boss-spawning": (132, "G# minor", "tense electro breaks boss battle, pulsing assembly line rhythm, hydraulic percussion, urgent synth bass, starship on red alert, countdown"),
    "boss-luck": (120, "D minor", "energetic celtic rock boss battle, fast fiddle and tin whistle melody, distorted electric guitars, stomping drums, bold and lively"),
    "boss-dragon": (90, "D minor", "epic symphonic metal boss battle, heavy down-tuned guitars, double kick drums, full orchestra, wide choir pads, fire and wings, legendary monster"),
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
