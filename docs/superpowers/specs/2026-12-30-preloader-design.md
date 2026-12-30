# Loom preloader: design

**Why.** The home page opens on several large picture layers that can arrive one at a time on a slow phone. Visitors should first see something calm and on-brand, then the finished scene.

**What visitors get**
- Forest green screen; loom threads drop down it, GROUNDED is woven across them row by row in cream, then the two halves part like a curtain onto the pasture.
- Home page only, on a full page load, once per visit (browser tab). Never on moving between pages, never in admin.
- Lasts only while the opening pictures load. If they are ready before the weaving starts, the threads part straight away. Weaving that has begun always finishes.
- The wait stops at 3 seconds, whatever is still loading; the parting takes about 1.2 seconds more.
- Reduced motion: still threads and wordmark, then a fade.
- Page content stays in the HTML underneath. Without JavaScript or session storage, the preloader never appears.

**Approaches**
1. *Woven name.* Simplest and boldest; only hints at rugs.
2. *Unrolling rug.* Most memorable opening; about a second longer.
3. *Loom threads (chosen by the user from playable mockups, `mockups/preloader/`).* Closest to the craft story; the busiest of the three.

**How.** `components/Preloader.tsx` renders the screen, hidden by default, and an inline script that runs before first paint. The script marks `<html>` with `data-loom` / `data-weft`; the CSS module does all the drawing. It does not wait for React, so slow phones are not held up by it.

**Not included.** Percentage counter, admin switch, other pages.
