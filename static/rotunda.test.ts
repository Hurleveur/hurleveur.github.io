import test, { describe } from "node:test"
import assert from "node:assert"
import { existsSync, readFileSync } from "fs"
import { join } from "path"

// The rotunda hero puts two layers on the same pixels: the room names carved
// on the entablature (an SVG spanning the whole band) and the brain canvas
// (a positioned box in the middle of it). A word that reaches into the
// canvas is only clickable because the frieze sits above it and hands the
// pointer back for its glyphs alone — remove any part of that and the words
// under the canvas silently open /brain instead of their room, which no
// build step or type check would notice.
//
// Positions are in the rotunda.png viewBox, 1376x768 image px.
const BAND_W = 1376
const BAND_H = 768

const here = join(import.meta.dirname, "..")
const js = readFileSync(join(here, "static/vaultbrain.js"), "utf8")
const scss = readFileSync(join(here, "styles/custom.scss"), "utf8")

// everything between `.frieze {` and the `#vault-brain {` rule after it
const friezeRules = scss.slice(scss.indexOf(".frieze {"), scss.indexOf("#vault-brain {"))
const brainRules = scss.slice(scss.indexOf("#vault-brain {"))

function zIndex(block: string, what: string) {
  const m = block.match(/z-index:\s*(\d+)/)
  assert.ok(m, `${what} no longer declares a z-index`)
  return Number(m![1])
}

describe("rotunda frieze over the brain canvas", () => {
  test("the frieze stacks above the canvas", () => {
    assert.ok(
      zIndex(friezeRules, ".frieze") > zIndex(brainRules, "#vault-brain"),
      "the canvas is on top of the room names, so it takes their clicks",
    )
  })

  test("the frieze is pointer-transparent except on its words", () => {
    assert.match(
      friezeRules,
      /pointer-events:\s*none/,
      ".frieze must let the pointer through, or it covers the whole band and kills the brain click",
    )
    assert.match(
      friezeRules,
      /pointer-events:\s*auto/,
      ".frieze-word must take the pointer back, or no room name is clickable at all",
    )
  })

  // both kept a hover on the brain at 20 frames a second on a laptop's own
  // graphics chip, and neither shows in a capture
  test("lighting a room name only ever fades finished pictures", () => {
    const eased = [...friezeRules.matchAll(/transition:([^;]+);/g)].map((m) => m[1].trim())
    assert.ok(eased.length > 0, "the room names no longer fade at all")
    for (const t of eased)
      assert.match(t, /^opacity [\d.]+s ease$/, `the frieze eases "${t}", which redraws the hall`)
    for (const state of ["rest", "lit"])
      assert.ok(friezeRules.includes(`.${state} > g {`), `.${state} has no rule in custom.scss`)
    assert.match(
      js,
      /for \(const state of \["rest", "lit"\]\)/,
      "vaultbrain.js no longer draws both",
    )
  })

  test("a star is copied from its stamp, not filled as a gradient", () => {
    const disc = js.slice(js.indexOf("function disc("), js.indexOf("let lastT = 0"))
    assert.ok(disc.indexOf("ctx.drawImage(sheet") > 0, "disc() no longer uses the stamps")
    assert.ok(disc.indexOf("ctx.drawImage(sheet") < disc.indexOf("ctx.arc("), "stamps come first")
  })

  test("every carved word has its mask and stays on the image", () => {
    const table = js.match(/const CARVED = \{([^}]+)\}/)
    assert.ok(table, "vaultbrain.js no longer declares the CARVED table")
    const rows = [...table![1].matchAll(/(\w+): \[(\d+), (\d+), (\d+), (\d+)\]/g)]
    assert.ok(rows.length > 0, "CARVED lists no words")
    for (const [, word, ...box] of rows) {
      const [x, y, w, h] = box.map(Number)
      assert.ok(x >= 0 && y >= 0 && x + w <= BAND_W && y + h <= BAND_H, `${word} leaves the image`)
      assert.ok(
        existsSync(join(here, "static/frieze", word + ".png")),
        `${word} has no static/frieze/${word}.png — re-run extract.py`,
      )
    }
  })

  test("every carved room and every page behind the brain has its bay: a picture, and doors inside it", () => {
    const rooms = [...js.match(/const CARVED = \{([^}]+)\}/)![1].matchAll(/(\w+): \[/g)]
    const table = js.slice(js.indexOf("const BAYS = {"), js.indexOf("const ROOM_CREDIT"))
    const pages = [...js.match(/const DOORS = \{([\s\S]+?)\n  \}/)![1].matchAll(/^    (\w+): \{/gm)]
    assert.equal(pages.length, 8, "three openings behind the brain, four rosettes, the light")
    for (const [, room] of [...rooms, ...pages]) {
      const row = table.match(
        new RegExp(`${room}: \\{ box: \\[([^\\]]+)\\], bays: \\[([^\\]]+)\\]`),
      )
      assert.ok(row, `${room} has no bay in vaultbrain.js — re-run scripts/bays.py`)
      const [x, y, w, h] = row![1].split(",").map(Number)
      const doors = [...row![2].matchAll(/([\d.]+),([\d.]+)/g)]
      assert.ok(doors.length > 3, `${room}'s bay has no outline, so nothing to point at`)
      for (const [, px, py] of doors)
        assert.ok(
          +px >= x && +px <= x + w && +py >= y && +py <= y + h,
          `${room}'s door leaves its picture at ${px},${py}`,
        )
      assert.ok(existsSync(join(here, `static/bays/${room}.webp`)), `${room} has no picture`)
    }
  })

  test("the chakras light all seven rooms, any other name only its own", () => {
    const src = js.match(/const lights = (.+)/)![1]
    const lights = new Function("COLORS", `return ${src}`)({ work: 1, travel: 1 })
    assert.ok(lights("chakras", "Work") && lights("chakras", "travel") && lights("Work", "Work"))
    assert.ok(!lights("Work", "travel") && !lights("pollinate", "Work") && !lights(null, "Work"))
    assert.ok(!lights("chakras", "pollinate"), "the arch would light its neighbours too")
  })

  test("a star lights the opening its page has in the hall", () => {
    const table = js.match(/const DOORS = (\{[\s\S]+?\n  \})/)![1]
    const src = js.match(/const doorOf = (.+)/)![1]
    const doorOf = new Function(`const DOORS = ${table}; return ${src}`)()
    assert.equal(doorOf("chakras"), "chakras")
    assert.equal(doorOf("meaning/world-change/change-the-world"), "pollinate")
    assert.equal(doorOf("knowledge-compendium"), "compendium")
    assert.equal(doorOf("meaning/god"), "light")
    assert.equal(doorOf("work/index"), null)
  })

  test("the lit bays stay under the brain and out of the pointer's way", () => {
    const rules = scss.slice(scss.indexOf(".vb-bays {"), scss.indexOf("#vault-brain {"))
    assert.ok(zIndex(rules, ".vb-bays") < zIndex(brainRules, "#vault-brain"))
    assert.match(rules, /pointer-events:\s*none/, "the pictures would cover the brain's canvas")
  })
})

