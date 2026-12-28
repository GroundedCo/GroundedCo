# Founders: `/founders` page

Status: built as design F, "One at a time", on 2026-12-27. The home page section was taken out on 2026-12-28; the page is reached from the footer. It replaces the first version, "The rugs we would keep". Mockups: "Meet the founders page options" board, "Faces first" page.

## Why

People should recognise the two founders' faces. Each founder speaks separately, in their own words.

## What it is

- **`/founders`**: a full band for each founder (portrait, "I'm …", testimonial, what they look after), a quote from both, then "Talk to us" to `/consult`.
- **Way in:** the footer. Also in the sitemap.

## Rules

- The words are the founders' own, as they sent them.
- It starts hidden, though both founders are filled in, and shows once "Let it show" is pressed and saved in admin. While it is hidden or anything is missing (name, photo, testimonial) there is no footer link, and `/founders` is a 404.
- Their baby is not shown anywhere: the family photo is not used in this design.
- Existing colours, type and buttons. No new packages. 
- **Motion on `/founders`** (extended 2026-12-28):
  - One thread joins the founders. It starts beside Athulya, passes through the corner where the portraits meet, goes round the shared quote and ties itself to "Talk to us". It never crosses a face or words; on phones it runs down the edge, behind the photographs.
  - Portraits unroll with a visible roll of rug and leave a fringe that sways once. Letters of the names rise in turn, testimonials light up line by line, and weft comes in from both sides behind the quote.
  - None in the editor. For people who ask for reduced motion everything is shown finished and still. Browsers without scroll animation still get the thread and the opening of the first portrait.
  - Also considered: more fades and slides (looks like any other site), and portraits that stay put while words scroll past (testimonials are too short, awkward on phones).

## How

- `lib/founders-doc.ts`: content, size limits, the "ready" check, and the sums that keep a face in view. Saved as JSON in `site_pages` (slug `founders-design`), so no database change.
- `lib/founders.ts`: reads it for visitors, or gives nothing while it is hidden.
- `components/founders/FoundersView.tsx`: the page, shared by the site and the editor.
- `components/founders/FounderThread.tsx`: the thread. It measures the parts marked `data-part` and draws its route between them, so it follows the sizes chosen in admin. The rest of the motion is CSS (`.founder-*` in `globals.css`).
- `/admin/pages/founders`: the editor. Words and their sizes, photo, where the face is, zoom, section heights. Its bar, undo and saving are shared with the About editor (`components/admin/page-editor`).
