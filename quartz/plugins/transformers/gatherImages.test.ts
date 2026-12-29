import test, { describe } from "node:test"
import assert from "node:assert"
import { Element, ElementContent, Root } from "hast"
import { gather } from "./gatherImages"
import { Cover, coverTarget, resolveCover } from "./cover"
import { FilePath } from "../../util/path"

const img = (n: number): Element => ({
  type: "element",
  tagName: "img",
  properties: { src: `${n}.jpg` },
  children: [],
})
const el = (tagName: string, ...children: ElementContent[]): Element => ({
  type: "element",
  tagName,
  properties: {},
  children,
})
const br = () => el("br")
const txt = (value: string): ElementContent => ({ type: "text", value })

// the tree as a compact string: p(...), gallery[1 2], text as-is, <br> as |
const shape = (kids: ElementContent[]): string =>
  kids
    .map((k) => {
      if (k.type === "text") return k.value.trim() ? k.value.trim() : ""
      if (k.type !== "element") return ""
      if (k.tagName === "img") return String(k.properties.src).replace(".jpg", "")
      if (k.tagName === "br") return "|"
      if (k.tagName === "div") return `gallery[${shape(k.children)}]`
      return `${k.tagName}(${shape(k.children)})`
    })
    .filter(Boolean)
    .join(" ")

const run = (...children: ElementContent[]) => {
  const tree: Root = { type: "root", children }
  gather(tree)
  return shape(tree.children as ElementContent[])
}

describe("GatherImages", () => {
  test("embeds on hard-broken lines of one paragraph become one gallery", () => {
    assert.equal(
      run(el("p", txt("Intro"), br(), img(1), br(), txt("\n"), img(2), br(), img(3))),
      "p(Intro) gallery[1 2 3]",
    )
  })

  test("embeds in paragraphs of their own, blank lines between, join one gallery", () => {
    assert.equal(run(el("p", img(1)), txt("\n"), el("p", img(2)), txt("\n")), "gallery[1 2]")
  })

  test("text after a run stays a paragraph, the gallery count is kept", () => {
    const tree: Root = {
      type: "root",
      children: [el("p", img(1), br(), img(2), br(), txt("First of all"))],
    }
    gather(tree)
    assert.equal(shape(tree.children as ElementContent[]), "gallery[1 2] p(First of all)")
    const g = tree.children[0] as Element
    assert.equal(g.properties.dataCount, 2)
    assert.equal(
      g.children.every((i) => (i as Element).properties.loading === "lazy"),
      true,
    )
  })

  test("a lone image stays in a paragraph, words or a video end a run", () => {
    assert.equal(run(el("p", txt("see"), br(), img(1))), "p(see) p(1)")
    assert.equal(run(el("p", img(1)), el("video"), el("p", img(2))), "p(1) video() p(2)")
    assert.equal(run(el("p", txt("no pictures"))), "p(no pictures)")
  })
})

describe("Cover", () => {
  test("reads the wikilink, its alias form, a path and a URL; empty is none", () => {
    assert.equal(coverTarget("[[cover-matrix.webp]]"), "cover-matrix.webp")
    assert.equal(coverTarget("![[a b.png|the hall]]"), "a b.png")
    assert.equal(coverTarget("Shared/TV/x.webp"), "Shared/TV/x.webp")
    assert.equal(coverTarget("https://e.x/p.jpg"), "https://e.x/p.jpg")
    assert.equal(coverTarget(""), undefined)
    assert.equal(coverTarget(null), undefined)
  })

  test("a file name resolves to the copy nearest the note", () => {
    const all = [
      "Travel/Attachments/c.webp",
      "Shared/TV/Attachments/c.webp",
      "Shared/TV/Matrix.md",
    ] as FilePath[]
    const note = "Shared/TV/Matrix.md" as FilePath
    assert.equal(resolveCover("c.webp", note, all), "Shared/TV/Attachments/c.webp")
    assert.equal(resolveCover("Travel/Attachments/c.webp", note, all), "Travel/Attachments/c.webp")
    assert.equal(resolveCover("missing.webp", note, all), undefined)
  })
})

describe("Cover figure", () => {
  const draw = (frontmatter: Record<string, unknown>) => {
    const tree: Root = { type: "root", children: [] }
    const file = {
      data: { frontmatter, slug: "shared/tv/matrix", relativePath: "Shared/TV/Matrix.md" },
    }
    const ctx = {
      allFiles: ["Shared/TV/Attachments/c.webp", "Shared/TV/My Book.pdf", "Shared/TV/Matrix.md"],
    }
    const plugin = (Cover().htmlPlugins!(ctx as never)[0] as () => (t: Root, f: never) => void)()
    plugin(tree, file as never)
    return {
      fig: tree.children[0] as Element | undefined,
      data: file.data as never as Record<string, string>,
    }
  }

  test("a credited cover carries it on the figure only, as no text", () => {
    const { fig, data } = draw({ cover: "[[c.webp]]", "cover-by": " Drawn by a local AI " })
    assert.equal(fig?.properties.dataBy, "Drawn by a local AI")
    const img = fig!.children[0] as Element
    assert.equal(img.properties.title, undefined)
    assert.equal(fig!.children.length, 1)
    assert.equal(data.cover, "shared/tv/attachments/c.webp")
    assert.equal(data.coverBy, "Drawn by a local AI")
  })

  test("no credit, no attribute; an unknown file draws nothing", () => {
    const { fig, data } = draw({ cover: "[[c.webp]]", "cover-by": "" })
    assert.equal(fig?.properties.dataBy, undefined)
    assert.equal(data.coverBy, undefined)
    assert.equal(draw({ cover: "[[gone.webp]]" }).fig, undefined)
  })

  test("a book's front stands on its drawn cover and links where the note says", () => {
    const drawn = { cover: "[[c.webp]]", "cover-by": "Drawn by a local AI" }
    const front = (fm: Record<string, unknown>) =>
      draw({ ...drawn, ...fm }).fig!.children[1] as Element | undefined
    assert.equal(front({}), undefined, "neither a book nor a film")
    const link = "https://bookshop.org/book/9780316556347"
    const known = front({ isbn13: null, title: "Circe", link, front: "https://a.b/c.jpg" })!
    assert.equal(known.properties.href, link)
    assert.equal(known.properties.title, "Circe, on Bookshop.org")
    assert.equal((known.children[0] as Element).properties.src, "https://a.b/c.jpg")
    const film = front({ imdbId: "tt1", link: "https://www.themoviedb.org/movie/550" })!
    assert.deepEqual(film.properties.className, ["book-front", "film-case"])
    assert.match(String(film.properties.title), /on TMDB$/)
    const wiki = front({ isbn13: null, link: "https://fr.wikipedia.org/wiki/X" })!
    assert.match(String(wiki.properties.title), /on Wikipedia$/)
    for (const bad of [null, "", "javascript:alert(1)", "https://", "[[a note]]"]) {
      const bare = front({ isbn13: null, title: "Q & A", author: ["X", "Y"], link: bad })!
      assert.equal(bare.tagName, "span", "no link, no dead click")
      assert.equal(bare.properties.href, undefined)
      assert.equal(bare.children.length, 0, "the cloth cover alone")
    }
    const own = front({ isbn13: null, book: "[[My Book.pdf]]" })!
    assert.equal(own.properties.href, "../../shared/tv/my-book.pdf")
    assert.equal(own.properties.title, "Read My Book")
    assert.equal(own.tagName, "a")
    assert.equal(front({ isbn13: null, "cover-by": "" }), undefined, "a photo is its own front")
  })
})
