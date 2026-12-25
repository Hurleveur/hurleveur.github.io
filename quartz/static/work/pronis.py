"""python3 quartz/static/work/pronis.py — the PRONIS card picture, built from the
public demo cockpit screenshot in the pronis repo (sample data only) rather than
a capture of the live cockpit, which shows the owner's own mail and agenda."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

IMG = Path("~/Documents/GitHub/pronis/docs/img").expanduser()
OUT = Path(__file__).with_name("pronis.webp")
W, H = 1600, 900
TEAL = (64, 224, 200)


def coeffs(dst, src):
    """PIL perspective coefficients mapping output corners dst onto input corners src."""
    a = []
    for (x, y), (u, v) in zip(dst, src):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
    return np.linalg.solve(np.array(a, float), np.array(src, float).reshape(8)).tolist()


def glow(size, center, radius, color, alpha):
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse(
        [center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius], fill=(*color, alpha)
    )
    return layer.filter(ImageFilter.GaussianBlur(radius / 2))


bg = Image.new("RGBA", (W, H), (8, 14, 16, 255))
bg.alpha_composite(glow((W, H), (560, 470), 520, (20, 90, 90), 150))
bg.alpha_composite(glow((W, H), (1260, 330), 300, TEAL, 70))

# the Today panel and the top bar: the part of the cockpit that reads at thumbnail size
shot = Image.open(IMG / "cockpit.png").convert("RGBA").crop((0, 0, 940, 900))
sw, sh = shot.size
mask = Image.new("L", shot.size, 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw - 1, sh - 1], 22, fill=255)
shot.putalpha(mask)

# tilted away to the right, as if the screen stood on a desk beside the face
quad = [(70, 60), (1010, 140), (1010, 800), (70, 870)]
shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(shadow).polygon([(x + 18, y + 30) for x, y in quad], fill=(0, 0, 0, 200))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(28)))
edge = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(edge).polygon(quad, outline=(*TEAL, 255), width=6)
bg.alpha_composite(edge.filter(ImageFilter.GaussianBlur(14)))
tilted = shot.transform((W, H), Image.Transform.PERSPECTIVE, coeffs(quad, [(0, 0), (sw, 0), (sw, sh), (0, sh)]), Image.Resampling.BICUBIC)
bg.alpha_composite(tilted)

# the assistant's face: only its dark disc, since its ring was drawn on a white page
S = 440
face = Image.open(IMG / "avatar-idle.png").convert("RGBA").crop((160 - 87, 128 - 87, 160 + 87, 128 + 87))
face = face.resize((S, S), Image.Resampling.LANCZOS)
fm = Image.new("L", (S, S), 0)
ImageDraw.Draw(fm).ellipse([3, 3, S - 4, S - 4], fill=255)
face.putalpha(fm.filter(ImageFilter.GaussianBlur(1.5)))
cx, cy, ring = 1260, 360, S // 2 + 18
bg.alpha_composite(glow((W, H), (cx, cy), 280, TEAL, 110))
halo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(halo).ellipse([cx - ring, cy - ring, cx + ring, cy + ring], outline=(*TEAL, 255), width=12)
bg.alpha_composite(halo.filter(ImageFilter.GaussianBlur(16)))
bg.alpha_composite(halo.filter(ImageFilter.GaussianBlur(1)))
bg.alpha_composite(face, (cx - S // 2, cy - S // 2))
ImageDraw.Draw(bg).ellipse([cx + 154 - 13, cy - 157 - 13, cx + 154 + 13, cy - 157 + 13], fill=(90, 230, 120, 255))

d = ImageDraw.Draw(bg)
d.rounded_rectangle([1175, 660, 1345, 712], 26, fill=(*TEAL, 255))
try:
    from PIL import ImageFont

    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 30)
except OSError:
    font = None
d.text((1260, 686), "LISTENING", fill=(8, 14, 16, 255), font=font, anchor="mm")

bg.convert("RGB").save(OUT, "WEBP", quality=86, method=6)
print(OUT)
