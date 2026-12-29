# Note themes: connections between notes, found in the background

## Intent

Most notes hold no link, so a reader who finishes one has nowhere meaningful to go. A background job labels every published note by what it is about, and "Walk on" at the foot of a page uses those labels to lead to notes on the same idea, across rooms, saying which idea they share. Links written in a note's text stay the owner's own work.

## Goals, non-goals, anti-goals

- Books lead to each other and out of the Library.
- Nothing waits for approval; a new note is labelled within a day.
- Not in scope: writing links into notes, changing `categories:`, labelling private notes, a search or index page per theme.
- A failure even if it runs: near-duplicate themes that never meet, one catch-all theme on every note, or a private note's name or theme reaching the public site.

## Approaches

1. **The Smart Connections plugin alone.** No labelling, but it scores a nearest note even when none fits, gives no reason, and its vectors sit in an undocumented file an update could change.
2. **Shared labels (picked).** A local model labels, the site matches. Each match has a reason, and the list can be edited by hand.
3. **Both.** Compared once approach 2 worked, see below: likeness of text does help, and the site computes its own instead of reading the plugin's file.

### The comparison

Thirty notes not used while tuning, the three best partners by each method shuffled together, graded 0 to 3 without saying which method chose them (three Sonnet readers, one per ten notes, about 90 pairs a method):

| Partners chosen by                                  | Mean grade | Graded 2 or 3 | In another room |
| --------------------------------------------------- | ---------- | ------------- | --------------- |
| shared themes, rarest first                         | 1.80       | 57%           | 61              |
| the plugin                                          | 1.82       | 63%           | 22              |
| words in common, no themes                          | 1.83       | 60%           | 60              |
| shared theme, ranked by the plugin                  | 2.10       | 79%           | 44              |
| **shared theme, ranked by words in common (built)** | 2.04       | 70%           | 62              |

The two combinations beat the single methods and do not clearly differ from each other. The built one needs no private file and leaves the room most often. Its lead over the plugin is +0.22 a note, with a 95% interval of -0.01 to +0.47, so it is likely, not certain; the grades are a model's, not the owner's.

## Design

- **Two levels, two keys.** `topics:` is the broad field and `themes:` the specific idea. The job fills either only while it is empty.
- **One list**, `Themes.md` in the vault: a heading per topic, a line per theme with a short gloss and optional `(also: other wordings)`. The model chooses from it and may propose a theme only when none fits; a proposal is checked against the list before it is added.
- **Editing the list.** Moving a theme's name into another's `also:` merges them, and the next run rewrites the notes. A theme under `## Dropped` is removed from notes and never used again.
- **Matching at build**, in the plugin that writes `contentIndex.json`, from published notes only, so the cards and the brain share one list and no browser compares every pair. A shared theme makes the match, and the notes whose text has the most uncommon words in common come first. `topics:` stays in the vault: it orders the list, and the site does not use it.
- **Walk on:** the note's own links, then theme matches, then backlinks and shelf-mates as before. One of the three cards goes to another room when a match there exists. A matched card says "both on ...".
- **The brain:** a match is a dashed thread, a written link a solid one, in the side panel and the full view.
- **Where it runs:** `scripts/themes.py`, a Pronis Background job like `covers` and `props`, on the model already loaded on the owner's box. No note text goes to a cloud service.
- **Privacy:** only notes with `publish: true` that are not `unlisted` are read, so every theme in the list comes from public text.

## Left to the builder

The prompt, the number of parallel requests, and the size of a run.
