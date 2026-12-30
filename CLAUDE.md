When we implement a feature, make sure the local server is running so the global "show the work" rule opens it at `http://localhost:8050/<page>`; don't test it with playwright yourself, I'll handle manual verifications.

- The dev server always runs on port 8050: `npm run serve` (or `npm run tune` for `/?tune`), never Quartz's default 8080.

## content/ is a snapshot, not the source

The vault is `~/Documents/private`. `content/` is an rsync copy that refreshes **only** when `deploy.sh` runs its step-1 rsync.

- A note edited in the vault — new frontmatter, a rename, a move — is invisible here until a resync. Check the vault before concluding a feature is broken; that mistake has already cost a debugging session.
- Editing `content/` directly is pointless, the next resync overwrites it.
- `content/` is excluded in `.git/info/exclude`, not `.gitignore` — Quartz's input glob honors `.gitignore` and saw 0 input files (7413e91c).
- That file is per-clone and untracked: a fresh clone has no such rule and `git add -A` publishes the whole private vault to this public repo. Check `git check-ignore -v "content/Daily Journal"` before any broad `git add`; if it prints nothing, re-add `content/*` and `!content/index.md` there.
- Drift accumulates. A resync can move hundreds of files. Dry-run it (`rsync -avn --delete …`, same flags as deploy.sh) and read the deletion list before running it for real — renames and reorganisation show up as deletes.

## How the site actually publishes

`deploy.sh` is the only publish path: rsync vault → `content/`, build to `~/.cache/loci-build`, mirror into a throwaway `gh-pages` worktree, push. GitHub Pages serves the `gh-pages` branch (legacy build) — pushing `v5` publishes nothing.

