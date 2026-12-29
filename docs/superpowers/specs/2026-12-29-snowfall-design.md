# Snowfall: design

**Why.** A seasonal touch for the holidays that the team turns on and off themselves.

**What visitors get**
- White snow drifting over every customer page, never over `/admin`. It never blocks a tap, click or scroll.
- Snow lands on the tops of buttons (and the site menu's pill) and builds up, following their rounded corners.
- It also lies on the big GROUNDED on the home page, along the top of each letter's own shape.
- Any interaction knocks it off: a tap, click, key press or scroll shakes every button on screen; pointing at one button clears that one. It breaks into clumps that slip, tumble and crumble to powder. Then it starts to settle again.
- None for visitors who ask for reduced motion. If the settings cannot be read, no snow and the site is unchanged.

**What the team gets.** `/admin/snowfall`: on/off, amount, speed, optional first and last day (India time), live preview. Starts off.

**Approaches**
1. *Canvas over the page (chosen).* One layer; snow piles and falls with real motion; nothing added to the buttons themselves.
2. *CSS flakes.* Simpler, but cannot land, build up or fall off.
3. *A physics library.* Heavier download for something a few lines of gravity cover.

**Settings** are JSON in `site_pages` (slug `snowfall`), like Founders and Vanya, so no database change.

**Not included.** Snow on photos, cards or text links; sound; per-page switches.
