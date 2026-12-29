import test, { describe } from "node:test"
import assert from "node:assert"
import { Element, ElementContent, Root } from "hast"
import { embed, videoOf } from "./youtube"
import { topicKeys } from "./cover"

const A = "aaaaaaaaaaa"
const B = "bbbbbbbbbbb"
const watch = (id: string) => `https://www.youtube.com/watch?v=${id}`
const el = (tagName: string, properties = {}, ...children: ElementContent[]): Element => ({
  type: "element",
  tagName,
  properties,
  children,
})
const txt = (value: string): ElementContent => ({ type: "text", value })
const p = (...c: ElementContent[]) => el("p", {}, ...c)
const br = () => el("br")
const link = (href: string, name = href) => el("a", { href }, txt(name))
const img = (src: string) => el("img", { src })

const shape = (kids: ElementContent[]): string =>
  kids
    .map((k) => {
      if (k.type !== "element") return k.type === "text" ? k.value.trim() : ""
      if (k.properties.dataYt)
        return `${String((k.properties.className as string[]).join("."))}[${k.properties.dataYt}]`
      return `${k.tagName}(${shape(k.children)})`
    })
    .filter(Boolean)
    .join(" ")
const run = (children: Element[], about?: string) => {
  const tree: Root = { type: "root", children }
  embed(tree, videoOf(about))
  return shape(tree.children as ElementContent[])
}

describe("videoOf", () => {
  test("every form a phone, a browser or a share button gives", () => {
    for (const u of [
      watch(A),
      `https://m.youtube.com/watch?v=${A}&pp=ugUEEgJlbg%3D%3D`,
      `https://www.youtube.com/watch?list=RD${A}&v=${A}`,
      `https://youtu.be/${A}?si=x`,
      `https://www.youtube.com/watch?v=${A}/`,
      `https://www.youtube.com/live/${A}`,
    ])
      assert.deepStrictEqual(videoOf(u), { id: A, short: false }, u)
    assert.deepStrictEqual(videoOf(`https://m.youtube.com/shorts/${A}#x`), { id: A, short: true })
    assert.strictEqual(videoOf(`${watch(A)}&t=1m30s`)?.start, 90)
    assert.strictEqual(videoOf(`https://youtu.be/${A}?t=45`)?.start, 45)
  })
  test("what is no video", () => {
    for (const u of [
      "https://m.youtube.com/@someone",
      "https://www.youtube.com/playlist?list=PLx",
      `https://notyoutube.com/watch?v=${A}`,
      `javascript:alert(1)//youtu.be/${A}`,
      "Matrix",
      "",
      undefined,
      [watch(A)],
    ])
      assert.strictEqual(videoOf(u), undefined, String(u))
  })
})

describe("embed", () => {
  test("an embed and a bare address on its own line become players, in place", () => {
    assert.strictEqual(run([p(img(watch(A)))]), `yt[${A}]`)
    assert.strictEqual(
      run([p(txt("before"), br(), link(watch(A)), br(), txt("after"))]),
      `p(before) yt[${A}] p(after)`,
    )
    assert.strictEqual(run([p(img(watch(A)), br(), img(watch(B)))]), `yt[${A}] yt[${B}]`)
    assert.strictEqual(run([p(link(`https://youtube.com/shorts/${A}`))]), `yt.yt-short[${A}]`)
  })
  test("a link in a sentence, a named one or one in a list stays a link", () => {
    assert.strictEqual(run([p(txt("see"), link(watch(A), "u"))]), "p(see a(u))")
    assert.strictEqual(run([p(link(watch(A), "source"))]), "p(a(source))")
    const url = watch(A)
    assert.strictEqual(run([el("ul", {}, el("li", {}, p(link(url))))]), `ul(li(p(a(${url}))))`)
    assert.strictEqual(run([p(img("a.jpg"))]), "p(img())")
  })
  test("the video a note is about opens it, unless the note shows it already", () => {
    assert.strictEqual(run([p(txt("x"))], watch(A)), `yt.yt-top[${A}] p(x)`)
    assert.strictEqual(run([p(txt("x")), p(img(watch(A)))], watch(A)), `p(x) yt[${A}]`)
    assert.strictEqual(run([p(img(watch(A))), p(txt("x"))], watch(A)), `yt.yt-top[${A}] p(x)`)
    assert.strictEqual(run([p(txt("x"))], "https://example.org/a"), "p(x)")
  })
})

test("a note's topics are read however they are written", () => {
  assert.deepStrictEqual(topicKeys(["PersonalDevelopment", "[[Topics/AI|AI]]", "", null]), [
    "personaldevelopment",
    "ai",
  ])
  assert.deepStrictEqual(topicKeys("Technology"), ["technology"])
  assert.deepStrictEqual(topicKeys(undefined), [])
})
