// LOCI PATCH: which notes share an idea, worked out once per build so that the
// cards at a note's foot and the brain (quartz/static/vaultbrain.js) show the
// same matches and no visitor's browser has to compare every note with every other.

export interface KinNote {
  title: string;
  content: string;
  themes: string[];
  links: string[];
}

/** A matched note and the rarest theme the two share. */
export type Kin = [slug: string, on: string];

/**
 * For each note, the notes that share a theme with it, closest text first: `max`
 * of them, plus the best one in another room when none of those leaves the room.
 * A note it already links to is left out. Graded blind on 30 notes, theme and
 * text together beat either alone.
 */
export function kin(notes: Map<string, KinNote>, max = 3): Map<string, Kin[]> {
  const lower = new Map(
    [...notes].map(([s, n]) => [s, [...new Set(n.themes.map((t) => t.toLowerCase()))]]),
  );
  const holders = new Map<string, string[]>();
  for (const [s, themes] of lower)
    for (const t of themes) holders.set(t, [...(holders.get(t) ?? []), s]);
  const alike = likeness(notes);
  const room = (s: string) => s.split("/")[0];

  const out = new Map<string, Kin[]>();
  for (const [me, themes] of lower) {
    const on = new Map<string, string>();
    const rarestFirst = [...themes].sort((a, b) => holders.get(a)!.length - holders.get(b)!.length);
    for (const t of rarestFirst) for (const s of holders.get(t)!) if (!on.has(s)) on.set(s, t);
    on.delete(me);
    for (const l of notes.get(me)!.links) on.delete(l);
    if (!on.size) continue;
    const ranked = [...on]
      .map(([s, t]) => ({ s, t, score: alike(me, s) }))
      .sort((a, b) => b.score - a.score || a.s.localeCompare(b.s));
    const picks = ranked.slice(0, max);
    const away = ranked.find((k) => room(k.s) !== room(me));
    if (away && !picks.includes(away) && picks.every((k) => room(k.s) === room(me)))
      picks.push(away);
    out.set(
      me,
      picks.map((k) => [k.s, k.t]),
    );
  }
  return out;
}

// how alike two notes read, 0 to 1: the words they share, each weighted by how
// few notes use it (TF-IDF cosine)
function likeness(notes: Map<string, KinNote>): (a: string, b: string) => number {
  const counts = new Map<string, Map<string, number>>();
  const used = new Map<string, number>();
  for (const [s, n] of notes) {
    const count = new Map<string, number>();
    for (const w of `${n.title} ${n.content}`.toLowerCase().match(/\p{L}{3,}/gu) ?? [])
      count.set(w, (count.get(w) ?? 0) + 1);
    for (const w of count.keys()) used.set(w, (used.get(w) ?? 0) + 1);
    counts.set(s, count);
  }
  const vectors = new Map(
    [...counts].map(([s, count]) => {
      const v = new Map<string, number>();
      for (const [w, n] of count) {
        // a word in a third of the notes is grammar, not a subject
        if (used.get(w)! > notes.size * 0.3) continue;
        v.set(w, (1 + Math.log(n)) * Math.log(notes.size / used.get(w)!));
      }
      const size = Math.sqrt([...v.values()].reduce((sum, x) => sum + x * x, 0)) || 1;
      return [s, { v, size }];
    }),
  );
  return (a, b) => {
    const [x, y] = [vectors.get(a)!, vectors.get(b)!];
    let sum = 0;
    for (const [w, n] of x.v) sum += n * (y.v.get(w) ?? 0);
    return sum / (x.size * y.size);
  };
}
