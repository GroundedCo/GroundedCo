---
name: Grounded
description: Handcrafted rugs rooted in tradition, and a studio to design your own.
colors:
  forest: "#01472e"
  maroon: "#800000"
  sage: "#ccd5ae"
  olive: "#e9edc9"
  cream: "#fefae0"
  moss: "#a3b18a"
  wool-white: "#f7f3ec"
  deep-obsidian: "#1a1714"
  muted-earth: "#7d5a3c"
typography:
  display:
    fontFamily: "Anton, sans-serif"
    fontSize: "clamp(3rem, 8vw, 4.5rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.05em"
  headline:
    fontFamily: "Anton, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Hind Siliguri, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.8
  body-sm:
    fontFamily: "Hind Siliguri, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Hind Siliguri, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.2em"
rounded:
  lg: "0.625rem"
  xl: "0.875rem"
  2xl: "1.125rem"
  3xl: "1.375rem"
  pill: "2.5rem"
  full: "9999px"
spacing:
  18: "4.5rem"
  22: "5.5rem"
  26: "6.5rem"
  30: "7.5rem"
components:
  button-primary:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "16px 32px"
  button-primary-hover:
    backgroundColor: "{colors.sage}"
    textColor: "{colors.forest}"
  button-quiet:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.forest}"
    rounded: "{rounded.full}"
    size: "40px"
  input:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.forest}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.xl}"
    padding: "12px 16px"
  chip:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
  dock:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.cream}"
    rounded: "{rounded.full}"
    height: "64px"
  dock-item-active:
    backgroundColor: "{colors.sage}"
    textColor: "{colors.forest}"
    rounded: "{rounded.full}"
  card-modal:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.forest}"
    rounded: "{rounded.3xl}"
---

# Design System: Grounded

## Overview

**Creative North Star: "The Heritage Atelier"**

Grounded looks like a maker's studio with the door open: cream walls, forest-green ink, and the rug always the brightest thing in the room. Headlines are set in condensed, all-caps Anton and arrive with weight, like a label stencilled on a bale of wool; everything around them is calm, generous, and set in a warm humanist sans. Craft and choice share the floor — the same restraint carries the heritage story on the storefront and the colour-your-own tools in the Studio.

Density is low on customer surfaces (one idea per screen, long breathing margins) and higher, but still in the same ink, on the admin workbench. Warmth comes from the cream ground, a faint film-grain noise over every page, and thread-and-yarn motifs (the thread stepper, the swinging rug charm) rather than from gradients or glow. Components are soft and tactile: pill-shaped like wound yarn, flat at rest, lifted only when they truly float.

**Key Characteristics:**
- Cream ground, forest ink; colour lives in photography and the rugs themselves.
- Anton, uppercase, tight tracking for display; Hind Siliguri for everything you read.
- Wide-tracked, bold, uppercase micro-labels as the system's connective voice.
- Pill buttons that invert to sage on hover.
- Flat surfaces; forest-tinted shadows only on floating layers.
- Thread, yarn and loom motifs as signature details, never as wallpaper.

## Colors

An earth-and-meadow palette: one deep green that does nearly all the work, on a warm cream ground, with grasses and soil in support.

### Primary
- **Loom Forest** (forest): the ink of the brand. Headlines, body text (at 70–75% opacity), primary buttons, the dock, focus rings, borders (at 10–20%), and the browser theme colour. Also the dominant colour of full-bleed "forest face" sections.

### Secondary
- **Meadow Sage** (sage): the answer colour. Hover state of primary buttons, the active marker in the dock, highlights inside forest sections, the bright band of the text shine.
- **Dyed Maroon** (maroon): a rare madder-red accent for badges ("New" on the dock) and the heart of the rug charm. Never a surface.

### Tertiary
- **Moss** (moss): muted green for pulses and quiet decorative accents (thread-stepper halo).
- **Muted Earth** (muted-earth): soil brown for secondary text in invoices and documents.

### Neutral
- **Raw Cream** (cream): the default page ground and the text colour on forest.
- **Wool White** (wool-white): a cooler, paler paper for documents and invoice surfaces.
- **Pale Olive** (olive): a tinted wash for admin chrome and soft panels.
- **Deep Obsidian** (deep-obsidian): near-black warm ink for the AR grid and print documents; not a page background.

