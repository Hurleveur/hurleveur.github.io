#!/usr/bin/env python3
"""Open the bays between the rotunda's columns onto the rooms: a stone-toned impression of each
room painted into the hall itself, and the same view in full colour for when the room is lit.

    scripts/bays.py                      repaint the hall from the scenes in scripts/bays/
    HAI_IMAGE_DOOR=… scripts/bays.py ROOM …   draw those rooms' scenes again first

Writes quartz/static/rotunda.webp and rotunda-night.webp (from the .png masters, which stay bare)
and quartz/static/bays/<room>.webp, and prints the BAYS table for vaultbrain.js.
"""

import fcntl, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
STATIC = HERE.parent / "quartz/static"
K = 2  # the views are painted at twice the hall's pixels, for screens wider than it is

VIEW = (
    "Tall narrow vertical view of a vast landscape, seen straight on at eye level. {} The horizon lies in the lower "
    "third, and one bold simple shape stands out in the middle, readable from far away. Deep glowing colour, soft haze, "
    "strong light. Photorealistic cinematic still. No arch, no frame, no wall, no border. The place is empty of people. "
    "No text, no letters, no logos."
)
SCENES = {
    "alignment": "A straight path between tall scarlet maple trees leads to a huge crimson sun standing on the horizon "
    "under a deep red sky, everything in shades of red.",
    "work": "A soaring golden tower under construction rises into an amber sunrise sky, wrapped in scaffolding and "
    "cranes, a giant brass gear wheel at its foot, everything in shades of gold.",
    "travel": "A winding track runs over orange desert dunes to one tall lone mountain, a big low sun beside it, a wide "
    "glowing orange sky, everything in shades of orange.",
    "friends": "Very tall green forest trees rise on both sides, warm lanterns hang on long strings between them at many "
    "heights over a small table in a mossy clearing, everything in shades of green.",
    "shared": "A calm azure sea under a very high bright blue sky, a rising column of large blue paper birds climbs from "
    "the water to the clouds, everything in shades of blue.",
    "library": "A towering wall of old bookshelves rises out of sight on both sides of a long aisle in deep indigo dusk, "
    "rows of small warm lamps climb with a tall ladder, everything in shades of indigo.",
    "meaning": "The bright milky way stands upright in a violet night sky, over a perfectly still lake that mirrors it, "
    "one small lone tree on the shore, everything in shades of purple.",
    # the three openings behind the brain lead to pages, not rooms
    "pollinate": "One giant round purple allium flower fills the middle of the picture from side to side, on a tall green "
    "stem above a meadow of violet flowers, and one big fluffy golden bumblebee sits on top of it, lilac morning sky.",
    "chakras": "A perfectly still dark lake at deep blue dusk with low silver mist, a narrow stone path runs straight "
    "across the water into the mist, dark empty sky with a few faint stars.",
    "compendium": "One huge glowing antique parchment globe, engraved with fine golden star charts, fills the middle of "
    "the picture from side to side, floating in a dark teal evening sky above scattered old book pages.",
}

