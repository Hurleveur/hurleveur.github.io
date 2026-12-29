import test from "node:test"
import assert from "node:assert"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import YAML from "yaml"
import { glob } from "./glob"

// Syncthing keeps the losing side of a conflict beside the note, `publish: true` and all
test("the site's ignore list drops Syncthing's conflict copies, notes and pictures", async () => {
  const config = YAML.parse(readFileSync("quartz.config.yaml", "utf8")) as {
    configuration: { ignorePatterns: string[] }
  }
  const dir = mkdtempSync(path.join(tmpdir(), "glob-"))
  try {
    mkdirSync(path.join(dir, "Meaning/World Change"), { recursive: true })
    for (const f of [
      "Meaning/World Change/Change the world.md",
      "Meaning/World Change/Change the world.sync-conflict-20261228-102657-MJ2WAV5.md",
      "bee.webp",
      "bee.sync-conflict-20261228-102657-MJ2WAV5.webp",
    ])
      writeFileSync(path.join(dir, f), "")
    const found = await glob("**/*.*", dir, config.configuration.ignorePatterns)
    assert.deepStrictEqual(found.sort(), ["Meaning/World Change/Change the world.md", "bee.webp"])
  } finally {
    rmSync(dir, { recursive: true })
  }
})