- It runs daily from 13:00 as the `website` command job in Pronis's Background panel (this box's `~/.config/pronis/jobs.local.toml`: from 13:00, at most every 20h; per box, not in this repo). Until 2026-11-15 it was the `loci-deploy.timer` user unit, now retired to `~/.local/state/pronis/retired-units/`. Midday, not midnight, so the phone's edits have reached the vault through Obsidian Sync. Not a vault watcher; a clock — a vault edit waits until the next 13:00.
- `deploy.sh` starts with `git pull --ff-only origin v5`, then re-execs itself so a pulled change to the script takes effect in the same run. A failed pull warns and builds the local tree.
- `SITE` resolves to the clone the script lives in. It used to hardcode `~/Sites/loci`, a second checkout that went stale and silently deployed Jul-29 source for a week while `v5` kept advancing. One clone only — if a second ever appears, that bug is back.
- **A `git pull failed` warning in the deploy log means the site may be missing the other box's commits** — deploy.sh builds this clone's working tree. Check `v5..origin/v5`; `origin/v5..v5` alone only shows ahead.
- **"Deployed N minutes ago but the feature is missing" is not a Pages problem.** A green deploy only proves _something_ built. Check what it built from: `git log origin/gh-pages -1` for the deploy time, then confirm the feature's own artifact is live (`curl -sI https://hurleveur.github.io/static/categoryIndex.json`). Chasing the site before checking the source cost a session.
- A run right after boot (the timer's `Persistent=` catch-up then, the HAI OS runner's first pass now) can start before the desktop session is ready. Two things are missing then and both kill the push _after_ a full build: DNS (`Could not resolve host`) and the login keyring (`could not read Username for 'https://github.com'` — the helper is `!/usr/bin/gh auth git-credential` and `gh`'s token lives in the keyring). The job's command polls both for 15 min before `./deploy.sh`. A user unit can order against neither: `network-online.target` is a system target, and nothing signals "keyring unlocked".
- That poll only proves DNS worked _before_ the build; resolution can still fail at push time three minutes later. `deploy.sh` retries the push 5× / 30s so a finished build is never thrown away.
- A failed deploy raises a critical desktop notification — the job's command ends `./deploy.sh || { notify-send -u critical ...; exit 1; }` (the user manager already carries `DBUS_SESSION_BUS_ADDRESS` and `DISPLAY`), and the Background panel shows the run as FAILED. Before it existed, three keyring failures passed unnoticed for two weeks.
- A green push is not a live site: GitHub's own `pages-build-deployment` run can fail after it (syncing_files timeout, a 502 creating the deployment). `deploy.sh` step 4 waits for that run, reruns it once, and exits 1 if the rerun fails too, so the job's notification covers it. `-w` cannot name that generated workflow; filter `gh run list` by `workflowName`.
- Built CSS and scripts are content-hashed (`index-<hash>.css`, `static/scripts/script-N-<hash>.js`); `/index.css` 404s in production. Take the live name from `~/.cache/loci-build/index.html` before curling it.
- Reading deploy history: the `website` row in the Background panel, or `grep '"job": "website"' ~/.local/state/pronis/jobs/runs.jsonl`, is honest (before 2026-11-15: `journalctl --user -u loci-deploy.service`). `git log origin/gh-pages -1` is not — a plain `git fetch origin gh-pages` writes FETCH_HEAD and leaves the tracking ref stale, which once made a 3-day gap look like an 11-day outage. Use `git ls-remote origin gh-pages`.
- `deploy.sh` force-resets `gh-pages` to `origin/gh-pages` before building, so a local ref left behind by an aborted run can't make the push non-fast-forward.
- `npm ci` needs `--allow-git=root`: npm 12 blocks git deps by default and `@quartz-community/{types,utils}` are `github:` specs. `root` allows only the two direct ones. The blocked `esbuild`/`@parcel/watcher` install scripts are fine to leave blocked — both resolve prebuilt binaries through optional deps.
- Any note with invalid YAML frontmatter fails the whole Quartz build, `publish: false` or not — usually an unquoted `: ` in an AI-written `description:`. `scripts/drop-bad-frontmatter.mjs` removes such notes from `content/` before the build and `deploy.sh` raises a desktop notification naming them; the note stays off the site until its value is quoted in the vault.
- Syncthing's `*.sync-conflict-*` copies carry their note's `publish: true`; `ignorePatterns` in `quartz.config.yaml` keeps them off the site, and the vault jobs (`themes.py`, `covers.py`, `props.py`) skip them.
- The site dates a note by its file's modification time. `set_key` in `covers.py`, which all three vault jobs write through, keeps that date plus one second; a script that writes notes any other way floods Recent Notes and marks them edited today.
- After the build, `scripts/check-links.mjs` lists every internal link that leads to no page or file, and every YouTube embed of an auto-mix (`list=RD…`, never playable embedded), and the run raises a desktop notification naming them; it publishes anyway. Links to notes never written carry crawl-links' `broken` class (dimmed, not clickable) and are not reported.
- Every run rewrites ~275 files even with zero content change (build nondeterminism), so a fat `deploy` commit means nothing on its own.

## Plugin forks live in local-plugins/

`.quartz/plugins/` holds clones of the community plugins. It is **gitignored and regenerated** by `prebuild` (`npm run install-plugins`), so edits there get wiped. To change a community plugin: copy it to `local-plugins/<name>/`, point `source:` at that path in `quartz.config.yaml` with a `# patched:` comment saying why, and mark every changed hunk with a `LOCI PATCH` comment so the diff against upstream stays findable.

Nine forks so far: `content-index`, `canvas-page`, `obsidian-plugin-excalidraw`, `explorer`, `content-meta`, `darkmode`, `toc-rail`, `crawl-links`, `og-image`.

- `og-image` keeps each page's share picture in `quartz/.quartz-cache/og-image/`, named by a hash of the picture's element tree, its size and its fonts, so a build draws only the pictures of pages that changed; a full build deletes the cached pictures no page used. Delete the folder to force every picture to be drawn again. It also resolves a `cover:` embed (`[[cover.webp]]`) to the attachment's published URL for `og:image`; a cover that names no image (a note linking itself) gets the drawn picture.

- `dist/` must be committed — the loader's entry is `dist/index.js`, not `src/`.
- Delete the copied `.git` before `git add`, or the fork commits as an empty gitlink instead of its files.
- After patching a fork: `npm install --allow-git=root && npm run build` inside it, **then restart the dev server**. It bundles `dist` at startup and silently serves the stale build otherwise.
- `quartz.lock.json` keeps a now-unused entry per forked plugin. Leave it: its `commit` records the upstream fork point for a future re-sync.
- `node_modules/` inside a fork is gitignored and only needed to rebuild `dist`.
- The explorer's sort/filter/map rules come from `Explorer.tsx`'s `defaultOptions`, serialised into `data-data-fns` and rebuilt with `new Function()`; the same functions in `explorer.inline.ts` never run, and a serialised one can close over nothing.

## Two files are hand-formatted — never prettier them

`quartz/static/vaultbrain.js` and `quartz/styles/custom.scss` deliberately fail `prettier --check` (aligned comments, compact arrays — 292 and 52 diff lines respectively). Never `--write` them. To check just your own additions: `npx prettier <file> | diff <file> -` and confirm your block contributes nothing to the diff.

## The rotunda is fitted to a painted image

The home hero is `quartz/static/rotunda.png` (1376x768), drawn full-screen and cropped like `background-size: cover` by `.rotunda-stage`; everything over the image is placed in % of that stage, so image px map 1:1 at every size.

- The room names are carved into the image. `quartz/static/frieze/extract.py` diffs it against the same render without the carving and writes one glyph mask per room plus the `CARVED` box table in `vaultbrain.js`; a new image means re-running it, never hand-placing words. The "blank" render still carries older names under the new ones, so the diff only locates the letters and their depth comes from the carved image's own grooves; a pure diff leaves crack-shaped holes where old and new strokes cross.
- The mini-brain box (`#vault-brain` insets in `custom.scss`) is the one thing still set by eye: `npm run tune`, open `/?tune`, drag the box, paste the numbers back.
- The mini brain seats every note on an even grid inside `BRAIN_OUTLINE` in `vaultbrain.js` (`seatBrain`, rooms get slices sized to their note count), the painted brain traced by hand in image px; a new image means re-tracing it, and `rotunda.test.ts` checks the outline and the spread.
- **Start the dev server with `dangerouslyDisableSandbox: true`.** The Bash sandbox unshares the network namespace, so a server started inside it prints "listening at 8050" while nothing is bound on the host — the browser gets nothing. Confirm with `ss -ltn | grep :8050`, never with `curl` from inside the sandbox (always `000`).
- The panel mirrors itself to `tune.out` at the repo root (gitignored): `tunePanel` POSTs its text to `/__tune`, which the dev server writes to disk. Read that file instead of asking for a paste.
- A carved word may reach into the `#vault-brain` box: the frieze sits above the canvas (`z-index: 2`) and is `pointer-events: none` except on `.frieze-word`, so a word over the brain still clicks through to its room. Delete any part of that and those words silently open `/brain` instead — `quartz/static/rotunda.test.ts` is the only thing that notices.
- `#vb-desc` is one element in two places — the mini brain and the full-screen observatory — so any rem-only size cap on it overflows a phone screen; keep a `100vw` term in the cap.
- `.palace-hero` is painted in literal daylight hex, not theme variables. Any colour added there needs a matching `[saved-theme="dark"]` rule or it is invisible at night.
- Over the brain only `opacity` may be animated: each frieze word is drawn twice, `.rest` and `.lit`, and a hover fades between them. Easing the fill or the drop-shadow redrew the whole hall every frame. Judge a hover by frames on the Intel chip (`__EGL_VENDOR_LIBRARY_FILENAMES=…/50_mesa.json`, Chrome `--use-angle=gl-egl --ignore-gpu-blocklist`); script time stays at 4 ms however slow it is.
- A hovered star's ring and threads are up in 0.3 s and its growth takes 0.7 s (`easeHl`); the tour and a room let go take a second. The owner found 0.1 s too quick and a star growing 25% instead of 60% too easy to miss (a small one gains at least 3px, and is redrawn over its own threads), and wants the stars to find their places in about 0.85 s (`GLIDE` with `DAMP`, always changed together): 1.5 s felt 1.75x too slow, and `GLIDE` raised alone overshoots.
- Dark theme paints `rotunda-night.webp` (master `rotunda-night.png`): the same hall, pixel-aligned, with a dark brain. Every inset, mask and outline must fit both images, and a new image is checked for a (0,0) offset against the other before it lands.
- The band is painted from `rotunda.webp`; `rotunda.png` is the lossless master the insets are measured against and is never referenced by the page. After editing either master run `scripts/bays.py`, which writes both webp files: a plain re-encode loses the rooms between the columns.
- Each bay between the columns opens on its room: a stone-toned impression painted into the two webp halls, and the same view in full colour in `quartz/static/bays/<room>.webp`, with its light on the columns and its reflection in the pool, laid over it by `initFrieze()` (`.vb-bays`, under the brain) and faded in by opacity whenever the room is lit: its name, its bay, one of its stars, the idle tour. The bay is part of the room's link.
- The three openings behind the brain lead to pages (`DOORS` in `vaultbrain.js`): Pollinate Web, Chakras in the arch, the Compendium. Lighting the arch lights all seven rooms, one after another from root to crown (`lights()`). Their tops follow the painted brain, whose glow stays in front of them, and the arch's reflection leaves the visitor alone (`WALLS`, `VISITOR` in `scripts/bays.py`); the idle tour skips them.
- Four coffers of the dome hold a carved rosette, coloured when lit (`COFFERS`, `badge()` and `rosette()` in `scripts/bays.py`, `DOORS` for the link): PauseAI, Virusion, Clippy, and Seneca for the note On the shortness of time. A star whose page has a door or a rosette lights it too: `doorOf()` matches the star's slug to a `DOORS` `href`, and `hlEmit` carries it as `ev.door` beside the room.
- The light from the oculus leads to `Meaning/God` (`light` in `DOORS`, `light()` and `LIGHT` in `scripts/bays.py`): gold falling through the brain to the water when lit, nothing painted at rest. Its outline stops above the brain's crown, or it takes the stars' clicks.
- The hall's openings are off at 640px and under, so the colonnade row keeps the Compendium and Virusion there only (`.in-hall` in `content/index.md`); wider, it shows PauseAI and Pollinate Web.
- `scripts/bays.py` holds the scenes' prompts and the bays' outlines, traced by hand on `rotunda.png`, and prints the `BAYS` table to paste in `vaultbrain.js`; `HAI_IMAGE_DOOR=… scripts/bays.py ROOM` draws a room's scene again. The raw scenes are in `scripts/bays/` (shared's was cropped by hand to lose pale side bands).

