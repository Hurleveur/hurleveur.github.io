"""python3 quartz/static/work/pronis.py — the PRONIS card picture: the robot of the
pronis repo's own Blueprint, drawn by its code from its public data, with the parts a
fresh install has ("Pronis default"), never the ones the owner's box runs."""

import json
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

PRONIS = Path("~/Documents/GitHub/pronis").expanduser()
COCKPIT = PRONIS / "surface/cockpit"
OUT = Path(__file__).with_name("pronis.webp")
# the part of the drawing shown (x, y, width, height in its own units): head to waist
VIEW = "310 8 380 380"
SIDE = 1000

data = json.dumps(json.loads((PRONIS / "docs/blueprint.json").read_text())).replace("</", "<\\/")
page = f"""<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="{(COCKPIT / "style.css").as_uri()}">
<link rel="stylesheet" href="{(COCKPIT / "blueprint.css").as_uri()}">
<style>
  body {{ margin: 0; overflow: hidden; }}
  #out {{ position: fixed; inset: 0; z-index: 99; background: radial-gradient(circle at 50% 55%, #10343a, #0a1216 75%); }}
  #out .bp-svg svg {{ width: 100vw; height: 100vh; max-height: none; }}
  /* the labels are unreadable at thumbnail size; their lines still say every part is named */
  #out .cl text {{ display: none; }}
</style>
<div id="host"></div><div id="out" class="blueprint"><div class="bp-svg"></div></div>
<script type="module">
  import {{ mountBlueprint }} from "{(COCKPIT / "blueprint.js").as_uri()}";
  const host = document.getElementById("host");
  mountBlueprint(host, {{ data: {data}, standalone: true, name: "Pronis" }});
  const svg = host.querySelector(".bp-svg svg");
  svg.setAttribute("viewBox", "{VIEW}");
  document.querySelector("#out .bp-svg").append(svg);
  host.remove();
</script>"""

with tempfile.TemporaryDirectory() as tmp:
    html, png = Path(tmp, "p.html"), Path(tmp, "p.png")
    html.write_text(page)
    subprocess.run(
        ["google-chrome", "--headless=new", "--no-sandbox", "--hide-scrollbars", "--allow-file-access-from-files",
         f"--user-data-dir={tmp}/profile", f"--window-size={SIDE},{SIDE}", "--virtual-time-budget=4000",
         f"--screenshot={png}", html.as_uri()],
        check=True, capture_output=True, timeout=50,
    )  # fmt: skip
    Image.open(png).convert("RGB").save(OUT, "WEBP", quality=86, method=6)
print(OUT)
