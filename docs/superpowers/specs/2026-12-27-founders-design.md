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
- **Motion on `/founders`:** portraits roll out like a rug and drift slightly, words rise, and the shared quote lights up as it is scrolled to. CSS only (`.founder-*` in `globals.css`). None in the editor, or for people who ask for reduced motion; browsers without scroll animation show everything still.

## How

- `lib/founders-doc.ts`: content, size limits, the "ready" check, and the sums that keep a face in view. Saved as JSON in `site_pages` (slug `founders-design`), so no database change.
- `lib/founders.ts`: reads it for visitors, or gives nothing while it is hidden.
- `components/founders/FoundersView.tsx`: the page, shared by the site and the editor.
- `/admin/pages/founders`: the editor. Words and their sizes, photo, where the face is, zoom, section heights. Its bar, undo and saving are shared with the About editor (`components/admin/page-editor`).
