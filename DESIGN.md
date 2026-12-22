# Design: Saf Bal

The page is one painted beehive, seen from the front and stacked top to bottom:

- **Top:** the hero (`components/Hero.tsx`), a plain powder-blue box.
- **Supers:** each section is one stacked box of the hive, painted its own apiary colour.
- **Stand:** the footer (`components/SiteFooter.tsx`).

There are no photographs. Paint, stencilled type, enamel plates and drawn SVG carry the world. The tokens live in `app/globals.css`.

## Colour: full palette of flat apiary paints

| Token | Hex | Role |
|---|---|---|
| `tar` | #221B16 | Lids, stand, buttons, all ink |
| `tar-2` | #3A2F27 | Button hover |
| `mavi` | #9DBFD6 | Hero and the wholesale box |
| `ag` | #EEF1EE | Products super |
| `cehrayi` | #E2A194 | Çiçək balı box, stores super |
| `nane` | #A9D3BF | Dağ balı box, prices super |
| `sari` | #E7B548 | Şan balı box, footer super, accent on tar and green |
| `yasil` | #2D4A3E | Story super: the one dark super (`.on-dark`) |
| `kehreba` | #C46A12 | Honey itself: price-bar fill, route arrows, lid-gap glow |
| `sema` | #D8E4E8 | Sky under the stand |
| `enamel` | #FBFCFA | Plates |

**Rules:**
- Section order: mavi, ag, nane, yasil, cehrayi, sari, then the stand.
- Text is `tar` on every paint. On `yasil` it is `ag` and `sari`.
- `kehreba` appears only where honey is the subject.

## Type

- **Saira Stencil One** (`.stencil`): every headline and figure — names, prices, grams, years, the phone number. It is uppercase with tabular numerals.
- **Commissioner:** everything you read, plus UI labels at weights 500–700.
- Both faces were checked to cover ə, ğ, ı, İ, ş, ç, ö and ü.
- Headings use fluid `clamp()` sizes, capped at 7rem for the h1 and about 5.5rem for h2. Phone minimums are set so the longest word fits at 390px.

## Components

- **`.super`:** a section box.
  - Set the paint with the `--paint` custom property.
  - A 12px tar lid runs along the top edge, with a soft inset shadow under it.
  - Plank seams appear every 11rem at 7% tar.
  - Add a `<span class="handhold">` as the first child: the centred front handhold slot.
- **`.plate`:** an enamel plate with a 2px tar border, 6px radius and four rivets. It holds names, places, store logos and price blocks.
- **`plank` utility:** the one button.
  - Square-cornered (3px), tar ground, sari text.
  - A 3px drop that compresses on press.
  - The outline variant is a 2px tar border that fills tar on hover.
- **Box** (`Box` in `components/Honeys.tsx`): a product box. A painted body with a 2px tar frame, a separate overhanging tar lid, a small handhold and a hidden honey glow.
- **Chips:** 3px radius with a 2px tar border. Selected chips are tar with sari text. The minimum height is 44px.
- **Stand** (footer bottom): a tar plank on two legs over a green grass line. The hero has no drawn roof: it was removed because it did not read as one.

## Motion

- **Easing:** `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Load, once:** the h1 lines are spray-revealed with a clip-path inset (`.spray`, 650 ms). The route stops paint in at 60 ms steps (`.paint-in`). The negative insets keep diacritics unclipped.
- **Signature:** on a product box, hover or focus lifts the box 2px and its lid 6px more, which reveals the honey glow (`.honey-box`).
- **Press:** planks drop 2px and scale to 0.98. Other pressables scale to 0.97 (`press`).
- **Jar swap:** blur and fade in 280 ms, out 160 ms.
- **Never:** scroll-reveal fades.
- **Reduced motion:** every animation and transition of position is off, and all content stays visible.

## Layout

- **Content width:** `max-w-[88rem]`, gutters `px-5`/`sm:px-8`.
- **Supers:** `pt-20 sm:pt-28`, so the handhold clears the content.
- **Products:** a horizontal snap slider at 85% width on phones, a grid from `md`.
- **Mobile order bar:** fixed on phones, with a tar bar and a sari plank. The footer reserves `pb-24` for it.

## 3D (added 2026-12-22)

This section overrides anything above that says the hero is a flat powder-blue box.

- **Opening film** (`components/Hero.tsx` + `lib/stage/`): a scroll-driven three.js scene, `p` 0 to 1 over `.film` (1500svh, 1200svh on phones). Meadow, round the hive, the lid opens, the frame rises, the bee lands on the comb, honey runs into the jar (`jar.ts`), the lid closes and the bee sits on it.
  - Camera and bee keyframes are the `CAM_*` and `BEE_*` tables in `lib/stage/index.ts`: wide and tall screens have their own.
  - Titles are real HTML, timed by the GSAP timeline in `components/BeeStage.tsx`. Keep them on `.film-haze`.
- **The bee on the page:** one fixed canvas above the sections, bee only. It is always on screen: it waits at each `<BeePerch>` and travels between them along the right edge; the perch's width is the bee's size. Put perches only where there is no text.
- **Product boxes:** the lid lifts on hover; the jar (`components/Jar3D.tsx`, `lib/stage/shelf.ts`) is a 3D model that turns to the pointer. Labels are `public/labels/*.webp`.
- **Phone menu** (`components/MobileMenu.tsx`): a fixed burger below 1024px. Each link is a hive box in the paint of its section; keep the colours in step with the sections.
- **Fallbacks:** reduced motion or no WebGL shows `public/film/poster-*.webp` and plain titles.
- **Budget:** resolution drops by itself when frames run long. Phones get fewer grass blades, trees and fur layers (`hi` flag).
- **Models and licences:** `public/models/CREDITS.md`. The bee credit in the footer is required by CC BY 4.0.
