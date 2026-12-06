#!/usr/bin/env node
// Lists every internal link in a built site that points at no page or file,
// and every YouTube embed that cannot play.
// A wikilink Quartz cannot resolve still renders as a normal-looking link
// (crawl-links falls back to "/<name>"), so a dead one is only visible by
// clicking it. deploy.sh runs this after the build and names what it finds.
//
//   node scripts/check-links.mjs <build dir>   prints "page -> href" per dead link
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ANCHOR = /<a\s[^>]*>/g
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

/** The URL path a built HTML file is served at: `a/b.html` is `/a/b`, `a/index.html` is `/a/`. */
function servedAt(rel) {
  const p = "/" + rel.split(path.sep).join("/")
  return p.endsWith("/index.html") ? p.slice(0, -"index.html".length) : p.replace(/\.html$/, "")
}

function exists(root, urlPath) {
  const p = path.join(root, decodeURIComponent(urlPath))
  const isFile = (f) => fs.statSync(f, { throwIfNoEntry: false })?.isFile() ?? false
  return isFile(p) || isFile(p + ".html") || isFile(path.join(p, "index.html"))
}

/** Dead internal links in one page's HTML, as hrefs. */
export function deadLinks(root, rel, html) {
  const base = new URL(servedAt(rel), "https://site.invalid")
  const dead = []
  for (const [tag] of html.matchAll(ANCHOR)) {
    const cls = attr(tag, "class")?.split(/\s+/) ?? []
    // "broken" is crawl-links' mark for a note never written: dimmed on purpose.
    if (!cls.includes("internal") || cls.includes("broken")) continue
    const href = attr(tag, "href")
    if (!href || href.startsWith("#")) continue
    const target = new URL(href.replaceAll("&amp;", "&"), base)
    if (target.origin !== base.origin) continue
    if (!exists(root, target.pathname)) dead.push(href)
  }
  // A YouTube auto-mix (list=RD…, what "share" copies from a radio) never embeds:
  // the player shows "This video is unavailable". Drop the list from the note's URL.
  for (const [tag] of html.matchAll(/<iframe\s[^>]*>/g)) {
    const src = attr(tag, "src") ?? ""
    if (/youtube\.com\/embed\/.*[?&]list=RD/.test(src)) dead.push(src)
  }
  return dead
}

export function checkSite(root) {
  const out = []
  for (const rel of fs.readdirSync(root, { recursive: true })) {
    if (!rel.endsWith(".html") || rel === "404.html") continue
    const html = fs.readFileSync(path.join(root, rel), "utf-8")
    for (const href of deadLinks(root, rel, html)) out.push(`${servedAt(rel)} -> ${href}`)
  }
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2]
  if (!root || !fs.existsSync(path.join(root, "index.html"))) {
    console.error("usage: check-links.mjs <build dir containing index.html>")
    process.exit(2)
  }
  const dead = checkSite(root)
  if (dead.length) console.log(dead.join("\n"))
}
