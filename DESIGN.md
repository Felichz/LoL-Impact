# Design: LoLImpact

A quiet instrument: near-black, hairlines, one typeface, and color only where it means something. The base is minimal; the care is in the small things listed below.

Every view answers three questions in order: how much and how sure (the verdict and one large win chance), where (lane effects on the Rift), when (the timeline and the lanes head to head).

The one gesture: picking a minute, anywhere, moves the map's strokes, the figure, its gauge, the playhead and the order of the lanes together. Under `prefers-reduced-motion` the change is instant.

Tokens live in `frontend/src/styles/base.css`. Dark is the default; `data-theme="light"` remaps them all.

## Color

- **Blue (`--you`)** is always your team, ahead, a win. **Red (`--rival`)** is always the rival, behind, a loss. This holds on the red side too.
- **The coin flip:** every line of win chance is blue above 50% and red below it (game list, minutes, timeline).
- **Ink** marks selection and focus. There is no accent color, and neutrals carry no green or purple.
- **Doubt:** an effect whose 95% range covers zero loses its side's color. It is dashed on the map, hatched in bars, and says "not sure".
- Color is never alone: results, sides and standings carry their word or a sign.

## Type

- **Mona Sans** for everything, 400 to 650, tight on titles. Its tabular figures look like another face: don't turn them on.
- **Geist Mono** only for axis figures and keys.
- Sentence case everywhere.

## Surfaces

- `.panel`: 16px corners, a hairline border, a brighter hairline inside the top edge, and an edge that catches light near the pointer (`App.svelte` sets `--mx`, `--my`).
- Wells (`--well`) are sunken: the map, inputs, segmented controls. Their thumb slides.
- The top of the page has a faint light and a dot grid that fades out.

## Details

- **Games:** a form strip (wins up, losses down), and each game's win chance as a small line.
- **Minutes:** buttons over the line they draw, with a sliding thumb.
- **Figure:** digits that roll, over a gauge of a hundred ticks; the lit ones are the 95% range, and they change in a wave from the value.
- **Rift:** ruler marks on its edges, an engraved shoreline, rings on the fountains. Picking a lane sends one pulse of light along it, toward the base it pushed. Hovering a lane dims the others and marks its row in the table, and the other way around.
- **Timeline:** the area to the coin flip, a ghost reading under the mouse, hatching over what the model doesn't read.
- **Theme:** opens as a circle from its button.

## The Rift

- `frontend/tools/trace-rift.mjs` traces Riot's minimap texture (`tools/rift.json`), and `rift-data.mjs` writes `src/lib/riftData.ts`. Geometry and label spots are in `src/lib/rift.ts`.
- Each lane takes the color of the team it helped, as thick as the win chance it moved; the lighter sleeve is the margin of error. The jungle is four rings.
- Pins and labels have fixed spots per role and side, so they never collide. A matchup too long for its spot falls back to the lane's name.
- "You" is the pin with the ink ring and tag. A dashed ring is the rival's confirmed win condition.
- Lanes are buttons: click, or focus and press Enter, to read one. The terrain has its own layer, so strokes repaint without it.

## Layout

- 1180px and up: games rail, Rift, verdict and figure; then what to focus on, the timeline and the lanes at full width.
- Below that: the games become a strip on top, and the rest follows in one column, verdict first.

## Copy

- Plain words: "win chance", "sure / not sure", never "pp".
- English and Spanish; every component has to hold both lengths. Spanish uses a decimal comma.
- No em-dashes.

## Don't

- No neon, glow, purple gradients or frosted cards. Blur is for the sticky header only.
- No motion that loops, apart from loading and the live dot.
- No decoration that could be read as data.
