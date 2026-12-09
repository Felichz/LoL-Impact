# Design: LoLImpact

Every view answers three questions in order: how much and how sure (the verdict and one large win chance), where (lane effects on the Rift), when (the timeline and the lanes head to head).

The one gesture: picking a minute, anywhere, moves the map's strokes, the large figure, its range, the timeline's playhead and the order of the lanes together, in 260 ms. Nothing moves on load, and under `prefers-reduced-motion` the change is instant.

Tokens live in `frontend/src/styles/base.css`. Dark is the default; `data-theme="light"` remaps them all.

## Color

- **Blue (`--you`)** is always your team, ahead, a win. **Red (`--rival`)** is always the rival, behind, a loss. This holds on the red side too: your base is drawn blue, and the labels give the real side.
- **Ink** marks selection and focus. There is no accent color.
- **Doubt:** an effect whose 95% range covers zero loses its side's color. It is dashed on the map, hatched in bars, and says "not sure".
- Color is never alone: results, sides and standings carry their word or a sign.

## Type

- **Schibsted Grotesk** (`--voice`): titles, the verdict, prose, figures.
- **Overpass** (`--label`): small labels, axes, ranges.
- Labels are sentence case. No uppercase eyebrows, no monospace.

## The Rift

- `frontend/tools/trace-rift.mjs` traces Riot's minimap texture (`tools/rift.json`), and `rift-data.mjs` writes `src/lib/riftData.ts`. Geometry and label spots are in `src/lib/rift.ts`.
- Each lane takes the color of the team it helped, as thick as the win chance it moved; the lighter sleeve is the margin of error. The jungle is four rings.
- Pins and labels have fixed spots per role and side, so they never collide. A matchup too long for its spot falls back to the lane's name.
- "You" is the pin with the ink ring and tag. A dashed ring is the rival's confirmed win condition.
- Lanes are buttons: click, or focus and press Enter, to read one.

## Layout

- 1180px and up: games rail, Rift, verdict and figure; then what to focus on, the timeline and the lanes at full width.
- Below that: the games become a strip on top, and the rest follows in one column, verdict first.
- Sections are separated by 2px rules, not cards. Corners are 0 to 2px. No shadows, gradients, blur or glow.

## Copy

- Plain words: "win chance", "sure / not sure", never "pp".
- English and Spanish; every component has to hold both lengths. Spanish uses a decimal comma.
- No em-dashes.
