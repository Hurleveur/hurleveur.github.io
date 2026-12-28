import { readFileSync, statSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"
import test from "node:test"
import assert from "node:assert"

// What a Lighthouse pass bought, kept from sliding back: none of it fails a
// build or a typecheck, the page just quietly gets slower or harder to read.
const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, "../..")
const js = readFileSync(join(here, "vaultbrain.js"), "utf8")
const home = readFileSync(join(root, "content/index.md"), "utf8")

const body = (name: string, next: string) => {
  const from = js.indexOf(`function ${name}(`)
  const to = js.indexOf(next, from)
  assert.ok(from > -1 && to > from, `can't find ${name} in vaultbrain.js`)
  return js.slice(from, to)
}

test("lighthouse", async (t) => {
  await t.test("the brain's loop stops once nothing moves", () => {
    assert.match(js, /if \(onScreen && !resting\) raf = requestAnimationFrame\(draw\)/)
    assert.match(js, /resting = heat < REST_HEAT && hlLeft < 0\.01\n/)
    // heat's floor has to sit under the threshold, or the loop never rests
    const floor = +js.match(/heat = Math\.max\(heat \* Math\.pow\(0\.997, dt\), ([\d.]+)\)/)![1]
    const rest = +js.match(/const REST_HEAT = ([\d.]+)/)![1]
    assert.ok(floor < rest, `heat floor ${floor} never reaches REST_HEAT ${rest}`)
  })

  await t.test("everything that changes the picture wakes it", () => {
    // a rested canvas repaints nothing: a theme flip or a tour step that
    // misses wake() leaves the old picture standing
    const wakers = [body("size", "function paintStars"), js.slice(js.indexOf("const onHl = (e)"))]
    wakers.push(body("onTheme", 'document.addEventListener("themechange", onTheme)'))
    // a lit star rests as well, so letting go of it has to restart the loop
    wakers.push(body("letGo", "const LET_GO_BAND"))
    for (const w of wakers) assert.match(w.slice(0, 900), /\bwake\(\)/)
    assert.match(js, /WAKE_EVENTS = \["pointermove", "pointerdown", "wheel"\]/)
    assert.match(js, /wrap\.addEventListener\(ev, wake/)
    assert.match(js, /wrap\.removeEventListener\(ev, wake\)/)
  })

  await t.test("a frame builds no gradient of its own and a cooled sky runs no sim", () => {
    const draw = body("draw", "// theme toggle flips the sky")
    const made = draw.match(/createRadialGradient/g)!.length
    const cached = draw.match(/= ink\(/g)!.length
    assert.equal(cached, 2, "halo and body both come from ink()")
    assert.equal(made, 3, "a gradient outside ink() is rebuilt for every star, every frame")
  })

  await t.test("the brain paints at most 60 frames a second and two pixels a point", () => {
    const draw = body("draw", "// theme toggle flips the sky")
    const gate = draw.indexOf("at < due - 2")
    assert.ok(gate > -1 && gate < draw.indexOf("clearRect"), "the cap comes before any painting")
    assert.match(
      body("size", "function paintStars"),
      /Math\.min\(window\.devicePixelRatio \|\| 1, 2\)/,
    )
    // a resize clears the canvas, so its repaint must not wait for the cap
    assert.match(body("size", "function paintStars"), /due = 0[\s\S]*wake\(\)/)
  })

  await t.test("reduced motion repaints after every resize", () => {
    // no loop runs there, so wake() is a no-op: the observer's first call
    // cleared the canvas and the brain stayed blank for those visitors
    assert.match(js, /new ResizeObserver\(\(\) => \{\s*size\(\)\s*if \(reduceMotion\) settle\(\)/)
    assert.match(
      js,
      /const settle = \(\) => \{\s*for \(let i = 0; i < 300; i\+\+\) step\(\)\s*draw\(\)/,
    )
  })

  await t.test("a slow device takes one sim step a frame, not a catch-up burst", () => {
    const draw = body("draw", "// theme toggle flips the sky")
    assert.equal(draw.match(/\bstep\(\)/g)!.length, 1)
    assert.match(draw, /if \(heat >= REST_HEAT\) step\(\)/)
  })

  await t.test("SoundCloud loads only for someone who asks for music", () => {
    const init = body("initAudio", "// folder pages are built")
    assert.doesNotMatch(init, /soundcloud\.com\/player|createElement\("iframe"\)/)
    assert.match(init, /if \(sessionStorage\.getItem\("vb-audio-on"\)\) loadWidget\(btn\)/)
    const hey = body("playHeyYou", "// the widget ignores auto_play")
    assert.match(hey, /loadWidget\(btn\)/, "the easter egg needs the widget too")
  })

  await t.test("the page's one contentIndex parse is shared and stays clean", () => {
    assert.doesNotMatch(js, /fetch\("\/static\/contentIndex\.json"\)/)
    assert.match(js, /const data = \{ \.\.\.\(await fetchData\) \}/)
  })

  await t.test("the Cormorant sheet stays off", () => {
    const config = readFileSync(join(root, "quartz.config.yaml"), "utf8")
    assert.match(config, /fontOrigin: local/)
  })

  await t.test("the avatar is sized for the card", () => {
    const src = home.match(/class="whoami-avatar" src="([^"]+)"/)![1]
    assert.equal(src, "/static/bh-profile.webp")
    assert.ok(statSync(join(here, "bh-profile.webp")).size < 30_000)
  })

  await t.test("a button's visible text is part of its accessible name", () => {
    const buttons = [
      ...home.matchAll(/<button[^>]*aria-label="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g),
    ]
    assert.ok(buttons.length > 0, "no labelled button left on the home page")
    for (const [, label, inner] of buttons) {
      const seen = inner
        .replace(/<span[^>]*aria-hidden[^>]*>.*?<\/span>/g, "")
        .replace(/<[^>]+>/g, " ")
      for (const word of seen.trim().split(/\s+/).filter(Boolean)) {
        assert.ok(label.toLowerCase().includes(word.toLowerCase()), `"${label}" lacks "${word}"`)
      }
    }
  })

  await t.test("day text colours hold AA on the page and on a link's tint", () => {
    const scss = readFileSync(join(here, "../styles/custom.scss"), "utf8")
    const day = scss.match(/\nbody \{([\s\S]*?)\n\}/)![1]
    const linear = (hex: string) =>
      [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    const lum = (hex: string) => {
      const [r, g, b] = linear(hex)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ratio = (a: string, b: string) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
      return (hi + 0.05) / (lo + 0.05)
    }
    const page = day.match(/--light: (#\w+)/)![1]
    const shades = ["--gray", "--secondary", "--tertiary"].map(
      (v) => day.match(new RegExp(`${v}: (#\\w+)`))![1],
    )
    assert.equal(shades.length, 3)
    for (const fg of shades) {
      assert.ok(ratio(fg, page) >= 4.5, `${fg} on ${page}`)
    }
    // the tinted pill behind an unread link, as Lighthouse computed it
    const gold = day.match(/--secondary: (#\w+)/)![1]
    assert.ok(ratio(gold, "#ece6d9") >= 4.5, `${gold} on the link tint`)
  })

  await t.test("a visited link changes ink and shape, not lightness", () => {
    const scss = readFileSync(join(here, "../styles/custom.scss"), "utf8")
    const seen = scss.match(/a\.internal\.vb-seen \{([\s\S]*?)\n\}/)![1]
    assert.match(seen, /color: var\(--gray\)/) // --gray is held to AA above
    assert.match(seen, /background-color: transparent/)
    assert.match(seen, /underline dotted/)
  })

  await t.test("aria-expanded lives on the explorer's buttons", () => {
    const src = readFileSync(
      join(root, "local-plugins/explorer/src/components/scripts/explorer.inline.ts"),
      "utf8",
    )
    assert.doesNotMatch(src, /(nearestExplorer|\bexplorer)\.setAttribute\("aria-expanded"/)
  })
})