# the back wall seen between two columns, traced by hand on rotunda.png: from the cornice's left end
# clockwise, down the right column, along the floor, up the left column. Meaning has the last two bays.
# fmt: off
BAYS = {
    "alignment": [[(171.5,327),(222.5,346),(216,400),(210.5,450),(202,500),(193.5,550),(189.5,592),(184,595),(184,601),(138.5,601),(140.5,575),(145.5,550),(149,500),(157,450),(164,400)]],
    "work": [[(261,357),(320.5,374),(316,400),(309.5,450),(303,500),(299.5,550),(297,587),(293.5,592),(291,600),(239,600),(236,591),(236.5,588),(241.5,550),(246,500),(250.5,450),(256,400)]],
    "travel": [[(349,382),(412.5,391),(411.5,400),(406,450),(401,500),(398,550),(395.5,584),(392,590),(390.5,598),(337.5,599),(335,592),(333,588),(336.5,550),(340,500),(344,450),(347.5,400)]],
    "friends": [[(436,387),(499,396),(496,450),(492.5,500),(490.5,550),(487.5,582),(484,587),(484,597),(434,597),(428,594),(425,585),(426,550),(429,500),(431.5,450),(435.5,400)]],
    "shared": [[(884,419),(887,412),(889.5,404),(890.5,396),(942.5,387),(944,400),(946,450),(949,500),(951,550),(953,582),(950.5,586),(950.5,596),(894.5,597),(894,586),(890.5,582),(889,550),(886,500),(884,450)]],
    "library": [[(966,388),(1031,375),(1032.5,400),(1036,450),(1040,500),(1043,550),(1045,586),(1042.5,590),(1041,599),(987,597),(985,587),(982,582),(980,550),(977,500),(973,450),(968,400)]],
    "meaning": [
        [(1059.5,373),(1121.5,355),(1124.5,400),(1129,450),(1134,500),(1139,550),(1143,590),(1140,596),(1138,602),(1087,600),(1084,592),(1080.5,586),(1078,550),(1074,500),(1069,450),(1064,400)],
        [(1157,346),(1209,329),(1216,400),(1221,450),(1226,500),(1234,550),(1240,599),(1237,603),(1198,603),(1194,597),(1191,590),(1184.5,550),(1175.5,500),(1170,450),(1164,400)],
    ],
    # under the brain: their tops follow its painted edge, and the arch's the stem that hangs into it
    "pollinate": [[(517,400),(526,403),(540,404),(566,403),(565.5,450),(565,500),(564.5,550),(564,584),(562,587),(562,594),(518,594),(518,587),(514.5,583),(515,550),(516,500),(517,450)]],
    "chakras": [[(656,480),(658,471),(663,464),(670,459),(679,455),(687,453.5),(693,461),(702,470),(709,479),(715,488),(721,500),(721,550),(721,590.5),(655.5,590.5),(656,550)]],
    "compendium": [[(812,484),(823,477),(833,466),(841,452),(845,442),(863,440),(864,470),(865,500),(866,550),(867,583),(863,586),(863,594),(815,594),(815,587),(813,583),(812.5,550),(812,500)]],
}
# the wall those openings are cut in, where the brain hides its top corners; it hides one of shared's too
WALLS = {
    "shared": [(884,397),(942.5,387),(953.7,601),(890.7,601)],
    "pollinate": [(517,392),(567,392),(564,596),(514,596)],
    "chakras": [(656,450),(721,450),(721,591),(656,591)],
    "compendium": [(812,392),(862,392),(867,596),(812,596)],
}
# fmt: on
WIDE, TALL = 336, 768  # each room is painted in a strip of the hall this wide, centred on its bays
# four coffers of the dome, the top, right, bottom and left corners of the panel sunk in each: a rosette in each
COFFERS = {
    "pauseai": [(340,187),(371,213),(349,253),(309,222)],
    "virusion": [(1045,180),(1081,214),(1036,247),(1017,205)],
    "clippy": [(291,142),(323,173),(294,212),(260,177)],
    "seneca": [(1093,132),(1129,167),(1098,205),(1067,161)],
}
# the light from the oculus: the round opening and the shaft under it, down to the brain's crown
LIGHT = [(585,72),(598,36),(636,10),(689,2),(742,10),(780,36),(794,72),(806,130),(824,198),(556,198),(572,130)]  # fmt: skip
VISITOR = [(687,630),(692,634),(692,641),(699,647),(700,672),(697,676),(695,706),(680,706),(679,676),(675,672),(676,647),(682,641),(682,634)]  # fmt: skip
W, H = WIDE * K, TALL * K


def draw_scenes(rooms: list[str]) -> None:
    from covers import draw

    # covers.py's lock: the box draws one picture at a time
    lock = open(Path("~/.cache/loci-covers.lock").expanduser(), "w")
    fcntl.flock(lock, fcntl.LOCK_EX)
    for room in rooms:
        draw(VIEW.format(SCENES[room]), "512x1280").save(HERE / f"bays/{room}.webp", "WEBP", quality=90, method=6)
        print(f"ok {room}", flush=True)


