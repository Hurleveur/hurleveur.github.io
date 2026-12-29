import { Root, Element, ElementContent, RootContent } from "hast"
import { QuartzTransformerPlugin } from "../types"

// A YouTube video on a page is a still with a play button (a.yt); vaultbrain.js puts the
// real player in its place on the first press, so nothing of YouTube's but the picture
// loads before, and without scripts it is a plain link to the video. Three things become
// one: an embed (`![](…)`), a video's bare address alone on its line, and the video a note
// is about (`url:` or `source:` in its frontmatter), which opens the page. A link inside a
// sentence or a list stays a link.

type Node = RootContent | ElementContent

const isEl = (n: Node | undefined, tag: string): n is Element =>
  n?.type === "element" && n.tagName === tag

export type Video = { id: string; start?: number; short: boolean }

/** The video an address names; a playlist or a channel names none. */
export function videoOf(raw: unknown): Video | undefined {
  if (typeof raw !== "string" || !URL.canParse(raw.trim())) return undefined
  const url = new URL(raw.trim())
  if (!/^https?:$/.test(url.protocol)) return undefined
  const host = url.hostname.replace(/^(www|m|music)\./, "")
  let id: string | null | undefined
  const [, kind, name] = url.pathname.split("/")
  if (host === "youtu.be") id = kind
  else if (host === "youtube.com" || host === "youtube-nocookie.com")
    id = /^(shorts|embed|live)$/.test(kind ?? "") ? name : url.searchParams.get("v")
  id = id?.replace(/\/$/, "")
  if (!id || !/^[\w-]{11}$/.test(id)) return undefined
  // t=90, t=90s, t=1h2m3s
  const t = url.searchParams.get("t") ?? url.searchParams.get("start") ?? ""
  const [, h, m, s] = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) ?? []
  const start = Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0)
  return { id, short: kind === "shorts", ...(start > 0 && { start }) }
}

function player(v: Video, opening = false): Element {
  return {
    type: "element",
    tagName: "a",
    properties: {
      className: ["yt", ...(v.short ? ["yt-short"] : []), ...(opening ? ["yt-top"] : [])],
      href: `https://www.youtube.com/watch?v=${v.id}` + (v.start ? `&t=${v.start}s` : ""),
      dataYt: v.id,
      dataStart: v.start,
      ariaLabel: "Play the video",
    },
    children: [
      {
        type: "element",
        tagName: "img",
        properties: {
          src: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
          alt: "",
          loading: "lazy",
          decoding: "async",
          referrerPolicy: "no-referrer",
        },
        children: [],
      },
    ],
  }
}

/** The video a line is, when it is nothing else. */
function alone(line: Node[], links: boolean): Video | undefined {
  const [n, more] = line.filter((k) => !(k.type === "text" && k.value.trim() === ""))
  if (!n || more || n.type !== "element") return undefined
  if (n.tagName === "img") return videoOf(n.properties.src)
  if (!links || n.tagName !== "a") return undefined
  const [text] = n.children
  // an address given a name ("source") is a reference, not the video itself
  if (n.children.length !== 1 || text?.type !== "text" || !/^(https?:\/\/|www\.)/.test(text.value))
    return undefined
  return videoOf(n.properties.href)
}

export function embed(tree: Root, about?: Video): void {
  const seen = new Set<string>()
  const walk = (parent: { children: Node[] }, inList: boolean) => {
    parent.children = parent.children.flatMap((n): Node[] => {
      if (n.type !== "element") return [n]
      if (n.tagName !== "p") {
        walk(n, inList || n.tagName === "li")
        return [n]
      }
      const out: Node[] = []
      let buf: ElementContent[] = []
      const flush = () => {
        while (isEl(buf.at(-1), "br")) buf.pop()
        if (buf.some((k) => k.type !== "text" || k.value.trim() !== ""))
          out.push({ ...n, children: buf })
        buf = []
      }
      let line: ElementContent[] = []
      const endLine = (br?: Element) => {
        const v = alone(line, !inList)
        if (v) {
          flush()
          out.push(player(v))
          seen.add(v.id)
        } else buf.push(...line, ...(br ? [br] : []))
        line = []
      }
      for (const k of n.children) isEl(k, "br") ? endLine(k) : line.push(k)
      endLine()
      if (!out.length) return [n]
      flush()
      return out
    })
  }
  walk(tree as { children: Node[] }, false)
  if (!about) return
  // a note that shows its video itself keeps it where it put it
  if (!seen.has(about.id)) tree.children.unshift(player(about, true))
  const first = tree.children.find((n) => n.type === "element")
  if (first?.type === "element" && first.properties.dataYt === about.id)
    tree.children[tree.children.indexOf(first)] = player(about, true)
}

export const YouTube: QuartzTransformerPlugin = () => ({
  name: "YouTube",
  htmlPlugins() {
    return [
      () => (tree: Root, file) => {
        const fm = file.data.frontmatter
        embed(tree, videoOf(fm?.url) ?? videoOf(fm?.source))
      },
    ]
  },
})
