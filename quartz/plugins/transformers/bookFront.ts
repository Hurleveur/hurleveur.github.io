import { Element } from "hast"

// The real front of a book note's book, or a film note's case, standing before the drawn
// cover (cover.ts). A note is a book when it carries the Library template's `isbn13:` key, a
// film or series with TV's `imdbId:`. scripts/props.py finds its `link:` (Bookshop.org when
// that shop lists the book, else Wikipedia; TMDB for a film) and its `front:` picture; a value typed by hand wins. Without a picture CSS draws a cloth cover, without
// a link the book just stands there.

const PLACES: Record<string, string> = {
  "bookshop.org": "Bookshop.org",
  "wikipedia.org": "Wikipedia",
  "themoviedb.org": "TMDB",
}

const web = (v: unknown) =>
  typeof v === "string" && /^https?:/.test(v) && URL.canParse(v) ? v : undefined

export function bookFront(
  fm: Record<string, unknown> | undefined,
  slug: string,
): Element | undefined {
  if (!fm || !("isbn13" in fm || "imdbId" in fm)) return undefined
  const film = !("isbn13" in fm)
  const title = String(fm.title ?? slug.split("/").pop())
  const author = [film ? fm.director : fm.author].flat().filter(Boolean).join(", ")
  const href = web(fm.link)
  const src = web(fm.front)
  const host = href && new URL(href).hostname.split(".").slice(-2).join(".")
  const label = host ? `${title}, on ${PLACES[host] ?? host}` : undefined
  return {
    type: "element",
    tagName: href ? "a" : "span",
    properties: {
      className: film ? ["book-front", "film-case"] : ["book-front"],
      ...(href && { href, target: "_blank", rel: ["noopener"], title: label, ariaLabel: label }),
      // the plain cloth cover under the picture, drawn by CSS from these: as text in the
      // tree they would become the note's opening line (see cover-by in cover.ts)
      dataTitle: title,
      dataAuthor: author || undefined,
    },
    children: src
      ? [
          {
            type: "element",
            tagName: "img",
            // no front there: the picture goes, the cloth cover stays
            properties: { src, alt: "", decoding: "async", onError: "this.remove()" },
            children: [],
          },
        ]
      : [],
  }
}