def outline(poly) -> np.ndarray:
    big = Image.new("L", (W * 2, H * 2))
    ImageDraw.Draw(big).polygon([(x * K * 2, y * K * 2) for x, y in poly], fill=255)
    return np.asarray(big.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8)), float) / 255


def corners(poly) -> list:
    """The leaning rectangle the wall is: its cornice ends, and its floor ends along the columns' lean."""
    left, right = sorted(p for p in poly if p[1] == 550)
    down = lambda a, b: (b[0] + (b[0] - a[0]) * (601 - b[1]) / (b[1] - a[1]), 601)
    return [poly[0], poly[1], down(poly[1], right), down(poly[0], left)]


def warp(scene: Image.Image, quad) -> np.ndarray:
    # a little over the edges, so no column shows a gap beside it
    src = [(0, 0), (scene.width, 0), (scene.width, scene.height), (0, scene.height)]
    grow = [(-4, -1), (4, -1), (4, 3), (-4, 3)]
    rows, out = [], []
    for (u, v), (x, y), (gx, gy) in zip(src, quad, grow):
        x, y = (x + gx) * K, (y + gy) * K
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        out += [u, v]
    c = np.linalg.solve(np.array(rows, float), np.array(out, float))
    return np.asarray(scene.transform((W, H), Image.PERSPECTIVE, tuple(c), Image.BICUBIC), float) / 255