// Phones have no hover, so a touch has to fake one: any contact sticks the
// highlight to the nearest star and it stays stuck until the next touch moves
// it, because pointerleave fires on finger-lift same as it would for a mouse
// and would otherwise wipe the highlight the instant the tap ends. None of
// this shows up in a build, and none of it is reachable from a desktop browser.
describe("touch sticks the hover before it navigates", () => {
  const onMove = js.slice(js.indexOf("function onMove(e) {"), js.indexOf("function onClick(e) {"))
  const onClick = js.slice(js.indexOf("function onClick(e) {"), js.indexOf("function onWheel(e) {"))
  const onLeave = js.slice(
    js.indexOf("function onLeave(e) {"),
    js.indexOf('cv.addEventListener("pointerdown", onTouchDown)'),
  )
  const onTouchDown = js.slice(
    js.indexOf("function onTouchDown(e) {"),
    js.indexOf("function onMove(e) {"),
  )

  test("any contact resolves to the nearest star, not an exact hit", () => {
    assert.match(
      onMove,
      /hovered = e\.pointerType === "touch" \? nearestNode\(x, y\) : nodeAt\(e\)/,
      "onMove no longer gives touch the always-resolves nearestNode pick",
    )
  })

  test("a bare tap sticks the hover immediately, not only after a drag", () => {
    assert.match(
      onTouchDown,
      /if \(e\.pointerType !== "touch"\) return[\s\S]*onMove\(e\)/,
      "pointerdown no longer picks a star on contact — a stationary tap would show nothing",
    )
  })

  test("lifting the finger does not clear the stuck hover", () => {
    assert.match(
      onLeave,
      /pointerType === "touch"\) return/,
      "onLeave clears touch's hover on pointerleave — the stick breaks the instant the tap ends",
    )
  })

  test("a finger on empty sky lets go of the stuck star", () => {
    const src = js.slice(js.indexOf("const TOUCH_REACH"), js.indexOf("// Task 1: a touch device"))
    const make = (s: number) =>
      new Function("nodes", "view", `${src}; return nearestNode`)(
        [
          { x: 0, y: 0, r: 5 },
          { x: 100, y: 0, r: 5 },
        ],
        { s },
      ) as (x: number, y: number) => { x: number } | null
    assert.equal(make(1)(60, 0)?.x, 100, "a touch between stars picks the closer one")
    assert.equal(make(1)(0, 44)?.x, 0, "a touch just off a star's edge still picks it")
    assert.equal(make(1)(0, 60), null, "a touch far from every star still sticks one")
    // reach is in screen px: zoomed in 2x, 30 world px off the edge is 60 on screen
    assert.equal(
      make(2)(0, 35),
      null,
      "reach ignores zoom — a zoomed-in finger reaches further than it looks",
    )
  })

  test("empty sky does not light a room for touch", () => {
    assert.match(
      onMove,
      /if \(!hf && e\.pointerType !== "touch"\)/,
      "touch falls back to the area circles — a room lit from empty sky never clears",
    )
  })

  test("a tap opens the page only after a slide or on the lit star", () => {
    const src = js.slice(js.indexOf("function tapOpens("), js.indexOf("function onTouchDown("))
    const tapOpens = new Function(`${src}; return tapOpens`)() as (
      prior: { node: object | null; slid: boolean } | null,
      hit: object | null,
    ) => boolean
    const a = {},
      b = {}
    assert.equal(
      tapOpens({ node: null, slid: false }, a),
      false,
      "a tap out of the blue opens its star",
    )
    assert.equal(tapOpens(null, a), false, "the first touch of the page opens its star")
    assert.equal(
      tapOpens({ node: b, slid: false }, a),
      false,
      "tapping a new star after a tap opens it",
    )
    assert.equal(
      tapOpens({ node: a, slid: false }, a),
      true,
      "a second tap on the lit star does not open it",
    )
    assert.equal(
      tapOpens({ node: b, slid: true }, a),
      true,
      "a tap after sliding the map does not open it",
    )
    assert.equal(
      tapOpens({ node: null, slid: true }, a),
      false,
      "a slide that let go in empty sky still arms the tap",
    )
    assert.equal(
      tapOpens({ node: a, slid: true }, null),
      false,
      "a tap on empty sky opens something",
    )
  })

  test("a finger a quarter of the brain's height above or below it lets go", () => {
    const src = js.slice(js.indexOf("const LET_GO_BAND"), js.indexOf("function onTouchNear("))
    const inBand = new Function(`${src}; return inLetGoBand`)() as (
      r: { left: number; right: number; top: number; bottom: number; height: number },
      x: number,
      y: number,
    ) => boolean
    const r = { left: 0, right: 200, top: 100, bottom: 300, height: 200 }
    assert.equal(inBand(r, 100, 60), true, "just above the brain keeps the star")
    assert.equal(inBand(r, 100, 340), true, "just below the brain keeps the star")
    assert.equal(inBand(r, 100, 50), true, "the band's top edge keeps the star")
    assert.equal(inBand(r, 100, 49), false, "past a quarter of the height above still lets go")
    assert.equal(inBand(r, 100, 351), false, "past a quarter of the height below still lets go")
    assert.equal(
      inBand(r, 100, 200),
      false,
      "the brain itself is in the band — taps on stars would let go",
    )
    assert.equal(inBand(r, 250, 60), false, "beside the band, outside the brain's width, lets go")
  })

  test("a tap on the tip is never taken as letting go", () => {
    const onTouchNear = js.slice(
      js.indexOf("function onTouchNear("),
      js.indexOf("function onTipClick("),
    )
    assert.match(
      onTouchNear,
      /tip\.contains\(e\.target\)/,
      "the band clears the star before the tip can open it",
    )
    assert.match(js, /window\.addEventListener\("pointerdown", onTouchNear, true\)/)
    assert.match(js, /window\.removeEventListener\("pointerdown", onTouchNear, true\)/)
  })

  test("the lift that ends a slide never opens a page", () => {
    assert.match(
      onClick,
      /if \(!touchSlid && tapOpens\(priorTouch, hovered\)\)/,
      "onClick opens on the lift of a slide — exploring the map would open whatever it ends on",
    )
    assert.match(
      onMove,
      /touchSlid = true/,
      "onMove no longer records that a touch slid across stars",
    )
  })
})

