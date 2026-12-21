#!/usr/bin/env python3
"""Regenerate the hover hotspots over the "principles of living" photo on the vault's Alignment page.

Each handwritten line gets a band (positions in % of the cropped photo, measured from
Attachments/principles of living.jpg, 1600x1356) and the notes it leads to: the first is
where a click on the line goes, every one shows as a label pill. Styles: .principles-page in
quartz/styles/custom.scss. Run after changing a position or a link; it rewrites the
<div class="principles-page"> block in place.
"""
import html
import re
from pathlib import Path

PAGE = Path.home() / "Documents/private/Alignment/Alignment.md"

# (top%, left%, width%), then (title, slug from the site root)
LINES = [
    ((13.3, 5.9, 73.4), [("Take pride in what you do", "alignment/take-pride-in-what-you-do"), ("Finding the future self", "meaning/life-toolkit/finding-the-future-self"), ("A story is a deal", "alignment/a-story-is-a-deal")]),
    ((18.5, 5.9, 20.9), [("questions to ask people", "friends/questions-to-ask-people")]),
    ((23.7, 5.9, 68.8), [("supposition checks", "alignment/life-structure/supposition-checks")]),
    ((28.8, 5.3, 63.4), [("Travel", "travel/"), ("Reframing", "meaning/life-toolkit/reframing")]),
    ((34.0, 5.3, 70.3), [("atomic habits", "alignment/atomic-habits"), ("routine", "alignment/life-structure/routine")]),
    ((39.2, 5.3, 89.4), [("Library", "library/"), ("guardians of knowledge", "alignment/guardians-of-knowledge")]),
    ((44.7, 5.3, 87.5), [("observe", "friends/observe"), ("atomic habits", "alignment/atomic-habits")]),
    ((50.0, 5.3, 84.1), [("Daily realization", "alignment/life-structure/daily-realization"), ("reflection is gold", "alignment/life-structure/reflection-is-gold")]),
    ((55.7, 3.8, 95.6), [("mindset", "alignment/life-structure/mindset"), ("Freedom", "meaning/life-toolkit/freedom")]),
    ((60.8, 3.8, 93.1), [("Man and His Symbols", "meaning/man-and-his-symbols"), ("Reframing", "meaning/life-toolkit/reframing")]),
    ((66.3, 3.8, 77.2), [("Forest of knowledge", "alignment/forest-of-knowledge"), ("Growth", "meaning/life-toolkit/growth")]),
    ((72.0, 3.8, 90.9), [("if you believe you make sense, you don't", "alignment/if-you-believe-you-make-sense,-you-don't"), ("Perspectives", "meaning/life-toolkit/perspectives")]),
    ((77.4, 3.8, 94.4), [("Networking", "friends/networking"), ("What can I do for you", "work/what-can-i-do-for-you")]),
    ((82.6, 2.5, 60.6), [("Core", "meaning/life-toolkit/core"), ("Do unto others as they would", "alignment/life-structure/do-unto-others-as-they-would")]),
    ((88.5, 2.5, 92.8), [("Don't treat humans like robots", "alignment/don't-treat-humans-like-robots"), ("Freedom", "meaning/life-toolkit/freedom")]),
]


def row(n, pos, links):
    t, l, w = pos
    style = f'style="--t:{t}%;--l:{l}%;--w:{w}%"'
    if not links:
        return f'<span class="pl-line" {style} aria-hidden="true"></span>'
    names = ", ".join(title for title, _ in links)
    first = links[0][1]
    # pills sit right of the line only when one short pill fits there; otherwise they drop under its end
    below = "" if len(links) == 1 and w < 60 else " pl-tags-below"
    pills = "".join(f'<a class="pl-tag" href="../{slug}" tabindex="-1">→ {html.escape(title)}</a>' for title, slug in links)
    return (f'<a class="pl-line" data-no-popover="true" {style} href="../{first}" aria-label="Principle {n}, read {html.escape(names)}"></a>'
            f'<span class="pl-tags{below}" {style}>{pills}</span>')


block = ('<div class="principles-page">\n\n![[principles of living.jpg]]\n\n'
         + "\n".join(row(n, pos, links) for n, (pos, links) in enumerate(LINES, 1)) + "\n</div>")
text = PAGE.read_text()
new, count = re.subn(r'<div class="principles-page">.*?</div>', lambda _: block, text, flags=re.S)
assert count == 1, f"expected one principles-page block, found {count}"
PAGE.write_text(new)