## Desktop page layout

The text column's position depends on viewport width only, never on ☰ or ✦ (✦ only moves the shelf under the side brain, never the column) — the explorer opens into the left margin or overlays the text with a shadow (block after `$explorerFitsAt` in `custom.scss`).

- `.center` needs `min-width: 0` beside its `max-width: $readWidth`: `base.scss` gives it `min-width: 100%`, which beats max-width and silently spreads the text under the side brain.
- `.page-header` lives inside `.center`; give it no centring of its own or it is offset twice.
- Past `$explorerFitsAt` the text starts 2rem right of the explorer edge and grows to `$readWidthMax` (840px), extra width split evenly.
- The right column is `$rightCol` (`clamp(320px, 24vw, 480px)`); `$explorerFitsAt` is solved by hand for that clamp, so change one and re-solve the other.
- The home hero title is placed in the rotunda stage's own cover-crop coordinates and shares `--band-zoom` (on `:root`) with `.rotunda-stage`; change the stage's sizing formula and the hero's must follow.
- The `toc-rail` fork sizes itself in JS to the free margin between the window edge (or the explorer panel, when it sits beside the text) and `.center`; it is moved onto `body` because the phone top bar's hide transform would carry a fixed child with it.

## The side brain (right column)

`vaultbrain.js` `initSideBrain()` injects the constellation into `.sidebar.right`
at runtime on every page but home; it replaces `quartz-community/graph`, which is
`enabled: false` in the config for that reason.