// The hovered-room description is one box in two places: a slab over the mini
// brain on the home page, and the same element centred on a full-screen brain
// in the observatory. Its width is capped in rem, so without a viewport term in
// that cap the phone observatory renders it wider than the screen — a full-bleed
// bar with its text cut off at both edges, which is what the last two attempts
// at this box left behind.
describe("the room description fits the screen", () => {
  const descRules = scss.slice(scss.indexOf("#vb-desc {"), scss.indexOf("@keyframes vb-desc-in"))

  test("the width cap is bounded by the viewport, not by rem alone", () => {
    const cap = descRules.match(/max-width:\s*([^;]+);/)
    assert.ok(cap, "#vb-desc no longer caps its width at all")
    assert.match(
      cap![1],
      /100vw/,
      "the cap dropped its viewport term — on a phone the slab is wider than the screen again",
    )
  })
})

// One slab for the whole sentence, as wide as its longest line. CSS cannot
// size a block to that — a wrapped box is exactly the width it was given, so
// every room used to render the same cap-wide bar. showDesc() measures the
// wrap instead, over a rect per word (inline-block words never merge into one
// line box, and a word mid-rise sits a few px off its neighbours' top).
describe("the description slab is as wide as its longest line", () => {
  // run the real function out of the source, the way the explorer's
  // data-fns are rebuilt — nothing in this file is a module
  const src = js.slice(js.indexOf("function widestLine"), js.indexOf("function folderColor"))
  const widestLine = new Function(`${src}; return widestLine`)() as (
    rects: { top: number; left: number; right: number; width: number }[],
  ) => number
  const rect = (top: number, left: number, right: number) => ({
    top,
    left,
    right,
    width: right - left,
  })

  test("takes the widest line, not the sum of the words", () => {
    const widest = widestLine([
      rect(0, 100, 180), // line 1: 100 -> 300
      rect(0, 186, 300),
      rect(24, 120, 280), // line 2: 120 -> 280, the shorter one
    ])
    assert.equal(widest, 200)
  })

  test("a word mid-rise still counts as part of its line", () => {
    // the per-word animation lifts a word 5px; grouping by exact top would
    // read it as a line of its own and size the slab to that one word
    const widest = widestLine([rect(0, 100, 180), rect(5, 186, 300), rect(24, 120, 280)])
    assert.equal(widest, 200)
  })

  test("nothing laid out measures 0, so the cap is left alone", () => {
    // the band is display:none on a phone: every rect is empty
    assert.equal(widestLine([]), 0)
    assert.equal(widestLine([rect(0, 0, 0)]), 0)
  })
})

