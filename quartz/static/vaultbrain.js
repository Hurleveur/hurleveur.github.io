/* Loci vault brain — canvas constellation fed by the build's contentIndex.json.
   Nodes = published notes, edges = real wikilinks, colors = top-level folder.
   Re-inits on Quartz's SPA "nav" event; nothing here is arranged by hand. */
(function () {
  "use strict"

  // top-level folder -> color. Known sections get a hand-picked, fitting hue
  // (keyed by lowercase folder slug) so no two neighbours collide; any folder
  // not listed falls back to a stable hash pick from the palette.
  const PALETTE = ["#9b7ede", "#d4a94e", "#6ab7e0", "#ef7b6d", "#7fb069", "#4ecdc4", "#e0a1c9", "#8fa6d4"]
  // chakra scheme, root -> crown: red · orange · yellow · green · blue · indigo · violet,
  // in muted mineral pigments (vermilion, saffron, ochre, malachite, lapis) rather
  // than screen-bright hues, which read as a game over the painted rotunda.
  // Renders of the alternatives: design/brain-palette/.
  const COLORS = {
    alignment: "#b8513f", // root — grounding / foundation
    travel: "#c47a3c",     // sacral — experience / exploration
    work: "#c9a24a",       // solar plexus — will / action
    friends: "#6e9468",    // heart — connection
    shared: "#4f7aa6",     // throat — media / communication (tv + clippings)
    library: "#53579a",    // third eye — knowledge / insight
    meaning: "#86679f",    // crown — purpose / spirit
  }

  // the rooms read root -> crown wherever they are listed: the frieze along the
  // rotunda and the doors under the hero. Anything outside the chakra scheme
  // follows, alphabetically, so a new folder never jumps the seven.
  const CHAKRA = Object.keys(COLORS)
  function chakraSort(a, b) {
    const ia = CHAKRA.indexOf(a.toLowerCase())
    const ib = CHAKRA.indexOf(b.toLowerCase())
    if (ia !== ib) return (ia < 0 ? CHAKRA.length : ia) - (ib < 0 ? CHAKRA.length : ib)
    return a.localeCompare(b)
  }

  // widest laid-out line in a run of client rects, used to size the room
  // description's slab (showDesc below). There is a rect per word, not per
  // line — the words are inline-block, so they never merge into one line box,
  // and a word mid-rise sits a few px off its neighbours' top. So group by
  // top with well under a line of tolerance, and take the widest group.
  function widestLine(rects) {
    const lines = []
    for (const b of rects) {
      if (!b.width) continue
      const line = lines.find((l) => Math.abs(l.top - b.top) < 10)
      if (line) {
        line.left = Math.min(line.left, b.left)
        line.right = Math.max(line.right, b.right)
      } else lines.push({ top: b.top, left: b.left, right: b.right })
    }
    return Math.max(0, ...lines.map((l) => l.right - l.left))
  }

  function folderColor(folder) {
    const key = folder.toLowerCase()
    if (COLORS[key]) return COLORS[key]
    let h = 0
    for (let i = 0; i < folder.length; i++) h = (h * 31 + folder.charCodeAt(i)) >>> 0
    return PALETTE[h % PALETTE.length]
  }

  // [x, y, width, height] of each word's mask, rotunda.png px
  const CARVED = {
    alignment: [172, 180, 104, 98],
    work: [278, 262, 59, 52],
    travel: [340, 295, 70, 46],
    friends: [413, 321, 75, 40],
    shared: [902, 317, 86, 43],
    library: [997, 270, 101, 64],
    meaning: [1095, 184, 102, 101],
  }
  // the bays between the columns, each open on its room: the box static/bays/<room>.webp
  // covers and the openings a pointer can enter, rotunda.png px. Printed by scripts/bays.py.
  // prettier-ignore
  const BAYS = {
    alignment: { box: [111, 303, 139, 448], bays: ["171.5,327 222.5,346 216,400 210.5,450 202,500 193.5,550 189.5,592 184,595 184,601 138.5,601 140.5,575 145.5,550 149,500 157,450 164,400"] },
    work: { box: [209, 332, 137, 418], bays: ["261,357 320.5,374 316,400 309.5,450 303,500 299.5,550 297,587 293.5,592 291,600 239,600 236,591 236.5,588 241.5,550 246,500 250.5,450 256,400"] },
    travel: { box: [305, 356, 135, 393], bays: ["349,382 412.5,391 411.5,400 406,450 401,500 398,550 395.5,584 392,590 390.5,598 337.5,599 335,592 333,588 336.5,550 340,500 344,450 347.5,400"] },
    friends: { box: [396, 361, 130, 386], bays: ["436,387 499,396 496,450 492.5,500 490.5,550 487.5,582 484,587 484,597 434,597 428,594 425,585 426,550 429,500 431.5,450 435.5,400"] },
    shared: { box: [855, 361, 125, 386], bays: ["884,419 887,412 889.5,404 890.5,396 942.5,387 944,400 946,450 949,500 951,550 953,582 950.5,586 950.5,596 894.5,597 894,586 890.5,582 889,550 886,500 884,450"] },
    library: { box: [939, 350, 134, 399], bays: ["966,388 1031,375 1032.5,400 1036,450 1040,500 1043,550 1045,586 1042.5,590 1041,599 987,597 985,587 982,582 980,550 977,500 973,450 968,400"] },
    meaning: { box: [1033, 305, 234, 448], bays: ["1059.5,373 1121.5,355 1124.5,400 1129,450 1134,500 1139,550 1143,590 1140,596 1138,602 1087,600 1084,592 1080.5,586 1078,550 1074,500 1069,450 1064,400", "1157,346 1209,329 1216,400 1221,450 1226,500 1234,550 1240,599 1237,603 1198,603 1194,597 1191,590 1184.5,550 1175.5,500 1170,450 1164,400"] },
    pollinate: { box: [488, 379, 103, 365], bays: ["517,400 526,403 540,404 566,403 565.5,450 565,500 564.5,550 564,584 562,587 562,594 518,594 518,587 514.5,583 515,550 516,500 517,450"] },
    chakras: { box: [630, 435, 117, 299], bays: ["656,480 658,471 663,464 670,459 679,455 687,453.5 693,461 702,470 709,479 715,488 721,500 721,550 721,590.5 655.5,590.5 656,550"] },
    compendium: { box: [786, 423, 106, 320], bays: ["812,484 823,477 833,466 841,452 845,442 863,440 864,470 865,500 866,550 867,583 863,586 863,594 815,594 815,587 813,583 812.5,550 812,500"] },
    pauseai: { box: [286, 162, 112, 112], bays: ["340,187 371,213 349,253 309,222"] },
    virusion: { box: [988, 155, 112, 112], bays: ["1045,180 1081,214 1036,247 1017,205"] },
    clippy: { box: [236, 120, 112, 112], bays: ["291,142 323,173 294,212 260,177"] },
    seneca: { box: [1040, 110, 112, 112], bays: ["1093,132 1129,167 1098,205 1067,161"] },
    light: { box: [440, 0, 500, 768], bays: ["585,72 598,36 636,10 689,2 742,10 780,36 794,72 806,130 824,198 556,198 572,130"] },
  }
  // the three openings behind the brain, the rosettes in the dome's coffers and its light lead to
  // pages, not rooms: where to, and what a hover says of them.
  // `note` is the page's slug, whose own description is said and without which there is no door
  const DOORS = {
    pollinate: {
      href: "/meaning/world-change/change-the-world",
      label: "Pollinate Web",
      say: "Pollinate Web: how to change the world",
      tint: "#86679f",
    },
    chakras: { href: "/chakras", label: "Chakras", note: "chakras", tint: "#c9a24a" },
    compendium: {
      href: "/knowledge-compendium",
      label: "Human Knowledge Compendium",
      say: "The Compendium: fifty plates of knowledge",
      tint: "#c9a24a",
    },
    pauseai: {
      href: "https://pauseai.be",
      label: "PauseAI Belgium",
      say: "PauseAI Belgium",
      tint: "#d93d1a",
      tab: true,
    },
    virusion: {
      href: "/static/virusion/",
      label: "Virusion, a browser game (in French)",
      say: "Virusion: an old game of mine, in French",
      tint: "#8d7a94",
      tab: true, // its scripts only start in a page of their own
    },
    clippy: {
      href: "https://youtu.be/2_Dtmpe9qaQ",
      label: "It looks like you're building a memory palace. Need help?",
      say: "It looks like you're building a memory palace. Need help?",
      tint: "#7f9dbb",
      tab: true,
    },
    seneca: {
      href: "/alignment/on-the-shortness-of-time",
      label: "On the shortness of time",
      note: "alignment/on-the-shortness-of-time",
      tint: "#c9a24a",
    },
    light: {
      href: "/meaning/god",
      label: "God",
      say: "Beyond religion, what does it mean to be closer to God?",
      tint: "#c9a24a",
    },
  }
  const doorOf = (slug) => Object.keys(DOORS).find((k) => DOORS[k].href === "/" + slug) || null
  // whether a room is lit by what the highlight bus names: itself, or the chakras, which are all seven
  const lights = (lit, name) => lit === name || (lit === "chakras" && name.toLowerCase() in COLORS)
  // the rooms' own pictures are drawn like the covers, and say so the same way
  const ROOM_CREDIT = "Drawn by a local AI (Z-Image-Turbo), run on my own machine"

  // topic -> the set of pictures that speaks of it, and how many it holds
  // (scripts/rooms.py); a room's set stands for the topic it is about
  const VIEWS = {
    technology: ["technology", 5],
    ai: ["technology", 5],
    cybersecurity: ["technology", 5],
    philosophy: ["philosophy", 5],
    communication: ["communication", 3],
    psychology: ["psychology", 3],
    creativity: ["creativity", 3],
    personaldevelopment: ["alignment", 3],
    business: ["work", 3],
    travel: ["travel", 3],
    relationships: ["friends", 3],
    society: ["shared", 3],
    spirituality: ["meaning", 3],
  }

  // a picture of the note's first topic, or of its room when no topic has any:
  // always the same for a note unless the row already shows it; null for a
  // folder that is not one of the seven rooms
  function roomPicture(room, slug, shown, topics) {
    if (!Object.hasOwn(CARVED, room)) return null
    const topic = (topics || []).find((t) => Object.hasOwn(VIEWS, t))
    const [set, n] = topic ? VIEWS[topic] : [room, 3]
    let h = 0
    for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0
    const all = Array.from({ length: n }, (_, i) => `static/rooms/${set}-${((h + i) % n) + 1}.webp`)
    return all.find((p) => !shown.has(p)) || all[0]
  }

  // where a reader walks on from the foot of a note (initNearby): what it links
  // to, then the notes on the same idea (kin, matched at build by the
  // content-index fork's kin.ts, closest first), then what links to it, then its
  // shelf-mates in the same folder; never itself, home or a tag page; drawn at
  // random within each of those tiers, so a revisit opens other doors. One door
  // is always kept for kin when there is any, in another room if one has it. A
  // room carved in the frieze walks on to the rooms either side of it instead,
  // the hall a ring. data is the content index.
  // been(slug): a door the visitor has walked through goes behind the others of its own kind
  function nearby(data, me, max, rand = Math.random, been = () => false) {
    // the frieze left to right, as CARVED places it
    const hall = ["alignment", "work", "travel", "friends", "shared", "library", "meaning"]
    const at = hall.findIndex((r) => me === r + "/index")
    if (at >= 0)
      return [hall[(at + hall.length - 1) % hall.length], hall[(at + 1) % hall.length]]
        .map((r) => r + "/index")
        .filter((s) => data[s])
        .slice(0, max)
    const shelf = me.slice(0, me.lastIndexOf("/") + 1)
    const slugs = Object.keys(data)
    const ok = (s) => s !== me && s !== "index" && data[s] && !s.startsWith("tags/")
    const fresh = (list) => [...list].sort((a, b) => been(a) - been(b))
    const shuffled = (list) => fresh(shuffle([...new Set(list.filter(ok))], rand))
    const links = shuffled(data[me]?.links || [])
    const same = fresh(
      (data[me]?.kin || []).map(([s]) => s).filter((s) => ok(s) && !links.includes(s)),
    )
    const lead = [...links.slice(0, same.length ? max - 1 : max), ...same].slice(0, max)
    const room = (s) => s.split("/")[0]
    if (same.length && lead.every((s) => room(s) === room(me))) {
      const away = same.find((s) => room(s) !== room(me))
      if (away) lead[lead.length - 1] = away
    }
    const picks = [
      ...lead,
      ...links,
      ...same,
      ...shuffled(slugs.filter((s) => (data[s].links || []).includes(me))),
      ...shuffled(
        slugs.filter((s) => {
          const rest = s.slice(shelf.length)
          return shelf && s.startsWith(shelf) && !rest.includes("/") && rest !== "index"
        }),
      ),
    ]
    return [...new Set(picks)].slice(0, max)
  }

  // the brain's idea threads: every pair kin matched, once, unless a written link
  // already joins the two. [slug, slug, the theme they share, whether either is
  // the other's closest match]
  function ideaPairs(data, slugs) {
    const inSky = new Set(slugs)
    const joined = new Set()
    const key = (a, b) => (a < b ? a + "\n" + b : b + "\n" + a)
    for (const s of slugs) for (const l of data[s].links || []) joined.add(key(s, l))
    const pairs = []
    for (const s of slugs) {
      for (const [k, on] of data[s].kin || []) {
        if (!inSky.has(k) || joined.has(key(s, k))) continue
        joined.add(key(s, k))
        const closest = data[s].kin[0][0] === k || data[k].kin?.[0][0] === s
        pairs.push([s, k, on, closest])
      }
    }
    return pairs
  }

  // Fisher-Yates, in place; rand is injectable so tests can pin the order
  function shuffle(a, rand = Math.random) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  // [[Library]] reaches the index as "library", while a folder note's slug is
  // library/index (markdownLinkResolution: shortest), so the link pointed at
  // nothing. Point such links at the folder note; an entry that changes is
  // replaced, never edited, since the index is shared with search.
  function fileLinks(data) {
    const fix = (l) => (!data[l] && data[l + "/index"] ? l + "/index" : l)
    for (const [s, v] of Object.entries(data))
      if ((v.links || []).some((l) => fix(l) !== l)) data[s] = { ...v, links: v.links.map(fix) }
    return data
  }

  // why a door is there, and the thread the brain draws between the two notes:
  // dashed for a shared idea, solid for a written link, none for a shelf-mate
  function doorReason(data, me, s) {
    const on = (data[me]?.kin || []).find(([k]) => k === s)?.[1]
    if ((data[me]?.links || []).includes(s)) return { text: "linked in this note", thread: "link" }
    if (on) return { text: "both on " + on, thread: "idea" }
    if ((data[s]?.links || []).includes(me)) return { text: "links here", thread: "link" }
    return { text: "from the same shelf", thread: "" }
  }

  // canvas has no ellipsis of its own — a title long enough to collide with
  // its neighbour is cut here, and the hover tip still carries the whole thing
  const short = (s) => (s.length > 22 ? s.slice(0, 21) + "…" : s)

  // lerp a hex toward white by t (0..1) — lighten while keeping the hue.
  function lighten(hex, t) {
    const n = parseInt(hex.slice(1), 16)
    const r = n >> 16, g = (n >> 8) & 255, b = n & 255
    const f = (v) => Math.round(v + (255 - v) * t)
    return "#" + [f(r), f(g), f(b)].map((x) => x.toString(16).padStart(2, "0")).join("")
  }

  // scale a hex toward black by t (0..1), keeping the hue
  function darken(hex, t) {
    const n = parseInt(hex.slice(1), 16)
    const hx = (v) => ("0" + Math.round(v * (1 - t)).toString(16)).slice(-2)
    return "#" + hx(n >> 16) + hx((n >> 8) & 255) + hx(n & 255)
  }

  // lerp a hex toward its own grayscale value by t — real desaturation, not a
  // wash of white, so a seen star (Task 2) goes near-grey and a colorful
  // unseen one still pops next to it. A negative t pushes away from grey:
  // the rotunda's lit stars by day, vivid on the white glass.
  function desat(hex, t) {
    const n = parseInt(hex.slice(1), 16)
    const r = n >> 16, g = (n >> 8) & 255, b = n & 255
    const gray = r * 0.3 + g * 0.59 + b * 0.11
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + (gray - v) * t)))
    return "#" + [f(r), f(g), f(b)].map((x) => x.toString(16).padStart(2, "0")).join("")
  }

  // note color = its section's chakra hue, tinted lighter by sub-folder so
  // sub-groups read by shade. Section stars/legend keep the base hue (sub=null).
  // Tint step comes from the sub-folder's sorted position within its section
  // (not a free hash) so two sub-folders never collide on the same shade. The
  // tints pop on the dark constellation and hold their hue on the pale day sky.
  // ponytail: 7 distinct steps, wraps past 7 sub-folders in one section.
  const TINTS = [0.24, 0.12, 0.33, 0.06, 0.42, 0.18, 0.3]

  // the painted brain's outline in rotunda.png px (1376x768): cerebrum and
  // cerebellum, the stem left out. Traced by hand — the brain is translucent
  // over the dome, so no threshold finds its edge. The rotunda's mini brain
  // lays its rooms out inside it and keeps every star in it (brainShape).
  const BRAIN_OUTLINE = [
    [487, 330], [492, 295], [515, 260], [545, 237], [590, 220], [640, 210], [680, 206],
    [730, 210], [780, 220], [820, 240], [855, 275], [877, 315], [886, 360], [882, 400],
    [865, 430], [840, 465], [790, 475], [730, 450], [690, 442], [630, 445], [600, 430],
    [580, 400], [540, 400], [505, 375], [490, 350],
  ]
  // even-odd ray cast: is (x, y) inside the polygon pts
  function inPoly(pts, x, y) {
    let inside = false
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
    }
    return inside
  }
  // one seat per note, spread evenly over the outline pts, so the cloud fills
  // the brain however the notes divide between rooms. Seats sit on a hex grid
  // sized to the note count (shrunk until enough fit, each seat a half-step
  // clear of the edge). The centre group (rooms[0] when its key is "~") takes
  // the seats nearest the middle; the other rooms, in ring order, take slices
  // of the rest by angle, each slice as large as the room, the first one
  // centred on 12 o'clock like the old ring. A room's star sits at its slice's
  // mean. rooms: [{ key, notes: [slug] }] -> { home: {slug: [x, y]}, hub: {key: [x, y]} }
  function seatBrain(pts, cx, cy, rooms) {
    const N = rooms.reduce((a, r) => a + r.notes.length, 0)
    const home = {}, hub = {}
    if (!N) return { home, hub }
    let area = 0
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++)
      area += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1])
    area = Math.abs(area) / 2
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    let s = Math.sqrt(area / N), seats = []
    for (let tries = 0; tries < 30 && seats.length < N; tries++, s *= 0.94) {
      seats = []
      const h = s * 0.866, e = s * 0.5
      for (let r = 0, y = y0 + e; y < y1; r++, y += h)
        for (let x = x0 + e + (r % 2) * e; x < x1; x += s)
          if (inPoly(pts, x, y) && inPoly(pts, x - e, y) && inPoly(pts, x + e, y) &&
              inPoly(pts, x, y - e) && inPoly(pts, x, y + e)) seats.push([x, y])
    }
    const M = seats.length
    const fill = (key, notes, mine) => {
      notes.forEach((slug, i) => (home[slug] = mine[Math.floor(((i + 0.5) * mine.length) / notes.length)]))
      hub[key] = mine.length
        ? [mine.reduce((a, p) => a + p[0], 0) / mine.length, mine.reduce((a, p) => a + p[1], 0) / mine.length]
        : [cx, cy]
    }
    let rest = seats, ring = rooms
    if (rooms[0] && rooms[0].key === "~") {
      const k = Math.round((M * rooms[0].notes.length) / N)
      rest = seats.slice().sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy))
      fill("~", rooms[0].notes, rest.slice(0, k))
      rest = rest.slice(k)
      ring = rooms.slice(1)
    }
    const ang = (p) => (Math.atan2(p[1] - cy, p[0] - cx) + Math.PI / 2 + 4 * Math.PI) % (2 * Math.PI)
    rest = rest.slice().sort((a, b) => ang(a) - ang(b))
    const left = ring.reduce((a, r) => a + r.notes.length, 0)
    const sizes = ring.map((r) => Math.round((rest.length * r.notes.length) / (left || 1)))
    if (sizes.length) sizes[sizes.length - 1] = rest.length - sizes.slice(0, -1).reduce((a, b) => a + b, 0)
    // rotate so the first room's slice straddles 12 o'clock
    const shift = Math.floor((sizes[0] || 0) / 2)
    rest = rest.slice(rest.length - shift).concat(rest.slice(0, rest.length - shift))
    let at = 0
    ring.forEach((r, i) => {
      fill(r.key, r.notes, rest.slice(at, (at += sizes[i])))
    })
    return { home, hub }
  }

  // frieze ↔ brain highlight bus: hovering a frieze word lights that section's
  // stars, hovering a star lights its frieze word. detail = folder or null.
  // ev.soft marks the idle tour in initFrieze rather than a pointer: the same
  // highlight at SOFT_HL strength, so the rooms it is not on stay readable
  // instead of being pushed down the way a real hover pushes them.
  const SOFT_HL = 0.5
  // ev.door is the opening (DOORS) a hovered star's page has in the hall.
  function hlEmit(folder, soft, door) {
    const ev = new CustomEvent("vb-folder-hl", { detail: folder })
    ev.soft = !!soft
    ev.door = door || null
    window.dispatchEvent(ev)
  }

  // canvas colors follow the theme: Quartz's darkmode script stamps saved-theme
  // on <html> and fires "themechange". Day = ink on pale sky, night = starlight.
  // The home rotunda follows too: by day its brain is the white glass one
  // (rotunda.webp), where bright stars wash out, so it takes the day discs;
  // at night the dark brain (rotunda-night.webp) is their sky.
  function skyColors() {
    const day = document.documentElement.getAttribute("saved-theme") === "light"
    return day
      ? {
          day: true,
          star: "#333c5c",
          link: "rgba(51,60,92,.18)",
          label: "rgba(32,39,65,.92)",
          sub: "rgba(95,107,142,.95)",
          root: "#5f6b8e",
        }
      : {
          star: "#dfe3f2",
          link: "rgba(223,227,242,.14)",
          label: "rgba(223,227,242,.92)",
          sub: "rgba(139,147,184,.9)",
          root: "#dfe3f2",
        }
  }

  // contentIndex knows notes; assetIndex (Assets emitter) knows published
  // html/pdf. Merge so the map, legend, doors and folder pages see both.
  async function loadIndex() {
    // fetchData is the page's own parse (renderPage); a copy, because the
    // assets merged below must not reach the explorer and search sharing it
    const data = { ...(await fetchData) }
    try {
      const assets = await fetch("/static/assetIndex.json").then((r) => r.json())
      for (const a of assets) {
        if (!data[a.slug]) data[a.slug] = { title: a.title, links: [], asset: true }
      }
    } catch (e) {
      /* no published assets */
    }
    return fileLinks(data)
  }

  // Task 2 storage key: normalize a URL pathname or a contentIndex slug to the
  // same string, so "seen" recorded from one shape matches it checked from
  // the other (a folder note's own slug carries "/index", the link to it and
  // the pretty URL visiting it don't).
  function normSlug(pathOrSlug) {
    let s = decodeURIComponent(pathOrSlug).replace(/^\/|\/$/g, "")
    if (s.endsWith("/index")) s = s.slice(0, -6)
    return s === "index" ? "" : s
  }

  // bounded, local-only: one JSON array of normalized slugs under one key.
  // Every read/write is wrapped — private mode and blocked site data throw,
  // and the brain/links must still render with no stored value at all.
  const SEEN_KEY = "vb-seen"
  function loadSeen() {
    try {
      return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"))
    } catch (e) {
      return new Set()
    }
  }
  // called on every pageview, including a soft SPA nav — hooked into the same
  // "nav" lifecycle every other inline init runs from, at the bottom of the file.
  function markSeen() {
    try {
      const seen = loadSeen()
      // a room is linked as "./work" as often as "./work/", so the link can't
      // say it is one: never store a room, and drop one an older build stored
      const here = normSlug(location.pathname)
      isRoom(location.pathname) ? seen.delete(here) : seen.add(here)
      localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]))
    } catch (e) {
      /* private mode / storage blocked — the page still renders, just unmarked */
    }
  }
  // washes out in-page links to pages already opened. :visited can't be read
  // (getComputedStyle/querySelector deliberately lie) or even matched
  // reliably — Chrome 136+ partitions it per top-level site — so this reads
  // the plain localStorage slug set and toggles a real class instead.
  // the main categories never wash out: a room is a door you keep walking
  // back through, not a page you have read. A room is a top-level folder,
  // linked as "/work/", "work/" or "work/index" (a top-level note has no slash),
  // or home itself
  const isRoom = (path) => /^\/?([^/]+\/(index)?)?$/.test(path)
  // root: content fetched after the first paint (home intro, whoami, folder
  // guests) is painted by its own injector, or its links never grey
  function paintSeenLinks(root = document) {
    const seen = loadSeen()
    root.querySelectorAll("a.internal").forEach((a) => {
      try {
        const path = new URL(a.href, location.href).pathname
        // a link to this very page (a heading anchor) is not a page you went to
        const was = path !== location.pathname && !isRoom(path) && seen.has(normSlug(path))
        a.classList.toggle("vb-seen", was)
      } catch (e) {
        /* malformed href */
      }
    })
  }

  // per-world ambience: slug prefix -> SoundCloud track URL, played through
  // an offscreen widget iframe. First matching prefix wins; "" is the
  // fallback.
  const AMBIENCE = [
    ["alignment", "https://soundcloud.com/user-257190615/sets/imagine-dragon-natural"],
    ["friends", "https://soundcloud.com/nicolas-peyrac/il-suffirait"],
    ["meaning", "https://soundcloud.com/pepsofficial/liberta-1"],
    ["shared", "https://soundcloud.com/rickgoldman2/le-paradis-blanc-michel-berger-1990"],
    ["travel", "https://soundcloud.com/rockclassichitsallstars/hotel-california-3"],
    ["work", "https://soundcloud.com/thomash_voodoohop/rachel-tobac-security-hackers-and-password"],
    ["", "https://soundcloud.com/paolo-nutini/iron-sky"],
  ]

  // $desktop in variables.scss: below it there is no column for a side panel,
  // so the map is a full-screen overlay opened from the bar instead
  const wide = () => matchMedia("(min-width: 1200px)").matches

  // an idea thread's dash, in screen px
  const DASH = [3, 4]

  let cleanup = null

  async function init() {
    const wrap = document.getElementById("vault-brain")
    if (!wrap || wrap.dataset.vbActive) return
    // a hidden wrap has no box to draw into — the phone's side panel, and the
    // rotunda brain under 640px. The expanded overlay is fixed, so it has one.
    if (!wrap.clientWidth || !wrap.clientHeight) return
    wrap.dataset.vbActive = "1"
    // mini mode (home-page rotunda): no labels, whole canvas is a door to /brain
    const mini = !!wrap.dataset.mini
    // side mode: the same sky shrunk into the right column of every note page
    // (initSideBrain). Reads like the observatory — labels, lit section, theme
    // colors — but at rotunda tightness, and without zoom/pan stealing scroll.
    const side = !!wrap.dataset.side
    // the observatory spreads the constellation wider than the tight rotunda
    // brain so notes and labels stay legible at the zoomed-out overview
    const spread = mini || side ? 1 : 1.8
    const repelRange = mini || side ? 1600 : 3000
    const reach1 = Math.sqrt(repelRange)

    const cv = document.getElementById("vb-graph")
    const starsCv = document.getElementById("vb-stars")
    const tip = document.getElementById("vb-tip")
    const ctx = cv.getContext("2d")
    const sctx = starsCv.getContext("2d")
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches

    let data
    try {
      data = await loadIndex()
    } catch (e) {
      console.error("vaultbrain: could not load contentIndex.json", e)
      return
    }
    let sky = skyColors()
    // Task 2: which stars are pages already opened — read once per init, same
    // set paintSeenLinks() reads for in-article links.
    const seenSlugs = loadSeen()

    // tag pages are generated indexes, not notes — they'd swamp the constellation as fake hubs
    let slugs = Object.keys(data).filter((s) => !s.startsWith("tags/") && s !== "tags/index")
    const me = document.body.dataset.slug || ""
    // the side panel is a neighbourhood, not the sky: this page, what it links
    // to, what links back, and what shares its idea. The whole vault stays one
    // button away (⤢ opens the same observatory the home rotunda does).
    let local = false
    // this page and the folder notes above it: their folder edges are drawn at
    // rest in a neighbourhood, so a page shows where it is filed
    const chain = new Set([me])
    if (side) {
      const near = new Set()
      if (data[me]) {
        near.add(me)
        for (const l of data[me].links || []) if (data[l] && l !== me) near.add(l)
        for (const t of slugs) if ((data[t].links || []).includes(me)) near.add(t)
        // and the notes on the same idea, the ones its "Walk on" cards draw from
        for (const [k] of data[me].kin || []) if (data[k]) near.add(k)
      }
      // a folder note's neighbourhood is its shelf; so is a lone note's, which
      // would otherwise be a single star in an empty panel
      const folderOf = me.endsWith("/index") ? me.slice(0, -6) : near.size < 2 && me.includes("/") ? me.split("/")[0] : null
      if (folderOf) for (const t of slugs) if (t.startsWith(folderOf + "/")) near.add(t)
      if (data[me]) {
        const up = me.split("/").slice(0, -1)
        if (me.endsWith("/index")) up.pop()
        for (; up.length; up.pop()) {
          const f = up.join("/") + "/index"
          if (!data[f]) continue
          near.add(f)
          chain.add(f)
        }
      }
      if (near.size > 1) {
        slugs = slugs.filter((t) => near.has(t))
        local = true
      }
    }
    // phones: the observatory is a ~400px-wide sky — shrink stars (and their
    // glows, which follow r) so the labels and caption aren't drowned in glow.
    // A neighbourhood holds a dozen stars in the same box: full size again.
    const rs = mini || local ? 1 : Math.max(0.55, Math.min(1, wrap.clientWidth / 1100))
    const backlinks = {}
    for (const slug of slugs) {
      for (const l of data[slug].links || []) {
        backlinks[l] = (backlinks[l] || 0) + 1
      }
    }
    const inSky = new Set(slugs)
    // a note under a folder is connected to that folder's note: the nearest one
    // above it, so a sub-folder's notes hang off the sub-folder's own note
    const folderNoteOf = (slug) => {
      const p = slug.split("/").slice(0, -1)
      if (slug.endsWith("/index")) p.pop()
      for (; p.length; p.pop()) if (inSky.has(p.join("/") + "/index")) return p.join("/") + "/index"
      return null
    }
    const shelf = []
    for (const slug of slugs) {
      const f = folderNoteOf(slug)
      if (!f) continue
      const linked = (data[slug].links || []).includes(f) || (data[f].links || []).includes(slug)
      if (!linked) shelf.push([slug, f])
    }

    // group notes by top-level folder; folder hubs sit on a brain-lobe ellipse
    const folders = [...new Set(slugs.map((s) => (s.includes("/") ? s.split("/")[0] : "~")))]
    // sub-folder -> stable tint slot within its section (sorted so slots don't
    // shuffle between builds); feeds the per-note shade in the nodes map below.
    const subSets = {}
    slugs.forEach((s) => {
      const p = s.split("/")
      if (p.length > 2) (subSets[p[0]] || (subSets[p[0]] = new Set())).add(p[1])
    })
    const subTint = {}
    // each sub-folder also gets a home offset — a unit vector fanned around the
    // section hub by its sorted slot — so its notes clump in their own corner of
    // the lobe instead of smearing across the whole section (see homeOf).
    const subOff = {}
    for (const f in subSets) {
      const subs = [...subSets[f]].sort()
      subs.forEach((s, i) => {
        subTint[f + "/" + s] = TINTS[i % TINTS.length]
        const a = (i / subs.length) * Math.PI * 2
        subOff[f + "/" + s] = [Math.cos(a), Math.sin(a)]
      })
    }
    const hubs = {}
    // sections ring the sky; loose root notes gather in the middle
    const ring = folders.filter((f) => f !== "~")
    ring.forEach((f, i) => {
      const angle = (i / ring.length) * Math.PI * 2 - Math.PI / 2
      hubs[f] = { ax: Math.cos(angle), ay: Math.sin(angle) * 0.72 }
    })
    hubs["~"] = { ax: 0, ay: 0 }

    const nodes = slugs.map((slug) => {
      const parts = slug.split("/")
      const folder = parts.length > 1 ? parts[0] : "~"
      // sub-folder = first segment under the section (folder/sub/.../note);
      // notes sitting directly in the section (folder/note) have none.
      const sub = parts.length > 2 ? parts[1] : null
      const base = folder === "~" ? sky.root : folderColor(folder)
      return {
        slug,
        label: data[slug].title || slug,
        folder,
        sub,
        color: sub ? lighten(base, subTint[folder + "/" + sub]) : base,
        r: 0, // set from its connections once the links are known
        hubWeight: backlinks[slug] || 0,
        seen: !isRoom(slug) && seenSlugs.has(normSlug(slug)),
        x: 0, y: 0, vx: 0, vy: 0,
      }
    })
    const bySlug = {}
    nodes.forEach((n) => (bySlug[n.slug] = n))
    // the note this page is on: lit permanently in side mode, so the map
    // answers "where am I" before anything is hovered. The observatory opened
    // from a page's panel keeps it too: the whole vault, with you in it.
    const fromPage = side || wrap.dataset.vbFrom === "side"
    const here = fromPage ? bySlug[document.body.dataset.slug || ""] : null
    if (here) here.you = true
    // a neighbourhood fills its panel: the page in the middle, everything it
    // touches on one ring around it, grouped by room so one colour reads as
    // one arc. Laid out rather than zoomed — a view zoom would scale the
    // labels and glows with it.
    if (local) {
      const ring = nodes
        .filter((n) => !n.you)
        .sort((a, b) => chakraSort(a.folder, b.folder) || a.label.localeCompare(b.label))
      ring.forEach((n, i) => (n.ang = (i / ring.length) * Math.PI * 2 - Math.PI / 2))
    }

    // section stars: one big labeled node per folder, sized by note count;
    // notes are the small dust clustered around it. Click opens the folder page.
    const counts = {}
    slugs.forEach((s) => {
      const f = s.includes("/") ? s.split("/")[0] : "~"
      counts[f] = (counts[f] || 0) + 1
    })
    // a folder note's tip says how much it holds: its folder and all below it
    if (!local) {
      for (const n of nodes) {
        if (!n.slug.endsWith("/index")) continue
        const dir = n.slug.slice(0, -5)
        n.count = slugs.filter((t) => t.startsWith(dir) && t !== n.slug).length
        n.label += " · " + n.count + (n.count === 1 ? " note" : " notes")
      }
    }
    // A folder's own note is its room star: a separate star beside it was the
    // same page drawn twice. Only a folder with no note gets a stand-in.
    folders.forEach((f) => {
      if (f === "~" || local) return
      const room = {
        hub: true,
        name: f.replace(/-/g, " "),
        color: folderColor(f),
        seen: false, // a room never washes out (isRoom)
      }
      const own = bySlug[f + "/index"]
      if (own) return Object.assign(own, room)
      nodes.push({
        ...room,
        slug: f + "/",
        label: room.name + " · " + counts[f] + " notes",
        folder: f,
        r: 0,
        hubWeight: 0,
        x: 0, y: 0, vx: 0, vy: 0,
      })
    })

    // hub per folder — used both to draw section stars and to hit-test the
    // brain "areas": the circle around a hub that selects its section on hover
    const hubByFolder = {}
    nodes.forEach((n) => {
      if (n.hub) hubByFolder[n.folder] = n
    })
    // central cluster = root notes (the main pages); give it a selectable area
    // centred on the canvas, not tied to any section star. lets hovering the
    // white central notes select the centre instead of a ring section.
    const centerHub = nodes.some((n) => n.folder === "~" && !n.hub)
      ? (hubByFolder["~"] = { folder: "~", x: 0, y: 0, areaR: 0 })
      : null

    const links = []
    for (const slug of slugs) {
      for (const l of data[slug].links || []) {
        // a link to the note's own folder note (categories: [[Library]] on a
        // book in Library) is that folder edge, drawn and weighed as one
        if (bySlug[l] && l !== slug) links.push([bySlug[slug], bySlug[l], l === folderNoteOf(slug)])
      }
    }
    // folder edges (marked) light on hover only: as resting threads, ~300 of
    // them drew every folder note as a starburst, and they pull no one around
    for (const [a, b] of shelf) links.push([bySlug[a], bySlug[b], true])
    // a stand-in room star has no folder note to inherit edges from: it reaches
    // every note no folder note claims (centerHub is no star)
    for (const n of nodes) {
      const hub = hubByFolder[n.folder]
      const standIn = hub?.hub && hub.slug === n.folder + "/"
      if (standIn && !n.hub && !folderNoteOf(n.slug)) links.push([n, hub, true])
    }
    // threads between notes on the same idea, drawn dashed: found by the themes
    // job, not written by hand. They neither pull the stars nor size them. A
    // neighbourhood keeps the page's own: the ring's among themselves are a net
    const ideas = ideaPairs(data, slugs)
      .map(([a, b, ...what]) => [bySlug[a], bySlug[b], ...what])
      .filter(([a, b]) => !local || a.you || b.you)
    // a star's size is how connected it is, links and folders alike: one scale,
    // so the best-connected stars read biggest at a glance. A room reaches
    // everything it holds as well, so it grows with its notes, past the cap
    // that keeps a note from crowding the sky
    const reach = new Map(nodes.map((n) => [n, new Set()]))
    for (const [a, b] of links) {
      reach.get(a).add(b)
      reach.get(b).add(a)
    }
    for (const n of nodes) if (!n.hub) reach.get(hubByFolder[n.folder])?.add(n)
    // steeper than a square root and from a small base: the lone notes shrink
    // to dust so the well-connected ones can grow without crowding the sky
    for (const n of nodes) {
      const k = reach.get(n).size ** 0.6
      const cap = n.hub ? Infinity : mini ? 11 : 22
      n.r = mini ? Math.min(0.6 + k * 0.85, cap) : Math.min(1 + k * 1.7, cap) * rs
    }

    // a neighbourhood small enough to read gets every title drawn; past that
    // the panel is mush and the hover tip is the only honest way to name a star
    const showLabels = local && nodes.length <= 16

    let W, H, dpr
    // mini: BRAIN_OUTLINE in canvas px with each room's spot inside it, or null
    let shape = null
    // the outline goes from image px to this canvas through the stage's live
    // box (the stage is the image, cover-cropped), clamped to the canvas less
    // a glow margin: on a phone the painted brain is wider than the box.
    function brainShape() {
      const stage = wrap.closest(".rotunda-stage")
      if (!stage) return null
      const s = stage.getBoundingClientRect(), w = wrap.getBoundingClientRect()
      const k = s.width / 1376, m = 12
      const pts = BRAIN_OUTLINE.map(([x, y]) => [
        Math.min(W - m, Math.max(m, s.left + x * k - w.left)),
        Math.min(H - m, Math.max(m, s.top + y * k - w.top)),
      ])
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
      // every note gets its own seat (seatBrain); a sub-folder's notes sit
      // side by side in their room's slice, so it still reads as one clump
      const rooms = ["~", ...ring].map((f) => ({
        key: f,
        notes: nodes
          .filter((n) => !n.hub && n.folder === f)
          .sort((a, b) => (a.sub || "").localeCompare(b.sub || "") || a.slug.localeCompare(b.slug))
          .map((n) => n.slug),
      }))
      return { pts, cx, cy, ...seatBrain(pts, cx, cy, rooms) }
    }
    // zoom/pan viewport (full mode only): screen = world * s + offset
    const view = { s: 1, x: 0, y: 0 }
    function clampView() {
      view.s = Math.min(8, Math.max(1, view.s))
      view.x = Math.min(0, Math.max(W - W * view.s, view.x))
      view.y = Math.min(0, Math.max(H - H * view.s, view.y))
    }
    function toWorld(px, py) {
      return [(px - view.x) / view.s, (py - view.y) / view.s]
    }
    function size() {
      // a phone's 3x screen would paint 2.25 times the pixels for glows and dust
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = wrap.clientWidth
      H = wrap.clientHeight
      ;[cv, starsCv].forEach((c) => {
        c.width = W * dpr
        c.height = H * dpr
        c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0)
      })
      if (mini) shape = brainShape()
      paintStars()
      clampView()
      heat = Math.max(heat, 0.6) // rewarm the sim so the sky re-settles to the new size
      due = 0 // the canvas was just cleared: repaint now, not at the next 60Hz slot
      wake()
    }

    function paintStars() {
      sctx.clearRect(0, 0, W, H)
      for (let i = 0; i < 160; i++) {
        sctx.globalAlpha = Math.random() * 0.5 + 0.1
        sctx.fillStyle = sky.star
        sctx.beginPath()
        sctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.1 + 0.2, 0, 7)
        sctx.fill()
      }
      sctx.globalAlpha = 1
    }

    function homeOf(n) {
      // ellipse, not circle: the canvas is wide, use the width.
      // mini: the canvas IS the image's brain — spread wider to fill it
      if (local) {
        if (n.you) return [W / 2, H / 2]
        // an ellipse filling the panel: titles clamp inside the width (label),
        // so only 24px above and below is kept for the top and bottom ones
        const rx = W * 0.36, ry = Math.max(H / 2 - 24, H * 0.3)
        return [W / 2 + Math.cos(n.ang) * rx, H / 2 + Math.sin(n.ang) * ry]
      }
      if (shape) return (n.hub ? shape.hub[n.folder] : shape.home[n.slug]) || [shape.cx, shape.cy]
      const hub = hubs[n.folder] || { ax: 0, ay: 0 }
      let hx = W / 2 + hub.ax * W * (mini ? 0.32 : 0.3)
      let hy = H / 2 + hub.ay * H * (mini ? 0.4 : 0.46)
      // sub-folder notes home to a spot offset from the section hub so each
      // sub-folder settles as its own clump; hubs and no-sub notes sit at core.
      const off = !n.hub && n.sub && subOff[n.folder + "/" + n.sub]
      if (off) {
        const R = Math.min(W, H) * (mini ? 0.1 : 0.085)
        hx += off[0] * R
        hy += off[1] * R
      }
      return [hx, hy]
    }

    function initPositions() {
      nodes.forEach((n) => {
        const [hx, hy] = homeOf(n)
        if (n.hub) {
          n.x = hx
          n.y = hy
          return
        }
        const spread = Math.min(140, W * 0.3)
        n.x = hx + (Math.random() - 0.5) * spread
        n.y = hy + (Math.random() - 0.5) * spread
      })
    }

    const GLIDE = 0.77, DAMP = 0.864
    function step() {
      nodes.forEach((n) => {
        const [hx, hy] = homeOf(n)
        // section stars are anchors: stiff spring holds them on the lobe ring;
        // notes pull in tight so each section reads as one dense cluster
        const k = n.hub ? 0.03 : 0.01
        n.vx += (hx - n.x) * k
        n.vy += (hy - n.y) * k
        // ponytail: O(n²) repulsion — fine below ~500 notes, quadtree if it chugs.
        // A plain loop that drops a far pair on its x gap alone: a closure call
        // per pair (140k a step) was half the frame
        for (let i = 0; i < nodes.length; i++) {
          const m = nodes[i], dx = n.x - m.x
          if (dx > reach1 || dx < -reach1 || m === n) continue
          const dy = n.y - m.y, d2 = dx * dx + dy * dy
          if (d2 < repelRange && d2 > 0) {
            // big stars carve out more space than dust; spread pushes the
            // observatory's clusters apart so the overview reads clearly
            const f = (m.hub ? 12 : 2) * spread
            n.vx += (dx / d2) * f
            n.vy += (dy / d2) * f
          }
        }
        n.vx *= DAMP
        n.vy *= DAMP
        // heat scales motion, not forces: the sky cools into an ever-slower drift.
        // GLIDE and DAMP together set how long the stars take to find their
        // places. To go s times faster on the same path: GLIDE * s², DAMP ^ s;
        // GLIDE alone makes them overshoot. 0.25 with 0.92 read as 1.75x too slow
        n.x += n.vx * heat * GLIDE
        n.y += n.vy * heat * GLIDE
        // keep the cloud inside the canvas — in mini mode the box IS the
        // image's brain region, so overspill breaks the illusion. Soft spring,
        // not a hard clamp: a clamp piles nodes into a visible rim ring.
        // ellipse sits well inside the canvas: node glows reach ~4x node radius,
        // and anything past the canvas edge clips to a hard bright rectangle
        // mini: the painted outline instead (brainShape), pulled toward its middle
        if (shape) {
          if (!inPoly(shape.pts, n.x, n.y)) {
            n.vx += (shape.cx - n.x) * 0.02
            n.vy += (shape.cy - n.y) * 0.02
          }
          return
        }
        const ex = (n.x - W / 2) / (W * 0.47)
        const ey = (n.y - H / 2) / (H * 0.45)
        const d = ex * ex + ey * ey
        if (d > 1) {
          n.vx += (W / 2 - n.x) * 0.06 * (d - 1)
          n.vy += (H / 2 - n.y) * 0.06 * (d - 1)
        }
      })
      // links pull their ends together a little
      links.forEach(([a, b, folderEdge]) => {
        if (folderEdge) return
        const dx = b.x - a.x, dy = b.y - a.y
        a.vx += dx * 0.0006; a.vy += dy * 0.0006
        b.vx -= dx * 0.0006; b.vy -= dy * 0.0006
      })
      // each area = a circle reaching just past its farthest note, so hovering
      // the cluster (not only a star) selects it. the centre cluster claims the
      // canvas middle so the white main-page notes never trip a ring section.
      if (centerHub) { centerHub.x = W / 2; centerHub.y = H / 2 }
      for (const f in hubByFolder) hubByFolder[f].areaR = 0
      nodes.forEach((n) => {
        if (n.hub) return
        const h = hubByFolder[n.folder]
        if (!h) return
        const d = Math.hypot(n.x - h.x, n.y - h.y) + n.r
        if (d > h.areaR) h.areaR = d
      })
      for (const f in hubByFolder) {
        const h = hubByFolder[f]
        h.areaR = Math.max(h.areaR * 1.3, 70)
      }
    }

    let hovered = null
    // section under highlight (from a hovered star here or a frieze word).
    // side mode opens on the current note's own section, softly lit.
    let hlFolder = here && !local ? here.folder : null
    let hlDoor = null
    // the highlight is a per-section strength, not a switch: each folder chases
    // 1 while it's the hovered one and 0 once it isn't, so crossing from one
    // room to the next fades the old one out under the new one instead of
    // cutting. hlMax is how lit the sky is at all — 0 means nothing is hovered
    // and nothing should be dimmed.
    const hlW = {}
    // how far the lit section is pushed: 1 for a pointer, SOFT_HL for the tour
    let hlAmp = here && !local ? SOFT_HL : 1
    // what the highlight rests on when nothing is hovered
    const idleHl = here && !local ? here.folder : null
    folders.forEach((f) => (hlW[f] = 0))
    let hlMax = 0
    // how far the strengths still are from where they're heading; a fade in
    // progress keeps the loop awake
    let hlLeft = 0
    // a hover lights by section and then by star: the room comes up whole, and
    // over it the hovered star's own threads are reinforced (n.cw) and the
    // stars they reach stay lit even from another room (n.lw). A neighbourhood
    // lights by star alone — lighting a whole room there lit most of the panel.
    const adj = new Map(nodes.map((n) => [n, new Set([n])]))
    for (const [a, b] of [...links, ...ideas]) {
      adj.get(a).add(b)
      adj.get(b).add(a)
    }
    function easeHl(dt) {
      // reduced motion asked for no animation: land on the target in one frame.
      // A pick's ring and threads are up in 0.3s; its growth (n.gw) takes 0.7s,
      // or stars pop one after another under a sweeping pointer. The tour, and a
      // room being let go, breathe over a second.
      // Scaled by dt so a 144Hz screen fades at the same pace, not 2.4x faster.
      const pace = (rate) => (reduceMotion ? 1 : 1 - Math.pow(1 - rate, dt))
      const kStar = pace(0.12)
      const kGrow = pace(0.04)
      const k = pace(hlAmp < 1 ? 0.045 : 0.06)
      hlMax = 0
      hlLeft = 0
      const near = hovered ? adj.get(hovered) : null
      for (const n of nodes) {
        const lwTo = near && near.has(n) ? 1 : 0
        const cwTo = n === hovered ? 1 : 0
        n.lw = (n.lw || 0) + (lwTo - (n.lw || 0)) * kStar
        n.cw = (n.cw || 0) + (cwTo - (n.cw || 0)) * kStar
        n.gw = (n.gw || 0) + (cwTo - (n.gw || 0)) * kGrow
        // the growth is the slowest of the three, so it says when all are done
        hlLeft = Math.max(hlLeft, Math.abs(lwTo - n.lw), Math.abs(cwTo - n.gw))
        if (local && n.lw > hlMax) hlMax = n.lw
      }
      if (local) return
      for (const f of folders) {
        const to = lights(hlFolder, f) ? hlAmp : 0
        hlW[f] += (to - hlW[f]) * k
        hlLeft = Math.max(hlLeft, Math.abs(to - hlW[f]))
        if (hlW[f] > hlMax) hlMax = hlW[f]
      }
    }
    const hlOf = (f) => hlW[f] || 0
    const litOf = (n) => (local ? n.lw || 0 : hlOf(n.folder))
    // how much of the highlight an edge carries: the observatory counts every
    // edge that touches the section — those threads outward are what a section
    // connects to — while the tight rotunda keeps only the ones inside it, so
    // the small brain doesn't fill with lines on a frieze hover.
    const linkLit = (a, b) => {
      if (local) return Math.max(a.cw || 0, b.cw || 0)
      return mini && a.folder !== b.folder ? 0 : Math.max(hlOf(a.folder), hlOf(b.folder))
    }
    const onHl = (e) => {
      hlFolder = e.detail
      hlDoor = e.door
      hlAmp = e.soft ? SOFT_HL : 1
      if (reduceMotion) draw()
      wake()
    }
    window.addEventListener("vb-folder-hl", onHl)
    // coarse pointers (touch) get a fatter hit circle than a mouse needs
    const slop = matchMedia("(pointer: coarse)").matches ? 16 : 8
    function nodeAt(e) {
      const rect = cv.getBoundingClientRect()
      return nearestNode(...toWorld(e.clientX - rect.left, e.clientY - rect.top), slop)
    }
    // touch has no hover to miss with, so a touch resolves to whichever star is
    // closest instead of nodeAt's exact-hit test. Only near the stars, though:
    // a finger on empty sky is the one way a phone has to let go of a stuck
    // star, so past TOUCH_REACH screen px from every star it resolves to none.
    const TOUCH_REACH = 40
    function nearestNode(x, y, reach = TOUCH_REACH) {
      let best = null, bestD = Infinity
      for (const n of nodes) {
        const d = Math.hypot(n.x - x, n.y - y) - n.r
        if (d < bestD) { bestD = d; best = n }
      }
      return bestD * view.s <= reach ? best : null
    }
    // Task 1: a touch device has no hover to reveal the map, so any contact —
    // tap or drag — sticks the highlight to the nearest star and it stays put
    // (onLeave below) until the next touch moves it. A tap out of the blue only
    // lights its star; it opens the page once the star was already lit by the
    // touch before (a second tap on it) or the touch before was a slide across
    // the map (tapOpens). The label in the tip opens it too (pointer-events
    // flipped on for coarse pointers in custom.scss).
    // links preview after popover.scss's 0.2s animation-delay; a star waits
    // this on top, so its card comes up about 1s after the pointer lands
    const PREVIEW_DELAY = 780
    let previewTimer = 0
    // what the previous touch left lit, and whether it got there by sliding
    let touchSlid = false
    let priorTouch = null
    function tapOpens(prior, hit) {
      return !!(hit && prior && prior.node && (prior.slid || prior.node === hit))
    }
    function onTouchDown(e) {
      if (e.pointerType !== "touch") return
      priorTouch = { node: hovered, slid: touchSlid }
      onMove(e)
      touchSlid = false
    }
    function onMove(e) {
      const rect = cv.getBoundingClientRect()
      const [x, y] = toWorld(e.clientX - rect.left, e.clientY - rect.top)
      const prevHover = hovered
      hovered = e.pointerType === "touch" ? nearestNode(x, y) : nodeAt(e)
      if (e.type === "pointermove" && e.pointerType === "touch" && hovered !== prevHover)
        touchSlid = true
      // select an area when the pointer is on a star OR anywhere inside its
      // circle; overlapping areas (incl. the centre) resolve to the nearest hub.
      // Not for touch: nothing un-hovers a finger, so a room lit from empty sky
      // would stick exactly where the touch meant to clear it.
      let hf = hovered ? hovered.folder : null
      if (!hf && e.pointerType !== "touch") {
        let best = Infinity
        for (const f in hubByFolder) {
          const h = hubByFolder[f]
          const d = Math.hypot(h.x - x, h.y - y)
          if (d < (h.areaR || 0) && d < best) { best = d; hf = f }
        }
      }
      // side mode falls back to the current note's own section rather than to
      // nothing, so the room you are in stays lit between hovers
      const door = hovered ? doorOf(hovered.slug) : null
      const target = door === "chakras" ? door : hf || idleHl
      if (!local && (target !== hlFolder || door !== hlDoor)) hlEmit(target, !hf, door)
      // no animation loop to pick the ring up in reduced motion
      if (reduceMotion && hovered !== prevHover) draw()
      if (hovered) {
        // beside the page it says which idea a star shares with it
        const on = local && ideas.find((p) => p.includes(hovered) && !hovered.you)?.[2]
        tip.textContent = hovered.label + (on ? " · both on " + on : "")
        tip.style.left = hovered.x * view.s + view.x + "px"
        tip.style.top = hovered.y * view.s + view.y + "px"
        tip.style.opacity = 1
        cv.style.cursor = "pointer"
      } else {
        tip.style.opacity = 0
        cv.style.cursor = mini ? "pointer" : "default"
      }
      // a star previews its page like a link would, in every mode. It waits
      // PREVIEW_DELAY on the star, so sweeping across the map to light
      // threads doesn't flash a card at every star it crosses
      if (hovered !== prevHover && e.pointerType !== "touch") {
        clearTimeout(previewTimer)
        window.quartzPopover?.close()
        if (hovered) {
          const r = hovered.r * view.s
          const sx = rect.left + hovered.x * view.s + view.x
          const sy = rect.top + hovered.y * view.s + view.y
          const box = new DOMRect(sx - r, sy - r, 2 * r, 2 * r)
          const href = "/" + hovered.slug
          const open = () => window.quartzPopover?.open(box, href)
          previewTimer = setTimeout(open, PREVIEW_DELAY)
        }
      }
    }
    function onClick(e) {
      // Task 1: a touch opens a page only on a tap that follows a slide or
      // repeats the lit star; the lift ending a slide is never a pick.
      if (e.pointerType === "touch") {
        if (!touchSlid && tapOpens(priorTouch, hovered)) window.location.href = "/" + hovered.slug
        return
      }
      if (dragged) return // pan release, not a pick
      const hit = nodeAt(e)
      if (hit) window.location.href = "/" + hit.slug
      else if (mini) document.getElementById("vb-expand")?.click()
    }

    // wheel zooms toward the cursor; drag pans when zoomed in. Full mode only —
    // the home rotunda must keep normal page scroll.
    function onWheel(e) {
      e.preventDefault()
      const rect = cv.getBoundingClientRect()
      const px = e.clientX - rect.left, py = e.clientY - rect.top
      const [wx, wy] = toWorld(px, py)
      view.s *= Math.exp(-e.deltaY * 0.0012)
      view.s = Math.min(8, Math.max(1, view.s))
      view.x = px - wx * view.s
      view.y = py - wy * view.s
      clampView()
      onMove(e) // re-aim the hover under the new view
    }
    let dragged = false
    let dragFrom = null
    // active pointers by id: one drags/pans, two pinch-zoom around their midpoint
    const ptrs = new Map()
    let pinch = null // { d: start finger gap, s: start view.s }
    function onDown(e) {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      dragFrom = { px: e.clientX, py: e.clientY, vx: view.x, vy: view.y }
      dragged = false
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: view.s }
        dragged = true // a two-finger gesture is never a tap
      }
    }
    function onDrag(e) {
      if (!ptrs.has(e.pointerId)) return
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (ptrs.size >= 2 && pinch) {
        const [a, b] = [...ptrs.values()]
        const rect = cv.getBoundingClientRect()
        const mx = (a.x + b.x) / 2 - rect.left, my = (a.y + b.y) / 2 - rect.top
        const [wx, wy] = toWorld(mx, my)
        view.s = Math.min(8, Math.max(1, (pinch.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d))
        view.x = mx - wx * view.s
        view.y = my - wy * view.s
        clampView()
        tip.style.opacity = 0
        dragged = true
        return
      }
      if (!dragFrom) return
      const dx = e.clientX - dragFrom.px, dy = e.clientY - dragFrom.py
      if (dx * dx + dy * dy > 16) dragged = true
      if (dragged) {
        view.x = dragFrom.vx + dx
        view.y = dragFrom.vy + dy
        clampView()
        tip.style.opacity = 0
      }
    }
    function onUp(e) {
      if (e) ptrs.delete(e.pointerId)
      if (ptrs.size < 2) pinch = null
      // dropped from pinch to one finger: re-anchor the pan to it, not stale coords
      if (ptrs.size === 1) {
        const [p] = [...ptrs.values()]
        dragFrom = { px: p.x, py: p.y, vx: view.x, vy: view.y }
      } else if (ptrs.size === 0) {
        dragFrom = null
      }
    }

    // a title centred on a star near the panel's edge would run off it: slide
    // the text back inside, the star stays put. Side mode never zooms, so
    // world and screen coordinates are the same there.
    function label(txt, x, y) {
      const w = ctx.measureText(txt).width
      ctx.fillText(txt, local ? Math.min(W - w / 2 - 4, Math.max(w / 2 + 4, x)) : x, y)
    }
    // by day every brain rings a star the way the painted one draws its
    // veins, a pale core over a soft gold glow (the threads' recipe)
    const VEIN = [
      ["rgba(222,164,84,.55)", 2.4],
      ["rgba(255,246,226,.95)", 0.8],
    ]
    function vein(x, y, r, w) {
      for (const [ink, lw] of VEIN) {
        ctx.strokeStyle = ink
        ctx.lineWidth = (lw * w) / view.s
        ctx.beginPath()
        ctx.arc(x, y, r, 0, 7)
        ctx.stroke()
      }
    }

    // one gradient per ink, drawn once on a sheet of small stamps and copied to
    // each star from there: filling a gradient arc per star, twice, on every
    // frame of a hover was what kept a laptop's graphics chip at 20 frames a
    // second. The stores empty when full, which only costs a repaint of what is
    // still in use.
    const inks = new Map()
    function ink(key, build) {
      let g = inks.get(key)
      if (!g) {
        if (inks.size > 2000) inks.clear()
        inks.set(key, (g = { key, paint: build() }))
      }
      return g
    }
    const CELL = 64
    const SHEET = 1024
    const sheet = document.createElement("canvas")
    sheet.width = sheet.height = SHEET
    const pen = sheet.getContext("2d")
    const stamps = new Map()
    function stamp(fill, R) {
      const key = fill.key + R
      let at = stamps.get(key)
      if (at) return at
      const across = SHEET / CELL
      if (stamps.size >= across * across) {
        stamps.clear()
        pen.setTransform(1, 0, 0, 1, 0, 0)
        pen.clearRect(0, 0, SHEET, SHEET)
      }
      const i = stamps.size
      at = [(i % across) * CELL + CELL / 2, Math.floor(i / across) * CELL + CELL / 2]
      stamps.set(key, at)
      pen.setTransform(R, 0, 0, R, at[0], at[1])
      pen.fillStyle = fill.paint
      pen.beginPath()
      pen.arc(0, 0, 1, 0, 7)
      pen.fill()
      return at
    }
    function disc(x, y, r, fill) {
      const k = dpr * view.s
      const px = k * r
      // a stamp near the size it is shown at, or a small star's rim turns ragged
      const R = px <= 8 ? 8 : px <= 16 ? 16 : CELL / 2 - 1
      if (px <= R) {
        const [cx, cy] = stamp(fill, R)
        const e = (r * (R + 1)) / R
        const c = 2 * R + 2
        ctx.drawImage(sheet, cx - c / 2, cy - c / 2, c, c, x - e, y - e, 2 * e, 2 * e)
        return
      }
      // zoomed in, a star outgrows its stamp and is drawn whole
      const ox = dpr * view.x
      const oy = dpr * view.y
      ctx.setTransform(k * r, 0, 0, k * r, ox + k * x, oy + k * y)
      ctx.fillStyle = fill.paint
      ctx.beginPath()
      ctx.arc(0, 0, 1, 0, 7)
      ctx.fill()
      ctx.setTransform(k, 0, 0, k, ox, oy)
    }

    // a dashed thread, cut from one long strip and laid between its two stars:
    // asking the canvas to dash some 300 lines a frame held the full-screen sky
    // at 7 frames a second on the same chip
    const STRIP = 4096
    const strip = document.createElement("canvas")
    let stripInk = ""
    function dashed(a, b) {
      if (stripInk !== sky.link + dpr) {
        stripInk = sky.link + dpr
        strip.width = STRIP // setting it clears the strip too
        strip.height = Math.ceil(dpr) + 2
        const c = strip.getContext("2d")
        c.strokeStyle = sky.link
        c.lineWidth = dpr
        c.setLineDash(DASH.map((d) => d * dpr))
        c.moveTo(0, strip.height / 2)
        c.lineTo(STRIP, strip.height / 2)
        c.stroke()
      }
      const k = dpr * view.s
      const ox = dpr * view.x
      const oy = dpr * view.y
      const dx = b.x - a.x
      const dy = b.y - a.y
      const len = Math.hypot(dx, dy) * k
      if (!len) return
      const cos = (dx * k) / len
      const sin = (dy * k) / len
      const h = strip.height
      ctx.setTransform(cos, sin, -sin, cos, ox + k * a.x, oy + k * a.y)
      for (let at = 0; at < len; at += STRIP) {
        const w = Math.min(STRIP, len - at)
        ctx.drawImage(strip, 0, 0, w, h, at, -h / 2, w, h)
      }
      ctx.setTransform(k, 0, 0, k, ox, oy)
    }

    let t = 0
    let lastT = 0
    let raf = 0
    // a rotunda scrolled out of view stops drawing and simulating altogether
    let onScreen = true
    // stars drift into place and cool; past REST_HEAT, with no fade left, the
    // loop stops until something wakes it: a canvas of 375 stars redrawn forever
    // was most of the page's main-thread time on a slow phone. A lit star rests
    // too: a touch leaves its star lit, which kept a phone drawing for good
    const REST_HEAT = 0.25
    // at most 60 frames a second, however fast the screen: when the next is due
    const FRAME = 1000 / 60
    let due = 0
    const WAKE_EVENTS = ["pointermove", "pointerdown", "wheel"]
    let resting = false
    let heat = 1
    function wake() {
      if (!resting || !onScreen) return
      resting = false
      lastT = 0
      draw()
    }
    function draw(at = performance.now()) {
      // 2ms of slack, so a 60Hz screen's own jitter never costs it a frame
      if (!reduceMotion && at < due - 2) {
        if (onScreen) raf = requestAnimationFrame(draw)
        return
      }
      due = Math.max(due, at - FRAME) + FRAME
      ctx.clearRect(0, 0, W, H)
      // a missed themechange left a panel painting day ink on the night page;
      // reading the attribute each frame means the sky can never drift from it
      const dayNow = document.documentElement.getAttribute("saved-theme") === "light"
      if (dayNow !== !!sky.day) onTheme()
      // frames measured in 60Hz units, capped so a background tab resumes calmly
      const now = performance.now()
      const dt = lastT ? Math.min(4, (now - lastT) / 16.7) : 1
      lastT = now
      t += 0.008 * dt
      easeHl(dt)
      ctx.save()
      ctx.translate(view.x, view.y)
      ctx.scale(view.s, view.s)
      // everything below reads the eased strengths, never hlFolder itself: at
      // full strength the numbers are the old on/off values, and in between
      // they are what makes the swap between two rooms a fade
      // the rotunda draws no resting threads: over the painted brain they read
      // as a net, so its only lines are the hovered star's own (below)
      ;(mini ? [] : links).forEach(([a, b, folderEdge]) => {
        const filed = local && chain.has(a.slug) && chain.has(b.slug)
        if (folderEdge && !filed) return
        // in a neighbourhood the page's own threads are the point: each one
        // takes the colour of the room at its far end
        const mine = local && (a.you || b.you || filed)
        ctx.globalAlpha = (mine ? 0.6 : 1) * (1 - 0.85 * (hlMax - linkLit(a, b)))
        ctx.strokeStyle = mine ? (a.you ? b : a).color : sky.link
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      })
      // over the whole sky only each note's closest match shows at rest, the
      // others on hover: all of them halved the frame rate without a graphics card
      if (!mini && !local) {
        for (const [a, b, , closest] of ideas) {
          if (!closest) continue
          ctx.globalAlpha = 1 - 0.85 * (hlMax - linkLit(a, b))
          dashed(a, b)
        }
      }
      ctx.setLineDash(DASH.map((d) => d / view.s))
      ctx.lineWidth = 1 / view.s
      ;(local ? ideas : []).forEach(([a, b]) => {
        ctx.globalAlpha = 0.6 * (1 - 0.85 * (hlMax - linkLit(a, b)))
        ctx.strokeStyle = (a.you ? b : a).color
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      })
      ctx.setLineDash([])
      ctx.globalAlpha = 1
      const picked = []
      nodes.forEach((n, i) => {
        // highlighted section burns brighter, the rest of the sky recedes
        const lit = litOf(n)
        // a star linked to the hovered one stands out even from another room
        const near = n.lw || 0
        const dim = 1 - 0.85 * (hlMax - Math.max(lit, near))
        const big = n.hub || n.hubWeight >= 2
        const pulse = big ? 1 + Math.sin(t * (n.hub ? 1.2 : 2) + i) * (n.hub ? 0.05 : 0.08) : 1
        // Task 2: a page already opened reads near-grey so an unseen one pops
        const col = n.seen ? desat(n.color, 0.78) : n.color
        // the room glows at half, so a star the hovered one reaches — glowing
        // whole — still stands out inside its own room
        // On the rotunda the tour's room glows as bright as a hovered one:
        // SOFT_HL only spares the other rooms from dimming, it no longer
        // halves the toured room's own light.
        const litG = mini ? Math.min(1, lit / hlAmp) : lit
        const glow = local ? Math.max(lit, near) : Math.max(0.5 * litG, near)
        const glowR = n.r * (n.hub ? 3 : 4) * pulse * (1 + 0.5 * glow)
        // on the rotunda and in the observatory a lit star must outshine the
        // muted pigments: by day it turns vivid (a pale tint vanishes into the
        // white glass), at night it lightens toward starlight
        const pop = !side
        // in eighths: the eye cannot tell, and a fade reuses its inks
        const litS = Math.round(Math.max(litG, near) * 8) / 8
        // a room's star burns as if half lit at rest, so the seven outshine
        // their notes; by day every unread star does, vivid on the white glass
        const up = n.hub || (sky.day && !n.seen) ? Math.max(litS, 0.4) : litS
        const pig = !pop ? col : sky.day ? desat(col, -0.8 * up) : lighten(col, 0.45 * up)
        // by day the halos warm to the veins' gold (see the threads), in the side
        // panel and the observatory too, so every brain is the rotunda's glass
        const gild = sky.day
        const halo = ink((gild ? "gild" : "halo") + pig, () => {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
          g.addColorStop(0, pig)
          if (gild) g.addColorStop(0.45, "rgba(222,164,84,.7)")
          g.addColorStop(1, gild ? "rgba(222,164,84,0)" : "transparent")
          return g
        })
        ctx.globalAlpha = Math.min(1, (n.hub ? 0.55 : big ? 0.3 : 0.2) * dim * (1 + 0.8 * glow))
        // at night overlapping halos add their light, so a dense room glows
        // like a nebula instead of stacking flat tints
        if (!sky.day) ctx.globalCompositeOperation = "lighter"
        disc(n.x, n.y, glowR, halo)
        ctx.globalCompositeOperation = "source-over"
        ctx.globalAlpha = dim
        // at night a star is a point of light: white at the centre, the
        // room's hue around it, fading out with no edge — a hard rim is what
        // makes a star read as a token. On the pale day sky a lit centre reads
        // as a hollow ring, so day keeps a solid bead instead.
        // the star under the pointer swells, so the pick reads at a glance
        // it starts gently, so a star only brushed past hardly grows, and a
        // small one gains at least 3px: 60% of a speck is still a speck
        const cw = n.cw || 0
        const gw = n.gw || 0
        const grow = Math.max(0.6, 3 / (n.r * view.s))
        const swell = pop ? 1 + grow * gw * gw * (3 - 2 * gw) : 1
        const rr = n.r * pulse * (n.hub ? 1 + 0.15 * lit : 1) * swell
        const body = ink((gild ? "bead" : "star") + pig, () => {
          // a glass bead lit from the upper left, like the brain's own matter
          const g = gild
            ? ctx.createRadialGradient(-0.35, -0.35, 0, 0, 0, 1)
            : ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
          if (gild) {
            g.addColorStop(0, lighten(pig, 0.6))
            g.addColorStop(0.55, pig)
            g.addColorStop(1, darken(pig, 0.25))
          } else {
            g.addColorStop(0, "#fffaf2")
            g.addColorStop(0.15, lighten(pig, 0.7))
            g.addColorStop(0.45, pig)
            g.addColorStop(1, pig + "00")
          }
          return g
        })
        const bodyR = gild ? rr : rr * 1.5
        disc(n.x, n.y, bodyR, body)
        if (cw > 0.01) picked.push([n, bodyR, body])
        // a folder wears a thin gold ring, the palace's gold, so it reads as a
        // room among the notes before anything is hovered
        if (gild && (n.hub || n.slug.endsWith("/index"))) vein(n.x, n.y, rr + 2.5 / view.s, 1)
        else if (n.hub || n.slug.endsWith("/index")) {
          ctx.strokeStyle = sky.day ? "rgba(184,135,63,.95)" : "rgba(214,178,104,.9)"
          ctx.lineWidth = 1.2 / view.s
          ctx.beginPath()
          ctx.arc(n.x, n.y, rr + 2.5 / view.s, 0, 7)
          ctx.stroke()
        }
        ctx.globalAlpha = 1
        // the one star actually under the pointer: a ring in the sky's ink, so
        // the pick is readable before the tip is (widths are divided by the
        // zoom so the ring stays the same thickness at every scale)
        // it fades with the eased n.cw, so a pick in and out is a fade, not a pop
        if ((n.cw || 0) > 0.01) {
          ctx.globalAlpha = n.cw
          if (gild) vein(n.x, n.y, rr + 5 / view.s, 1.6)
          else {
            ctx.strokeStyle = sky.label
            ctx.lineWidth = (pop ? 2 : 1.5) / view.s
            ctx.beginPath()
            ctx.arc(n.x, n.y, rr + 5 / view.s, 0, 7)
            ctx.stroke()
          }
          ctx.globalAlpha = 1
        }
        if (n !== hovered && near > 0.01 && !local) {
          // what the hovered star touches: a thinner ring in the same ink, and
          // in the observatory its name, so the group and the links read apart
          ctx.globalAlpha = near
          if (gild) vein(n.x, n.y, n.r * pulse + 4 / view.s, 1)
          else {
            ctx.strokeStyle = sky.label
            ctx.lineWidth = 1 / view.s
            ctx.beginPath()
            ctx.arc(n.x, n.y, n.r * pulse + 4 / view.s, 0, 7)
            ctx.stroke()
          }
          if (!mini && !n.you) {
            ctx.textAlign = "center"
            ctx.font = "400 " + 10 / view.s + "px IBM Plex Sans, sans-serif"
            ctx.fillStyle = sky.label
            label(short(n.label), n.x, n.y - n.r - 6 / view.s)
          }
          ctx.globalAlpha = 1
        }
        // you are here: the current note keeps a breathing ring and its title,
        // the one star in the sky that is never waiting to be found
        if (n.you) {
          ctx.strokeStyle = n.color
          ctx.lineWidth = 2 / view.s
          ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.6))
          ctx.beginPath()
          ctx.arc(n.x, n.y, n.r * pulse + 7 / view.s, 0, 7)
          ctx.stroke()
          ctx.globalAlpha = 1
          ctx.textAlign = "center"
          ctx.font = "600 12px IBM Plex Sans, sans-serif"
          ctx.fillStyle = sky.label
          label(short(n.label), n.x, n.y - n.r - 12)
        }
        // in a neighbourhood the other stars are the answer to "what is this
        // note next to" — naming them is the whole point of the panel
        if (showLabels && !n.you) {
          ctx.textAlign = "center"
          ctx.font = "400 11px IBM Plex Sans, sans-serif"
          ctx.fillStyle = sky.sub
          ctx.globalAlpha = dim
          // outward from the ring: above the top half, below the bottom
          // half, so no title points in at the page's own
          const below = Math.sin(n.ang || 0) > 0.2
          label(short(n.label), n.x, below ? n.y + n.r + 14 : n.y - n.r - 6)
          ctx.globalAlpha = 1
        }
        // only section stars get names; note titles live in the hover tip
        if (n.hub && !mini) {
          ctx.textAlign = "center"
          ctx.font = (side ? "600 10px" : "600 13px") + " IBM Plex Sans, sans-serif"
          ctx.fillStyle = sky.label
          ctx.fillText(n.name.toUpperCase(), n.x, n.y - n.r - (side ? 12 : 16))
          if (!side) {
            ctx.font = "400 10px IBM Plex Sans, sans-serif"
            ctx.fillStyle = sky.sub
            const c = n.count ?? counts[n.folder]
            ctx.fillText(c + (c === 1 ? " note" : " notes"), n.x, n.y - n.r - 4)
          }
        }
      })
      // the highlighted section's own threads, laid over the stars in its hue:
      // buried under the dust in the first pass, they're the answer to "what
      // does this room connect to". Each thread carries its own strength and
      // the hue of whichever end is more lit, so the room being left keeps its
      // color on the way out while the room being entered comes up in its own.
      // The rotunda has no room for a section's threads, and a neighbourhood
      // has no section: both draw only the hovered star's own. Elsewhere the
      // star's own go over its room's, thicker and at full strength.
      if (hlMax > 0.01) {
        const thread = (a, b) => {
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
        // two tiers, kept apart by weight: the room's threads stay a tint
        // over the dust, the hovered star's own are the one bold line
        ctx.lineWidth = 1 / view.s
        if (!mini && !local) {
          links.forEach(([a, b, folderEdge]) => {
            const w = linkLit(a, b)
            if (w < 0.01 || folderEdge) return
            const f = hlOf(a.folder) >= hlOf(b.folder) ? a.folder : b.folder
            ctx.strokeStyle = f === "~" ? sky.root : folderColor(f)
            ctx.globalAlpha = 0.4 * w
            thread(a, b)
          })
        }
        // by day the rotunda draws them as light, not ink: the gold of the
        // painted brain's own veins (sampled ~#e4ceb1, deepened to read on the
        // white glass), a blurred halo under a pale core
        const gold = mini && sky.day
        ctx.lineWidth = 2.4 / view.s
        const drawOwn = ([a, b]) => {
          const own = Math.max(a.cw || 0, b.cw || 0)
          if (own < 0.01) return
          ctx.globalAlpha = own
          if (gold) {
            ctx.shadowColor = "rgba(222,164,84,.9)"
            ctx.shadowBlur = 8
            ctx.strokeStyle = "rgba(230,182,112,.8)"
            ctx.lineWidth = 3 / view.s
            thread(a, b)
            ctx.shadowBlur = 0
            ctx.strokeStyle = "rgba(255,246,226,.95)"
            ctx.lineWidth = 1.1 / view.s
            thread(a, b)
            return
          }
          // in the sky's ink, not the room's hue: over the room's own tinted
          // threads a same-hue line was only a little thicker
          ctx.strokeStyle = local ? ((a.cw || 0) >= (b.cw || 0) ? a : b).color : sky.label
          thread(a, b)
        }
        links.forEach(drawOwn)
        ctx.setLineDash(DASH.map((d) => (d * 1.6) / view.s))
        ideas.forEach(drawOwn)
        ctx.setLineDash([])
        // its threads all end on the picked star and would bury it
        for (const [n, r, body] of picked) {
          ctx.globalAlpha = n.cw
          disc(n.x, n.y, r, body)
        }
        ctx.globalAlpha = 1
      }
      ctx.restore()
      if (!reduceMotion) {
        // one sim step a frame, never a catch-up burst: a slow device catching up
        // makes its own frames slower. Cooling follows the clock, so it still
        // rests on time
        // a cooled sky only redraws: a hover or a tour step wakes the light, and
        // the stars hold still under it
        if (heat >= REST_HEAT) step()
        heat = Math.max(heat * Math.pow(0.997, dt), 0.04)
        resting = heat < REST_HEAT && hlLeft < 0.01
        if (onScreen && !resting) raf = requestAnimationFrame(draw)
      }
    }

    // theme toggle flips the sky between day ink and night starlight
    function onTheme() {
      sky = skyColors()
      paintStars()
      nodes.forEach((n) => {
        if (n.folder === "~" && !n.hub) n.color = sky.root
      })
      if (reduceMotion) draw()
      wake()
    }
    document.addEventListener("themechange", onTheme)

    function onLeave(e) {
      // Task 1: a finger lifting fires pointerleave same as a mouse would, but
      // touch has no hover to fall back to — clearing here would un-stick the
      // highlight the instant the tap ends, so touch just keeps what it had.
      if (e && e.pointerType === "touch") return
      // into the star's own preview card: the pick stays lit while it is being
      // read, and lets go when the pointer leaves the card for anywhere but here
      const card = e?.relatedTarget?.closest?.(".popover")
      if (card && hovered) {
        tip.style.opacity = 0
        const off = (ev) => ev.relatedTarget !== cv && onLeave(ev)
        card.addEventListener("pointerleave", off, { once: true })
        return
      }
      letGo()
    }
    function letGo() {
      hovered = null
      tip.style.opacity = 0
      clearTimeout(previewTimer)
      window.quartzPopover?.close()
      if (!local && hlFolder !== idleHl) hlEmit(idleHl, true)
      wake() // the lit star has to fade, and a lit sky may be resting
    }
    // Task 1: the stars crowd the brain's edges, so the empty sky a finger can
    // let go on inside the box is thin; a band of a quarter of its height above
    // and below it lets go too. The tip can stand in that band and opens a page,
    // so a tap on it is left alone.
    const LET_GO_BAND = 0.25
    function inLetGoBand(r, x, y) {
      const m = r.height * LET_GO_BAND
      const above = y < r.top && y >= r.top - m
      const below = y > r.bottom && y <= r.bottom + m
      return x >= r.left && x <= r.right && (above || below)
    }
    function onTouchNear(e) {
      if (e.pointerType !== "touch" || !hovered || tip.contains(e.target)) return
      if (inLetGoBand(cv.getBoundingClientRect(), e.clientX, e.clientY)) letGo()
    }
    // Task 1: the tip is the only thing a touch can open a page from. CSS
    // turns its pointer-events on for coarse pointers only, so this never
    // fires from a mouse click passing through it.
    function onTipClick() {
      if (hovered) window.location.href = "/" + hovered.slug
    }
    for (const ev of WAKE_EVENTS) wrap.addEventListener(ev, wake, { passive: true })
    cv.addEventListener("pointerdown", onTouchDown)
    cv.addEventListener("pointermove", onMove)
    cv.addEventListener("pointerleave", onLeave)
    cv.addEventListener("click", onClick)
    tip.addEventListener("click", onTipClick)
    window.addEventListener("pointerdown", onTouchNear, true)
    if (!mini && !side) {
      cv.addEventListener("wheel", onWheel, { passive: false })
      cv.addEventListener("pointerdown", onDown)
      cv.addEventListener("pointermove", onDrag)
      cv.addEventListener("pointercancel", onUp)
      window.addEventListener("pointerup", onUp)
    }
    // observe the wrapper, not the window: the explorer toggle resizes the
    // grid column without firing a window resize, and the sim must follow
    // reduced motion has no frame loop: the sim settles in one go and draws
    // once, at start and on every resize, since size() clears the canvas and
    // wake() only restarts a loop that ran (the first observe fired, so the
    // brain stayed blank for those visitors)
    const settle = () => {
      for (let i = 0; i < 300; i++) step()
      draw()
    }
    const ro = new ResizeObserver(() => {
      size()
      if (reduceMotion) settle()
    })
    ro.observe(wrap)

    const io = new IntersectionObserver(([e]) => {
      const back = e.isIntersecting && !onScreen
      onScreen = e.isIntersecting
      if (!back || reduceMotion) return
      cancelAnimationFrame(raf)
      lastT = 0
      draw()
    })
    io.observe(wrap)

    size()
    initPositions()
    if (reduceMotion) settle()
    else draw()

    cleanup = () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      document.removeEventListener("themechange", onTheme)
      window.removeEventListener("vb-folder-hl", onHl)
      for (const ev of WAKE_EVENTS) wrap.removeEventListener(ev, wake)
      cv.removeEventListener("pointerdown", onTouchDown)
      cv.removeEventListener("pointermove", onMove)
      cv.removeEventListener("pointerleave", onLeave)
      cv.removeEventListener("click", onClick)
      tip.removeEventListener("click", onTipClick)
      window.removeEventListener("pointerdown", onTouchNear, true)
      if (!mini && !side) {
        cv.removeEventListener("wheel", onWheel)
        cv.removeEventListener("pointerdown", onDown)
        cv.removeEventListener("pointermove", onDrag)
        cv.removeEventListener("pointercancel", onUp)
        window.removeEventListener("pointerup", onUp)
      }
      ro.disconnect()
      delete wrap.dataset.vbActive
      cleanup = null
    }
    if (window.addCleanup) window.addCleanup(cleanup)
  }

  // expand the home rotunda brain into a full-screen observatory overlay — the
  // same init() re-runs in full (non-mini) mode over the whole viewport. No new
  // page: caption and the ✕ are injected into the wrapper, torn down on
  // close. Esc and the ✕ both close; a node click SPA-navigates (nav clears it).
  function toggleExpand(wrap, btn) {
    const opening = !wrap.classList.contains("vb-expanded")
    if (cleanup) cleanup() // tear the running sim down before switching modes
    if (opening) {
      // remember which brain was expanded — the rotunda's mini or the side
      // panel's neighbourhood — so closing lands back in the right one
      wrap.dataset.vbFrom = wrap.dataset.mini ? "mini" : "side"
      wrap.classList.add("vb-expanded")
      document.body.classList.add("vb-open")
      delete wrap.dataset.mini
      delete wrap.dataset.side
      buildOverlayChrome(wrap, btn)
    } else {
      wrap.classList.remove("vb-expanded")
      document.body.classList.remove("vb-open")
      wrap.dataset[wrap.dataset.vbFrom === "side" ? "side" : "mini"] = "1"
      wrap.querySelectorAll(".brain-caption, #vb-collapse").forEach((el) => el.remove())
    }
    if (btn) btn.setAttribute("aria-expanded", opening ? "true" : "false")
    init() // rebuild in the new mode
    initAudio() // re-sync toggle; per-room tracks swap here if configured
  }

  function buildOverlayChrome(wrap, btn) {
    if (wrap.querySelector(".brain-caption")) return
    const cap = document.createElement("div")
    cap.className = "brain-caption"
    cap.innerHTML =
      "<h1>The Observatory</h1><p>Every note is a star; every link a thread, and a dashed one joins two notes on the same idea. This view rebuilds itself from the vault on each publish — nothing here is arranged by hand.</p>"
    const close = document.createElement("button")
    close.type = "button"
    close.id = "vb-collapse"
    close.setAttribute("aria-label", "Close the observatory")
    close.textContent = "✕"
    close.addEventListener("click", () => toggleExpand(wrap, btn))
    wrap.append(cap, close)
  }

  function initExpand() {
    const btn = document.getElementById("vb-expand")
    const wrap = document.getElementById("vault-brain")
    if (!btn || !wrap || btn.dataset.vbDone) return
    btn.dataset.vbDone = "1"
    btn.addEventListener("click", () => toggleExpand(wrap, btn))
    const onKey = (e) => {
      if (e.key === "Escape" && wrap.classList.contains("vb-expanded")) toggleExpand(wrap, btn)
    }
    document.addEventListener("keydown", onKey)
    if (window.addCleanup) window.addCleanup(() => document.removeEventListener("keydown", onKey))
  }

  // ============================================================
  // ?tune — the two things on the rotunda that are fitted to a painted image
  // and so can never be derived: the mini-brain box and the frieze band
  // ellipse. Load the home page as /?tune (npm run tune prints the URL) to
  // drag the brain box and slide the band, then paste the panel's numbers
  // back into the source below. Inert without the flag.
  // ============================================================
  const TUNE = /[?&]tune\b/.test(location.search)

  // one shared panel, built on first use
  function tunePanel() {
    let p = document.getElementById("vb-tune")
    if (p) return p
    p = document.createElement("div")
    p.id = "vb-tune"
    p.setAttribute(
      "style",
      "position:fixed;right:10px;bottom:10px;z-index:9999;max-width:340px;padding:10px 12px;" +
        "border-radius:8px;background:rgba(10,14,28,.92);color:#dfe3f2;font:11px/1.5 ui-monospace,monospace;" +
        "box-shadow:0 4px 20px rgba(0,0,0,.5)",
    )
    document.body.appendChild(p)
    // mirror the panel to tune.out on the dev server, debounced. One observer
    // on the shared panel covers both tuners, whatever they print
    let pending
    new MutationObserver(() => {
      clearTimeout(pending)
      pending = setTimeout(() => fetch("/__tune", { method: "POST", body: p.innerText }), 250)
    }).observe(p, { childList: true, characterData: true, subtree: true })
    return p
  }
  // label + range + live number; writes obj[key] and calls onInput
  function tuneRow(host, label, obj, key, min, max, step, onInput) {
    const row = document.createElement("label")
    row.setAttribute("style", "display:flex;gap:6px;align-items:center;margin:2px 0")
    const name = document.createElement("span")
    name.setAttribute("style", "width:74px;flex:none;opacity:.75")
    name.textContent = label
    const slider = document.createElement("input")
    slider.type = "range"
    slider.min = min
    slider.max = max
    slider.step = step
    slider.value = obj[key]
    slider.setAttribute("style", "flex:1;min-width:0")
    const out = document.createElement("span")
    out.setAttribute("style", "width:52px;flex:none;text-align:right")
    out.textContent = obj[key]
    slider.addEventListener("input", () => {
      obj[key] = +slider.value
      out.textContent = obj[key]
      onInput()
    })
    row.append(name, slider, out)
    host.appendChild(row)
  }

  // the mini-brain box: dashed outline over #vault-brain, drag it to move,
  // drag the corner grip to resize. Numbers come out as the CSS inset rule.
  function tuneBrain() {
    const band = document.querySelector(".rotunda-stage")
    const wrap = document.getElementById("vault-brain")
    if (!band || !wrap || wrap.dataset.vbTune) return
    wrap.dataset.vbTune = "1"
    const b = band.getBoundingClientRect(), r = wrap.getBoundingClientRect()
    // start from whatever the stylesheet says, then own the box inline
    const box = {
      left: ((r.left - b.left) / b.width) * 100,
      right: ((b.right - r.right) / b.width) * 100,
      top: ((r.top - b.top) / b.height) * 100,
      bottom: ((b.bottom - r.bottom) / b.height) * 100,
    }
    const panel = tunePanel()
    const out = document.createElement("pre")
    out.setAttribute("style", "margin:0 0 8px;white-space:pre-wrap;color:#9ad9ff")
    panel.appendChild(out)
    const apply = () => {
      for (const k in box) wrap.style[k] = box[k].toFixed(2) + "%"
      out.textContent =
        "#vault-brain {\n" +
        ["left", "right", "top", "bottom"].map((k) => `  ${k}: ${box[k].toFixed(2)}%;`).join("\n") +
        "\n}"
    }
    // transparent catcher: the canvas underneath is a link to /brain, and a
    // drag must not open it
    const grab = document.createElement("div")
    grab.id = "vb-tune-box"
    grab.setAttribute(
      "style",
      "position:absolute;inset:0;z-index:9;cursor:move;outline:1px dashed #0ff;outline-offset:0",
    )
    const grip = document.createElement("div")
    grip.setAttribute(
      "style",
      "position:absolute;right:-5px;bottom:-5px;width:12px;height:12px;background:#0ff;cursor:nwse-resize",
    )
    grab.appendChild(grip)
    wrap.appendChild(grab)
    let from = null
    // stopPropagation matters: the grip sits inside the mover, and a bubbled
    // pointerdown would restart the drag in move mode and never resize
    const down = (e, mode) => {
      e.preventDefault()
      e.stopPropagation()
      from = { x: e.clientX, y: e.clientY, mode, ...box }
    }
    grab.addEventListener("pointerdown", (e) => down(e, "move"))
    grip.addEventListener("pointerdown", (e) => down(e, "size"))
    // on window, so a fast drag that outruns the pointer keeps tracking
    window.addEventListener("pointermove", (e) => {
      if (!from) return
      const now = band.getBoundingClientRect()
      const dx = ((e.clientX - from.x) / now.width) * 100
      const dy = ((e.clientY - from.y) / now.height) * 100
      box.right = from.right - dx
      box.bottom = from.bottom - dy
      if (from.mode === "move") {
        box.left = from.left + dx
        box.top = from.top + dy
      }
      apply()
    })
    window.addEventListener("pointerup", () => (from = null))
    apply()
  }

  // rotunda frieze: one room name per real top-level folder, colored like
  // the constellation, counts live from the index — never a hand-kept list
  async function initFrieze() {
    const frieze = document.getElementById("vb-frieze")
    if (!frieze || frieze.dataset.vbDone) return
    // set before the await — initial load fires both the direct call and "nav"
    frieze.dataset.vbDone = "1"
    let data
    try {
      data = await loadIndex()
    } catch (e) {
      return
    }
    const counts = {}
    for (const slug of Object.keys(data)) {
      if (slug.startsWith("tags/") || !slug.includes("/")) continue
      const folder = slug.split("/")[0]
      counts[folder] = (counts[folder] || 0) + 1
    }
    // the room names are carved into rotunda.png itself; each word lights by
    // painting its own glyph mask (static/frieze/<room>.png) in the room's
    // colour. The masks and these boxes come out of quartz/static/frieze/
    // extract.py, a pixel diff of the image with and without the carving —
    // exact to the groove, so nothing here is fitted or tuned by eye.
    {
      const NS = "http://www.w3.org/2000/svg"
      const svg = document.createElementNS(NS, "svg")
      svg.setAttribute("viewBox", "0 0 1376 768")
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet")
      const folders = Object.keys(counts).sort(chakraSort)
      frieze.appendChild(svg)
      // each room in full colour over its stone-toned impression in the hall, faded in when
      // the room is lit. Under the brain, so beside the frieze and not in it
      const views = document.createElement("div")
      views.className = "vb-bays"
      frieze.parentElement.querySelector(".vb-bays")?.remove()
      frieze.before(views)
      // the hovered room's folder-note description surfaces in the middle of
      // the brain, word by word (contentIndex[folder/index].description)
      const descBox = document.createElement("div")
      descBox.id = "vb-desc"
      descBox.setAttribute("aria-hidden", "true")
      document.getElementById("vault-brain")?.appendChild(descBox)
      const showDesc = (folder) => {
        const door = DOORS[folder]
        const note = door ? door.note : folder + "/index"
        const desc = folder && (door?.say ?? data[note]?.description)
        descBox.classList.toggle("on", !!desc)
        if (!desc) return
        descBox.style.setProperty("--tint", door ? door.tint : folderColor(folder))
        descBox.style.width = "" // back to the cap, so the lines re-break for this sentence
        descBox.replaceChildren(
          ...desc.split(" ").flatMap((word, i) => {
            const s = document.createElement("span")
            s.textContent = word
            s.style.animationDelay = i * 45 + "ms"
            return [s, " "]
          }),
        )
        // one slab, as wide as the longest line. No CSS can ask for that — a
        // wrapped block is always exactly the width it was given, so every
        // room rendered the same cap-wide bar. Let it wrap at the cap, then
        // measure what the wrap actually produced and pin the box to it.
        const range = document.createRange()
        range.selectNodeContents(descBox)
        const widest = widestLine(range.getClientRects())
        // 0 = nothing was laid out (the band is hidden on a phone): leave the
        // cap alone rather than collapsing the box to nothing
        if (widest) descBox.style.width = Math.ceil(widest) + 1 + "px"
        // the slab hangs above the brain, and the band starts at the top of
        // the screen: on a short screen that is under the fixed top bar. Push
        // it down until it clears the bar. `translate`, not `transform`: the
        // observatory centres this same box with a transform of its own.
        descBox.style.translate = ""
        if (!descBox.closest(".vb-expanded")) {
          const bar = document.querySelector(".sidebar.left")?.getBoundingClientRect()
          const top = descBox.getBoundingClientRect().top
          const under = bar && bar.height < 120 ? bar.bottom + 8 - top : 0
          if (under > 0) descBox.style.translate = `0 ${Math.ceil(under)}px`
        }
      }
      const defs = svg.appendChild(document.createElementNS(NS, "defs"))
      const rect = (x, y, w, h) => {
        const r = document.createElementNS(NS, "rect")
        r.setAttribute("x", x)
        r.setAttribute("y", y)
        r.setAttribute("width", w)
        r.setAttribute("height", h)
        return r
      }
      // a link of the frieze that lights `name` and opens its bay between the columns
      const link = (name, key, href, label) => {
        const a = document.createElementNS(NS, "a")
        a.setAttribute("href", href)
        a.setAttribute("class", "frieze-word")
        a.setAttribute("aria-label", label)
        a.dataset.folder = name
        // same touch-contact-reads-as-hover issue as onMove above: a tap on
        // the word must not flash its description before the click navigates
        a.addEventListener("pointerenter", (e) => {
          if (e.pointerType !== "touch") hlEmit(name)
        })
        a.addEventListener("pointerleave", (e) => {
          if (e.pointerType !== "touch") hlEmit(null)
        })
        a.addEventListener("focus", () => a.matches(":focus-visible") && hlEmit(name))
        a.addEventListener("blur", () => hlEmit(null))
        if (BAYS[key]) {
          const { box, bays } = BAYS[key]
          const view = views.appendChild(document.createElement("img"))
          view.alt = ""
          view.loading = "lazy" // before src: never fetched where the bays are hidden
          view.decoding = "async"
          view.dataset.folder = name
          const pct = (v, i) => (v / (i % 2 ? 768 : 1376)) * 100 + "%"
          const [left, top, width, height] = box.map(pct)
          Object.assign(view.style, { left, top, width, height })
          view.src = `/static/bays/${key}.webp`
          // the opening is the room's door as much as its name is
          for (const points of bays) {
            const door = a.appendChild(document.createElementNS(NS, "polygon"))
            door.setAttribute("points", points)
            door.setAttribute("fill", "transparent")
          }
        }
        return svg.appendChild(a)
      }
      for (const folder of folders) {
        const key = folder.toLowerCase()
        // ponytail: a room not carved into the image gets no word; carve it
        // into the picture and re-run extract.py to give it one
        if (!CARVED[key]) continue
        const [x, y, w, h] = CARVED[key]
        const mask = document.createElementNS(NS, "mask")
        mask.id = "vb-carve-" + key
        mask.setAttribute("maskUnits", "userSpaceOnUse")
        const img = mask.appendChild(document.createElementNS(NS, "image"))
        img.setAttribute("href", `/static/frieze/${key}.png`)
        img.setAttribute("x", x)
        img.setAttribute("y", y)
        img.setAttribute("width", w)
        img.setAttribute("height", h)
        defs.appendChild(mask)
        const a = link(folder, key, "/" + folder + "/", folder.replace(/-/g, " "))
        a.style.setProperty("--tint", folderColor(folder))
        // the glyphs: a box of the word's colour, cut to the carving. Twice, at
        // rest and lit, so lighting a word only fades between two finished
        // pictures; easing one copy's glow redrew the whole hall every frame
        for (const state of ["rest", "lit"]) {
          const layer = a.appendChild(document.createElementNS(NS, "g"))
          layer.setAttribute("class", state)
          const glow = layer.appendChild(document.createElementNS(NS, "g"))
          glow.appendChild(rect(x, y, w, h)).setAttribute("mask", `url(#${mask.id})`)
        }
        // the hit area: the whole box, so the pointer need not land in a groove.
        // A fill attribute beats the colour the <a> hands down; transparent
        // still counts as painted, so it takes the pointer.
        a.appendChild(rect(x, y, w, h)).setAttribute("fill", "transparent")
      }
      for (const [key, { href, label, note, tab }] of Object.entries(DOORS)) {
        if (note && !data[note]) continue
        const a = link(key, key, href, label)
        a.setAttribute("data-router-ignore", "")
        if (tab) {
          a.setAttribute("target", "_blank")
          a.setAttribute("rel", "noopener")
        }
      }
      // the brain echoes back: hovering a section star lights its word — and
      // rides the same bus, so a star and its room name both raise the panel
      const onHl = (e) => {
        ;[...svg.querySelectorAll(".frieze-word"), ...views.children].forEach((w) => {
          const on = lights(e.detail, w.dataset.folder) || e.door === w.dataset.folder
          // the seven light one after another, root to crown
          const nth = e.detail === "chakras" && on ? folders.indexOf(w.dataset.folder) : 0
          w.style.setProperty("--late", Math.max(0, nth) * 0.09 + "s")
          w.classList.toggle("hl", on)
          w.classList.toggle("hl-soft", on && !!e.soft)
        })
        showDesc(e.door || e.detail)
      }
      window.addEventListener("vb-folder-hl", onHl)
      if (window.addCleanup) window.addCleanup(() => window.removeEventListener("vb-folder-hl", onHl))

      // idle tour: with nothing hovered, the rooms light one after another so
      // the brain reads as alive and every room name gets its turn with its
      // description. A pointer anywhere on the bus wins and stops the tour for
      // as long as it rests on a room (hover emits only on change, so a timer
      // alone would resume under a still pointer); it picks back up a few
      // seconds after the pointer leaves. A null clears the hold: the frieze
      // sends it hard on leave, the brain soft (idleHl). Paused while
      // the observatory is open (the frieze is hidden under it) and while the
      // tab is in the background, where the animation is only burning battery.
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches && folders.length > 1) {
        let at = -1
        let quietUntil = 0
        let held = false
        const tour = setInterval(() => {
          if (held || Date.now() < quietUntil || document.hidden) return
          if (document.body.classList.contains("vb-open")) return
          at = (at + 1) % folders.length
          hlEmit(folders[at], true)
        }, 7500)
        const onPointerBus = (e) => {
          if (!e.soft) {
            held = e.detail != null
            quietUntil = Date.now() + 6000
          } else if (e.detail == null) held = false
        }
        window.addEventListener("vb-folder-hl", onPointerBus)
        if (window.addCleanup) {
          window.addCleanup(() => {
            clearInterval(tour)
            window.removeEventListener("vb-folder-hl", onPointerBus)
          })
        }
      }
    }
  }

  // library shelf: one spine per published Library-category note (build-emitted
  // static/library.json = [{slug, title, topic?, toRead?}]). Category, not folder,
  // is the signal so book notes filed anywhere in the vault shelve alongside books/.
  const CLOTHS = ["#3f5240", "#5a3f24", "#4a3550", "#2f4858", "#6e3b2c", "#41474e", "#7a5c2e", "#35524a"]
  // deterministic string -> CLOTHS index, shared by topic (color) and slug (fallback)
  function clothHash(s) {
    let h = 0
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % CLOTHS.length
    return h
  }
  async function initShelf() {
    const shelf = document.getElementById("vb-shelf")
    if (!shelf || shelf.dataset.vbDone) return
    shelf.dataset.vbDone = "1"
    let books
    try {
      books = await fetch("/static/library.json").then((r) => r.json())
    } catch (e) {
      return
    }
    for (const { slug, title, topic, toRead } of books) {
      const a = document.createElement("a")
      a.className = toRead ? "spine internal to-read" : "spine internal"
      a.href = "/" + slug
      const t = title || slug
      // no spine taller than "The Laws of Human Nature" (24 chars)
      a.textContent = t.length > 26 ? t.slice(0, 24).trimEnd() + "…" : t
      a.title = toRead ? `${t} (to read)` : t
      // same subject -> same cloth color; no subject -> fall back to slug hash
      a.style.setProperty("--cloth", CLOTHS[clothHash(topic || slug)])
      shelf.appendChild(a)
    }
  }

  // palace quote slab: rotate through quotes.json (built by the Quotes emitter
  // from #quote lines + dashed lines in quote files). Each entry is
  // [html, source, url?]; source is the note's folder, e.g. "from website",
  // and url (only set for individual inline-tagged quotes, not quote files)
  // points at the note the quote came from. The text is HTML, not plain text:
  // the emitter escapes it and turns any [[wikilink]] in the line into an
  // anchor, so the quote's own links go somewhere instead of showing brackets.
  async function initQuotes() {
    const q = document.getElementById("rotating-quote")
    const src = document.getElementById("quote-source")
    if (!q || q.dataset.vbDone) return
    q.dataset.vbDone = "1"
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let QUOTES
    try {
      QUOTES = await fetch("/static/quotes.json").then((r) => r.json())
    } catch (e) {
      return
    }
    if (!QUOTES.length) return

    // a long quote needs longer on screen than a one-liner: 7s base plus 20ms
    // per character of the quote actually rendered, capped at twice the base so
    // an essay-length one can never park the slab.
    const dwell = () => Math.min(14000, 7000 + q.textContent.length * 20)

    let i = 0
    const advance = () => {
      if (!q.isConnected) return
      q.style.opacity = 0
      setTimeout(() => {
        i = (i + 1) % QUOTES.length
        const [text, from, url] = QUOTES[i]
        q.innerHTML = text
        if (url) {
          const a = document.createElement("a")
          a.href = url
          a.textContent = from
          src.replaceChildren(a)
        } else {
          src.textContent = from
        }
        q.style.opacity = 1
        setTimeout(advance, dwell())
      }, 600)
    }
    setTimeout(advance, dwell())
  }

  // homepage whoami card: avatar + live text from content/woami.md, via
  // static/whoami.json (built by the VaultPages emitter). Teaser is the first
  // paragraph; "Read more" swaps in the full rendered note, inline, no nav.
  async function initWhoami() {
    const body = document.getElementById("whoami-body")
    const more = document.getElementById("whoami-more")
    if (!body || body.dataset.vbDone) return
    body.dataset.vbDone = "1"

    let data
    try {
      data = await fetch("/static/whoami.json").then((r) => r.json())
    } catch (e) {
      return
    }
    const html = data.html || ""
    const tmp = document.createElement("div")
    tmp.innerHTML = html
    paintSeenLinks(tmp)
    const firstPara = tmp.querySelector("p")

    // wrap the "Hey there stranger" opener in a clickable span (clones into both
    // teaser and full views); one delegated listener plays the easter-egg track
    if (firstPara) {
      for (const node of firstPara.childNodes) {
        if (node.nodeType !== 3) continue
        const i = node.nodeValue.indexOf("Hey there stranger")
        if (i < 0) continue
        const rest = node.splitText(i)
        rest.splitText("Hey there stranger".length)
        const span = document.createElement("span")
        span.className = "whoami-hey"
        span.title = "♪ hey you"
        span.textContent = rest.nodeValue
        rest.replaceWith(span)
        break
      }
    }
    body.addEventListener("click", (e) => {
      const hey = e.target.closest(".whoami-hey")
      if (!hey) return
      playHeyYou()
      // and a door only this click opens, right after the words that hid it
      if (hey.nextElementSibling?.classList.contains("whoami-secret")) return
      const a = document.createElement("a")
      a.className = "whoami-secret internal"
      a.href = "/shared/thoughts/catalyst"
      a.textContent = "✦ catalyst"
      hey.after(" ", a)
      paintSeenLinks(hey.parentNode)
    })

    // easter egg: each click feeds the black hole (avatar grows + accretion
    // glow); past the event horizon it collapses back to a point and resets
    const avatar = document.querySelector(".whoami-avatar")
    if (avatar && !avatar.dataset.vbBh) {
      avatar.dataset.vbBh = "1"
      let step = 0
      avatar.addEventListener("click", () => {
        if (step >= 5) {
          // event horizon reached: collapse to a point, then spring back
          step = 0
          avatar.style.setProperty("--bh", 0)
          avatar.classList.add("collapsing")
          setTimeout(() => avatar.classList.remove("collapsing"), 250)
        } else {
          step++
          avatar.style.setProperty("--bh", step)
        }
      })
    }

    if (firstPara && tmp.children.length > 1) {
      const teaser = [firstPara.cloneNode(true)]
      const full = [...tmp.children]
      body.replaceChildren(...teaser)
      more.hidden = false
      let expanded = false
      more.addEventListener("click", () => {
        expanded = !expanded
        body.replaceChildren(...(expanded ? full : teaser))
        more.textContent = expanded ? "Read less" : "Read more"
      })
    } else {
      body.innerHTML = html
      paintSeenLinks(body)
    }
  }

  // the home page carries Vault Map itself, section by section, in the note's
  // own order: heading and body render plainly, the rooms section is dropped
  // because the doors below already render it, and whatever follows the rooms
  // lands in #vault-outro underneath them.
  //
  // Two exceptions, neither of which the note has syntax for:
  //   - a section named here shows only its first N blocks, the rest behind a
  //     "Read more" — the Palace prose opens the page, but anything past the
  //     teaser is detail nobody needs before they have walked in. The cut is
  //     by block position, not node type: a collapsible callout (below) is
  //     turned into a <details> in place, as one more node of the running
  //     section, so it still lands in the same teaser's "rest" rather than
  //     escaping into its own, separately-collapsed fold.
  //   - a collapsible callout becomes a <details>. That is also the only thing
  //     that works: the callout script binds on nav, so a callout injected
  //     after it would render but never toggle.
  const INTRO_TEASER = { palace: 2 }

  async function initVaultIntro() {
    const box = document.getElementById("vault-intro")
    if (!box || box.dataset.vbDone) return
    box.dataset.vbDone = "1"
    const outro = document.getElementById("vault-outro")

    let data
    try {
      data = await fetch("/static/vaultmap.json").then((r) => r.json())
    } catch (e) {
      return
    }
    const tmp = document.createElement("div")
    tmp.innerHTML = data.html || ""
    // the heading anchors are for a note page, not a hero
    tmp.querySelectorAll('a[role="anchor"]').forEach((a) => a.remove())
    paintSeenLinks(tmp)

    // group the note by heading. A collapsible callout becomes a <details>
    // right where it sits — a node like any other — rather than splitting off
    // into a section of its own: split it off instead and a callout sitting
    // among a teaser's "rest" blocks would escape into its own, separately
    // collapsed fold, outside the one "Read more" is supposed to gate.
    const sections = []
    let cur = { id: "", title: "", nodes: [] }
    const flush = () => {
      if (cur.title || cur.nodes.length) sections.push(cur)
    }
    for (const el of [...tmp.children]) {
      if (/^H[1-6]$/.test(el.tagName)) {
        flush()
        cur = { id: el.id, title: el.textContent.trim(), nodes: [] }
      } else if (el.matches("blockquote.callout.is-collapsible")) {
        const fold = document.createElement("details")
        fold.className = "vault-intro-fold"
        const sum = document.createElement("summary")
        sum.textContent = el.querySelector(".callout-title-inner")?.textContent.trim() ?? ""
        fold.append(sum, ...(el.querySelector(".callout-content")?.children ?? []))
        cur.nodes.push(fold)
      } else {
        cur.nodes.push(el)
      }
    }
    flush()
    if (!sections.length) return

    const put = (target, s) => {
      if (!target) return
      if (s.title) {
        const h = document.createElement("h2")
        h.textContent = s.title
        target.appendChild(h)
      }
      // teaser cut: a section named in INTRO_TEASER shows only its first N
      // blocks, the rest behind "Read more" — by position, not node type, so
      // whatever the note adds past the cut (a paragraph, a list, a callout
      // already turned <details> above) lands in the one hidden "rest" div.
      const cut = INTRO_TEASER[s.id]
      if (!cut || s.nodes.length <= cut) {
        target.append(...s.nodes)
        return
      }
      const rest = document.createElement("div")
      rest.className = "vault-intro-rest"
      rest.hidden = true
      rest.append(...s.nodes.slice(cut))
      const more = document.createElement("button")
      more.className = "vault-intro-more"
      more.type = "button"
      more.textContent = "Read more"
      more.addEventListener("click", () => {
        rest.hidden = !rest.hidden
        more.textContent = rest.hidden ? "Read more" : "Read less"
      })
      target.append(...s.nodes.slice(0, cut), rest, more)
    }

    box.replaceChildren()
    outro?.replaceChildren()
    // "the-rooms" is the id Quartz slugs from the note's own heading — the same
    // anchor initRooms keys off to replace the link line on /vault-map
    let target = box
    for (const s of sections) {
      if (s.id === "the-rooms") {
        target = outro
        continue
      }
      put(target, s)
    }
  }

  // the rooms: one arched door per real top-level folder, tinted like the
  // constellation, count and description live from the index — never a hand-kept
  // list. Two homes: the homepage below the hero (phones only, where the frieze
  // is hidden and nothing else navigates) and the "The rooms" section of
  // /vault-map, where it replaces the plain link line the note carries as its
  // no-JS fallback.
  //
  // <details name> gives an exclusive accordion with no JS at all: opening one
  // door closes the others, keyboard and screen readers come free. Browsers
  // without it just open several at once, which is only a longer page.
  async function initRooms() {
    const homes = [...document.querySelectorAll("[data-vb-doors]")]
    // /vault-map: the "The rooms" heading carries its own slug id. Under it the
    // note keeps a plain "Meaning · Alignment · ..." line as the no-JS fallback;
    // find that one by its separator, not by position — the lead sentence is a
    // paragraph too. Stop at the next heading so a missing line can't make this
    // eat a paragraph out of the following section.
    let fallback = document.getElementById("the-rooms")
    while (fallback) {
      fallback = fallback.nextElementSibling
      if (!fallback || /^H[1-6]$/.test(fallback.tagName)) {
        fallback = null
        break
      }
      if (fallback.tagName === "P" && fallback.textContent.includes("·")) break
    }
    if (fallback) {
      const row = document.createElement("div")
      row.className = "door-row"
      row.setAttribute("data-vb-doors", "")
      fallback.replaceWith(row)
      homes.push(row)
    }
    // claim every home before the await: initial load fires both the direct
    // call and "nav", and two runs racing on one container build the doors twice
    const mine = homes.filter((h) => !h.dataset.vbDone)
    for (const h of mine) h.dataset.vbDone = "1"
    if (!mine.length) return

    let data
    try {
      data = await loadIndex()
    } catch (e) {
      return
    }
    const counts = {}
    for (const slug of Object.keys(data)) {
      if (slug.startsWith("tags/") || !slug.includes("/")) continue
      const folder = slug.split("/")[0]
      counts[folder] = (counts[folder] || 0) + 1
    }
    const folders = Object.keys(counts).sort(chakraSort)

    for (const home of mine) {
      for (const folder of folders) {
        const name = folder.replace(/-/g, " ")
        const d = document.createElement("details")
        d.className = "door"
        // property form is not reflected in browsers without exclusive
        // accordions, where the attribute is simply ignored
        d.setAttribute("name", "rooms")
        d.style.setProperty("--tint", folderColor(folder))

        const sum = document.createElement("summary")
        const nm = document.createElement("span")
        nm.className = "name"
        nm.textContent = name
        const ct = document.createElement("span")
        ct.className = "count"
        ct.textContent = counts[folder] + (counts[folder] === 1 ? " note" : " notes")
        sum.append(nm, ct)

        const bodyEl = document.createElement("div")
        bodyEl.className = "door-body"
        const desc = data[folder + "/index"]?.description
        if (desc) {
          const p = document.createElement("p")
          p.textContent = desc
          bodyEl.appendChild(p)
        }
        const enter = document.createElement("a")
        enter.className = "door-enter"
        enter.href = "/" + folder + "/"
        enter.textContent = "Enter " + name + " →"
        bodyEl.appendChild(enter)

        d.append(sum, bodyEl)
        home.appendChild(d)
      }
      home.closest(".doors")?.removeAttribute("hidden")
    }
  }

  // whoami card: three random published notes as door cards right under it,
  // from the same contentIndex.json as the shelf/graph. Excludes empty notes
  // (folder/tag index pages have no content), home, tag pages and anything
  // tagged #unfinished. The dice redraws the three without a page nav.
  async function initRandomNote() {
    const el = document.getElementById("whoami-random")
    if (!el || el.dataset.vbDone) return
    el.dataset.vbDone = "1"

    let data
    try {
      data = await fetchData
    } catch (e) {
      return
    }
    const pool = Object.keys(data).filter((s) => {
      const v = data[s]
      return (
        s !== "index" &&
        !s.startsWith("tags/") &&
        v.content &&
        v.content.trim() &&
        !(v.tags || []).includes("unfinished")
      )
    })
    const card = el.closest(".whoami-card")
    if (!pool.length || !card) return

    let nav
    const render = () => {
      const fresh = doorCards(data, shuffle([...pool]).slice(0, 3), "index", "Random notes")
      fresh.classList.add("whoami-picks")
      // the heading moves into the fresh row; a keyboard reroll keeps its focus
      const focused = document.activeElement === dice
      fresh.prepend(head)
      nav ? nav.replaceWith(fresh) : card.after(fresh)
      nav = fresh
      if (focused) dice.focus()
    }
    const dice = document.createElement("button")
    dice.type = "button"
    dice.className = "whoami-reroll"
    dice.setAttribute("aria-label", "Show three other random notes")
    dice.textContent = "🎲"
    dice.addEventListener("click", (e) => {
      e.preventDefault()
      render()
    })
    const head = document.createElement("div")
    head.className = "whoami-picks-head"
    head.append("Wander", dice)
    render()
  }

  // room ambience: real music via an offscreen SoundCloud widget (AMBIENCE
  // map above); one toggle, no autoplay ever — user gesture starts it.
  // Button + iframe live on <body> (outside Quartz's swapped content) so
  // playback survives SPA nav; crossing into a room with its own track swaps
  // it and each track resumes where it left off.
  function setAudioLabel(btn) {
    btn.textContent = btn._paused ? "♪ play the room" : "♪ hush"
    btn.classList.toggle("on", !btn._paused)
    // mini-player slides in while the room is playing (CSS #vb-audio-frame)
    document.getElementById("vb-audio-frame")?.classList.toggle("on", !btn._paused)
  }

  // main page swaps its track by theme: daylight gets Imagine, night keeps
  // the Iron Sky fallback everyone else gets. The official Lennon master is
  // geo-locked by the estate on SoundCloud, so this is a cover instead.
  const HOME_DAY_TRACK = "https://soundcloud.com/cardell/imagine-remastered"

  // easter egg: clicking "Hey there stranger" on the home whoami card plays
  // Pink Floyd's "Hey You" through the same shared widget the room toggle uses.
  const HEY_YOU_TRACK = "https://soundcloud.com/yousefhisham/hey-you-pink-floyd"
  function playHeyYou() {
    const btn = document.getElementById("vb-audio-btn")
    if (!btn) return
    btn._track = HEY_YOU_TRACK
    btn._resume = 0
    sessionStorage.setItem("vb-audio-on", "1")
    sessionStorage.removeItem("vb-audio-t:" + HEY_YOU_TRACK) // READY would seek back to it
    if (btn._widget) loadTrack(btn._widget, HEY_YOU_TRACK, true)
    else loadWidget(btn)
  }

  // the widget ignores auto_play on mobile, so a swapped track loads paused;
  // an explicit play() once it is ready is what starts it there
  function loadTrack(w, url, play, then) {
    w.load(url, {
      auto_play: play,
      show_artwork: false,
      callback: () => {
        then?.()
        if (play) w.play()
      },
    })
  }

  // a video on the page (youtube.ts) is a still until pressed: then YouTube's
  // player takes its place and the room's music makes way for it. A press meant
  // for a new tab (Ctrl, middle button) goes to YouTube like any link.
  function playVideo(e) {
    const a = e.target.closest?.("a.yt")
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const frame = document.createElement("iframe")
    frame.className = a.className
    frame.title = "YouTube video player"
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"
    frame.allowFullscreen = true
    // YouTube refuses to play for a page that does not say who it is
    frame.referrerPolicy = "strict-origin-when-cross-origin"
    frame.src =
      `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1` +
      (a.dataset.start ? `&start=${a.dataset.start}` : "")
    a.replaceWith(frame)
    frame.focus()
    document.getElementById("vb-audio-btn")?._widget?.pause()
  }

  // YouTube has a sharp still of most videos and answers with a 120px grey one for
  // the rest, so the page starts on the still every video has
  function sharpenStills() {
    for (const img of document.querySelectorAll("a.yt img")) {
      const sharpen = () => {
        const big = new Image()
        big.referrerPolicy = "no-referrer"
        big.onload = () => big.naturalWidth > 480 && (img.src = big.src)
        big.src = img.src.replace("hqdefault", "maxresdefault")
      }
      if (img.complete && img.naturalWidth) sharpen()
      else img.addEventListener("load", sharpen, { once: true })
    }
  }

  // SoundCloud's widget is 1.3 MB of script plus its tracker and cookies, so a
  // visitor who never presses play never loads it. The widget plays as soon as
  // it's READY, which on the first press takes a moment; iOS may want a second tap.
  function loadWidget(btn) {
    if (btn._frame) return
    btn.textContent = "♪ tuning…"
    const iframe = (btn._frame = document.createElement("iframe"))
    iframe.id = "vb-audio-frame"
    iframe.title = "SoundCloud player"
    // encrypted-media is required: major-label tracks (policy MONETIZE)
    // stream via DRM — without it the widget fires PLAY then PAUSE at 0
    iframe.allow = "autoplay; encrypted-media"
    iframe.src =
      "https://w.soundcloud.com/player/?url=" +
      encodeURIComponent(btn._track) +
      "&auto_play=false&show_artwork=false"
    document.body.appendChild(iframe)

    const script = document.createElement("script")
    script.src = "https://w.soundcloud.com/player/api.js"
    script.onerror = () => setAudioLabel(btn)
    script.onload = () => {
      const w = SC.Widget(iframe)
      btn._widget = w
      w.bind(SC.Widget.Events.READY, () => {
        setAudioLabel(btn)
        // resume is applied on PLAY: seekTo before playback starts is ignored
        btn._resume = +sessionStorage.getItem("vb-audio-t:" + btn._track) || 0
        // mid-session reload with music on: try to pick back up; if the
        // browser blocks it (no gesture yet) PLAY never fires, label stays
        if (sessionStorage.getItem("vb-audio-on")) w.play()
      })
      w.bind(SC.Widget.Events.PLAY, () => {
        if (btn._resume) w.seekTo(btn._resume)
        btn._resume = 0
        btn._paused = false
        setAudioLabel(btn)
      })
      w.bind(SC.Widget.Events.PAUSE, () => {
        btn._paused = true
        setAudioLabel(btn)
      })
      w.bind(SC.Widget.Events.FINISH, () => {
        // loop the room
        w.seekTo(0)
        w.play()
      })
      w.bind(SC.Widget.Events.PLAY_PROGRESS, (e) => {
        sessionStorage.setItem("vb-audio-t:" + btn._track, Math.floor(e.currentPosition))
      })
    }
    document.head.appendChild(script)
  }

  function initAudio() {
    const slug = document.body.dataset.slug || ""
    const day = document.documentElement.getAttribute("saved-theme") === "light"
    const track =
      slug === "index" && day ? HOME_DAY_TRACK : AMBIENCE.find(([p]) => slug.startsWith(p))[1]
    let btn = document.getElementById("vb-audio-btn")
    if (!btn) {
      btn = document.createElement("button")
      btn.id = "vb-audio-btn"
      btn.type = "button"
      btn._track = track
      btn._paused = true
      btn.addEventListener("click", () => {
        if (!btn._widget) {
          sessionStorage.setItem("vb-audio-on", "1")
          loadWidget(btn)
          return
        }
        btn._paused ? (sessionStorage.setItem("vb-audio-on", "1"), btn._widget.play())
          : (sessionStorage.removeItem("vb-audio-on"), btn._widget.pause())
      })
      document.body.appendChild(btn)
      if (sessionStorage.getItem("vb-audio-on")) loadWidget(btn)
    }
    if (btn._track !== track && btn._widget) {
      btn._track = track
      loadTrack(btn._widget, track, !!sessionStorage.getItem("vb-audio-on"), () => {
        btn._resume = +sessionStorage.getItem("vb-audio-t:" + track) || 0
      })
    } else if (!btn._frame) {
      btn._track = track
    }
    if (!btn._frame || btn._widget) setAudioLabel(btn)
  }

  // a Work room card (Work/Work.md) says what its note's `description:` says,
  // so the line is edited in one place; the HTML keeps a copy for the first
  // paint. The index holds published notes only, so nothing private reaches it.
  async function initWorkCards() {
    const lines = document.querySelectorAll("[data-desc-of]")
    if (!lines.length) return
    let data
    try {
      data = await fetchData
    } catch (e) {
      return
    }
    lines.forEach((el) => {
      const desc = data[el.dataset.descOf]?.description
      if (desc) el.textContent = desc
    })
  }

  // folder pages are built from the markdown that physically sits under the
  // folder. Two things belong there and aren't: the published html/pdf assets
  // (so /guides doesn't say "0 items" while the explorer lists its pdf), and
  // notes that name the folder in their `categories` frontmatter but live
  // elsewhere (Categories emitter -> static/categoryIndex.json).
  async function initFolderAssets() {
    const listing = document.querySelector(".page-listing")
    const slug = document.body.dataset.slug || ""
    if (!listing || !slug.endsWith("/index") || listing.dataset.vbAssets) return
    listing.dataset.vbAssets = "1"
    const ul = listing.querySelector("ul.section-ul")
    if (!ul) return
    const folder = slug.slice(0, -"index".length) // "work/guides/"
    const json = (url) =>
      fetch(url)
        .then((r) => r.json())
        .catch(() => null)
    const [assets, categories] = await Promise.all([
      json("/static/assetIndex.json"),
      json("/static/categoryIndex.json"),
    ])
    // assets: direct children of this folder only, no descending
    const mine = (assets || [])
      .filter((a) => a.slug.startsWith(folder) && !a.slug.slice(folder.length).includes("/"))
      // raw html/pdf aren't quartz pages — full page load, not SPA swap
      .map((a) => ({ ...a, routerIgnore: true }))
      // category members are real notes: keep the SPA swap and the hover popover
      .concat((categories || {})[folder.slice(0, -1)] || [])
    if (!mine.length) return
    for (const a of mine) {
      const li = document.createElement("li")
      li.className = "section-li"
      li.innerHTML = '<div class="section"><p class="meta"></p><div class="desc"><h3></h3></div></div>'
      const link = document.createElement("a")
      link.className = "internal"
      link.href = "/" + a.slug
      link.textContent = a.title
      if (a.routerIgnore) link.dataset.routerIgnore = ""
      li.querySelector("h3").appendChild(link)
      // a category member is a guest here — the meta slot (where real entries
      // carry their date) says which folder it actually lives in
      if (a.origin) {
        li.classList.add("vb-guest")
        li.querySelector(".meta").textContent = "↗ " + a.origin
      }
      ul.appendChild(li)
    }
    paintSeenLinks(ul)
    // "N items under this folder" — bump the count to include what we appended
    const p = listing.querySelector("p")
    if (p) p.textContent = p.textContent.replace(/\d+/, (n) => +n + mine.length)
  }

  // the foot of a note: three doors on to nearby notes (nearby()), each in its
  // room's colour, so a short note does not end on an empty page. Plain links,
  // not a.internal: a card already shows what a hover preview would.
  async function initNearby() {
    // a folder page wraps its article, with the shelf, in div.popover-hint
    const article = document.querySelector(
      ".center > article.popover-hint, .center > .popover-hint > article",
    )
    const me = document.body.dataset.slug || ""
    const skip = me === "index" || me.startsWith("tags/")
    if (!article || skip || article.dataset.vbNear) return
    article.dataset.vbNear = "1"
    let data
    try {
      data = await loadIndex()
    } catch (e) {
      return
    }
    const seen = loadSeen()
    const been = (s) => seen.has(normSlug("/" + s))
    const picks = data[me] ? nearby(data, me, 3, Math.random, been) : []
    if (!picks.length || !article.isConnected || article.dataset.vbShelf) return
    // a room's doors are its two neighbours on the frieze, which "next room" already says
    const why = isRoom("/" + me) ? null : (s) => doorReason(data, me, s)
    article.after(doorCards(data, picks, me, "Nearby notes", why))
  }

  // the "Walk on" row: one card per slug, lintelled in its room's colour.
  // me is the page the reader stands on, which decides "next room"/"the room".
  function doorCards(data, picks, me, label, why) {
    const seen = loadSeen()
    // the index escapes its text (-&gt;); textContent below must get the characters
    const plain = (html) =>
      new DOMParser().parseFromString(html || "", "text/html").body.textContent
    const nav = document.createElement("nav")
    nav.className = "vb-nearby"
    nav.setAttribute("aria-label", label)
    const shown = new Set() // pictures already in this row
    for (const s of picks) {
      const room = s.includes("/") ? s.split("/")[0] : ""
      const a = document.createElement("a")
      a.className = "vb-card"
      a.href = "/" + s.replace(/(^|\/)index$/, "$1")
      const been = seen.has(normSlug("/" + s))
      a.classList.toggle("vb-card-seen", been)
      if (room) a.style.setProperty("--room", folderColor(room))
      const part = (cls, text) => {
        const el = document.createElement("span")
        el.className = cls
        el.textContent = text
        a.append(el)
      }
      // a room's own folder note would read its name twice
      const roomNote = s === room + "/index"
      const fromRoom = /^[^/]+\/index$/.test(me)
      part(
        "vb-card-room",
        roomNote ? (fromRoom ? "next room" : "the room") : room.replace(/-/g, " "),
      )
      part("vb-card-title", data[s].title)
      part("vb-card-desc", plain(data[s].description))
      if (why) {
        const { text, thread } = why(s)
        part("vb-card-on" + (thread && " vb-thread-" + thread), text)
      }
      if (been) part("vb-card-been", "visited")
      // a note's cover (cover.ts) heads its card, under the room's lintel; a note
      // without one shows a picture of its topic or its room (scripts/rooms.py)
      const own = data[s].cover
      const cover = own || roomPicture(room, s, shown, data[s].topics)
      shown.add(cover)
      if (cover) {
        const img = document.createElement("img")
        img.className = "vb-card-pic"
        img.src = /^https?:/.test(cover) ? cover : "/" + cover
        img.alt = ""
        img.loading = "lazy"
        const by = own ? data[s].coverBy : ROOM_CREDIT
        if (by) img.title = by
        a.prepend(img)
        a.classList.add("vb-card-has-pic")
        // a row that would show one picture twice gives a card another of the
        // set: the page behind it opens on the one that was clicked
        if (!own) a.addEventListener("click", () => sessionStorage.setItem("vb-view:" + s, cover))
        // a picture that will not load leaves a plain card, not a broken one
        img.onerror = () => {
          img.remove()
          a.classList.remove("vb-card-has-pic")
        }
      }
      nav.append(a)
    }
    return nav
  }

  // a folder page whose notes carry covers shows them as a shelf of picture
  // cards under the folder note's own text; the listing (and its category
  // guests, which initFolderAssets has appended by now) says who is in it
  async function initCoverShelf() {
    const article = document.querySelector(".center > .popover-hint > article")
    const slug = document.body.dataset.slug || ""
    if (!article || !slug.endsWith("/index") || article.dataset.vbCovers) return
    article.dataset.vbCovers = "1"
    let data
    try {
      data = await loadIndex()
    } catch (e) {
      return
    }
    const slugs = [...document.querySelectorAll(".page-listing a.internal")]
      .map((a) => decodeURIComponent(new URL(a.href).pathname).replace(/^\/|\/$/g, ""))
      .filter((s, i, all) => data[s]?.cover && all.indexOf(s) === i)
    if (!slugs.length || !article.isConnected) return
    const shelf = doorCards(data, slugs, slug, "On the shelf")
    shelf.classList.add("vb-cover-shelf")
    article.append(shelf)
    // the shelf is this page's way on: Walk on would repeat its own cards.
    // initNearby may have landed first, or land later and read the flag
    article.dataset.vbShelf = "1"
    article.parentElement?.querySelectorAll(":scope > .vb-nearby").forEach((n) => n.remove())
  }

  // a gallery (gatherImages.ts) opens a picture full size in a dialog; arrows
  // and swipes walk the set, Escape or a click outside the picture closes it
  function initGallery() {
    if (window.vbGallery) return
    window.vbGallery = true
    const dlg = document.createElement("dialog")
    dlg.className = "vb-lightbox"
    dlg.innerHTML =
      '<img alt="">' +
      '<button class="vb-lb-prev" aria-label="Previous picture">‹</button>' +
      '<button class="vb-lb-next" aria-label="Next picture">›</button>' +
      '<button class="vb-lb-close" aria-label="Close">×</button>' +
      '<p class="vb-lb-count" aria-live="polite"></p>'
    const big = dlg.querySelector("img")
    let set = []
    let at = 0
    const show = (i) => {
      at = (i + set.length) % set.length
      big.src = set[at].currentSrc || set[at].src
      big.alt = set[at].alt
      dlg.querySelector(".vb-lb-count").textContent = at + 1 + " / " + set.length
    }
    dlg.querySelector(".vb-lb-prev").onclick = () => show(at - 1)
    dlg.querySelector(".vb-lb-next").onclick = () => show(at + 1)
    dlg.querySelector(".vb-lb-close").onclick = () => dlg.close()
    // the dialog box is the whole screen; only a click on the bare backdrop closes
    dlg.addEventListener("click", (e) => e.target === dlg && dlg.close())
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(at - 1)
      else if (e.key === "ArrowRight") show(at + 1)
    })
    let x0 = null
    dlg.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true })
    dlg.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - x0
      if (x0 !== null && Math.abs(dx) > 50) show(dx < 0 ? at + 1 : at - 1)
      x0 = null
    })
    document.body.append(dlg)
    document.addEventListener("click", (e) => {
      const img = e.target.closest?.(".gallery img")
      // a hover preview's gallery is only a glimpse; the page itself opens it
      if (!img || img.closest(".popover")) return
      set = [...img.closest(".gallery").querySelectorAll("img")]
      show(set.indexOf(img))
      dlg.showModal()
    })
  }

  // explorer width: drag grip on the sidebar's right edge sets --sidebar-w
  // (base.scss), persisted across pages and visits
  function initSidebarResize() {
    const saved = +localStorage.getItem("vb-sidebar-w")
    if (saved) document.documentElement.style.setProperty("--sidebar-w", saved + "px")
    // the grip lives on the fixed explorer panel, not the top bar
    const panel = document.querySelector(".sidebar.left .explorer")
    if (!panel || document.getElementById("vb-resize")) return
    const grip = document.createElement("div")
    grip.id = "vb-resize"
    grip.setAttribute("aria-hidden", "true")
    panel.appendChild(grip)
    // listeners go on window, not the grip: the grip shifts under the cursor
    // mid-drag and pointer capture is unreliable across browsers/inputs
    grip.addEventListener("pointerdown", (e) => {
      e.preventDefault()
      const left = panel.getBoundingClientRect().left
      const move = (ev) => {
        const w = Math.round(Math.min(Math.max(ev.clientX - left, 180), innerWidth * 0.4))
        document.documentElement.style.setProperty("--sidebar-w", w + "px")
        localStorage.setItem("vb-sidebar-w", w)
      }
      const up = () => {
        window.removeEventListener("pointermove", move)
        window.removeEventListener("pointerup", up)
        document.body.style.userSelect = ""
      }
      document.body.style.userSelect = "none"
      window.addEventListener("pointermove", move)
      window.addEventListener("pointerup", up)
    })
  }

  // ============================================================
  // THE SIDE BRAIN — the observatory shrunk into the right column, on every
  // page but home (which already carries the rotunda brain). Injected here
  // rather than emitted by a plugin: the markup is four elements and the
  // script already runs on every page. Desktop only — it is a hover surface,
  // and a phone has no column to spare. It replaces Quartz's own graph.
  // ============================================================
  function initSideBrain() {
    document.getElementById("vb-side")?.remove()
    const rail = document.querySelector(".sidebar.right")
    if (!rail || document.body.dataset.slug === "index") return
    // the panel itself is desktop-only (CSS), but the markup goes in at every
    // width: on a phone ✦ expands this same wrapper into the observatory.
    // ✦ off leaves it in place and sends the shelf to the page foot (placeShelf)
    const slug = document.body.dataset.slug || ""
    const folder = slug.includes("/") ? slug.split("/")[0] : null
    const box = document.createElement("div")
    box.id = "vb-side"
    box.innerHTML =
      '<div id="vault-brain" data-side="1">' +
      '<canvas id="vb-stars" aria-hidden="true"></canvas>' +
      '<canvas id="vb-graph" role="img" aria-label="The vault as a constellation, with this page lit"></canvas>' +
      '<div id="vb-tip"></div>' +
      "</div>" +
      // same id and handler as the rotunda's: initExpand wires whichever one
      // the page has, and only one page ever has both
      '<button id="vb-expand" type="button" aria-label="Open the whole vault" aria-expanded="false">' +
      '<span class="vb-expand-ico" aria-hidden="true">⤢</span>' +
      '<span class="vb-expand-txt">the whole vault</span>' +
      "</button>" +
      '<p class="vb-side-cap"></p>'
    const cap = box.querySelector(".vb-side-cap")
    if (folder) {
      const a = document.createElement("a")
      a.href = "/" + folder + "/"
      a.textContent = folder.replace(/-/g, " ")
      a.style.color = folderColor(folder)
      cap.append("you are in ", a)
    } else {
      cap.textContent = "you are here"
    }
    // the date left the line under the title for here (content-meta renders it hidden)
    const time = document.querySelector(".page-header .note-date time")
    if (time) cap.append(document.createElement("br"), "edited ", time.cloneNode(true))
    rail.prepend(box)
  }

  // folder and tag pages list their contents under the article; on desktop
  // that list belongs beside it, under the map — the page itself is a note
  // with a shelf attached, and the shelf is navigation. Moved rather than
  // re-emitted, so the folder-page plugin's own markup (dates, tags, and the
  // category guests initFolderAssets adds afterwards) travels with it.
  function initFolderRail() {
    const rail = document.querySelector(".sidebar.right")
    const list = document.querySelector(".page-listing")
    if (!rail || !list || rail.contains(list) || !wide()) return
    // moved even while ✦ is off: placeShelf then carries it to the page foot
    rail.append(list)
    // the dates alone read as a feed with no name; this one says it is one.
    // No count: initFolderAssets' bump of the first number finds none here.
    const cap = list.querySelector(":scope > p")
    if (cap) cap.textContent = "Latest edits"
    // the build lists sub-folders ahead of the notes; here the shelf runs by
    // latest edit alone, and a folder with no text of its own is left out
    loadIndex()
      .then((data) => {
        const ul = list.querySelector("ul.section-ul")
        if (!ul) return
        for (const a of ul.querySelectorAll(".section-li h3 > a.vb-folder")) {
          const slug = decodeURIComponent(new URL(a.href).pathname).slice(1) + "index"
          if ((data[slug]?.content || "").trim()) continue
          a.closest("li").remove()
        }
        const when = (li) => Date.parse(li.querySelector("time")?.getAttribute("datetime")) || 0
        ul.append(...[...ul.children].sort((x, y) => when(y) - when(x)))
      })
      .catch(() => {})
    tagFolderLinks(list)
    document.body.classList.add("has-rail")
  }

  // ✦ off on desktop: everything in the right column under the map — latest
  // edits, recent notes, backlinks — moves to the foot of the text, so the
  // map stays and the column stops competing with the page. On again moves
  // it back in the same order. The SPA morph drops the foot box with the old
  // page and refills the column, so this runs again on every nav.
  // ponytail: checked on toggle and nav only, resizing across 1200px keeps the old place
  function placeShelf() {
    const rail = document.querySelector(".sidebar.right")
    const center = document.querySelector(".center")
    if (!rail || !center) return
    let foot = document.getElementById("vb-shelf-foot")
    // home hides its column outright (custom.scss); moving the shelf out
    // from under that rule would put recent notes under the rotunda
    const home = document.body.dataset.slug === "index"
    if (document.body.classList.contains("brain-off") && wide() && !home) {
      if (!foot) {
        foot = document.createElement("div")
        foot.id = "vb-shelf-foot"
        center.append(foot)
      }
      foot.append(...[...rail.children].filter((el) => el.id !== "vb-side"))
    } else if (foot) {
      rail.append(...foot.children)
      foot.remove()
    }
  }

  // a folder is a link ending in "/"; it takes its top section's color,
  // the same --fc the explorer's inline script sets on its folders
  function tagFolderLinks(root) {
    for (const a of root.querySelectorAll('h3 > a[href$="/"]')) {
      const top = decodeURIComponent(new URL(a.href).pathname.split("/")[1] || "")
      a.classList.add("vb-folder")
      if (top) a.style.setProperty("--fc", folderColor(top))
    }
  }

  // the breadcrumbs ride the top bar beside the site title instead of taking
  // a line above the page title. Moved, not copied: the SPA morph puts them
  // back in the header on every nav and this moves them again. Phone keeps
  // the stock stacked header, which has no bar.
  // ponytail: checked on nav only, so resizing across 800px keeps the old place
  function initCrumbBar() {
    const bar = document.querySelector(".sidebar.left")
    const crumbs = document.querySelector(".page-header .breadcrumb-container")
    if (!bar || !crumbs || !matchMedia("(min-width: 801px)").matches) return
    bar.querySelector(":scope > .breadcrumb-container")?.remove()
    const title = bar.querySelector(":scope > .page-title")
    if (title) title.after(crumbs)
    else bar.prepend(crumbs)
    // Loci is the trail's first step: its "Home" goes, its ❯ stays, so the
    // title and the crumbs read as one path — Loci ❯ Work ❯ …
    if (title) crumbs.querySelector(".breadcrumb-element > a")?.remove()
  }

  // the plaque over a note's title (content-meta fork) names its room; the
  // room's colour goes on body as --room, for the plaque and the inscriptions
  function initRoomPlaque() {
    const room = document.querySelector(".page-header .room-plaque")?.dataset.room
    if (room) document.body.style.setProperty("--room", folderColor(room))
    else document.body.style.removeProperty("--room")
    initRoomView()
  }

  // the picture a page opens on, handed to the header's styles: a room's own page
  // gets its gateway, a note without a cover the picture its card shows
  function initRoomView() {
    const slug = document.body.dataset.slug || ""
    const room = slug.split("/")[0]
    const topics = document.querySelector(".page-header .room-plaque")?.dataset.topics?.split(" ")
    const view =
      slug === `${room}/index` && Object.hasOwn(CARVED, room)
        ? `static/rooms/${room}-gate.webp`
        : sessionStorage.getItem("vb-view:" + slug) || roomPicture(room, slug, new Set(), topics)
    const css = document.body.style
    css.setProperty("--view", view ? `url("/${view}")` : "none")
    css.setProperty("--view-by", JSON.stringify(ROOM_CREDIT))
  }
  // popover.inline.ts colours a preview's plaque with its own room, not the page's
  window.vbRoomColor = folderColor

  // ✦ in the top bar, mirroring the explorer's ☰ on the left: on desktop it
  // keeps the side brain and moves the shelf under it to the page foot
  // (placeShelf). Choice persists across pages and visits; default on.
  function initBrainToggle() {
    const off = localStorage.getItem("vb-brain-off") === "1"
    document.body.classList.toggle("brain-off", off)
    let btn = document.getElementById("vb-brain-btn")
    if (!btn) {
      btn = document.createElement("button")
      btn.id = "vb-brain-btn"
      btn.type = "button"
      btn.textContent = "✦"
      btn.setAttribute("aria-label", "Toggle the vault map")
      btn.addEventListener("click", () => {
        // phone or tablet note page: ✦ pulls out the right drawer, the same as
        // the edge swipe — mini map first, ⤢ there for the whole vault
        if (!wide() && document.getElementById("vb-side")) {
          // one drawer at a time, as with the swipes; the explorer is a drawer
          // only on a phone, on tablet it is the panel beside the text
          const explorer = document.querySelector(".explorer:not(.collapsed)")
          if (matchMedia("(max-width: 800px)").matches)
            explorer?.querySelector(".mobile-explorer")?.click()
          setSideDrawer(!document.body.classList.contains("side-open"))
          return
        }
        // home (no right column): ✦ opens the whole vault over the
        // page, and ✕ or Esc puts you back on the note you were reading
        if (!wide()) {
          const wrap = document.getElementById("vault-brain")
          if (wrap) toggleExpand(wrap, btn)
          return
        }
        const nowOff = document.body.classList.toggle("brain-off")
        localStorage.setItem("vb-brain-off", nowOff ? "1" : "")
        btn.classList.toggle("on", !nowOff)
        placeShelf()
      })
      const bar = document.querySelector(".sidebar.left")
      ;(bar || document.body).append(btn)
    }
    btn.classList.toggle("on", !off)
  }

  // explorer toggle: ☰ in the top bar hides the fixed explorer panel (CSS
  // body.nav-off in custom.scss). On tablet the text reflows into its
  // space; on desktop the text never moves — the panel's space is already
  // reserved or it overlays, so this toggle only shows/hides it there.
  // Choice persists across pages and visits.
  function initNavToggle() {
    // home is a hall, not a document: explorer always starts closed there.
    // Leaving home to a note re-runs this (nav event) and the stored
    // preference (default: open) takes over.
    const off =
      document.body.dataset.slug === "index" || localStorage.getItem("vb-nav-off") === "1"
    document.body.classList.toggle("nav-off", off)
    let btn = document.getElementById("vb-nav-btn")
    if (!btn) {
      btn = document.createElement("button")
      btn.id = "vb-nav-btn"
      btn.type = "button"
      btn.textContent = "☰"
      btn.setAttribute("aria-label", "Toggle explorer")
      btn.addEventListener("click", () => {
        const nowOff = document.body.classList.toggle("nav-off")
        localStorage.setItem("vb-nav-off", nowOff ? "1" : "")
        btn.classList.toggle("on", !nowOff)
      })
      // first slot of the top bar; body fallback keeps the toggle alive on
      // pages without a left sidebar
      const bar = document.querySelector(".sidebar.left")
      ;(bar || document.body).prepend(btn)
    }
    btn.classList.toggle("on", !off)
  }

  // phone top bar, LessWrong's header pattern — hides on scroll down,
  // reappears on scroll up. Pulled out pure so topbar.test.ts can break it on
  // its own, no DOM involved; the glue below just feeds it scrollY and reads
  // the result back onto body.topbar-hidden (custom.scss's transform).
  function topbarScrollDecision(prevY, y, hidden, barH) {
    if (y < barH) return false // top of the page: the bar always shows here
    const dy = y - prevY
    if (dy > 8) return true // scrolling down past the threshold
    if (dy < -8) return false // scrolling up past the threshold
    return hidden // inside the dead zone: keep whatever it already was
  }

  // where the next scroll delta is measured from. It moves only once a
  // delta clears the threshold, so a slow drag (a few px per frame) still
  // adds up to a direction instead of resetting every frame in the dead zone
  function topbarScrollAnchor(prevY, y, barH) {
    return y < barH || Math.abs(y - prevY) > 8 ? y : prevY
  }

  let tbPrevY = 0
  let tbHidden = false

  function initTopbarScroll() {
    // every nav resets the state (a swapped page can land anywhere), but the
    // listener itself binds once — it reads live DOM each tick, so it never
    // goes stale across a page swap the way a cached element reference would
    tbPrevY = window.scrollY
    tbHidden = false
    document.body.classList.remove("topbar-hidden")
    if (window.__vbTopbarWired) return
    window.__vbTopbarWired = true
    let queued = false
    const apply = () => {
      queued = false
      const bar = document.querySelector(".sidebar.left")
      const y = window.scrollY
      // never hide while a drawer anchored to the bar's top is open under
      // it — the explorer, search, or the observatory overlay — and only on
      // the phone width custom.scss actually makes the bar sticky
      const blocked =
        !bar ||
        !matchMedia("(max-width: 800px)").matches ||
        document.body.classList.contains("vb-open") ||
        document.body.classList.contains("side-open") ||
        document.querySelector(".explorer:not(.collapsed)") ||
        document.querySelector(".search-container.active")
      tbHidden = blocked
        ? false
        : topbarScrollDecision(tbPrevY, y, tbHidden, bar.getBoundingClientRect().height)
      document.body.classList.toggle("topbar-hidden", tbHidden)
      tbPrevY = topbarScrollAnchor(tbPrevY, y, bar ? bar.getBoundingClientRect().height : 0)
    }
    window.addEventListener(
      "scroll",
      () => {
        if (queued) return
        queued = true
        requestAnimationFrame(apply)
      },
      { passive: true },
    )
  }

  // phone edge-swipe for the explorer drawer, native-app style —
  // swipe right starting near the left edge opens it, swipe left anywhere
  // closes it. Pulled out pure like topbarScrollDecision so swipe.test.ts can
  // cover the thresholds without a browser; the glue below only reads touch
  // points (passive, never preventDefault — vertical scroll is untouched)
  // and replays the ☰ click so state/aria/topbar-blocked stay consistent.
  const SWIPE_MIN_DIST = 60 // px, must clear this to count as a swipe at all
  const SWIPE_EDGE_ZONE = 120 // px from the left edge a swipe-to-open must start in

  function swipeDrawerDecision(startX, dx, dy, explorerOpen) {
    if (Math.abs(dx) < SWIPE_MIN_DIST) return null // too short
    if (Math.abs(dx) <= Math.abs(dy)) return null // mostly vertical: leave it to scroll
    if (explorerOpen) return dx < 0 ? "close" : null
    return dx > 0 && startX < SWIPE_EDGE_ZONE ? "open" : null
  }

  // the mirror on the right edge: swipe left from there pulls out the right
  // column (side brain, recent notes, backlinks) as a drawer; swipe right closes it
  function swipeSideDecision(startX, dx, dy, sideOpen, width) {
    if (Math.abs(dx) < SWIPE_MIN_DIST) return null
    if (Math.abs(dx) <= Math.abs(dy)) return null
    if (sideOpen) return dx > 0 ? "close" : null
    return dx < 0 && startX > width - SWIPE_EDGE_ZONE ? "open" : null
  }

  // the right drawer: body.side-open slides .sidebar.right in (custom.scss).
  // The brain is display:none while it is shut, so init() only finds a box to
  // mount into once the class is on, and the sim stops again when it closes
  function setSideDrawer(open) {
    if (document.body.classList.contains("vb-open")) return // observatory owns the brain
    document.body.classList.toggle("side-open", open)
    if (cleanup) cleanup()
    if (open) init()
  }

  let swStartX = 0
  let swStartY = 0
  let swTracking = false

  function initSwipeDrawer() {
    if (window.__vbSwipeWired) return
    window.__vbSwipeWired = true
    // never hijack horizontal scrolling that belongs to something else: code
    // blocks, tables, math, the search overlay, or the brain canvas (its own
    // pointer handlers already pan it, mini/side/observatory alike)
    const excluded = (target) =>
      document.body.classList.contains("vb-open") ||
      target.closest("#vault-brain, pre, .table-container, .katex-display, .search-container")
    document.addEventListener(
      "touchstart",
      (e) => {
        const t = e.touches[0]
        swTracking = !!t && !wide() && !excluded(e.target)
        if (swTracking) {
          swStartX = t.clientX
          swStartY = t.clientY
        }
      },
      { passive: true },
    )
    document.addEventListener(
      "touchend",
      (e) => {
        if (!swTracking) return
        swTracking = false
        const t = e.changedTouches[0]
        if (!t) return
        const dx = t.clientX - swStartX
        const dy = t.clientY - swStartY
        // the explorer is a swipeable drawer on a phone only; on tablet it is
        // the panel beside the text, and only the right drawer swipes
        const phone = matchMedia("(max-width: 800px)").matches
        const explorer = phone && document.querySelector(".explorer")
        const explorerOpen = !!explorer && !explorer.classList.contains("collapsed")
        const sideOpen = document.body.classList.contains("side-open")
        // one drawer at a time: an open one only listens for its own close
        if (!sideOpen && explorer && swipeDrawerDecision(swStartX, dx, dy, explorerOpen)) {
          explorer.querySelector(".mobile-explorer")?.click()
          return
        }
        // home has no right column (custom.scss hides it there)
        if (explorerOpen || !document.getElementById("vb-side")) return
        const side = swipeSideDecision(swStartX, dx, dy, sideOpen, innerWidth)
        if (side) setSideDrawer(side === "open")
      },
      { passive: true },
    )
    // a tap beside the open drawer closes it and goes no further, so it never
    // lands on a link in the page behind
    document.addEventListener(
      "click",
      (e) => {
        if (!document.body.classList.contains("side-open")) return
        if (e.target.closest(".sidebar.right")) return
        if (document.body.classList.contains("vb-open")) return
        e.preventDefault()
        e.stopPropagation()
        setSideDrawer(false)
      },
      true,
    )
  }

  if (!window.__vaultbrainWired) {
    window.__vaultbrainWired = true
    document.addEventListener("click", playVideo)
    // home's track depends on day/night, so a toggle mid-visit must re-pick it
    document.addEventListener("themechange", initAudio)
    document.addEventListener("nav", () => {
      if (cleanup) cleanup()
      document.body.classList.remove("vb-open") // overlay can't survive a page swap
      document.body.classList.remove("side-open") // nor can the right drawer
      markSeen() // Task 2: record this pageview before init() paints the brain from it
      paintSeenLinks()
      initNavToggle()
      initTopbarScroll()
      initSwipeDrawer()
      initSidebarResize()
      initBrainToggle()
      initSideBrain()
      initFolderRail()
      placeShelf()
      document.querySelectorAll(".recent-notes").forEach(tagFolderLinks)
      initCrumbBar()
      initRoomPlaque()
      init()
      initExpand()
      initFrieze()
      if (TUNE) tuneBrain()
      initShelf()
      initQuotes()
      initWhoami()
      initVaultIntro()
      initRooms()
      initRandomNote()
      initAudio()
      initFolderAssets().then(initCoverShelf)
      initGallery()
      sharpenStills()
      initWorkCards()
      initNearby()
    })
  }
  markSeen() // Task 2: initial load never fires "nav", so the first page needs its own call
  paintSeenLinks()
  initNavToggle()
  initTopbarScroll()
  initSwipeDrawer()
  initSidebarResize()
  initBrainToggle()
  initSideBrain()
  initFolderRail()
  placeShelf()
  document.querySelectorAll(".recent-notes").forEach(tagFolderLinks)
  initCrumbBar()
  initRoomPlaque()
  init()
  initExpand()
  initFrieze()
  if (TUNE) tuneBrain()
  initShelf()
  initQuotes()
  initWhoami()
  initVaultIntro()
  initRooms()
  initRandomNote()
  initAudio()
  initFolderAssets().then(initCoverShelf)
  initGallery()
  sharpenStills()
  initWorkCards()
  initNearby()
})()
