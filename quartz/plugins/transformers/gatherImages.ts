import { Root, Element, ElementContent, RootContent } from "hast"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../types"

// Two or more images embedded one after another (an Instagram post's photos, a set of
// screenshots) are one set: they are gathered into div.gallery, which custom.scss lays out
// as a mosaic and vaultbrain.js (initGallery) opens full size. Hard line breaks put a run of
// `![[a.jpg]]` lines in one <p> between <br>s, and blank lines between embeds make one <p>
// each, so a run is found across both. Anything else (a word, a video, a link) ends it.

type Node = RootContent | ElementContent

const isEl = (n: Node | undefined, tag: string): n is Element =>
  n?.type === "element" && n.tagName === tag
const isBlank = (n: Node) => n.type === "text" && n.value.trim() === ""
const isGap = (n: Node) => isBlank(n) || isEl(n, "br")

const para = (children: ElementContent[]): Element => ({
  type: "element",
  tagName: "p",
  properties: {},
  children,
})

/** A paragraph as blocks: its runs of text and each image on its own. */
function split(p: Element): Element[] {
  const out: Element[] = []
  let buf: ElementContent[] = []
  const flush = () => {
    while (buf.length && isGap(buf[buf.length - 1]!)) buf.pop()
    if (buf.some((n) => !isGap(n))) out.push(para(buf))
    buf = []
  }
  for (const n of p.children) {
    if (isEl(n, "img")) {
      flush()
      out.push(n)
    } else if (!(buf.length === 0 && isGap(n))) {
      buf.push(n)
    }
  }
  flush()
  return out
}

export function gather(parent: { children: Node[] }): void {
  const blocks: Node[] = parent.children.flatMap((n) =>
    isEl(n, "p") && n.children.some((k) => isEl(k, "img")) ? split(n) : [n],
  )
  const out: Node[] = []
  let run: Element[] = []
  const close = () => {
    if (run.length > 1) {
      out.push({
        type: "element",
        tagName: "div",
        properties: { className: ["gallery"], dataCount: run.length },
        children: run.map((img) => ({
          ...img,
          properties: { ...img.properties, loading: "lazy" },
        })),
      })
    } else if (run.length === 1) {
      out.push(para(run))
    }
    run = []
  }
  for (const n of blocks) {
    if (isEl(n, "img")) run.push(n)
    else if (isBlank(n) && run.length) continue
    else {
      close()
      out.push(n)
    }
  }
  close()
  parent.children = out
}

export const GatherImages: QuartzTransformerPlugin = () => ({
  name: "GatherImages",
  htmlPlugins() {
    return [
      () => (tree: Root) => {
        gather(tree)
        visit(tree, "element", (node: Element) => {
          if (node.tagName === "blockquote" || node.tagName === "li") gather(node)
        })
      },
    ]
  },
})