// The mini brain keeps its stars inside the painted outline (brainShape). A
// typo in BRAIN_OUTLINE or a flipped inPoly comparison would scatter them over
// the dome or pile them in the middle — nothing else would notice.
describe("brain outline", () => {
  const src = js.slice(
    js.indexOf("const BRAIN_OUTLINE"),
    js.indexOf("// frieze ↔ brain highlight bus"),
  )
  type Pt = [number, number]
  const { pts, inPoly, seatBrain } = new Function(
    `${src}; return { pts: BRAIN_OUTLINE, inPoly, seatBrain }`,
  )() as {
    pts: Pt[]
    inPoly: (pts: Pt[], x: number, y: number) => boolean
    seatBrain: (
      pts: Pt[],
      cx: number,
      cy: number,
      rooms: { key: string; notes: string[] }[],
    ) => { home: Record<string, Pt>; hub: Record<string, Pt> }
  }

  test("the brain's middle and its lobes are inside", () => {
    for (const [x, y] of [
      [690, 330],
      [520, 320],
      [690, 220],
      [860, 360],
      [800, 455],
    ]) {
      assert.ok(inPoly(pts, x, y), `${x},${y} should be inside`)
    }
  })

  test("the dome, the stem and the columns are outside", () => {
    for (const [x, y] of [
      [690, 180],
      [470, 330],
      [700, 520],
      [540, 450],
      [910, 360],
    ]) {
      assert.ok(!inPoly(pts, x, y), `${x},${y} should be outside`)
    }
  })

  // a lopsided vault: one room ten times another, the way the real one is
  const rooms = [
    { key: "~", notes: Array.from({ length: 20 }, (_, i) => `root${i}`) },
    ...[30, 300, 15, 120, 60].map((n, r) => ({
      key: `room${r}`,
      notes: Array.from({ length: n }, (_, i) => `room${r}/n${i}`),
    })),
  ]
  const all = rooms.flatMap((r) => r.notes)
  const { home, hub } = seatBrain(pts, 686, 340, rooms)

  test("every note gets its own seat, inside the brain", () => {
    assert.equal(all.length, 545)
    const seen = new Set<string>()
    for (const slug of all) {
      const [x, y] = home[slug]
      assert.ok(inPoly(pts, x, y), `${slug} at ${x},${y} is outside the brain`)
      seen.add(`${x},${y}`)
    }
    assert.equal(seen.size, all.length, "two notes share a seat")
    for (const r of rooms) assert.ok(inPoly(pts, ...hub[r.key]), `${r.key}'s star is outside`)
  })

  test("the crown is as full as the base: no half of the brain is left empty", () => {
    // split the brain at its seat median height; equal areas must hold equal
    // shares of notes, which a ring of fixed room spots never gave
    const ys = all.map((s) => home[s][1]).sort((a, b) => a - b)
    const top = ys.filter((y) => y < 300).length / ys.length
    const bottom = ys.filter((y) => y > 400).length / ys.length
    assert.ok(top > 0.25, `only ${top} of the notes sit above y 300`)
    assert.ok(bottom > 0.08, `only ${bottom} of the notes sit below y 400`)
  })
})
