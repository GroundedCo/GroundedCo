# Live weather: design

**Why.** The website shares the sky of a place the team chooses, without anyone having to switch it by hand.

**What visitors get** (looks chosen from `mockups/weather`)
- Sunny: palm shade sways over the home page photograph. Other pages stay plain.
- Every other kind shows on every customer page, never over `/admin`, and never blocks a tap, click or scroll:
  - Cloudy: small woollen clouds drift by; the pointer nudges them.
  - Rain: splashes off GROUNDED and the buttons, then drips from them.
  - Storm: slanting rain, with a soft flash and a bolt like yarn every 6 to 10 seconds.
  - Mist: gathers at the foot of the letters and the page.
  - Night: fireflies settle on the letters and buttons.
  - Snow (hill towns): the Snowfall effect, light.
- The home page hero says it in one quiet line, such as "It's raining where our rugs are made 27°C". The place is not named, so the place chosen in admin must be where the rugs are made. It shows with reduced motion too.
- Only the home photograph is toned to match. Rugs, yarn colours and text elsewhere keep their true colour.
- None for visitors who ask for reduced motion. If the weather cannot be read, no effect and the site is unchanged.

**What the team gets.** `/admin/weather`: on/off, the place (a list of Indian towns, or any coordinates), the weather there now, and links to see each kind on the site. Starts off. While Snowfall is running it replaces the weather.

**Approaches to the weather data**
1. *MET Norway (chosen).* Free, business use allowed with a credit, no account or key. Asks that the live site identify itself.
2. *Open-Meteo.* Free only for non-commercial use.
3. *A service with a key.* An account to run and a key to keep.

The server asks at most about twice an hour and keeps the hourly forecast, so it rides out short failures. Visitors' browsers never contact the weather service. It is the forecast for the current hour, not a reading from a weather station.

**Settings** are JSON in `site_pages` (slug `weather`), like Snowfall, so no database change.

**Not included.** Visitors' own location; sound; per-page switches.
