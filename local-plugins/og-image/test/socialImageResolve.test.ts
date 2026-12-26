import { describe, expect, it } from "vitest";
import { resolveSocialImage } from "../src/emitter";

const files = [
  "Travel/Moments/Art world.md",
  "Travel/Moments/Attachments/cover-art-world.webp",
  "Travel/Attachments/shared.png",
  "Work/Attachments/shared.png",
];

describe("socialImage from an Obsidian cover", () => {
  it("resolves an embed to the attachment's published path", () => {
    expect(
      resolveSocialImage("[[cover-art-world.webp]]", "Travel/Moments/Art world.md", files),
    ).toBe("travel/moments/attachments/cover-art-world.webp");
  });
  it("resolves a bare name, an aliased embed and a ! embed", () => {
    for (const v of [
      "cover-art-world.webp",
      "[[cover-art-world.webp|Art]]",
      "![[cover-art-world.webp]]",
    ]) {
      expect(resolveSocialImage(v, "Travel/Moments/Art world.md", files)).toBe(
        "travel/moments/attachments/cover-art-world.webp",
      );
    }
  });
  it("picks the same-named file nearest the page", () => {
    expect(resolveSocialImage("[[shared.png]]", "Work/Plan.md", files)).toBe(
      "work/attachments/shared.png",
    );
    expect(resolveSocialImage("[[shared.png]]", "Travel/Moments/Art world.md", files)).toBe(
      "travel/attachments/shared.png",
    );
  });
  it("leaves a name no file has unresolved", () => {
    expect(
      resolveSocialImage("[[missing.webp]]", "Travel/Moments/Art world.md", files),
    ).toBeUndefined();
    expect(resolveSocialImage("[[]]", undefined, files)).toBeUndefined();
  });
});

import { socialImageUrl } from "../src/emitter";

describe("og:image from a page's own picture", () => {
  const page = "Travel/Moments/Art world.md";
  it("points an image embed at the published attachment", () => {
    expect(socialImageUrl("[[cover-art-world.webp]]", page, files, "site.test")).toBe(
      "https://site.test/travel/moments/attachments/cover-art-world.webp",
    );
  });
  it("gives none for an embed of a note or a missing file, so the page gets its drawn picture", () => {
    expect(socialImageUrl("[[Art world]]", page, files, "site.test")).toBeUndefined();
    expect(socialImageUrl("[[Art world.md]]", page, files, "site.test")).toBeUndefined();
    expect(socialImageUrl("[[missing.webp]]", page, files, "site.test")).toBeUndefined();
    expect(socialImageUrl(undefined, page, files, "site.test")).toBeUndefined();
  });
  it("keeps upstream behaviour for an absolute URL and a static path", () => {
    expect(socialImageUrl("https://x.test/a.png", page, files, "site.test")).toBe(
      "https://x.test/a.png",
    );
    expect(socialImageUrl("banner.png", page, files, "site.test")).toBe(
      "https://site.test/static/banner.png",
    );
  });
});