### Named Rules
**The Forest Ink Rule.** Text and strokes are forest at varying opacity (100 / 75 / 70 / 30 / 20 / 10), not new greys. Secondary text is `forest/75`, not a neutral grey.

**The Rug Is the Colour Rule.** UI stays within cream, forest and sage; saturated colour belongs to product photography, Studio yarn swatches and the rug charm.

**The Rare Maroon Rule.** Maroon appears only as a small badge or a single accent mark per view.

## Typography

**Display Font:** Anton (sans-serif fallback)
**Body Font:** Hind Siliguri (sans-serif fallback)
**Supplementary:** Heebo (exposed as `font-serif`; currently used only on checkout)

**Character:** A condensed poster face shouting softly in caps over a gentle, rounded humanist sans. The pairing reads like a mill label stitched onto a linen tag.

> Known drift: `--font-sans` is redefined in the `@theme inline` block of `app/globals.css` and `layout.tsx` loads Geist with `variable: '--font-sans'`, so pages currently render **Geist** instead of Hind Siliguri. Hind Siliguri is the canonical body font; the override is a fix, not a decision.

### Hierarchy
- **Display** (Anton 400, 3rem → 4.5rem; hero sized to fit, line-height 1, tracking tighter, uppercase): page titles, the hero question/answer, "One of 1".
- **Headline** (Anton 400, ~1.5rem, line-height 1, -0.03em, uppercase): section and step titles, wordmark ("GROUNDED" in nav/footer).
- **Body** (Hind Siliguri 400, 16–17px, line-height 1.8, `forest/70`, max ~42rem / 65ch): story and descriptive copy.
- **Body small** (Hind Siliguri 400, 14px): form fields, product meta, captions.
- **Label** (Hind Siliguri 700, 12px, 0.2em tracking, uppercase, `forest/75`): nav links, buttons, eyebrows ("Our Story"), footer links. Dock labels go to 10–11px at 0.18em.

### Named Rules
**The Caps Have Two Voices Rule.** Uppercase is either Anton (display, tight) or a bold label (tracked 0.18–0.25em). Never set body copy or Hind Siliguri at display sizes in caps.

**The One Display Face Rule.** Only Anton is used for display; no second headline font.

## Layout

Single-column storytelling on customer pages: full-bleed imagery (hero, banners at 16:9 → 78vh) alternating with narrow reading columns (`max-w-2xl`) and content rails of `max-w-4xl` / `max-w-6xl` with 24px mobile and 48px desktop gutters. Section rhythm uses the extended spacing steps (4.5 / 5.5 / 6.5 / 7.5rem) for generous vertical air; article bodies run 56–80px top and 96–128px bottom padding.

Navigation floats: a pill dock, fixed and centred, instead of a header bar on primary pages; secondary pages use a slim sticky bar (64px, cream at 80% with backdrop blur, hairline forest border). Mobile is a first-class layout: dock collapses to labelled pills, touch targets hold at 44px minimum (`min-h-11`), and tap highlight is disabled.

Admin uses a sidebar + content layout at a denser rhythm, same palette.

## Elevation & Depth

Flat by default, with tonal layering (cream → forest tints at 5–12%) to separate regions. A fixed SVG noise overlay at 4% opacity sits over every page to give the ground a paper-and-wool texture. Real shadows are reserved for elements that physically float above the page, and they are tinted forest, never neutral black.

### Shadow Vocabulary
- **Dock lift** (`0 20px 50px -15px rgba(1,71,46,0.6)`; mobile `0 14px 34px -14px rgba(1,71,46,0.7)`): the floating site dock.
- **Ambient 2xl** (`0 25px 50px -12px rgba(1,71,46,0.2)`): modals and large raised panels.
- **Button rest** (Tailwind `shadow-md`): only on the checkout pay button.

### Named Rules
**The Only Floaters Cast Shadows Rule.** If it does not sit above scrolling content (dock, modal, popover), it has no shadow.

## Shapes

