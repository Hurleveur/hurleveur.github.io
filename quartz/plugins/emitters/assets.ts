import { FilePath, joinSegments, slugifyFilePath } from "../../util/path"
import { QuartzEmitterPlugin, QuartzPageTypePluginInstance } from "../types"
import { ProcessedContent } from "../vfile"
import path from "path"
import fs from "fs"
import { minimatch } from "minimatch"
import { visit } from "unist-util-visit"
import { Root } from "hast"
import { glob } from "../../util/glob"
import { Argv, BuildCtx } from "../../util/ctx"
import { QuartzConfig } from "../../cfg"

// content/ mirrors the whole private vault; non-md files can't carry the
// publish:true frontmatter that gates everything else, so they publish only if
// allowlisted in publish-exceptions.txt (site root). Missing file = publish nothing.
const EXCEPTIONS_FILE = "publish-exceptions.txt"
// publish, but only for whoever has the link: kept out of assetIndex.json (the
// explorer, map, folder pages and asset drawer all list from it) and noindexed
const UNLISTED_FILE = "publish-unlisted.txt"

function loadAllowlist(file: string = EXCEPTIONS_FILE): string[] {
  try {
    return fs
      .readFileSync(file, "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith("#"))
  } catch {
    return []
  }
}

// an asset shown by a published note publishes with it — otherwise every
// embedded image would need its own allowlist line (and forgetting one breaks
// the note). Anything no published note points at stays private.
function referencedSlugs(content: ProcessedContent[]): Set<string> {
  const refs = new Set<string>()
  for (const [tree, file] of content) {
    const base = "https://base.internal/" + (file.data.slug ?? "")
    visit(tree as Root, "element", (node) => {
      const raw = node.properties?.src ?? node.properties?.href
      if (typeof raw !== "string") return
      try {
        // external urls resolve to some other host's path and simply never
        // match a local file, so they need no special casing
        refs.add(decodeURIComponent(new URL(raw, base).pathname).replace(/^\//, ""))
      } catch {
        // unparseable src/href — nothing to publish
      }
    })
  }
  return refs
}

const matches = (fp: string, patterns: string[]) => patterns.some((p) => minimatch(fp, p))

export function isAllowed(
  fp: FilePath,
  allowlist: string[],
  refs: Set<string>,
  unlisted: string[] = [],
): boolean {
  return matches(fp, allowlist) || matches(fp, unlisted) || refs.has(slugifyFilePath(fp))
}

const NOINDEX = `<meta name="robots" content="noindex">`
// a page with no <head> tag (it is optional) still gets one from the parser,
// which files a leading <meta> into it
export const noindex = (html: string): string =>
  /<head(\s[^>]*)?>/i.test(html)
    ? html.replace(/<head(\s[^>]*)?>/i, (head) => head + NOINDEX)
    : NOINDEX + html

// page-like assets (html/pdf) don't appear in the content index, so the
// Explorer can't list them; publish their listing separately for it. Images
// stay out — they'd flood the tree.
const ASSET_INDEX_EXTS = new Set([".html", ".pdf"])

export function assetIndexEntries(fps: FilePath[], unlisted: string[]) {
  return fps
    .filter((fp) => ASSET_INDEX_EXTS.has(path.extname(fp).toLowerCase()))
    .filter((fp) => !matches(fp, unlisted))
    .map((fp) => {
      // slugifyFilePath strips .html (clean URL, server resolves it) and keeps .pdf
      const slug = slugifyFilePath(fp) as string
      return { slug, title: path.basename(fp, path.extname(fp)), filePath: fp }
    })
}

async function emitAssetIndex(argv: Argv, fps: FilePath[], unlisted: string[]): Promise<FilePath> {
  const entries = assetIndexEntries(fps, unlisted)
  const dest = joinSegments(argv.output, "static", "assetIndex.json") as FilePath
  await fs.promises.mkdir(path.dirname(dest), { recursive: true })
  await fs.promises.writeFile(dest, JSON.stringify(entries))
  return dest
}

function getPageTypeExtensions(ctx: BuildCtx): Set<string> {
  const extensions = new Set<string>()
  const pageTypes = (ctx.cfg.plugins.pageTypes ?? []) as unknown as QuartzPageTypePluginInstance[]
  for (const pt of pageTypes) {
    if (pt.fileExtensions) {
      for (const ext of pt.fileExtensions) {
        extensions.add(ext)
      }
    }
  }
  return extensions
}

const filesToCopy = async (argv: Argv, cfg: QuartzConfig, excludeExtensions: Set<string>) => {
  const excludePatterns = ["**/*.md", ...cfg.configuration.ignorePatterns]
  for (const ext of excludeExtensions) {
    excludePatterns.push(`**/*${ext}`)
  }
  return await glob("**", argv.directory, excludePatterns)
}

// raw html assets have no site chrome — inject the assetnav drawer
// (quartz/static/assetnav.js) so they keep a door back into the site
const NAV_TAG = `<script defer src="/static/assetnav.js"></script>`

// html keeps its extension on disk: static hosts (GitHub Pages) serve
// extensionless files as application/octet-stream (browser downloads them),
// but resolve the clean URL /foo from foo.html themselves
const outputName = (fp: FilePath): string => {
  const name = slugifyFilePath(fp) as string
  return path.extname(fp).toLowerCase() === ".html" ? name + ".html" : name
}

const copyFile = async (argv: Argv, fp: FilePath, unlisted: string[]) => {
  const src = joinSegments(argv.directory, fp) as FilePath

  const dest = joinSegments(argv.output, outputName(fp)) as FilePath

  const dir = path.dirname(dest) as FilePath
  await fs.promises.mkdir(dir, { recursive: true })

  if (path.extname(fp).toLowerCase() === ".html") {
    let html = await fs.promises.readFile(src, "utf8")
    html = html.includes("</body>") ? html.replace("</body>", `${NAV_TAG}</body>`) : html + NAV_TAG
    if (matches(fp, unlisted)) html = noindex(html)
    await fs.promises.writeFile(dest, html)
  } else {
    await fs.promises.copyFile(src, dest)
  }
  return dest
}

export const Assets: QuartzEmitterPlugin = () => {
  return {
    name: "Assets",
    async *emit(ctx, content) {
      const excludeExtensions = getPageTypeExtensions(ctx)
      const allowlist = loadAllowlist()
      const unlisted = loadAllowlist(UNLISTED_FILE)
      const refs = referencedSlugs(content)
      const fps = (await filesToCopy(ctx.argv, ctx.cfg, excludeExtensions)).filter((fp) =>
        isAllowed(fp, allowlist, refs, unlisted),
      )
      for (const fp of fps) {
        yield copyFile(ctx.argv, fp, unlisted)
      }
      yield emitAssetIndex(ctx.argv, fps, unlisted)
    },
    async *partialEmit(ctx, content, _resources, changeEvents) {
      const excludeExtensions = getPageTypeExtensions(ctx)
      const allowlist = loadAllowlist()
      const unlisted = loadAllowlist(UNLISTED_FILE)
      const refs = referencedSlugs(content)
      let touched = false

      // an edited note can newly reference an asset that never changed itself,
      // so it has no change event of its own — copy whatever is missing
      if (changeEvents.some((e) => path.extname(e.path) === ".md")) {
        for (const fp of await filesToCopy(ctx.argv, ctx.cfg, excludeExtensions)) {
          if (!isAllowed(fp, allowlist, refs, unlisted)) continue
          if (fs.existsSync(joinSegments(ctx.argv.output, outputName(fp)))) continue
          touched = true
          yield copyFile(ctx.argv, fp, unlisted)
        }
      }

      for (const changeEvent of changeEvents) {
        const ext = path.extname(changeEvent.path)
        if (ext === ".md" || excludeExtensions.has(ext)) continue
        if (!isAllowed(changeEvent.path, allowlist, refs, unlisted)) continue
        touched = true

        if (changeEvent.type === "add" || changeEvent.type === "change") {
          yield copyFile(ctx.argv, changeEvent.path, unlisted)
        } else if (changeEvent.type === "delete") {
          const dest = joinSegments(ctx.argv.output, outputName(changeEvent.path)) as FilePath
          await fs.promises.unlink(dest)
        }
      }
      if (touched) {
        const fps = (await filesToCopy(ctx.argv, ctx.cfg, excludeExtensions)).filter((fp) =>
          isAllowed(fp, allowlist, refs, unlisted),
        )
        yield emitAssetIndex(ctx.argv, fps, unlisted)
      }
    },
  }
}