def blur(a: np.ndarray, r: float) -> np.ndarray:
    """Gaussian blur of a 0..1 plane or picture."""
    if a.ndim == 3:
        return np.dstack([blur(a[..., i], r) for i in range(a.shape[2])])
    small = Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).resize((W // 4, H // 4), Image.BOX)
    return np.asarray(small.filter(ImageFilter.GaussianBlur(r / 4)).resize((W, H), Image.BILINEAR), float) / 255


def chakras(scene: Image.Image) -> Image.Image:
    """Seven lights one above the other, root to crown, in the rooms' own colours (COLORS in vaultbrain.js)."""
    w, h = scene.size
    yy, xx = np.mgrid[0:h, 0:w]
    a = np.asarray(scene, float) / 255 * 0.75
    pigments = ["#e0563c", "#e88a35", "#ecc04c", "#7fbf70", "#4f95dc", "#6a6fdc", "#b07ae0"]
    for i, c in enumerate(pigments):
        rgb = np.array([int(c[j : j + 2], 16) for j in (1, 3, 5)]) / 255
        d = np.hypot(xx - w * 0.5, yy - h * (0.92 - 0.125 * i))
        r = h * 0.034
        a += rgb * (np.exp(-((d / (r * 2.6)) ** 2)) * 0.55)[..., None]
        disc = np.clip((r - d) / 3 + 0.5, 0, 1)[..., None]
        core = rgb + (1 - rgb) * np.exp(-((d / (r * 0.6)) ** 2))[..., None] * 0.75
        a = a * (1 - disc) + core * disc
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8"))


def fitted(scene: Image.Image, quad) -> Image.Image:
    """The middle of the scene, in the proportions of the wall it goes on."""
    ratio = (quad[1][0] - quad[0][0]) / (quad[3][1] - quad[0][1]) * 1.15  # a little squeezed, to keep the whole globe
    w, h = scene.size
    cw, ch = min(w, h * ratio), min(h, w / ratio)
    return scene.crop((int((w - cw) / 2), int((h - ch) / 2), int((w + cw) / 2), int((h + ch) / 2)))


HALO = {"pauseai": (0.95, 0.42, 0.24), "virusion": (0.98, 0.82, 0.45), "clippy": (0.62, 0.8, 0.98), "seneca": (0.98, 0.82, 0.45)}


def badge(name: str) -> Image.Image:
    """The rosette, upright on a clear square 400 wide."""
    im = Image.new("RGBA", (400, 400))
    if name == "pauseai":
        d = ImageDraw.Draw(im)
        d.ellipse((72, 72, 328, 328), fill="#d93d1a")
        for x in (151, 213):
            d.rounded_rectangle((x, 142, x + 36, 258), 8, fill="#ffffff")
    elif name == "clippy":
        # the paperclip of the home page (content/index.md), its 64x104 drawing at 3x
        at = lambda x, y: (104 + x * 3, 44 + y * 3)
        arc = lambda cx, cy, r, a, b: [
            (cx + r * np.cos(t), cy + r * np.sin(t)) for t in np.radians(np.linspace(a, b, 40))
        ]
        wire = [(18, 44), *arc(31, 74, 13, 180, 0), *arc(36, 34, 8, 0, -180), *arc(32.5, 68, 4.5, 180, 0), (37, 48)]
        d = ImageDraw.Draw(im)
        for colour, width in (("#5d7288", 27), ("#c3d2e2", 19)):
            for a, b in zip(wire, wire[1:]):
                d.line([at(*a), at(*b)], fill=colour, width=width)
            for x, y in map(lambda p: at(*p), wire):
                d.ellipse((x - width / 2, y - width / 2, x + width / 2, y + width / 2), fill=colour)
        for x, turn in ((22, 1), (42, -1)):
            (cx, cy), brow = at(x, 26), [at(x - 7, 13 - turn), at(x, 9), at(x + 7, 13 + turn)]
            d.ellipse((cx - 32, cy - 32, cx + 32, cy + 32), fill="#ffffff", outline="#3c4c5c", width=7)
            d.ellipse((cx - 6, cy - 6, cx + 18, cy + 18), fill="#1d2730")
            d.line(brow, fill="#3c4c5c", width=11, joint="curve")
    elif name == "seneca":
        # a marble head drawn on the Tiiny ("Ancient Greek marble head of an old stoic philosopher, facing
        # the viewer straight on, short thick curly hair, full curly beard ..."), cut out by hand;
        # its shades are pushed apart, or the face is lost at this size
        head = Image.open(HERE / "bays/seneca.webp").convert("RGBA")
        head = head.resize((int(320 * head.width / head.height), 320), Image.LANCZOS)
        px = np.asarray(head, float) / 255
        tone = np.clip((px[..., :3] @ [0.3, 0.59, 0.11] - 0.3) / 0.5, 0, 1)[..., None] ** 1.3
        px[..., :3] = np.array([0.33, 0.2, 0.11]) * (1 - tone) + np.array([1, 0.96, 0.87]) * tone
        im.alpha_composite(Image.fromarray((px * 255).astype("uint8"), "RGBA"), ((400 - head.width) // 2, 40))
    else:
        saucer = Image.open(STATIC / "virusion/skin/soucoupe.png").convert("RGBA").resize((250, 220), Image.LANCZOS)
        im.alpha_composite(saucer, (75, 90))
    return im


def rosette(name: str, hall: dict) -> str:
    """Carves the rosette into the coffer of both halls, writes its lit picture, returns its BAYS row."""
    quad = COFFERS[name]
    cx, cy = (sum(c) / 4 for c in zip(*quad))
    ox, oy = int(cx) - 56, int(cy) - 56
    n = 112 * K
    # the square's diagonals run along the coffer's, so the rosette leans with the dome yet stands upright
    rows, out = [], []
    for (u, v), (x, y) in zip([(200, 0), (400, 200), (200, 400), (0, 200)], quad):
        x, y = (x - ox) * K, (y - oy) * K
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        out += [u, v]
    c = np.linalg.solve(np.array(rows, float), np.array(out, float))
    lit = badge(name).transform((n, n), Image.PERSPECTIVE, tuple(c), Image.BICUBIC)

    # carved: a height taken from its shape and its shades, lit from the oculus above
    a = np.asarray(lit, float) / 255
    height = a[..., 3] * (0.55 + 0.45 * (a[..., :3] @ [0.3, 0.59, 0.11]))
    height = np.asarray(Image.fromarray((height * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.6)), float) / 255
    gy, gx = np.gradient(height)
    toward = np.array([688 - cx, 60 - cy]) / np.hypot(688 - cx, 60 - cy)
    relief = np.clip(-(gx * toward[0] + gy * toward[1]) * 3.2, -0.45, 0.4)
    relief = np.asarray(Image.fromarray(((relief + 0.5) * 255).astype("uint8")).resize((112, 112), Image.BOX), float) / 255 - 0.5
    small = np.asarray(lit.resize((112, 112), Image.BOX), float) / 255
    body, shades = small[..., 3:] * 0.9, small[..., :3] @ [0.3, 0.59, 0.11]
    for h in hall.values():
        coffer = h[oy : oy + 112, ox : ox + 112]
        stone = np.median(coffer[40:72, 40:72], (0, 1)) * (0.7 + 0.5 * shades)[..., None]
        coffer[:] = (coffer * (1 - body) + stone * body) * (1 + relief[..., None])

    # lit: its colours, still catching the light of the carving, and a glow on the coffer round it
    shade = 1 + np.asarray(Image.fromarray(((relief + 0.5) * 255).astype("uint8")).resize((n, n), Image.BICUBIC), float) / 255 - 0.5
    rgb = np.clip(a[..., :3] * shade[..., None], 0, 1)
    halo = np.asarray(lit.getchannel("A").filter(ImageFilter.GaussianBlur(9 * K)), float) / 255 * 0.75
    warm = np.array(HALO[name])
    alpha = a[..., 3] + (1 - a[..., 3]) * halo
    rgb = (rgb * a[..., 3:] + warm * ((1 - a[..., 3]) * halo)[..., None]) / np.maximum(alpha, 0.004)[..., None]
    im = Image.fromarray((np.dstack([np.clip(rgb, 0, 1), alpha]) * 255).round().astype("uint8"), "RGBA")
    im.save(STATIC / f"bays/{name}.webp", "WEBP", quality=88, method=6)
    points = [" ".join(f"{x:g},{y:g}" for x, y in quad)]
    return f"    {name}: {{ box: [{ox}, {oy}, 112, 112], bays: {points} }},"


def paint(room: str, polys: list, wall=None):
    """The room's view in its strip of the hall (colour, premultiplied) and its bays' mask."""
    scene = Image.open(HERE / f"bays/{room}.webp").convert("RGB")
    if wall and room != "shared":  # a room's scene fills its bay as the others' do
        scene = fitted(scene, wall)
    if room == "chakras":
        scene = chakras(scene)
    mask, view = np.zeros((H, W)), np.zeros((H, W, 3))
    for i, poly in enumerate(polys):
        m = outline(poly)
        # two bays look out on one landscape, each on its own part of it
        w, n = scene.width, len(polys)
        part = scene.crop((int(w * i / n), 0, int(w * (i + 1) / n), scene.height)) if n > 1 else scene
        v = warp(part, wall or corners(poly))
        # the opening is as deep as a wall: dark along the columns and under the cornice, while the
        # floor runs on into the view
        left, right = sorted(p for p in poly if p[1] == 550)
        through = np.maximum(m, outline([left, right, (right[0], 700), (left[0], 700)]))
        depth = np.clip(blur(through, 6 * K) * 2 - 0.8, 0, 1)[..., None]
        view += v * (0.5 + 0.5 * depth) * m[..., None]
        mask += m
    return view, np.clip(mask, 0, 1)


def light() -> str:
    """The oculus's light turned to gold, falling through the brain to the water; returns its BAYS row.
    Nothing is painted in the halls: at rest the light is the hall's own."""
    x0, w = 440, 500
    yy, xx = np.mgrid[0:TALL, 0:w].astype(float)
    xx += x0
    # the shaft widens as it falls; its rays fan out from a point above the opening
    half = 100 + np.clip(yy - 72, 0, None) * 0.27
    off = np.abs(xx - 689) / half
    shaft = np.clip((1.08 - off) / 0.3, 0, 1) * np.clip((yy - 40) / 70, 0, 1)
    turn = np.arctan2(xx - 689, yy + 260)
    rays = 0.72 + 0.16 * np.sin(turn * 61 + 0.6) + 0.12 * np.sin(turn * 137 + 2.1)
    # full above the brain, a breath of it over the brain and the arch behind
    fall = np.interp(yy, [0, 200, 270, 600, 650], [0.62, 0.55, 0.16, 0.1, 0])
    a = shaft * rays * fall
    d = np.hypot((xx - 689) / 104, (yy - 72) / 68)
    a = np.maximum(a, np.clip((1.02 - d) / 0.12, 0, 1) * 0.6)  # the sky in the opening
    a = np.maximum(a, np.exp(-((d / 1.25) ** 4)) * 0.4)  # and its rim
    pool = np.exp(-(((xx - 689) / 120) ** 2) - ((yy - 648) / 20) ** 2) * 0.5
    man = Image.new("L", (w, TALL))
    ImageDraw.Draw(man).polygon([(x - x0, y) for x, y in VISITOR], fill=255)
    a = np.maximum(a, pool) * (1 - np.asarray(man, float) / 255)
    near = np.exp(-((d / 0.75) ** 2))[..., None]
    rgb = np.array([1.0, 0.77, 0.36]) * (1 - near) + np.array([1.0, 0.9, 0.62]) * near
    im = Image.fromarray((np.dstack([rgb, np.clip(a, 0, 1)]) * 255).round().astype("uint8"), "RGBA")
    im.save(STATIC / "bays/light.webp", "WEBP", quality=88, method=6)
    points = [" ".join(f"{x:g},{y:g}" for x, y in LIGHT)]
    return f"    light: {{ box: [{x0}, 0, {w}, {TALL}], bays: {points} }},"


def main() -> None:
    if unknown := set(sys.argv[1:]) - set(SCENES):
        raise SystemExit(f"no bay for: {', '.join(sorted(unknown))}")
    if sys.argv[1:]:
        draw_scenes(sys.argv[1:])
    (STATIC / "bays").mkdir(exist_ok=True)
    halls = {n: Image.open(STATIC / f"{n}.png").convert("RGB") for n in ("rotunda", "rotunda-night")}
    hall = {n: np.asarray(im, float) / 255 for n, im in halls.items()}
    for room in BAYS:
        xs = [x for p in BAYS[room] for x, _ in p]
        ox = int((min(xs) + max(xs) - WIDE) / 2)
        polys = [[(x - ox, y) for x, y in p] for p in BAYS[room]]
        wall = [(x - ox, y) for x, y in WALLS[room]] if room in WALLS else None
        view, mask = paint(room, polys, wall)
        yy, xx = np.mgrid[0:H, 0:W] / K
        # the pool, with polished marble round it
        water = np.clip((1 - ((xx + ox - 688) / 484) ** 2 - ((yy - 652) / 47) ** 2) * 6, 0, 1)

        seen = np.asarray(halls["rotunda"].crop((ox, 0, ox + WIDE, TALL)).convert("L").resize((W, H), Image.BICUBIC), float) / 255
        if wall:
            # the brain hangs in front: its painted glow (the day hall's is the wider) stays over the view
            front = blur(np.clip((seen - np.median(seen[mask > 0.9]) - 0.04) / 0.3, 0, 1), K)
            view, mask = view * (1 - front)[..., None], mask * (1 - front)

        # at rest: the same view as if cut in the wall, in the stone's own greys with a breath of its colour
        small = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).resize((WIDE, TALL), Image.LANCZOS), float) / 255
        v1, m1 = small(view), small(mask)[..., None]
        lum = v1 @ [0.3, 0.59, 0.11]
        inside = lum[m1[..., 0] > 0.9]
        lo, hi = np.percentile(inside, [3, 97])
        lum = np.clip((lum - lo) / (hi - lo), 0, 1)[..., None]
        stone = np.array([0.2, 0.24, 0.28]) + lum * np.array([0.42, 0.44, 0.46])
        tint = v1 / np.maximum(v1.max(-1, keepdims=True), 0.05)
        stone = stone * (0.72 + 0.28 * tint)
        for n in hall:
            stones = hall[n][:, ox : ox + WIDE]
            marble = stones / np.maximum(np.median(stones[m1[..., 0] > 0.9], 0), 0.05)
            stones[:] = stones * (1 - 0.8 * m1) + stone * np.clip(marble, 0.7, 1.25) * 0.8 * m1

        # lit: full colour, spilling on the columns and floor beside it and mirrored in the pool
        mean = view.sum((0, 1)) / mask.sum()
        glow_c = blur(view, 16 * K) / np.maximum(blur(mask, 16 * K)[..., None], 0.02)
        glow_c = np.clip(glow_c * 1.5, 0, 1)
        glow = np.clip(blur(mask, 13 * K) * 1.1, 0, 0.6) * (1 - mask) * (0.5 if wall and room != "shared" else 1)
        # the pool's far rim is the mirror's edge; the picture sinks into the water away from it
        edge = max(y for p in BAYS[room] for _, y in p) + 6
        shift = int(edge * 2 * K)
        mirror, mm = np.zeros_like(view), np.zeros_like(mask)
        rows = np.arange(int(edge * K), H)
        src = shift - rows
        ok = src >= 0
        mirror[rows[ok]], mm[rows[ok]] = view[src[ok]], mask[src[ok]]
        mirror, mm = blur(mirror, 2.2 * K), blur(mm, 2.2 * K)
        # the visitor stands in front of the water: nothing is mirrored over them
        man = Image.new("L", (W, H))
        ImageDraw.Draw(man).polygon([((x - ox) * K, y * K) for x, y in VISITOR], fill=255)
        fall = np.clip(1 - (yy - edge) / 150, 0, 1) * np.clip((yy - edge) / 5, 0, 1) * (0.3 + 0.55 * water)
        fall *= 1 - np.asarray(man, float) / 255 * np.clip((0.25 - seen) / 0.08, 0, 1)
        lit_view = np.clip(view * 1.12, 0, 1)
        rgb_p = lit_view + glow_c * (glow * (1 - fall * mm))[..., None] + mirror * fall[..., None]
        alpha = np.clip(mask + (1 - mask) * (glow * (1 - fall * mm) + mm * fall), 0, 1)
        rgb = np.where(alpha[..., None] > 0.004, rgb_p / np.maximum(alpha[..., None], 0.004), mean)
        ys, xs = np.where(alpha > 0.012)
        x0, y0, x1, y1 = xs.min() // K, ys.min() // K, -(-xs.max() // K), -(-ys.max() // K)
        out = np.dstack([np.clip(rgb, 0, 1), np.where(alpha > 0.012, alpha, 0)])
        im = Image.fromarray((out * 255).round().astype("uint8"), "RGBA").crop((x0 * K, y0 * K, x1 * K, y1 * K))
        im.save(STATIC / f"bays/{room}.webp", "WEBP", quality=82, method=6)
        points = [" ".join(f"{x:g},{y:g}" for x, y in p) for p in BAYS[room]]
        print(f"    {room}: {{ box: [{x0 + ox}, {y0}, {x1 - x0}, {y1 - y0}], bays: {points} }},")
    for name in COFFERS:
        print(rosette(name, hall))
    print(light())
    for n, a in hall.items():
        Image.fromarray((np.clip(a, 0, 1) * 255).round().astype("uint8")).save(STATIC / f"{n}.webp", "WEBP", quality=86, method=6)


if __name__ == "__main__":
    main()
