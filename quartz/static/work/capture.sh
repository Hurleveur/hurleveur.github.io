#!/usr/bin/env bash
# Refreshes the site captures on the Work room's cards (Work/Work.md in the
# vault): one 1440x900 headless screenshot per site, saved as a 1200px webp.
# loci.webp is shot at night through capture-night.mjs, which can set the theme.
# Not here: endless-sky.webp (the game's own battle.jpg from
# endless-sky.github.io/screenshots.html) and the CSS-drawn cards.
set -euo pipefail
cd "$(dirname "$0")"
declare -A SITES=(
  [cloud]=https://cloud.ingram.tech/
  [ingram]=https://ingram.tech/
  [cyberspace]=https://www.cyberspace.team/
  [ctf]=https://robottech.vercel.app/
)
tmp=$(mktemp -d)
for name in "${!SITES[@]}"; do
  # the budget lets client-rendered pages and their fonts settle before the shot
  chromium --headless=new --no-sandbox --hide-scrollbars --mute-audio \
    --user-data-dir="$tmp/profile" --window-size=1440,900 \
    --virtual-time-budget=8000 --screenshot="$tmp/$name.png" "${SITES[$name]}" 2>/dev/null
  magick "$tmp/$name.png" -resize 1200x -strip -quality 80 "$name.webp"
  echo "$name.webp"
done
node capture-night.mjs https://hurleveur.github.io/ "$tmp/loci.png"
magick "$tmp/loci.png" -resize 1200x -strip -quality 80 loci.webp
echo loci.webp
# the game mid-battle: a full board from its own constructors, the dice seeded so
# every run seats the pieces the same
node capture-night.mjs https://hurleveur.github.io/static/virusion/ "$tmp/virusion.png" '
  let seed = 77
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  objects.splice(0); first = false; diff = 2; score = 214; highscore = 655
  waves.waveNumber = 11; earth = width * 0.42; waves.chrono.reset()
  for (const c of ["DIVIDE", "ASSEMBLING", "TP", "GROWING", "DRAGON", "BAG", "BAG", "GREEN", "GREEN",
    "GREEN", "RED", "RED", "RED", "RED", "PURPLE", "PURPLE"]) objects.push(new Objet(c))
  objects.find((o) => o.color == "ASSEMBLING").taille = 230'
magick "$tmp/virusion.png" -resize 1200x -strip -quality 80 virusion.webp
echo virusion.webp
# PRONIS's own home page, from its repo's demo screenshot (sample data): a capture
# of the live one would publish the owner's mail and agenda
magick ~/Documents/GitHub/pronis/docs/img/cockpit.png -strip -quality 86 pronis.webp
echo pronis.webp
rm -rf "$tmp"
