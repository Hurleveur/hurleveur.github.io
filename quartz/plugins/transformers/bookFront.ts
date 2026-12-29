import { Element } from "hast"

// The real front of a book note's book, standing before the drawn cover (cover.ts) and
// leading to the book's page on Open Library, the Internet Archive's public catalogue: no
// shop, no tracker, copies to borrow. A note is a book when it carries the Library
// template's `isbn13:` key; filled (by hand or by scripts/props.py), it is enough on its own.

const OL = "https://openlibrary.org"
const olCover = (id: number) => `https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false`

/** By the last part of the note's slug: the book's work on Open Library and its front there,
 *  for notes without an ISBN or whose edition has no front. */
const WORKS: Record<string, [work: string, cover?: number]> = {
  "80000-hours": ["OL20638197W", 9254518],
  "a-story-is-a-deal": ["OL42416631W"],
  "atomic-habits": ["OL17930368W", 12539702],
  caesar: ["OL1882552W", 2269334],
  "decouverte-de-l'islam": ["OL4838794W"],
  hooked: ["OL19992071W", 12511799],
  "ikigai-the-japanese-art-of-happiness": ["OL41389899W"],
  "impressions-d'une-seconde-vie-1921": ["OL43230733W"],
  "lean-startup": ["OL16086010W", 7104760],
  "les-forces-de-la-vie": ["OL31380737W"],
  "man-and-his-symbols": ["OL95157W", 6534585],
  "misbelief-what-makes-rational-people-believe-irrational-things": ["OL36461546W", 14421775],
  "models-attract-women-through-honesty": ["OL19888731W", 8696002],
  "non-violent-communication": ["OL2018966W", 940686],
  "on-the-shortness-of-time": ["OL20557860W", 9199824],
  "the-art-of-conversation-a-guided-tour-of-a-neglected-pleasure": ["OL13750819W", 7239019],
  "the-biology-of-transcendence-a-blueprint-of-the-human-spirit": ["OL4113227W", 873068],
  "the-mom-test": ["OL23982116W", 10660557],
  "the-prophet": ["OL318900W", 418324],
  "the-richest-man-in-babylon": ["OL8165007W", 10491331],
  "the-secret": ["OL15839737W", 845815],
}

/** ISBNs Open Library has no front for and Inventaire has: a nonprofit's catalogue too,
 *  where readers lend each other their copies. */
const INVENTAIRE: Record<string, string> = {
  "9782070466429": "43a5f5091319513e42d7aaa99f7657542f770a0f",
  "9782081343177": "202040841d7f2b91b0bf5aaffdda1c90250b98dd",
  "9782228939713": "92b8c63c8aae937f78861021e7301232f0112917",
  "9782246819301": "82f6a93f993f765acf8237e9cb2a87900f23d2d3",
}

/** ISBNs neither knows: the libraries' shared catalogue finds a copy to borrow. */
const WORLDCAT = ["9782415005207"]

export function bookFront(
  fm: Record<string, unknown> | undefined,
  slug: string,
): Element | undefined {
  if (!fm || !("isbn13" in fm)) return undefined
  const isbn = String(fm.isbn13 ?? "").replace(/\D/g, "")
  const title = String(fm.title ?? slug.split("/").pop())
  const author = [fm.author].flat().filter(Boolean).join(", ")
  const work = WORKS[slug.split("/").pop()!]

  let place = "Open Library"
  let href: string
  let src: string | undefined
  if (work) {
    href = `${OL}/works/${work[0]}`
    src = work[1] ? olCover(work[1]) : undefined
  } else if (INVENTAIRE[isbn]) {
    place = "Inventaire"
    href = `https://inventaire.io/entity/isbn:${isbn}`
    src = `https://inventaire.io/img/entities/${INVENTAIRE[isbn]}`
  } else if (WORLDCAT.includes(isbn)) {
    place = "WorldCat"
    href = `https://search.worldcat.org/search?q=bn:${isbn}`
  } else if (isbn.length === 13) {
    href = `${OL}/isbn/${isbn}`
    src = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`
  } else {
    href = `${OL}/search?${new URLSearchParams({ q: title })}`
  }

  const label = `${title}, on ${place}`
  return {
    type: "element",
    tagName: "a",
    properties: {
      className: ["book-front"],
      href,
      target: "_blank",
      rel: ["noopener"],
      title: label,
      ariaLabel: label,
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