- Three modes share `init()`: `data-mini` (rotunda), neither (observatory
  overlay), `data-side` (right column). Anything gated on `!mini` must say what
  it means for `side` too — wheel-zoom and pan are off there, or the panel eats
  the page scroll.
- The panel shows a neighbourhood, not the vault: the current page, what it
  links to, what links back, and its matches by theme (`local`). A folder
  note, or a note with neither, falls back to its folder's shelf. The folder notes above the page join it, and
  that chain's folder edges draw at rest (`chain`; elsewhere folder edges light
  on hover only). Only `local` drops the section hub stars —
  their counts are the whole vault's and would lie inside a neighbourhood.
- A hover lights in two tiers: the section (`hlW`, set through `hlEmit`, which
  the frieze and tour share) and the star (`n.lw` glow, `n.cw` own threads, from
  `adj`). Outside `local` the room glows at half and the star tier whole, its
  threads and rings in `sky.label` ink; `local` uses the star tier alone.
- ⤢ from a page opens the whole vault, never the neighbourhood (`local` needs
  `side`); `vbFrom === "side"` keeps the page's ring and softly lit room there.
- `⤢` on the panel and `✦` in the top bar both reach the full vault through the
  same `toggleExpand()` the home rotunda uses; `wrap.dataset.vbFrom` is what
  sends the close back to the right mode.
- Below `$desktop` the panel's markup is still injected but hidden (the wrapper
  is what `toggleExpand` expands, so `#vb-side` is `display: contents`, never
  `none`). Below `$desktop` on a note page the right column is a drawer: `✦` and
  the right-edge swipe both pull it out through `setSideDrawer()`; on home `✦`
  opens the overlay. The explorer is a swipeable drawer on a phone (≤800px) only.
- `init()` bails on a wrapper with no box. That is what keeps the hidden phone
  panel from mounting a zero-size canvas; hide `#vault-brain` under 640px and the
  portrait home brain silently shows only "Enter the mind".
- `initFolderRail()` moves a folder or tag page's `.page-listing` into the right
  column under the map, desktop only. It moves the node rather than re-emitting
  it, so dates, tags and the category guests `initFolderAssets()` appends later
  travel with it. There it re-sorts the shelf by latest edit alone and drops
  folders whose note has no text (`contentIndex.json` content empty).
- `✦` off (`body.brain-off`, desktop) keeps the side brain and moves everything
  under it to `#vb-shelf-foot` at the end of `.center` (`placeShelf`, rerun every nav).
- The side brain is `position: sticky` inside the scrolling right column; it needs
  its opaque background or the shelf shows through as it scrolls under.
- `initCrumbBar()` moves the breadcrumbs from `.page-header` into the top bar
  above 800px and drops their "Home" link, so "Loci ❯ Work" reads as one path;
  the header's zeroed forecourt in `custom.scss` assumes they left.
- Hover previews are one document-level listener in `popover.inline.ts`: a new
  kind of link previews by joining `POPOVER_LINKS`; a canvas star calls `window.quartzPopover`.
