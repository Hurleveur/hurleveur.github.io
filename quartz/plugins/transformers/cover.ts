import { Root, Element } from "hast"
import { QuartzTransformerPlugin } from "../types"
import { FilePath, FullSlug, resolveRelative, slugifyFilePath } from "../../util/path"
import { bookFront } from "./bookFront"

// A note's `cover:` frontmatter (the vault's TV template carries the key; scripts/covers.py
// fills it) is its picture: drawn as a figure at the top of the page, and kept as
// file.data.cover so the content index can give it to the cards (doorCards in
// vaultbrain.js). The figure sits in the tree on purpose: the Assets emitter publishes an
// image only when a published page's tree points at it, so a cover publishes with its note
// and with nothing else.

/** The value as Obsidian reads it: "[[name.webp]]", "[[name.webp|alt]]", a path, or a URL. */
export function coverTarget(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined
  const v = raw
    .trim()
    .replace(/^!?\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]$/, "$1")
    .trim()
  return v || undefined
}

/** The vault file a target names: an exact path, else the same file name nearest the note. */
export function resolveCover(
  target: string,
  note: FilePath,
  allFiles: FilePath[],
): FilePath | undefined {
  if (allFiles.includes(target as FilePath)) return target as FilePath
  const named = allFiles.filter((f) => f === target || f.endsWith("/" + target))
  const shared = (f: string) => {
    const a = f.split("/")
    const b = note.split("/")
    let n = 0
    while (n < a.length - 1 && a[n] === b[n]) n++
    return n
  }
  return named.sort((x, y) => shared(y) - shared(x))[0]
}

/** A note's `topics:` as plain keys: "[[Personal Development]]" is personaldevelopment. */
export function topicKeys(raw: unknown): string[] {
  return (Array.isArray(raw) ? raw : [raw])
    .filter((t): t is string => typeof t === "string")
    .map((t) =>
      t
        .replace(/^.*[|/]/, "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, ""),
    )
    .filter(Boolean)
}

export const Cover: QuartzTransformerPlugin = () => ({
  name: "Cover",
  htmlPlugins(ctx) {
    return [
      () => (tree: Root, file) => {
        // a note without a cover shows a picture of its topic (roomPicture in vaultbrain.js)
        file.data.topics = topicKeys(file.data.frontmatter?.topics)
        const target = coverTarget(file.data.frontmatter?.cover)
        const here = file.data.slug as FullSlug | undefined
        if (!target || !here) return
        let src: string
        if (/^https?:\/\//.test(target)) {
          src = target
        } else {
          const fp = resolveCover(target, file.data.relativePath as FilePath, ctx.allFiles)
          if (!fp) return
          const slug = slugifyFilePath(fp)
          file.data.cover = slug
          src = resolveRelative(here, slug)
        }
        file.data.cover ??= src
        // `cover-by:` credits the picture (scripts/covers.py writes it for an AI-drawn one).
        // It shows as a hover caption from data-by through CSS, never as text in the tree,
        // which the Description plugin would read as the note's opening line.
        const by = file.data.frontmatter?.["cover-by"]
        const credit = typeof by === "string" && by.trim() ? by.trim() : undefined
        if (credit) file.data.coverBy = credit
        const figure: Element = {
          type: "element",
          tagName: "figure",
          properties: { className: ["note-cover"], dataBy: credit },
          // decorative: the title under it already says what the picture is of
          children: [
            {
              type: "element",
              tagName: "img",
              // no title: the browser tooltip would repeat the caption
              properties: { src, alt: "", decoding: "async" },
              children: [],
            },
          ],
        }
        // a photo of the book is already its front: only a drawn scene gets the real one
        const front = credit?.startsWith("Drawn") && bookFront(file.data.frontmatter, here)
        // `book:` names the text itself in the vault: the front then opens it, and the
        // Assets emitter publishes it because this link points at it
        const text = coverTarget(file.data.frontmatter?.book)
        const own = text && resolveCover(text, file.data.relativePath as FilePath, ctx.allFiles)
        if (front && own) {
          front.tagName = "a"
          front.properties.target = "_blank"
          front.properties.href = resolveRelative(here, slugifyFilePath(own))
          front.properties.title =
            front.properties.ariaLabel = `Read ${text.replace(/^.*\/|\.\w+$/g, "")}`
        }
        if (front) figure.children.push(front)
        tree.children.unshift(figure)
      },
    ]
  },
})

declare module "vfile" {
  interface DataMap {
    cover: string
    coverBy: string
    topics: string[]
  }
}
