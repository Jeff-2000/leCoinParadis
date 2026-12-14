# Phase 3 review · Header, dropdowns, signature and scroll motion

12 December 2026. Corrections requested by Jeff after the Phase 3 review. Figma stayed read only.

## Header

- From a 1240 px container the bar is capped at 1376 px and centred, with the same gap between all six links. Reference: Édition 08 header at 1440, master 79:309.
- The current page has a sunken pill and a brass rule. The rule follows hover and focus.
- The bar is sticky and always visible (Jeff, 12 December). This replaces note H1 of the motion sheet, which hid it on the way down. It turns solid after 64 px.

## Panels

Réserver, theme, language and menu are one pattern: a native `<dialog data-panel>` next to its trigger.

| Width | Behaviour |
|---|---|
| 600 px and wider | `show()`: dropdown under its trigger, no backdrop. One open at a time. The same trigger, an outside press, Escape or tabbing out closes it. Escape returns focus. |
| Below 600 px | `showModal()`: full-page menu and bottom sheet with a Close button. |
| No JavaScript | The triggers are links to the booking page, the other language and the fallback navigation. |

Theme and language are in the bar from 600 px. Below that they stay in the menu.

## Watermark words (Jeff, 13 December)

Every page word is now a faint watermark behind the content, as in Pass 2 (`112:2`). It never sits on top of text. `src/components/brand-pages/Signature.tsx`, decorative and `aria-hidden`. Letters are drawn by CSS from `data-letter`, so they are not read or contrast-checked as text.

| Kind | Where |
|---|---|
| `home`, `hero` | Top left of the hero, behind the eyebrow and title, running behind the photograph |
| `intro` | Nos univers, Le lieu, À venir, beside the title |
| `band` | Dark call-to-action bands, on the right. Words: Saveurs, Éclat, Sérénité, Repos, Harmonie |
| `section` | Inside a body section, for example « Carte » behind the menu |

Each letter rises out of its baseline in turn as the word enters the view (P, then a, then r…). The reveal follows the scroll and runs backwards when scrolling up. On load, words already in view draw in the same way.

The footer closes on the house line « Au Coin Paradis, vivez l’Exceptionnel ! » (EN: « At Le Coin Paradis, live the Exceptional! »), faint and moving endlessly from left to right. Still with reduced motion.

## Scroll motion

- `data-reveal`: blocks follow the scroll as they enter. Cards on the same row arrive one after the other. Scrolling back up reverses it.
- `shell-controls.js` drives both with paused Web Animations of the registered properties `--p` and `--r` (`src/styles/base.css`). No attribute is written, so React hydration is untouched. Without the script, with reduced motion (system or the site setting) and in print, everything is in place.
- Photographs still open and travel in their frames, story rules draw in, panels settle. These use CSS scroll-driven animations where supported.
- Public hero headings are visible on the first paint. The supporting text and decorative watermarks retain their reveals, and letters avoid permanent compositor layer hints. This addresses the cold French homepage Lighthouse result from the first synchronized build.

## Star cursor

`public/shell-cursor.js` loads after public brand pages for a mouse or trackpad (`hover: hover` and `pointer: fine`). Reduced motion and Save-Data keep the standard cursor and static reveals. Booking and account screens retain the standard cursor. A four-point star in the brand golds twinkles, then grows, turns and shows a ring over actions. When the action can be named, a label appears beside it:

| Element | Label |
|---|---|
| `data-cursor="…"` on any element | That text |
| Value cards on Le lieu | « Retourner la carte », then « Revenir au recto » |
| Gallery images | « Agrandir » |
| Phone, e-mail and map links | « Appeler », « Écrire », « Itinéraire » |
| A link inside a card | « Découvrir » |
| Question rows | « Ouvrir » or « Refermer » |

In text fields the star steps aside for the text caret. Touch screens and keyboards are unaffected.

## Pass 2 details added (13 December)

Status chips in service heroes, the three numbered catalogue picks on Esthétique and Bien-être with price and « Tarif à valider », FAQ rows as cards, stays planning blocks with the dates request, Nos univers cards with number, status chip and the generated-visual label on the photograph. Esthétique now uses the Pass 2 split hero. The restaurant menu is a framed carte beside its photograph, with Roman numerals, dotted leaders and one price note.

## Open

Initial JavaScript is 183,741 of 184,320 bytes after this change. The cursor script is not part of the first view. Frame pacing on the client's phones and Safari playback still need a real-device check.
