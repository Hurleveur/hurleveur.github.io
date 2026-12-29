#!/usr/bin/env python3
"""Draw the pictures of the palace's rooms, for the cards of notes with no cover.

    HAI_IMAGE_DOOR=https://<door>/v1/images/generations scripts/rooms.py [ROOM-N ...]

With nothing named it draws the ones that have no picture yet; a named one
("work-2") is drawn again. They land in quartz/static/rooms/, where doorCards()
in vaultbrain.js looks for them. Three a room, because on half the pages two or
three doors lead to the same room. A new room needs its scenes here and its
place in the CARVED table there. Same model, hall and style as covers.py.
"""

import fcntl, sys
from pathlib import Path

from covers import STYLE, draw

OUT = Path(__file__).resolve().parent.parent / "quartz/static/rooms"
# each in the room's own colour (COLORS in vaultbrain.js), about what its folder note says it is for
SCENES = {
    "alignment": [
        "A long spiral of floating marble steps climbs toward the open oculus, scarlet poppies and red climbing roses "
        "grow thick along every step, petals drift down through warm sunlight, seen from low on the first step.",
        "A huge brass pendulum hangs from the oculus and swings over a wide bed of fine red sand, its point has "
        "drawn a perfect rosette in the sand, warm crimson light, seen from the gallery above.",
        "A row of young red maple saplings in clay pots stands in a curve across the floor, each one taller than "
        "the last, the final one a full scarlet tree reaching into the dome, seen low from beside the smallest pot.",
    ],
    "work": [
        "A long workbench under the dome holds a half-built golden machine of brass gears, arches and glowing amber "
        "glass, tools laid neatly around it, bright sparks hanging in the air, warm golden yellow light, seen close from the bench's end.",
        "A great round brass vault door stands open in the middle of the floor, its bolts and gears exposed, and "
        "golden light pours out through the opening across the marble, seen close from the side.",
        "A slender bridge of golden timber and rope is being built across the hall from one gallery to the other, "
        "the last planks still missing, scaffolding and lanterns, warm amber light, seen from below.",
    ],
    "travel": [
        "Orange desert dunes pour in between the marble columns and cover the floor, a line of footprints crosses them "
        "toward a tall open doorway where a huge low orange sun burns through dust, a worn backpack rests in the near sand.",
        "A small wooden boat with a patched orange sail floats on shallow water that fills the hall, paper lanterns "
        "drift around it, sunset light glows between the columns, seen from the waterline.",
        "A winding mountain road with prayer flags climbs a terraced green hillside that has grown inside the hall, "
        "an old loaded motorbike is parked at the bend, orange dawn light and mist under the dome.",
    ],
    "friends": [
        "A great leafy green tree grows through the middle of the floor, and under it stands a round wooden table with "
        "mismatched empty chairs pulled close, candles, bread and half-full glasses, dappled emerald green light, seen from one of the chairs.",
        "A campfire burns on the marble floor inside a ring of logs, blankets and two guitars, thick green ferns and "
        "moss grow all around it, sparks rise toward the oculus, seen low across the fire.",
        "Dozens of green glass lanterns hang at different heights under the dome, joined to each other by fine "
        "glowing threads, their soft emerald light falls on cushions scattered over the floor, seen from below.",
    ],
    "shared": [
        "Hundreds of folded blue paper birds rise in a wide swirl from an open wooden chest on the floor up through the "
        "oculus into the sky, vivid azure blue light on the marble, seen from low beside the chest.",
        "A wide marble fountain fills the middle of the hall, bright blue water spills from bowl to bowl and runs out "
        "in small channels between the columns, clay cups stand along its rim, seen close from the rim.",
        "A long market table curves across the hall, laid with curious gifts, a brass telescope, a film reel, seashells, "
        "small boxes tied with blue ribbon, blue silk awnings hang above it, seen close along the table.",
    ],
    "library": [
        "The curved walls are bookshelves from floor to dome, thousands of worn cloth books, a tall rolling ladder, a "
        "reading chair with a lit lamp, deep indigo blue shadows, seen from the gallery above.",
        "One enormous open book lies across the floor, its pages rise like waves and an indigo night sea with a tiny "
        "lit ship moves over them, seen from the edge of the page.",
        "A staircase built of stacked old books climbs in a curve to a round window full of indigo dusk, a lit candle "
        "on every few steps, seen from its foot.",
    ],
    "meaning": [
        "The whole floor is a perfectly still dark pool, one drop has just fallen and wide violet rings of light spread "
        "from it, the dome above is a deep purple night sky full of stars mirrored in the water, seen from the water's edge.",
        "A giant violet lotus flower opens in the middle of the floor, light shining from its heart, its petals as tall "
        "as the columns, fine golden pollen floats up to the oculus, seen low and close.",
        "A freestanding old wooden door stands ajar alone in the middle of the hall, through the gap shines a purple "
        "nebula and stars, violet light falls in a long line across the marble, seen at an angle from the floor.",
    ],
}


def main() -> None:
    scenes = {f"{room}-{i}": scene for room, all in SCENES.items() for i, scene in enumerate(all, 1)}
    named = sys.argv[1:]
    if unknown := set(named) - set(scenes):
        raise SystemExit(f"no scene for: {', '.join(sorted(unknown))}")
    # covers.py's lock: the box draws one picture at a time
    lock = open(Path("~/.cache/loci-covers.lock").expanduser(), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit("a covers run is drawing; try again when it is done")
    for name in named or [n for n in scenes if not (OUT / f"{n}.webp").exists()]:
        draw(f"{scenes[name]} {STYLE}").save(OUT / f"{name}.webp", "WEBP", quality=84, method=6)
        print(f"ok {name}", flush=True)


if __name__ == "__main__":
    main()
