// LOCI PATCH: the picture cache. A key that changes between two renders of the same page
// would redraw every picture on every build; one that ignores a field would publish a stale one.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { FullSlug, GlobalConfiguration } from "@quartz-community/types";
import {
  cacheKey,
  defaultImage,
  OG_CACHE,
  sweepCache,
  type SocialImageFileData,
  type UserOpts,
} from "../src/emitter";

const palette = {
  light: "#fff", lightgray: "#eee", gray: "#888", darkgray: "#444", dark: "#111",
  secondary: "#284b63", tertiary: "#84a59d", highlight: "rgba(143,159,169,0.15)",
  textHighlight: "#fff23688",
};
const cfg = {
  locale: "en-US",
  baseUrl: "example.test",
  theme: {
    typography: { header: "Schibsted Grotesk", body: "Source Sans Pro", code: "IBM Plex Mono" },
    colors: { lightMode: palette, darkMode: palette },
  },
} as unknown as GlobalConfiguration;
const userOpts: UserOpts = { colorScheme: "lightMode", width: 1200, height: 630, excludeRoot: false };

function render(title = "My Page", created = "2024-01-01", tags = ["tag-a"]) {
  return defaultImage({
    cfg, userOpts, title, description: "My Description", fonts: [],
    iconBase64: "data:image/png;base64,AAAA",
    fileData: {
      slug: "notes/example" as FullSlug,
      frontmatter: { title, tags },
      text: "Some rendered body text",
      dates: { created: new Date(created), modified: new Date(created) },
      defaultDateType: "created",
    } as SocialImageFileData,
  });
}

describe("og-image cache key", () => {
  it("is the same for two renders of the same page", () => {
    expect(cacheKey(render(), 1200, 630, "f")).toBe(cacheKey(render(), 1200, 630, "f"));
  });

  it("changes with the title, the date, the tags, the size and the fonts", () => {
    const base = cacheKey(render(), 1200, 630, "f");
    const others = [
      cacheKey(render("Other"), 1200, 630, "f"),
      cacheKey(render("My Page", "2025-06-01"), 1200, 630, "f"),
      cacheKey(render("My Page", "2024-01-01", ["tag-b"]), 1200, 630, "f"),
      cacheKey(render(), 1200, 600, "f"),
      cacheKey(render(), 1200, 630, "g"),
    ];
    expect(others).toHaveLength(5);
    for (const key of others) expect(key).not.toBe(base);
  });
});

describe("og-image cache sweep", () => {
  let cwd: string;
  let tmp: string;
  beforeEach(async () => {
    cwd = process.cwd();
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), "og-cache-"));
    process.chdir(tmp);
    await fs.mkdir(OG_CACHE, { recursive: true });
  });
  afterEach(async () => {
    process.chdir(cwd);
    await fs.rm(tmp, { recursive: true, force: true });
  });

  it("removes only its own pictures that no page used, and cut-off writes", async () => {
    const used = `${"a".repeat(64)}.webp`;
    const stale = `${"b".repeat(64)}.webp`;
    const cutOff = `${"c".repeat(64)}.webp.123.tmp`;
    const foreign = "notes.txt";
    for (const name of [used, stale, cutOff, foreign]) {
      await fs.writeFile(path.join(OG_CACHE, name), "x");
    }
    await sweepCache(new Set([used]));
    expect((await fs.readdir(OG_CACHE)).sort()).toEqual([used, foreign].sort());
  });
});
