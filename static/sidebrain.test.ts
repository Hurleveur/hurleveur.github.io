import { existsSync, readFileSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"
import test from "node:test"
import assert from "node:assert"
import { kin, type Kin } from "../../local-plugins/content-index/src/kin"

// The side brain is DOM the build never sees — vaultbrain.js injects it into
// the right column at runtime. Nothing typechecks it, so these are the two
// seams that fail silently: the mode gate and the plugin it replaces.
const here = dirname(fileURLToPath(import.meta.url))
const js = readFileSync(join(here, "vaultbrain.js"), "utf8")
const config = readFileSync(join(here, "../../quartz.config.yaml"), "utf8")

test("side brain", async (t) => {
  await t.test("leaves the page scrolling under it", () => {
    // wheel-zoom in a 380px panel would eat the scroll of every note page
    assert.ok(
      /if \(!mini && !side\) \{\s*\n\s*cv\.addEventListener\("wheel"/.test(js),
      "wheel/pan is no longer gated on !side — the side brain now steals page scroll",
    )
  })

  await t.test("never doubles the rotunda on the home page", () => {
    assert.match(js, /document\.body\.dataset\.slug === "index"\) return/)
  })

  await t.test("the panel's height rule cannot outrank the overlay", () => {
    // #vb-side #vault-brain is two ids; .vb-expanded is one id + one class, so
    // without the :not() the expanded overlay keeps the panel's 380px box
    const scss = readFileSync(join(here, "../styles/custom.scss"), "utf8")
    assert.match(scss, /#vb-side \{[\s\S]*?#vault-brain:not\(\.vb-expanded\)/)
  })

  await t.test("✦ on a phone or tablet note page opens the drawer, not the overlay", () => {
    // the drawer's mini map is the way in; ✦ jumping straight to the whole
    // vault read as the drawer having been replaced by the observatory
    const click = js.match(/btn\.id = "vb-brain-btn"[\s\S]*?toggleExpand\(wrap, btn\)/)?.[0] ?? ""
    assert.match(click, /if \(!wide\(\) && document\.getElementById\("vb-side"\)\)[\s\S]*?setSideDrawer\(/)
    // and the drawer itself spans the same widths (custom.scss, not just $mobile)
    const scss = readFileSync(join(here, "../styles/custom.scss"), "utf8")
    assert.match(scss, /@media all and not \(\$desktop\) \{\s*body:not\(\[data-slug="index"\]\) #quartz-body \.sidebar\.right \{\s*--side-w/)
  })

  await t.test("⤢ in the phone drawer stays a corner button", () => {
    // the phone entrance rule sets left/bottom/transform; without the reset the
    // drawer's button spans from its top/right insets to those
    const scss = readFileSync(join(here, "../styles/custom.scss"), "utf8")
    const rule = scss.match(/#vb-side #vb-expand \{([\s\S]*?)\n\}/)?.[1] ?? ""
    for (const decl of ["left: auto", "bottom: auto", "transform: none"]) {
      assert.ok(rule.includes(decl), `#vb-side #vb-expand lacks ${decl}`)
    }
  })

  await t.test("a hover in the neighbourhood lights stars, not a section", () => {
    // hlEmit lights a whole room; inside a neighbourhood that is most of the
    // panel, so the hover path must skip it there and light by adjacency
    assert.match(js, /if \(!local && \(target !== hlFolder [^\n]*\) hlEmit/)
    assert.match(js, /const near = hovered \? adj\.get\(hovered\)/)
  })

  await t.test("a room never washes out, its notes do", () => {
    const src = js.match(/const isRoom = \(path\) => (\/.+\/)\.test\(path\)/)
    assert.ok(src, "isRoom is gone — the main categories dim once visited again")
    const isRoom = (p: string) => new Function(`return ${src![1]}`)().test(p)
    for (const p of ["/work/", "work/", "work/index", "/travel/index", "/", ""]) assert.ok(isRoom(p), p)
    for (const p of ["/work", "/work/note", "work/sub/", "about"]) assert.ok(!isRoom(p), p)
    // "./work" is a room too, but the link can't say so: the store never keeps one
    assert.match(js, /isRoom\(location\.pathname\) \? seen\.delete\(here\) : seen\.add\(here\)/)
  })

  await t.test("links that arrive after the first paint still grey", () => {
    // the home intro, outro, whoami card and a folder's guests are fetched,
    // so the paint on nav has already run when their links land
    const after = (fn: string, call: string) => {
      const from = js.indexOf(`function ${fn}(`)
      const to = js.indexOf("\n  }\n", from)
      assert.ok(from > -1 && js.slice(from, to).includes(call), `${fn} never calls ${call}`)
    }
    after("initVaultIntro", "paintSeenLinks(tmp)")
    after("initWhoami", "paintSeenLinks(tmp)")
    after("initFolderAssets", "paintSeenLinks(ul)")
    // a heading anchor points at the page being read, which is always "seen"
    assert.match(js, /path !== location\.pathname && !isRoom\(path\)/)
  })

  await t.test("a page shows the folder notes it is filed under", () => {
    // folder edges only light on hover; in the panel the page's own chain up
    // to its room is drawn at rest, and the folder notes are pulled in for it
    assert.match(js, /near\.add\(f\)\n\s*chain\.add\(f\)/)
    assert.match(js, /if \(folderEdge && !filed\) return/)
    // a note's own link to its folder note must not draw at rest everywhere
    assert.match(js, /links\.push\(\[bySlug\[slug\], bySlug\[l\], l === folderNoteOf\(slug\)\]\)/)
  })

  await t.test("✦ off keeps the map and sends the shelf to the page foot", () => {
    // everything but #vb-side leaves the column, and it runs on every nav,
    // since the SPA morph refills the column from the new page
    assert.match(js, /foot\.append\(\.\.\.\[\.\.\.rail\.children\]\.filter\(\(el\) => el\.id !== "vb-side"\)\)/)
    assert.match(js, /initFolderRail\(\)\n\s*placeShelf\(\)/)
    // the brain itself is never gated on ✦ any more
    assert.doesNotMatch(js, /function initSideBrain[\s\S]{0,500}brain-off/)
  })

  await t.test("the observatory opened from a page shows the whole vault, you in it", () => {
    // local is decided by side alone, which toggleExpand drops; the page's ring
    // must survive that drop through vbFrom, or the full sky loses "you are here"
    assert.match(js, /if \(side\) \{\s*\n\s*const near = new Set\(\)/)
    assert.match(js, /const fromPage = side \|\| wrap\.dataset\.vbFrom === "side"/)
  })

  await t.test("the graph plugin it replaces stays off", () => {
    const block = config.slice(config.indexOf("quartz-community/graph"))
    assert.match(block.slice(0, 120), /enabled: false/)
  })
})

// Task 2: "seen" is a bare localStorage read/write with no server behind it —
// private mode and blocked site data throw on both, and the brain (this
// panel included) still has to render with no stored value at all.
test("seen-page tracking", async (t) => {
  await t.test("a blocked localStorage read still yields a usable set", () => {
    const loadSeen = js.slice(
      js.indexOf("function loadSeen() {"),
      js.indexOf("function markSeen() {"),
    )
    assert.match(loadSeen, /try \{/, "loadSeen no longer guards the localStorage read")
    assert.match(
      loadSeen,
      /catch \(e\) \{\s*\n\s*return new Set\(\)/,
      "loadSeen's catch no longer falls back to an empty set",
    )
  })

  await t.test("a blocked localStorage write is swallowed, not thrown", () => {
    const markSeen = js.slice(
      js.indexOf("function markSeen() {"),
      js.indexOf("function paintSeenLinks() {"),
    )
    assert.match(markSeen, /try \{/, "markSeen no longer guards the localStorage write")
    assert.match(markSeen, /catch \(e\) \{/, "markSeen's write can throw uncaught in private mode")
  })

  await t.test("a seen star desaturates instead of gaining a second color system", () => {
    // reuses n.color/desat rather than a parallel "seen palette" — one hue per
    // note, dimmed, so an unseen star still pops next to it
    assert.match(js, /const col = n\.seen \? desat\(n\.color, [\d.]+\) : n\.color/)
  })
})

// the "Walk on" doors at a note's foot (initNearby) pick from nearby(): run the
// real function out of the source, the way rotunda.test.ts runs widestLine
test("a drawn cover's credit is what the page's styles know it by", () => {
  const covers = readFileSync(join(here, "../../scripts/covers.py"), "utf8")
  const scss = readFileSync(join(here, "../styles/custom.scss"), "utf8")
  const by = [...scss.matchAll(/note-cover\[data-by\^="([^"]+)"\]/g)].map((m) => m[1])
  assert.ok(by.length >= 2, "custom.scss no longer singles out a drawn cover")
  const credit = covers.match(/^CREDIT = "([^"]+)"/m)?.[1]
  assert.ok(credit && by.every((b) => credit.startsWith(b)), `credit is now ${credit}`)
})

test("every room has a picture for its notes without a cover, credited like one", () => {
  const src = js.slice(js.indexOf("const CARVED"), js.indexOf("// where a reader walks on"))
  const [carved, views, pic] = new Function(`${src}; return [CARVED, VIEWS, roomPicture]`)() as [
    object,
    Record<string, [string, number]>,
    (room: string, slug: string, shown: Set<string>, topics?: string[]) => string | null,
  ]
  const rooms = Object.keys(carved)
  assert.strictEqual(rooms.length, 7)
  for (const room of rooms) {
    // three doors to one room, whose notes would all pick the same picture alone
    const alone = ["a", "d", "g"].map((n) => pic(room, `${room}/${n}`, new Set()))
    assert.strictEqual(new Set(alone).size, 1)
    const shown = new Set<string>()
    for (const n of ["a", "d", "g"]) shown.add(pic(room, `${room}/${n}`, shown)!)
    assert.strictEqual(shown.size, 3, `${room} repeats a picture in one row`)
    for (const p of shown)
      assert.ok(existsSync(join(here, p.replace("static/", ""))), `no ${p}: run scripts/rooms.py`)
  }
  // a topic has its own pictures wherever the note hangs, each of its set reached
  assert.ok(Object.keys(views).length >= 11)
  for (const [topic, [set, n]] of Object.entries(views)) {
    const shown = new Set<string>()
    for (let i = 0; i < n; i++) shown.add(pic("travel", "travel/a", shown, ["unknown", topic])!)
    assert.strictEqual(shown.size, n, topic)
    for (const p of shown) {
      assert.ok(p.startsWith(`static/rooms/${set}-`), `${topic} shows ${p}`)
      assert.ok(existsSync(join(here, p.replace("static/", ""))), `no ${p}: run scripts/rooms.py`)
    }
  }
  assert.match(pic("travel", "travel/a", new Set(), ["unknown", "constructor"])!, /travel-\d/)
  assert.strictEqual(pic("chakras", "chakras/a", new Set()), null)
  assert.strictEqual(pic("constructor", "constructor/a", new Set()), null)
  const covers = readFileSync(join(here, "../../scripts/covers.py"), "utf8")
  const credit = covers.match(/^CREDIT = "([^"]+)"/m)?.[1]
  assert.strictEqual(js.match(/const ROOM_CREDIT = "([^"]+)"/)?.[1], credit)
})

test("a room opens on its gateway, a note without a cover on the picture its card showed", () => {
  const a = js.indexOf("const CARVED")
  const pick = js.slice(a, js.indexOf("// where a reader walks on"))
  const b = js.indexOf("function initRoomView")
  const src = js.slice(b, js.indexOf("// popover.inline.ts colours", b))
  const view = (slug: string, clicked: Record<string, string> = {}, topics?: string) => {
    const set: Record<string, string> = {}
    const body = {
      dataset: { slug },
      style: { setProperty: (k: string, v: string) => (set[k] = v) },
    }
    const store = { getItem: (k: string) => clicked[k] ?? null }
    new Function("document", "sessionStorage", `${pick}; ${src}; initRoomView()`)(
      { body, querySelector: () => ({ dataset: { topics } }) },
      store,
    )
    return set["--view"]
  }
  const scss = readFileSync(join(here, "../styles/custom.scss"), "utf8")
  const rooms = scss.match(/^\$rooms: (.+);/m)![1].split(", ")
  assert.strictEqual(rooms.length, 7)
  for (const room of rooms) {
    assert.strictEqual(view(`${room}/index`), `url("/static/rooms/${room}-gate.webp")`)
    assert.ok(
      existsSync(join(here, `rooms/${room}-gate.webp`)),
      `no ${room}-gate: run scripts/rooms.py`,
    )
    assert.match(
      view(`${room}/some/note`),
      new RegExp(`^url\\("/static/rooms/${room}-[123]\\.webp"\\)$`),
    )
  }
  assert.match(view("work/a", {}, "technology business"), /technology-\d/)
  const other = "static/rooms/work-2.webp"
  for (const n of ["a", "b", "c"])
    assert.strictEqual(view(`work/${n}`, { [`vb-view:work/${n}`]: other }), `url("/${other}")`)
  for (const slug of ["index", "chakras", "tags/index", "readme"])
    assert.strictEqual(view(slug), "none", slug)
})

test("a note's nearby doors", async (t) => {
  const src = js.slice(js.indexOf("function nearby"), js.indexOf("// canvas has no ellipsis"))
  const nearby = new Function(`${src}; return nearby`)() as (
    data: Record<string, { links?: string[]; kin?: Kin[] }>,
    me: string,
    max: number,
    rand?: () => number,
    been?: (slug: string) => boolean,
  ) => string[]
  const reason = new Function(`${src}; return doorReason`)() as (
    data: object,
    me: string,
    slug: string,
  ) => { text: string; thread: string }
  const data = {
    index: { links: ["work/a"] },
    "work/index": { links: [] },
    "work/a": { links: ["work/a", "tags/x", "friends/b", "missing/c", "index"] },
    "friends/b": { links: ["work/a"] },
    "travel/d": { links: ["work/a"] },
    "work/e": { links: [] },
    "work/sub/f": { links: [] },
    "tags/x": { links: [] },
  }

  await t.test("links out first, then links in, then shelf-mates", () => {
    assert.deepStrictEqual(nearby(data, "work/a", 9), ["friends/b", "travel/d", "work/e"])
  })

  await t.test("never itself, home, a tag page, a folder note or a deeper shelf", () => {
    const picks = nearby(data, "work/a", 9)
    for (const s of ["work/a", "index", "tags/x", "work/index", "work/sub/f", "missing/c"])
      assert.ok(!picks.includes(s), s)
  })

  await t.test("stops at max, and a top-level note has no shelf", () => {
    assert.deepStrictEqual(nearby(data, "work/a", 2), ["friends/b", "travel/d"])
    assert.deepStrictEqual(nearby({ solo: { links: [] }, other: { links: [] } }, "solo", 3), [])
  })

  await t.test("drawn at random within a tier, never across tiers", () => {
    const many = {
      ...data,
      "work/a": { links: ["friends/b", "travel/d", "work/e"] },
      "friends/g": { links: ["work/a"] },
    }
    const first = nearby(many, "work/a", 3, () => 0.999)
    const other = nearby(many, "work/a", 3, () => 0)
    assert.deepStrictEqual(first, ["friends/b", "travel/d", "work/e"])
    assert.notDeepStrictEqual(other, first)
    assert.deepStrictEqual([...other].sort(), [...first].sort())
    // a backlink only fills what the links leave
    assert.ok(!nearby(many, "work/a", 3, () => 0).includes("friends/g"))
  })

  // notes that share a theme (scripts/themes.py) come between the note's own links and its
  // backlinks. The real matcher (kin.ts) feeds the real nearby()
  const about = (themes: string[], content = "", links: string[] = []) => ({
    title: "",
    links,
    themes,
    content,
  })
  const themed: Record<string, ReturnType<typeof about>> = {
    "library/a": about(["being heard", "habits"], "a negotiator listens to hostage takers"),
    "library/near": about(["being heard"], "the negotiator listens, then asks"),
    "library/next": about(["habits"], "a negotiator plans the morning"),
    "library/third": about(["habits"], "the morning after the hostage film"),
    "library/far": about(["habits"], "running shoes"),
    "work/far": about(["habits"], "writing code daily"),
    "travel/back": about([], "", ["library/a"]),
    "travel/alike": about([], "a negotiator listens to hostage takers"),
    "friends/b": about([], "tea"),
    "friends/c": about([], "rain"),
    // a word a third of the notes use is dropped as grammar: these keep "negotiator" rare
    ...Object.fromEntries([..."defghijklm"].map((c) => [`meaning/${c}`, about([], c.repeat(4))])),
  }
  const matched = (notes: typeof themed) => {
    const found = kin(new Map(Object.entries(notes)))
    return Object.fromEntries(
      Object.entries(notes).map(([s, n]) => [s, { links: n.links, kin: found.get(s) }]),
    )
  }

  await t.test("the closest text first, and the best match in another room beside them", () => {
    assert.deepStrictEqual(matched(themed)["library/a"].kin, [
      ["library/near", "being heard"],
      ["library/third", "habits"], // "hostage" is rarer than "negotiator"
      ["library/next", "habits"],
      ["work/far", "habits"],
    ])
    // the same words without a shared theme match nothing
    assert.strictEqual(matched(themed)["travel/alike"].kin, undefined)
  })

  await t.test("a shared theme opens a door even past a full set of links", () => {
    const links = ["friends/b", "friends/c", "library/next"]
    const full = matched({ ...themed, "library/a": { ...themed["library/a"], links } })
    // a linked note leaves its place in the matches to one not linked yet
    assert.ok(!full["library/a"].kin!.some(([s]) => links.includes(s)))
    for (const rand of [() => 0, () => 0.5, () => 0.999]) {
      const picks = nearby(full, "library/a", 3, rand)
      assert.strictEqual(picks.length, 3)
      assert.ok(picks.slice(0, 2).every((s) => links.includes(s)))
      assert.strictEqual(picks[2], "library/near")
    }
  })

  await t.test("a door already walked through gives its place to one of the same kind", () => {
    const site = matched(themed)
    const been = (s: string) => s === "library/near"
    // still two matches and one in another room; the seen one only returns when they run out
    assert.deepStrictEqual(
      nearby(site, "library/a", 3, () => 0, been),
      ["library/third", "library/next", "work/far"],
    )
    // everything seen is the order nobody has seen
    assert.deepStrictEqual(
      nearby(
        site,
        "library/a",
        3,
        () => 0,
        () => true,
      ),
      nearby(site, "library/a", 3, () => 0),
    )
    // a written link is not given up for a folder neighbour
    const own = { "work/a": { links: ["travel/d"] }, "work/b": {}, "travel/d": {} }
    assert.strictEqual(
      nearby(
        own,
        "work/a",
        3,
        () => 0,
        (s) => s === "travel/d",
      )[0],
      "travel/d",
    )
  })

  await t.test("every door says why it is there, in the brain's own threads", () => {
    const site = {
      "library/a": { links: ["work/b"], kin: [["travel/c", "habits"]] },
      "work/b": { links: ["library/a"] },
      "travel/c": { links: ["library/a"] },
      "friends/d": { links: ["library/a"] },
      "library/e": { links: [] },
    }
    const why = (s: string) => reason(site, "library/a", s)
    assert.deepStrictEqual(why("work/b"), { text: "linked in this note", thread: "link" })
    assert.deepStrictEqual(why("travel/c"), { text: "both on habits", thread: "idea" })
    assert.deepStrictEqual(why("friends/d"), { text: "links here", thread: "link" })
    assert.deepStrictEqual(why("library/e"), { text: "from the same shelf", thread: "" })
  })

  await t.test("one door in another room, then backlinks", () => {
    const site = matched(themed)
    assert.deepStrictEqual(nearby(site, "library/a", 3), [
      "library/near",
      "library/third",
      "work/far",
    ])
    const all = nearby(site, "library/a", 9)
    assert.ok(all.indexOf("travel/back") > all.indexOf("library/next"))
  })

  await t.test("the reason is the rarest theme the two share, in any case", () => {
    const two = matched({ ...themed, "work/two": about(["Habits", "Being heard"], "hostage") })
    const on = new Map(two["library/a"].kin)
    assert.strictEqual(on.get("work/two"), "being heard")
  })

  await t.test("the brain draws each match once, and never over a written link", () => {
    const ideaPairs = new Function(`${src}; return ideaPairs`)() as (
      d: object,
      slugs: string[],
    ) => [string, string, string, boolean][]
    const site = {
      a: {
        links: ["c"],
        kin: [
          ["b", "habits"],
          ["gone", "habits"],
        ],
      },
      b: {
        links: [],
        kin: [
          ["a", "habits"],
          ["c", "being heard"],
        ],
      },
      c: {
        links: [],
        kin: [
          ["a", "habits"],
          ["b", "being heard"],
        ],
      },
      d: { links: [] },
    }
    // the last value: whether either is the other's closest match, drawn at rest
    assert.deepStrictEqual(ideaPairs(site, ["a", "b", "c", "d"]), [
      ["a", "b", "habits", true],
      ["b", "c", "being heard", false],
    ])
  })

  await t.test("a carved room walks on to its frieze neighbours, round the ring", () => {
    const hall = {
      ...data,
      "alignment/index": { links: ["work/a"] },
      "meaning/index": {},
      "travel/index": {},
    }
    assert.deepStrictEqual(nearby(hall, "work/index", 3), ["alignment/index", "travel/index"])
    assert.deepStrictEqual(nearby(hall, "alignment/index", 3), ["meaning/index", "work/index"])
    // an unpublished neighbour is skipped, a deeper folder note keeps the note rule
    assert.deepStrictEqual(nearby(data, "work/index", 3), [])
    assert.deepStrictEqual(nearby(hall, "work/sub/index", 3), ["work/sub/f"])
  })

  await t.test("home's dice redraws three distinct doors under the whoami card", () => {
    const shuffle = new Function(`${src}; return shuffle`)() as <T>(a: T[]) => T[]
    const list = ["a", "b", "c", "d", "e"]
    const drawn = shuffle([...list])
    assert.deepStrictEqual([...drawn].sort(), list)
    const home = js.slice(
      js.indexOf("async function initRandomNote()"),
      js.indexOf("// room ambience"),
    )
    assert.match(home, /doorCards\(data, shuffle\(\[\.\.\.pool\]\)\.slice\(0, 3\)/)
    assert.match(home, /nav \? nav\.replaceWith\(fresh\) : card\.after\(fresh\)/)
  })

  await t.test("a link to a folder's name reaches its folder note", () => {
    const fileLinks = new Function(`${src}; return fileLinks`)() as (
      d: Record<string, { links?: string[] }>,
    ) => Record<string, { links?: string[] }>
    const shared = { links: ["library", "friends/meaning", "nowhere"] }
    const out = fileLinks({ note: shared, "library/index": {}, "friends/meaning": {} })
    assert.deepStrictEqual(out.note.links, ["library/index", "friends/meaning", "nowhere"])
    // the page's own index object is shared with search: never edited in place
    assert.deepStrictEqual(shared.links, ["library", "friends/meaning", "nowhere"])
    assert.match(js, /return fileLinks\(data\)/)
  })

  await t.test("runs on every note page, after anything fetched lands", () => {
    assert.equal(
      js.match(/^\s*initNearby\(\)$/gm)?.length,
      2,
      "initNearby must run on load and on nav",
    )
  })
})

test("a preview takes its own room's colour", () => {
  // the hook is a window global between two scripts; rename either side and every
  // preview silently falls back to the page's room colour
  const popover = readFileSync(join(here, "../components/scripts/popover.inline.ts"), "utf8")
  assert.match(js, /window\.vbRoomColor = folderColor/)
  assert.match(popover, /window\.vbRoomColor\(room\)/)
  assert.match(popover, /querySelector<HTMLElement>\("\.room-plaque"\)\?\.dataset\.room/)
})

test("the note's date reaches the side panel's caption", () => {
  // the fork renders the date hidden and vaultbrain.js copies it; rename either
  // side and the date silently vanishes from every page
  const meta = readFileSync(
    join(here, "../../local-plugins/content-meta/src/components/ContentMeta.tsx"),
    "utf8",
  )
  assert.match(meta, /<p class="note-date">\{dated\}<\/p>/)
  assert.match(js, /querySelector\("\.page-header \.note-date time"\)/)
})

test("the Work room's cards read their line from the note's description", () => {
  // the markup lives in the vault (Work/Work.md), so nothing in the repo would
  // notice the init falling off the nav list and the cards freezing on their copy
  const calls = js.match(/^\s*initWorkCards\(\)$/gm) ?? []
  assert.equal(calls.length, 2, "called on first load and on every nav")
  assert.match(js, /querySelectorAll\("\[data-desc-of\]"\)/)
  assert.match(js, /data\[el\.dataset\.descOf\]\?\.description/)
})
