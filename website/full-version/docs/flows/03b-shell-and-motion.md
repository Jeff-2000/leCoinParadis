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

## Signature word

`src/components/brand-pages/Signature.tsx`. Decorative, `aria-hidden`, solid bronze to gold, one per page.

| Kind | Where | Motion |
|---|---|---|
| `home` | Home. Crosses the photograph and passes behind the glass. The glass is the same image masked by `dome.svg`. | Letters rise on load, the word drifts with the scroll. |
| `hero` | Service pages and contact, above the title | Same |
| `intro` | Nos univers, Le lieu, À venir, full width under the copy | Same |
| `band` | Closing call to action, ghosted | Letters follow the scroll |
| `closing` | End of the footer | Letters follow the scroll |

If `home.webp` changes, redraw `dome.svg` on the same 1040 × 580 grid.

## Scroll motion

- `data-reveal`: a block below the first view rises once. Nothing is hidden before the script runs, when motion is reduced, or in print.
- Photographs open and travel inside their frame. Story rules draw in. Panels settle. On Home at 1024 px and wider the copy gives way while the glass stays.
- These effects use CSS scroll-driven animations. Firefox shows the same page without them. The reveals work there.

## Open

Initial JavaScript is 184,086 of 184,320 bytes. Minify `public/*.js` before adding client code. Frame pacing on the client's phones and Safari playback still need a real-device check.
