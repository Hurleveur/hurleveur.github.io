// LOCI PATCH: Obsidian resolves a bare [[Name]] that upstream's "shortest" misses.
//
// Two cases, both common in the vault:
// - a folder note, `Shared/Great People/Great People.md`: Quartz slugs it
//   `shared/great-people/index`, so a filename match on "great-people" finds nothing;
// - a name several notes share (`Core.md` in two folders): upstream needs exactly
//   one match, and with two it emits "/core", a dead link. Obsidian picks one, so
//   this does too: the match sharing the most folders with the linking note, then
//   the shortest path.
// Returns the full slug to link instead, or undefined to leave the link to upstream.
import { splitAnchor, stripSlashes, transformInternalLink } from "@quartz-community/utils";

const shared = (a: string[], b: string[]) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

export function obsidianTarget(src: string, dest: string, allSlugs: string[]): string | undefined {
  const canonical = stripSlashes(transformInternalLink(dest).slice(".".length));
  const [target, anchor] = splitAnchor(canonical);
  if (!target) return undefined;

  const multi = target.includes("/");
  const matches = (name: string) =>
    allSlugs.filter((s) =>
      multi ? s === name || s.endsWith("/" + name) : s.split("/").at(-1) === name,
    );

  let found = matches(target);
  if (found.length === 1) return undefined;
  if (found.length === 0) found = folderNotes(target, allSlugs);
  if (found.length === 0) return undefined;

  const from = src.split("/").slice(0, -1);
  const pick = [...new Set(found)].sort(
    (a, b) =>
      shared(b.split("/"), from) - shared(a.split("/"), from) ||
      a.split("/").length - b.split("/").length ||
      a.localeCompare(b),
  )[0];
  return pick + anchor;
}

const folderNotes = (name: string, allSlugs: string[]) =>
  allSlugs.filter((s) => s === name + "/index" || s.endsWith("/" + name + "/index"));
