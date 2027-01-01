# Weather notes: design

**Why.** The hero says what the weather is where the rugs are made. A tap tells visitors what that means for the work, in the makers' own words.

**What visitors get.** When a note exists for the weather now, the line ends in a small plus and opens a cream card: above the line on wide screens, from the foot of the screen on phones. It gives the weather, temperature and humidity, the note, and a link to how the rugs are made. Esc or a tap outside closes it. With no note, the line stays plain.

**What the team gets.** On `/admin/weather`, one box for each kind of weather, and one for very hot days (35°C and above while sunny or cloudy; if empty, that weather's own note is used). All start empty.

**Rules.** No note is written by us: only facts confirmed by the people who make the rugs. Nothing should read as a delivery delay. "Our rugs", not "your rug", since most visitors have not ordered.

**Approaches**
1. *A card over the page (chosen).* The hero does not move, and it works by touch and keyboard.
2. *A page of its own.* Too much for two sentences.
3. *A tip on hover.* Does not work on phones.

**Settings** are kept with the weather settings (`site_pages`, slug `weather`), so no database change.

**Not included.** Notes about a customer's own order.
