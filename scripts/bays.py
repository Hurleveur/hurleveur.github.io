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
}

# the back wall seen between two columns, traced by hand on rotunda.png: from the cornice's left end
# clockwise, down the right column, along the floor, up the left column. Meaning has the last two bays.
# fmt: off
BAYS = {
    "alignment": [[(171.5,327),(222.5,346),(216,400),(210.5,450),(202,500),(193.5,550),(189.5,592),(184,595),(184,601),(138.5,601),(140.5,575),(145.5,550),(149,500),(157,450),(164,400)]],
    "work": [[(261,357),(320.5,374),(316,400),(309.5,450),(303,500),(299.5,550),(297,587),(293.5,592),(291,600),(239,600),(236,591),(236.5,588),(241.5,550),(246,500),(250.5,450),(256,400)]],
    "travel": [[(349,382),(412.5,391),(411.5,400),(406,450),(401,500),(398,550),(395.5,584),(392,590),(390.5,598),(337.5,599),(335,592),(333,588),(336.5,550),(340,500),(344,450),(347.5,400)]],
    "friends": [[(436,387),(499,396),(496,450),(492.5,500),(490.5,550),(487.5,582),(484,587),(484,597),(434,597),(428,594),(425,585),(426,550),(429,500),(431.5,450),(435.5,400)]],
    "shared": [[(884,397),(942.5,387),(944,400),(946,450),(949,500),(951,550),(953,582),(950.5,586),(950.5,596),(894.5,597),(894,586),(890.5,582),(889,550),(886,500),(884,450)]],
    "library": [[(966,388),(1031,375),(1032.5,400),(1036,450),(1040,500),(1043,550),(1045,586),(1042.5,590),(1041,599),(987,597),(985,587),(982,582),(980,550),(977,500),(973,450),(968,400)]],
    "meaning": [
        [(1059.5,373),(1121.5,355),(1124.5,400),(1129,450),(1134,500),(1139,550),(1143,590),(1140,596),(1138,602),(1087,600),(1084,592),(1080.5,586),(1078,550),(1074,500),(1069,450),(1064,400)],
        [(1157,346),(1209,329),(1216,400),(1221,450),(1226,500),(1234,550),(1240,599),(1237,603),(1198,603),(1194,597),(1191,590),(1184.5,550),(1175.5,500),(1170,450),(1164,400)],
    ],
}
# fmt: on
WIDE, TALL = 336, 768  # each room is painted in a strip of the hall this wide, centred on its bays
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


def paint(room: str, polys: list):
    """The room's view in its strip of the hall (colour, premultiplied) and its bays' mask."""
    scene = Image.open(HERE / f"bays/{room}.webp").convert("RGB")
    mask, view = np.zeros((H, W)), np.zeros((H, W, 3))
    for i, poly in enumerate(polys):
        m = outline(poly)
        # two bays look out on one landscape, each on its own part of it
        w, n = scene.width, len(polys)
        part = scene.crop((int(w * i / n), 0, int(w * (i + 1) / n), scene.height)) if n > 1 else scene
        v = warp(part, corners(poly))
        # the opening is as deep as a wall: dark along the columns and under the cornice, while the
        # floor runs on into the view
        left, right = sorted(p for p in poly if p[1] == 550)
        through = np.maximum(m, outline([left, right, (right[0], 700), (left[0], 700)]))
        depth = np.clip(blur(through, 6 * K) * 2 - 0.8, 0, 1)[..., None]
        view += v * (0.5 + 0.5 * depth) * m[..., None]
        mask += m
    return view, np.clip(mask, 0, 1)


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
        view, mask = paint(room, polys)
        yy, xx = np.mgrid[0:H, 0:W] / K
        # the pool, with polished marble round it
        water = np.clip((1 - ((xx + ox - 688) / 484) ** 2 - ((yy - 652) / 47) ** 2) * 6, 0, 1)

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
            wall = hall[n][:, ox : ox + WIDE]
            marble = wall / np.maximum(np.median(wall[m1[..., 0] > 0.9], 0), 0.05)
            wall[:] = wall * (1 - 0.8 * m1) + stone * np.clip(marble, 0.7, 1.25) * 0.8 * m1

        # lit: full colour, spilling on the columns and floor beside it and mirrored in the pool
        mean = view.sum((0, 1)) / mask.sum()
        glow_c = blur(view, 16 * K) / np.maximum(blur(mask, 16 * K)[..., None], 0.02)
        glow_c = np.clip(glow_c * 1.5, 0, 1)
        glow = np.clip(blur(mask, 13 * K) * 1.1, 0, 0.6) * (1 - mask)
        # the pool's far rim is the mirror's edge; the picture sinks into the water away from it
        edge = max(y for p in BAYS[room] for _, y in p) + 6
        shift = int(edge * 2 * K)
        mirror, mm = np.zeros_like(view), np.zeros_like(mask)
        rows = np.arange(int(edge * K), H)
        src = shift - rows
        ok = src >= 0
        mirror[rows[ok]], mm[rows[ok]] = view[src[ok]], mask[src[ok]]
        mirror, mm = blur(mirror, 2.2 * K), blur(mm, 2.2 * K)
        fall = np.clip(1 - (yy - edge) / 150, 0, 1) * np.clip((yy - edge) / 5, 0, 1) * (0.3 + 0.55 * water)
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
    for n, a in hall.items():
        Image.fromarray((np.clip(a, 0, 1) * 255).round().astype("uint8")).save(STATIC / f"{n}.webp", "WEBP", quality=86, method=6)


if __name__ == "__main__":
    main()
