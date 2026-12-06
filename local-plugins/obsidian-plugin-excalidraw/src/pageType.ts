import type {
  QuartzPageTypePlugin,
  PageMatcher,
  FullSlug,
  VirtualPage,
  ProcessedContent,
  BuildCtx,
} from "@quartz-community/types";
import { slugifyFilePath } from "@quartz-community/utils/path";
import type { QuartzPluginData } from "@quartz-community/types";
import { readFileSync } from "fs";
import { join } from "path";
import { loadPublishAllowlist } from "./publishAllowlist";
import { parseExcalidraw } from "./parser";
import ExcalidrawBody from "./components/ExcalidrawBody";
import { drawingLinks } from "./links";
import type { ExcalidrawPageOptions } from "./types";

const excalidrawMatcher: PageMatcher = ({ fileData }) => {
  return "excalidrawData" in fileData;
};

export const ExcalidrawPage: QuartzPageTypePlugin<ExcalidrawPageOptions> = (opts) => ({
  name: "ExcalidrawPage",
  priority: 25,
  fileExtensions: [".excalidraw.md", ".excalidraw"],
  match: excalidrawMatcher,

  generate({ ctx, content }) {
    const published = content.map((c) => c[1].data as QuartzPluginData);
    const allowlist = loadPublishAllowlist();
    const excalidrawFiles = ctx.allFiles.filter(
      (fp: string) =>
        (fp.endsWith(".excalidraw.md") || fp.endsWith(".excalidraw")) && allowlist.includes(fp),
    );

    const imageFiles = ctx.allFiles.filter((fp: string) =>
      /\.(png|jpe?g|gif|svg|webp|avif|bmp|ico)$/i.test(fp),
    );

    const virtualPages: VirtualPage[] = [];

    for (const filePath of excalidrawFiles) {
      const fullPath = join(ctx.argv.directory, filePath);
      let content: string;
      try {
        content = readFileSync(fullPath, "utf-8");
      } catch {
        continue;
      }

      const data = parseExcalidraw(content, filePath);
      if (!data) continue;

      const resolvedImagePaths: Record<string, string> = {};
      if (data.embeddedFiles) {
        for (const [hash, wikilink] of Object.entries(data.embeddedFiles)) {
          if (data.files[hash]?.dataURL) continue;
          const targetName = wikilink.split("/").pop()?.toLowerCase() ?? "";
          const match = imageFiles.find((fp: string) => {
            const fpName = fp.split("/").pop()?.toLowerCase() ?? "";
            return fpName === targetName;
          });
          if (match) {
            resolvedImagePaths[hash] = match;
          }
        }
      }

      const baseName =
        filePath
          .replace(/\.excalidraw\.md$/, "")
          .replace(/\.excalidraw$/, "")
          .split("/")
          .pop() ?? "Excalidraw Drawing";
      const slug = slugifyFilePath(filePath as Parameters<typeof slugifyFilePath>[0]) as FullSlug;

      virtualPages.push({
        slug,
        title: baseName,
        data: {
          // LOCI PATCH: no fixed "excalidraw" tag; tag pages are built from notes only, so its link was dead
          frontmatter: { title: baseName },
          excalidrawData: data,
          links: drawingLinks(data, published),
          excalidrawOptions: opts,
          excalidrawImagePaths: resolvedImagePaths,
        },
      });
    }

    return virtualPages;
  },

  shouldPublish(_ctx: BuildCtx, content: ProcessedContent) {
    const relativePath = content[1].data.relativePath ?? "";
    if (relativePath.endsWith(".excalidraw.md") || relativePath.endsWith(".excalidraw")) {
      return false;
    }
    return true;
  },

  layout: "excalidraw",
  frame: "excalidraw",
  body: ExcalidrawBody,
});
