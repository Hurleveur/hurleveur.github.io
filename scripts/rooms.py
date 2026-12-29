#!/usr/bin/env python3
"""Draw the pictures of the palace's rooms and topics, for the notes with no cover (on their
cards and behind their titles), and the gateway each room's own page opens on.

    HAI_IMAGE_DOOR=https://<door>/v1/images/generations scripts/rooms.py [ROOM-N ...]

With nothing named it draws the ones that have no picture yet; a named one
("work-2", "work-gate") is drawn again. They land in quartz/static/rooms/, where doorCards()
in vaultbrain.js looks for them. At least three a set, because on half the pages
two or three doors would show the same one. A new set needs its line in VIEWS there. Same model, hall and style as covers.py.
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
    # topics (a note's `topics:`) that no room's pictures speak of; VIEWS in vaultbrain.js says which set a topic shows
    "technology": [
        "A towering column of dark glass server racks rises through the hall to the oculus, thousands of small cyan "
        "lights blinking inside, thick bundles of glowing cables run out over the marble floor, seen low from among the cables.",
        "A giant robot hand of white enamel plates and brushed steel finger joints lies open on the floor, a sphere of "
        "swirling teal light particles floats above its palm, seen close from the fingertips.",
        "An old beige computer terminal the size of a house stands in the middle of the hall, its curved screen "
        "glows soft green and lights the marble, a tiny blinking cursor on it, seen from low in front.",
        "The whole marble floor is a vast circuit board, its engraved copper traces carry running pulses of turquoise "
        "light toward one glowing chip at the centre, seen from the gallery above.",
        "Hundreds of small glowing phone screens hang in the air like a flock around a single old oak tree growing "
        "from the floor, cold blue light on one side, warm daylight on the other, seen from below.",
    ],
    "philosophy": [
        "A colossal ancient marble head lies on its side on the floor, half sunk in fine white sand, a small olive "
        "tree grows from the crack in its brow, warm late light, seen from low beside the chin.",
        "One small wooden chair stands on the marble floor and casts an enormous soft shadow on the curved wall, and the "
        "shadow has the shape of a great tree full of birds, warm lamplight from the floor, seen wide from behind the chair.",
        "A tall maze of clipped green hedges fills the hall floor, at its centre one white chair stands in a beam "
        "of sun from the oculus, seen from the gallery above.",
        "Two enormous brass scales hang from the dome in perfect balance, one bowl holds a heavy rough boulder, the "
        "other a single white feather, seen from below.",
        "A great hourglass as tall as the columns stands in the hall, a tiny green landscape with trees in its upper "
        "glass falls grain by grain into a desert below, seen close from one side.",
    ],
    "communication": [
        "Two huge brass gramophone horns face each other across the hall, ribbons of coral and gold light flow from "
        "one into the other and braid together in the air, seen from between them.",
        "Hundreds of handwritten letters hang on fine strings at every height under the dome, their paper lit warm "
        "from behind, a few drifting loose, seen from below, the writing too small to read.",
        "Two empty armchairs stand close together facing each other on a round red carpet, one lit lamp between them, "
        "above them a cloud of small paper boats floats through the air, seen from the side.",
    ],
    "psychology": [
        "A huge glass human head in profile stands on the floor, inside it a stormy sea with a small lit sailing "
        "boat, soft violet and teal light, seen from the side.",
        "A ring of tall old mirrors stands on the marble, each one reflects the same empty chair in a different season, "
        "snow, blossom, summer rain, autumn leaves, seen from inside the ring.",
        "An iceberg floats in dark clear water that fills the hall, the water cut open like glass so its vast glowing "
        "blue underside shows far below the small white tip, seen level with the waterline.",
    ],
    "creativity": [
        "Thick swirls of wet paint in every colour pour down from the oculus like a slow waterfall and spread over "
        "the marble in bright rivers, seen from low at the edge of the paint.",
        "A black grand piano stands open in the hall and a wild garden of flowers, vines and butterflies bursts out "
        "from under its lid toward the light, seen close from the keys.",
        "A giant pencil stands upright in the middle of the floor, and the line it has drawn rises off the marble and "
        "turns into real birds, trees and waves around it, seen from the gallery above.",
    ],
}

# the picture at the head of the room's own page: its name is set on the bare wall over the arch
GATE = (
    "Close symmetrical front view of one colossal, very wide round-arched marble gateway standing open. The arch is "
    "enormous: its opening takes up most of the picture, more than half its width and three quarters of its height, "
    "with only a plain smooth band of white marble above it and a thick carved marble pillar at each side. The camera "
    "stands right at the threshold. Through the arch a whole other world opens, vast and detailed, filling the "
    "opening from side to side: {} Its light spills over the polished marble floor in front. "
    # not covers.py's STYLE: its hall would stand behind the arch in place of the world
    "Photorealistic cinematic still, white Carrara marble in soft daylight, the colour comes from the world beyond. "
    "The place is empty of people. No text, no letters, no logos."
)
GATES = {
    "alignment": "a path of red maple trees and scarlet poppies leading straight to a rising crimson sun.",
    "work": "a golden city at sunrise under construction, brass gears as tall as houses, scaffolds, cranes and glowing amber furnaces.",
    "travel": "orange desert dunes with a winding track, far mountains and a huge low sunset sun.",
    "friends": "a lush green forest clearing with a long table, candles and lanterns hung between the trees.",
    "shared": "a bright azure sea and sky, with hundreds of blue paper birds flying out through the arch.",
    "library": "an endless curved library of old books in deep indigo dusk, small reading lamps glowing along it.",
    "meaning": "a violet night sky full of stars and a purple nebula, mirrored in a perfectly still lake.",
}


def main() -> None:
    scenes = {f"{room}-{i}": f"{scene} {STYLE}" for room, all in SCENES.items() for i, scene in enumerate(all, 1)}
    scenes |= {f"{room}-gate": GATE.format(world) for room, world in GATES.items()}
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
        draw(scenes[name]).save(OUT / f"{name}.webp", "WEBP", quality=84, method=6)
        print(f"ok {name}", flush=True)


if __name__ == "__main__":
    main()