Soft and tactile. Interactive controls are pills or circles (`rounded-full`, primary CTAs at 2.5rem), like wound yarn or a spool end. Containers step up the shadcn radius scale from a 10px base: fields at 14px, cards and panels at 18px, modals at 22px. Borders are hairlines in forest at 10–25% opacity; dashed forest borders mark drop zones. The one deliberately square object is the rug itself — product images and rug previews keep the rug's true silhouette.

## Components

### Buttons
Confident, yarn-soft pills.
- **Shape:** full pill (2.5rem radius).
- **Primary:** forest fill, cream bold uppercase label (12px, 0.2em), 16px × 32px, full width inside cards and modals.
- **Hover / Focus:** inverts to sage fill with forest text over 300ms; keyboard focus is the global 2px forest outline, 2px offset, over a 2px cream halo.
- **Disabled:** forest at 10% fill, `forest/75` text, `not-allowed` cursor (sold-out state).
- **Quiet icon button:** 40px circle, forest/5 fill, forest/50 icon, hover forest/10 and full forest; used for modal close and inline actions.

### Chips
- **Style:** forest (or forest/80 over imagery) pill with cream bold tracked label, 8px × 16px; light variant is forest/10 with forest text.
- **Badge:** tiny maroon pill (9px, 0.12em) for "New".

### Cards / Containers
- **Corner Style:** 18px for cards and panels, 22px for product and inquiry modals.
- **Background:** cream, or forest tints (5–7%) for inset panels.
- **Shadow Strategy:** flat; modals take Ambient 2xl.
- **Border:** forest/10–20 hairline when a surface needs an edge.
- **Internal Padding:** 24–40px.

### Inputs / Fields
- **Style:** cream at 60% fill, 1px forest/20 border, 14px radius, 12px × 16px, forest text, forest/30 placeholder.
- **Focus:** border goes to solid forest; no glow.
- **Error:** small red helper text below the field (currently Tailwind red-500, off-palette; candidate for an on-brand error colour).

### Navigation
- **Site dock:** forest/90 pill with cream/15 hairline and backdrop blur, centred and floating. Desktop: circular icon wells (cream/10 → cream/20 on hover) that magnify toward the cursor (40 → 72px), with a cream pill tooltip label. Active item is a sage well with forest icon. Mobile: labelled pills (11px, 0.18em), the active one marked by a sage pill that slides between items.
- **Secondary bar:** sticky, 64px, cream/80 with blur, back link as a tracked label, "GROUNDED" wordmark centred in Anton.
- **Footer:** wordmark at forest/60, tracked uppercase links with 44px hit areas.

### Thread Stepper (signature)
Progress for multi-step flows (Studio). Yarn-bead circles (44px) strung on a 2px forest thread that draws itself in as steps complete; current bead pulses with a moss halo, done beads fill forest with a hand-drawn tick, titles in Anton uppercase.

### Rug Charm Pendulum (signature)
The home hero: a small kilim-rug charm on a cord swings across the frame, wiping between a forest face and a cream face of the headline. Draggable, tappable, keyboard-operable; hangs still under reduced motion.

## Do's and Don'ts

### Do:
- **Do** set text in forest at stepped opacities (100 / 75 / 70) on cream, and cream on forest.
- **Do** use Anton, uppercase with tight tracking, for every display moment, and bold 12px labels tracked 0.2em for UI captions.
- **Do** make primary actions forest pills that turn sage on hover.
- **Do** keep touch targets at 44px minimum and keep the global forest focus ring visible.
- **Do** give every looping or entrance animation a reduced-motion state that shows the final content.
- **Do** let product photography and the rugs supply saturated colour.

### Don't:
- **Don't** introduce neutral greys, pure black, or pure white surfaces; use the forest-opacity ladder and cream/wool-white.
- **Don't** use shadcn's default neutral tokens (`bg-background`, `text-muted-foreground`, `bg-primary`) on customer surfaces; they are greyscale placeholders, not the brand.
- **Don't** put shadows on flat, in-flow content.
- **Don't** use maroon as a fill for buttons or sections.
- **Don't** add a second display typeface or render body copy in Geist.
