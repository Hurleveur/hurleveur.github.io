import test, { describe } from "node:test"
import assert from "node:assert"
import { FilePath } from "../../util/path"
import { assetIndexEntries, isAllowed, noindex } from "./assets"

const fp = (s: string) => s as FilePath

describe("unlisted pages", () => {
  const allowlist = ["knowledge-compendium.html"]
  const unlisted = ["borrowed-ai.html"]

  test("an unlisted page publishes", () => {
    assert.strictEqual(isAllowed(fp("borrowed-ai.html"), allowlist, new Set(), unlisted), true)
  })

  test("a page on neither list stays private", () => {
    assert.strictEqual(isAllowed(fp("secret.html"), allowlist, new Set(), unlisted), false)
  })

  test("an unlisted page is kept out of the asset index; a listed one is in it", () => {
    const slugs = assetIndexEntries(
      [fp("knowledge-compendium.html"), fp("borrowed-ai.html"), fp("Shared/Naur.pdf")],
      unlisted,
    ).map((e) => e.slug)
    assert.deepStrictEqual(slugs, ["knowledge-compendium", "shared/naur.pdf"])
  })

  test("noindex lands inside <head>, once", () => {
    const out = noindex("<!doctype html><html><head><title>x</title></head><body></body></html>")
    assert.match(out, /<head><meta name="robots" content="noindex"><title>/)
    assert.strictEqual(out.match(/noindex/g)!.length, 1)
  })

  test("noindex on a page with a <head ...> attribute still lands inside it", () => {
    assert.match(
      noindex('<html><head lang="en"><title>x</title></head>'),
      /<head lang="en"><meta name="robots"/,
    )
  })

  test("noindex on a page with no <head> tag goes first", () => {
    const out = noindex('<meta charset="utf-8">\n<title>x</title>')
    assert.ok(out.startsWith('<meta name="robots" content="noindex"><meta charset'))
  })
})