- Frieze words never preview (kept out of `POPOVER_LINKS`); a brain star (any mode) opens its
  preview only after `PREVIEW_DELAY` in `vaultbrain.js`, an explorer link after
  `EXPLORER_DELAY` in `popover.inline.ts` (780ms and 500ms, plus the CSS's 0.2s).
- The panel is DOM the build never emits, so nothing typechecks it —
  `quartz/static/sidebrain.test.ts` guards the seams that fail silently,
  including the `:not(.vb-expanded)` the overlay needs to outrank two ids.

## What a Lighthouse pass settled

The home page scores from these; `quartz/static/lighthouse.test.ts` guards each one.

- The brain's `draw` loop stops once `heat < REST_HEAT` with no fade left, a lit star included (a touch leaves one lit for good), so anything that changes the picture without going through `draw` must call `wake()` (`size`, `onHl`, `onTheme`, `letGo`, `WAKE_EVENTS` on the wrapper do). The sim stops at `REST_HEAT` too: a later wake only redraws. Star gradients come from `ink()`, one per colour, drawn once on a small sheet and copied to each star by `disc()`; filling them per star kept a hover on the home brain at 18 frames a second on a laptop's Intel chip (55 with the copies and the frieze fix below). `draw` paints at most 60 times a second (`due`) and the canvas holds at most 2 pixels a point, both the owner's choice. Under software canvas the old endless loop kept a Lighthouse run from ever going quiet, so it hit the 45 s limit and reported 130 s TBT.
- SoundCloud loads only on the first press of ♪ or the "hey you" egg (`loadWidget`), or when `vb-audio-on` says the visitor already chose music this session. It is 1.3 MB of script plus a tracker and cookies, so nothing may create the iframe at page load.
- `vaultbrain.js` reads the index through the page's `fetchData`, never a `fetch` of its own. `loadIndex` copies it first: merging assets into the shared object would reach the explorer and search.
- `fontOrigin: local` is what keeps `Head.tsx` from linking a second Google Fonts sheet: the `fonts` plugin links the faces the site really uses (Cormorant Garamond for headings via its `header:` option, Source Sans Pro for body) in one request, and its CSS wins, whatever `typography:` says. It only loads `title`/`header`/`body`/`code` families, so an `h1:` option alone loads nothing.
- The avatar is `quartz/static/bh-profile.webp`, built from the vault's `bh-profile.jpg`: `magick <jpg> -gravity center -crop 1536x1536+0+0 +repage -resize 288x288 -strip -quality 82 <webp>`.
- Day text holds 4.5:1 on both the page and a link's tint, which is why `--secondary` is bronze. A visited link turns `--gray`, loses its bold and tint and gains a dotted underline, never a paler gold, since gold has no contrast to spare; the night theme has not been audited.
- `paintSeenLinks` runs on nav, before anything fetched lands: code that injects `a.internal` later calls `paintSeenLinks(<its root>)` itself (`initVaultIntro`, `initWhoami`, `initFolderAssets` do). Rooms are never stored as seen, since `./work` links one without a slash.
- Judge scores by the median of three clean headless runs; a page's real score is in `lighthouse` output with no `runWarnings`.

## A note page: plaque, inscriptions, doors

Three additions frame a note: a room plaque over the title, `#quote` lines set as inscriptions, and "Walk on" cards at the foot. All three read one custom property, `--room`, the room's colour from `folderColor()` in `vaultbrain.js`.

- The plaque is rendered by the `content-meta` fork (`.room-plaque`, `data-room`, a link to `/<room>/`) after the title; `.page-header > .popover-hint` is a flex column in `custom.scss` that orders it above the h1. It skips folder pages, tag pages and top-level notes.
- `initRoomPlaque()` puts `--room` on `body`. A hover preview carries the previewed note's plaque, so `popover.inline.ts` sets `--room` on `.popover-inner` itself through `window.vbRoomColor`; `sidebrain.test.ts` guards both ends of that global.
- `#quote`/`#quotes` lines are wrapped in `span.inscribed` and lose the tag (content-meta drops it from the tag line too; `/tags/quote` still lists them) by the first-party `InscribeQuotes` transformer (`quartz/plugins/transformers/inscribeQuotes.ts`, registered in `config-loader.ts` after `HideLlmMarks`). Hard line breaks put a whole paragraph in one `<p>`, so it cuts the line out between `<br>`s.
- `initNearby()` appends up to three cards after the article, picked by the pure `nearby()` (links, then backlinks, then shelf-mates, random within each tier, visited ones last; never itself, home or a tag page; a room's folder note reached as a backlink reads "the room" and links to `/<room>/`). A room carved in the frieze gets its two neighbours on the frieze instead ("next room", the hall a ring, order hardcoded in `nearby()` beside `CARVED`); a deeper folder note keeps the note rule. Cards are plain links, not `a.internal`, so they never preview. Home has its own row ("Wander", `.whoami-picks`) under the whoami card: three random notes built by the same `doorCards()`, redrawn by the 🎲 on that heading (`initRandomNote`).
- Every Walk on card but the frieze rooms' says why it is there (`doorReason()`), after the thread the brain draws: dashed for a shared idea, solid for a link in either direction, none for the same shelf. The row is a five-row subgrid (room, title, picture, text, reason), so a new line on the card needs a row of its own; the title keeps to one line and the picture fades into the card at its top and bottom; a card without a cover shows a picture of its note's first topic, or of its room when no topic has any (`VIEWS` and `roomPicture()` in `vaultbrain.js`, files in `quartz/static/rooms/`, never the same twice in a row of cards), drawn by `scripts/rooms.py` from the scenes written there; a named one (`work-2`) is drawn again. A new topic needs its scenes there and its line in `VIEWS`, with the pictures drawn first.
- A visited card is never faded, which cost its text contrast: it gets a double-line top, a stone-toned picture that regains its colour on hover, and the word "visited".
- The date is not on the line under the title: content-meta renders it hidden (`p.note-date`) and `initSideBrain` copies it under the caption's "you are in", which the phone drawer shows too. Reading time is off in the config, and a line with nothing left on it is not rendered.
- Headings use `--headerFont`, redefined in the day `body` block with a serif fallback: the generated stack ends in `system-ui`, so a blocked Google Fonts sheet turned every heading sans. Any new `body {` block must come after that one, or `lighthouse.test.ts` parses the wrong palette.
- The picture a page opens on is a `::before` on `.center > .page-header` (never `.popover-hint`, or previews carry it), masked to fade into the page; its sides stop at the window (`max(…, 50% - 50vw)`), or a phone scrolls sideways. A frieze room (`$rooms` in `custom.scss`) opens on its gateway, `rooms/<room>-gate.webp`, its name in carved capitals on the wall above the arch; a note without a cover on the picture its card shows, under its title; the rest on the rotunda's dome (`rotunda-night.webp` at night). `initRoomView()` hands the first two over as `--view` on `body`, and a clicked card leaves its picture in `sessionStorage`, so the page behind it opens on that one. A new room means adding it to `$rooms` and to `GATES` in `scripts/rooms.py`. A background-texture marble behind the text was tried and reverted (fbf4bcd14): faint enough for AA it was invisible, strong it read as a map.

## Frontmatter on a page

`note-properties` is the frontmatter parser here — its transformer is what sets
`file.data.frontmatter`, and no separate frontmatter plugin is configured. Disabling it
makes every note fail the publish gate (a full build emits 74 files instead of ~1460).
Turn off its view with `hidePropertiesView: true`, never the plugin.

- `description` and `aliases` render as their own elements in the `content-meta` fork
  (`.note-description`, `.note-aliases`), not as rows in the Properties table.
- The vault's agent marks — the `#llm-written[/confidence]` tag and the `generated-*`
  keys — are stripped from the public build by `quartz/plugins/transformers/hideLlmMarks.ts`,
  a first-party transformer registered in `config-loader.ts`'s `builtinTransformers`.
  A tag written inside a sentence keeps its words and loses its link, so the vault's own
  rule notes still read; everything else about the mark is gone, tag page included.

## Publishing gates

Markdown publishes on `publish: true` frontmatter. Everything else — pdf, html, canvas, excalidraw, images — needs a glob in `publish-exceptions.txt`, whose header explains the rest. Default is deny, in both paths. A glob in `publish-unlisted.txt` publishes the same way but only for whoever has the link: left out of `assetIndex.json` (explorer, map, folder pages, asset drawer) and noindexed; the file itself is public.

A published note's link to a private one prints "private" (`hidePrivateLinks.ts`), but a heading that is only that link, with the note embedded under it, leaves the page and its contents list whole: a folder note listing its notes shows only the published ones.

`quartz/static/pages/` sits outside both gates: anything committed there ships verbatim and is public the moment it is pushed — the repo itself is public. Nothing from the vault goes there without Alexandre saying so; a vault HTML page publishes through `publish-exceptions.txt`, never by copying it under `static/`.

`build.ts` sets `ctx.allFiles` to the full, unfiltered file list before the `ExplicitPublish` filter ever runs — it stays unfiltered for the whole build, gate or no gate. Every emitter and pageType gets a separately filtered `content`/`allFiles` argument passed into `emit()`, and that filtered argument is the only file list that respects `publish: true`. Read `ctx.allFiles` anywhere in an emitter and private vault files leak into the public build. Hit twice already (community plugins doing exactly this) — when patching a fork in `local-plugins/` or writing a new emitter, always use the passed-in `content`/`allFiles`, never `ctx.allFiles`.

## Categories → folder membership

A note's `categories:` frontmatter lists it inside any published folder of that name, wherever it physically lives — a book under `Alignment/` carrying `[[Library]]` appears in `/library` too, marked as a guest with its real origin. `quartz/plugins/emitters/categories.ts` emits `static/categoryIndex.json`; `vaultbrain.js` merges it into folder listing pages, the `explorer` fork into the sidebar trie. No category name is hardcoded: a category starts working the moment a published folder of that name exists.

Body wikilinks resolve as Obsidian does through the `crawl-links` fork (`obsidianTarget.ts`, tested in `quartz/util/links.test.ts`): `[[Great People]]` reaches the folder note `Shared/Great People/Great People.md`, and a name several notes share goes to the one sharing the most folders with the linking note. Upstream `shortest` emitted a dead `/great-people` for both.

Only the wikilink's **last segment** names the category. A folder note has to be linked by its full path (`[[Shared/Clippings/Clippings|Clippings]]`) because `markdownLinkResolution: shortest` can't resolve `[[Clippings]]` — `Folder/Folder.md` slugs to `folder/index`.

The full path only wins when no other note shares that name. Where one does, every link form loses to it and there is no wikilink that reaches the folder note — `[[Meaning]]`, `[[Meaning/Meaning]]` and `[[Meaning/index]]` all land on `Friends/Meaning.md`. Build such a link in code as `/<folder>/`, or link a different note.

## Pictures: covers and galleries

A note's `cover:` frontmatter (`"[[file.webp]]"`, a vault path or a URL) is its picture: `quartz/plugins/transformers/cover.ts` draws it as `figure.note-cover` at the top of the page and sets `file.data.cover`, which the `content-index` fork writes to `contentIndex.json`. From there `doorCards()` puts it on every card (Walk on, Wander), and `initCoverShelf()` shows a folder's notes with covers as an "On the shelf" grid under the folder note.

- The figure sits in the hast tree on purpose: the Assets emitter publishes an image only when a published page's tree points at it, so a cover in frontmatter alone would 404.
- A drawn cover is the room its page stands in: `custom.scss` pulls it up behind the title in place of the header's dome, pale there and faded into the page on every side. It is told from a photo or poster, which keep a plain frame, by a `cover-by:` that starts with "Drawn" (`CREDIT` in `covers.py`), so rewording that credit frames all of them again. The small lines over it take `--dark` ink to hold 4.5:1.
- `cover-by:` credits the picture (covers.py writes "Drawn by a local AI …"): a caption on hover through `figure.note-cover[data-by]::after` on the page, on the top edge of a drawn picture and at the foot of a photo, the image's `title` on the cards (no title on the cover, or the browser tooltip doubles the caption). It is never text in the tree, or Description would take it as the note's opening line.
- A book note's drawn cover has the book's real front standing before it (`bookFront.ts`, called by `cover.ts`; `.book-front` in `custom.scss`). A note is a book when it has the Library template's `isbn13:` key; a film or series with `imdbId:` gets its poster the same way, as a disc case (`.film-case`). The `link:` is where the front leads and its `front:` the picture's address, both found by the props job; a value typed by hand wins, and without a link the book is not clickable. Only a shop that sells the book or Wikipedia, the owner's choice. `book: "[[file.pdf]]"` makes the front open that file from the vault instead, which publishes it: give it a line in `publish-unlisted.txt` to keep it out of the explorer. Without a picture, CSS draws a cloth cover from `data-title`, never from text in the tree. The fronts load from the shop's or a catalogue's server in the visitor's browser: they are the publishers' pictures, so they are not copied into this public repo.
- Two or more images embedded one after another become one `div.gallery` (`gatherImages.ts`), shown as a mosaic; `initGallery()` opens it full size in a `<dialog>` (arrows, swipe, Escape). A word or a video ends a run.
- A YouTube video becomes a player (`quartz/plugins/transformers/youtube.ts`): an embed, a bare address alone on its line, or the note's `url:`/`source:`, which goes at the top of the page; a link in a sentence, a named one or a list item stays a link. It is a still from YouTube's image server until pressed, then `playVideo()` puts the youtube-nocookie player in its place and pauses the room's music. It is registered before `GatherImages`, or two videos in a row would become a gallery.
- `scripts/covers.py <shelf> …` draws missing covers on the Tiiny's Z-Image-Turbo through the HAI door and sets `cover:`. A shelf is a vault folder plus every note whose `categories:` names it, minus its folder note, any `*template*` note, a note with a cover of its own (a photo, a URL) and a coverless note that embeds a picture in its text. Prompts live in the vault, in the shelf's `Attachments/covers.json` (style + one scene per note), never in this public repo: they name private notes. A note with no scene gets one from the box's already-loaded chat model, after a title lookup on Open Library and Wikipedia; a shelf of his own writing sets `"research": false` in its `covers.json`, so nothing leaves the tailnet and the note itself is the work. `--plan` lists the work, `--redo NAME` draws one again, `--rescene NAME` writes a new scene first; a name no shelf holds stops the run.
- Two shelves share a folder name (`Travel/Poems`, `Women/Poems`), so their poems carry no `categories:`: a category names a folder by its last segment and would put each folder's poems on the other's shelf.
- The Pronis Background job `covers` (this box's `~/.config/pronis/jobs.local.toml`, which also holds `HAI_IMAGE_DOOR`) runs it for `Shared/TV`, `Library`, `Travel/Poems`, `Women/Poems` (private) and `Travel/Moments`, up to 30 a run; a new shelf is one more argument in its command. Each run writes its ledger entry in the vault before touching a note, and a lock file keeps a hand run from overlapping it.

## Properties: the props job

`scripts/props.py <folder> …` fills a vault note's empty frontmatter facts from the public record: a book (`isbn`/`pages` keys) from Open Library, a film or series (`director`/`imdbId`/`cast`) from Wikidata, a clipping (an http `url`) from its own page. The Pronis Background job `props` runs it daily for `Library`, `Shared/TV` and `Shared/Clippings` (sub-folders and category guests included); a new folder is one more argument.

- It writes only empty keys, re-read just before each write, and only the facts listed at the top of the script; the owner's keys (rating, last, via, created, tags, topics, a book's genre) are never in those lists. A note in the folder may gain a key its folder's template lists; a guest only has its own keys filled.
- A film or series with an `imdbId:` gets `link:` and `front:` from TMDB, its page and the poster that page names, found through Wikidata's TMDB ids; never IMDb, which is Amazon's.
- Every note with an `isbn13:` key, guests included, also gets `link:` and `front:` (`front()` in the script): Bookshop.org when it sells the note's edition or another one, else Wikipedia's page on the book, else on its author. The shop's pages turn scripts away; its picture server answers and has a front only for a book it lists, which is the test for "can be bought". It is a US and UK shop, so French books mostly lead to Wikipedia.
- Inventaire (editions of a book without an ISBN) asks for half an hour of quiet after a burst: `ask()` spaces the calls and leaves a site alone for the rest of the run once it says so, and the skipped notes wait for the next day's run.
- When several works share the name, the box's already-loaded chat model reads the note and picks one, or none for a note about a whole franchise (Star Trek); with no model it takes a work only when it is three times better known (Wikipedia languages, Open Library editions). An unsure note is skipped and named in the output.
- `--plan` lists the gaps and sends nothing out; `--dry` looks everything up and writes nothing. The run's ledger entry lists every value before any note changes.
- Wikidata keeps many names under the `mul` language, not `en`: a label read with `languages=en` alone comes back empty, which once hid The Matrix and Fight Club from every search.

## Themes: the themes job

`scripts/themes.py` labels each published, listed note with `themes:` (specific ideas) and, where empty, `topics:` (broad fields), so "Walk on" can lead to notes on the same idea. The design and the options rejected: `docs/superpowers/specs/2026-12-29-note-themes-design.md`.

- The model picks from the vault's `Themes.md`, and adds a theme only when a second question finds none in the list that means the same. Labels written without a list never meet: 21 notes gave 74 themes and no two alike.
- The owner edits that list, not the notes: a name moved into another line's `(also: …)` or under `## Dropped` is carried into every note on the next run. A line the script cannot read stops the run and names itself.
- A themed note is not read again; `--relabel NOTE` (or emptying its `themes:`) does it after a rewrite. `--dry` asks the model and writes nothing.
- Each run packs the notes it is about to change into the vault's `Agent Log/`, as the vault's ledger rule asks.
- Never put an example theme in the prompt: "letting go of control" as an example came back on 7 of 20 notes.
- The box answers one request at a time (2 to 3 s a note), so parallel requests gain nothing.
- The matching runs at build, in the `content-index` fork's `src/kin.ts`: a shared theme makes the match and the likeness of the two texts (TF-IDF) ranks it. Each note's matches land in `contentIndex.json` as `kin: [[slug, theme], …]`, the one list the cards and both brains read; `themes` itself is not published there. Graded blind, that beat themes, the Smart Connections plugin and likeness each on its own (numbers in the design doc). `nearby()` always keeps one door for a match, in another room when one has it, and its card reads "both on …".
- The brains draw a match as a dashed thread, a written link as a solid one (`ideaPairs()`); it neither pulls stars nor sizes them. The side panel shows the page's own matches, the whole sky only each note's closest one at rest: all 754 at once took frames from 50 to 125 ms in headless Chrome without a graphics card. In the whole sky a thread is laid from one pre-drawn dashed strip (`dashed()`): `setLineDash` on those lines held it at 7 frames a second. The rotunda shows them on a star's hover only.

## The Work room's showcase

`/work` opens on a portfolio block written as raw HTML at the top of `Work/Work.md` in the vault, the Library's pattern; its styles are `quartz/styles/work.scss`, pulled into `custom.scss` with `@use`.

- A new file under `quartz/static/` is copied only when the dev server starts: restart it, or the card shows a broken image.
- The section titles are Markdown `##` headings between the HTML blocks, so the toc rail lists them; a heading written inside an HTML block never reaches it.
- An HTML block in Markdown ends at the first blank line: keep the block free of blank lines, and leave one after its closing `</div>`, or the next paragraph renders with raw `[[wikilinks]]`.
- The card pictures are headless captures in `quartz/static/work/`, refreshed by `capture.sh` beside them; PRONIS's `pronis.webp` is the robot of the pronis repo's Blueprint, drawn by `pronis.py` beside it from that repo's code and public data (the fresh-install parts), never a capture of the live cockpit; the Claude Code setup (`.office-term`) and Guides are drawn in CSS.
- The guide covers (`.guide-niche` > `.guide-cover`) head `Work/Guides/Guides.md` as links and fill the Guides card here as spans: one component in em, the card shrinks it with one font-size. The links need `.guide-niche a.guide-cover.internal`, or a visited guide loses its cloth colour; colours go by `:nth-of-type`, since the page's caption is a sibling.
- A card's line with `data-desc-of="<slug>"` is replaced by that note's `description:` (`initWorkCards` in `vaultbrain.js`), so it is edited on the note. The note must carry one: without it the index falls back to the note's opening text.
- The cards' links and `data-desc-of` slugs are raw HTML, so an Obsidian rename or move leaves them pointing at the old path (Experience → Path did); grep Work.md for the old slug after one.
- The Path section is `![[Work/Path/Path#Timeline]]`: the timeline lives in that note, and work.scss hides the embed's heading and "Link to original". "How I work" is the guide covers (`.work-how`), the manual first; advice for others (Startup, Consultant 101) belongs in Guides, not there.
- After a folder move, restart the dev server: its incremental rebuild serves the new pages but leaves `contentIndex.json` without them, so card lines and the explorer look broken.
- Virusion (`quartz/static/virusion/`) is a 2017–18 browser game copied from the owner's USB key, without its PHP or its first music (other artists' songs): the songs it plays now (four in rotation, one per boss, named after the boss's colour) are composed on the Tiiny by `scripts/virusion_songs.py`. Every link to it needs `target="_blank"`: the SPA router would otherwise morph it into the current page and its scripts would never start.
- The picture links (`.wcard-shot`) are kept out of `POPOVER_LINKS`, or every card hover opens a preview on top of its own text.
- A visited page's links get `a.internal.vb-seen` (grey text, no background): any filled control in the showcase needs a selector that outranks it, or its hover goes light-on-light.
