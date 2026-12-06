// Wikilinks Obsidian follows must work on the site too. Two guards:
// the resolver fork (local-plugins/crawl-links) on vault-shaped paths, and
// scripts/check-links.mjs, which deploy.sh runs over the built site.
import test, { describe } from "node:test"
import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { obsidianTarget } from "../../local-plugins/crawl-links/src/obsidianTarget"
import { FilePath, FullSlug, slugifyFilePath, transformLink } from "./path"
// @ts-expect-error plain .mjs script, no types
import { deadLinks, checkSite } from "../../scripts/check-links.mjs"

const vault = [
  "Shared/Thoughts/Catalyst.md",
  "Shared/Great People/Great People.md",
  "Shared/Great People/Elinor Ostrom.md",
  "Meaning/Life toolkit/Core.md",
  "Work/Notes/Research/Core.md",
  "Alignment/God.md",
  "Meaning/God.md",
  "Meaning/New me/God.md",
  "Meaning/World Change/Religion.md",
  "Friends/Meaning.md",
  "Meaning/Meaning.md",
  "Shared/pic.png",
].map((p) => slugifyFilePath(p as FilePath))
const slug = (p: string) => slugifyFilePath(p as FilePath) as FullSlug

/** The href crawl-links writes for [[name]] on the page at `from` (it always goes through the root). */
const href = (from: string, name: string) => {
  const src = slug(from)
  // The raw wikilink text, the way ObsidianFlavoredMarkdown hands it on.
  return transformLink(src, obsidianTarget(src, name, vault) ?? name, {
    strategy: "shortest",
    allSlugs: vault,
  })
}

describe("obsidianTarget", () => {
  test("a folder note is reached by its bare name (the Catalyst -> Great People bug)", () => {
    assert.strictEqual(
      href("Shared/Thoughts/Catalyst.md", "Great People"),
      "../../shared/great-people/",
    )
  })

  test("with an anchor, and from another folder", () => {
    assert.strictEqual(
      href("Meaning/World Change/Religion.md", "Great People#elinor"),
      "../../shared/great-people/#elinor",
    )
  })

  test("a shared name picks the note nearest the link", () => {
    assert.strictEqual(
      href("Meaning/Life toolkit/Core.md", "Core"),
      "../../meaning/life-toolkit/core",
    )
    assert.strictEqual(href("Meaning/World Change/Religion.md", "God"), "../../meaning/god")
    assert.strictEqual(href("Shared/Thoughts/Catalyst.md", "God"), "../../alignment/god")
  })

  test("a partial path still resolves", () => {
    assert.strictEqual(
      href("Shared/Thoughts/Catalyst.md", "Life toolkit/Core"),
      "../../meaning/life-toolkit/core",
    )
  })

  test("a unique note, a note beside a same-name folder, and a missing note go to upstream", () => {
    assert.strictEqual(
      obsidianTarget(slug("Shared/Thoughts/Catalyst.md"), "elinor-ostrom", vault),
      undefined,
    )
    assert.strictEqual(
      obsidianTarget(slug("Shared/Thoughts/Catalyst.md"), "meaning", vault),
      undefined,
    )
    assert.strictEqual(
      obsidianTarget(slug("Shared/Thoughts/Catalyst.md"), "nobody", vault),
      undefined,
    )
  })
})

describe("check-links", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "loci-links-"))
  const page = (rel: string, body: string) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true })
    fs.writeFileSync(path.join(root, rel), body)
  }
  page("index.html", "")
  page("shared/great-people/index.html", "")
  page("shared/pic.png", "")
  // Real crawl-links output shape: href first, then class, then data-slug.
  page(
    "shared/thoughts/catalyst.html",
    [
      '<a href="../../great-people" class="internal internal-link alias" data-slug="great-people">',
      '<a href="../great-people/" class="internal internal-link alias" data-slug="shared/great-people/index">',
      '<a href="../great-people/#elinor" class="internal">',
      '<a href="../pic.png" class="internal">',
      '<a href="../../" class="internal">',
      '<a href="https://example.com/x" class="external">',
      '<a href="../../nowhere" class="internal broken">',
    ].join("\n"),
  )

  test("names only the dead internal link", () => {
    assert.deepStrictEqual(checkSite(root), ["/shared/thoughts/catalyst -> ../../great-people"])
  })

  test("a YouTube mix embed is reported, a plain video is not", () => {
    const html = [
      '<iframe class="external-embed youtube" src="https://www.youtube.com/embed/wU0PYcCsL6o?list=RDwU0PYcCsL6o">',
      '<iframe class="external-embed youtube" src="https://www.youtube.com/embed/wU0PYcCsL6o">',
      '<iframe src="https://www.youtube.com/embed/videoseries?list=PLx">',
    ].join("\n")
    assert.deepStrictEqual(deadLinks(root, "a.html", html), [
      "https://www.youtube.com/embed/wU0PYcCsL6o?list=RDwU0PYcCsL6o",
    ])
  })

  test("an internal link is checked whatever its attribute order", () => {
    const html = '<a class="internal" data-slug="x" href="../x">'
    assert.deepStrictEqual(deadLinks(root, "shared/a.html", html), ["../x"])
  })
})
