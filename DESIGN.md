---
name: LoLImpact
description: What moved your ranked games, said in one plain sentence over the champion's art, with your team in blue, the rival in red and the model's doubt in plain sight.
colors:
  ground: "#0a0e14"
  paper: "#111823"
  paper-2: "#18212e"
  ink: "#eef0f3"
  ink-2: "#b4bcc8"
  ink-3: "#8b95a3"
  ash: "#5d6775"
  ash-soft: "#2a3341"
  rule: "#1f2835"
  rule-strong: "#334052"
  accent: "#c8aa6e"
  accent-ink: "#d9bf86"
  ally: "#4fa3ff"
  ally-ink: "#7db9ff"
  enemy: "#ff4e5f"
  enemy-ink: "#ff7d89"
typography:
  display:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(40px, 5vw, 64px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Geist Variable"
    fontSize: "clamp(22px, 2.6vw, 30px)"
    fontWeight: 700
    lineHeight: 1.2
  section:
    fontFamily: "Geist Variable"
    fontSize: "13px"
    fontWeight: 650
    letterSpacing: "0.08em"
    textTransform: uppercase
  body:
    fontFamily: "Geist Variable"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  figure:
    fontFamily: "Martian Mono Variable, ui-monospace, monospace"
    fontSize: "18-20px"
    fontWeight: 500
    fontVariation: "'wdth' 87.5"
  label:
    fontFamily: "Martian Mono Variable"
    fontSize: "11px"
    fontWeight: 500
    letterSpacing: "0.08em"
    textTransform: uppercase
rounded:
  control: "6px"
  card: "12px"
  icon: "22%"
  pill: "999px (nav only)"
spacing:
  card-padding: "22px 24px"
  section-gap: "24-28px"
  gutter: "clamp(16px, 2.4vw, 32px)"
  rail: "368px"
---

# Design System: LoLImpact

## Overview

LoLImpact should read as a League of Legends tool at a glance, the way a player knows the client: dark by default, champion art, blue for one side and red for the other, gold on what you press. What sets it apart from stat sites is unchanged: every view opens with its conclusion in one plain sentence, and every number carries its doubt (the grey band, the whisker, "sure / not sure").

This replaced an earlier "pale concrete" direction (light, monospace everywhere, one red accent that meant "good"). That direction read as a printed report, and its red clashed with the game's own convention, where red is the other side. Felix chose the change on 2026-12-06.

## Colors

All colors are CSS variables in `frontend/src/styles/base.css`. Dark is the default; `data-theme="light"` remaps every token. The theme toggle switches between the two and remembers the choice.

- **Ally blue** (`--ally`, text `--ally-ink`, tint `--ally-wash`): your team, "your team ahead", a win, positive lane effects, your team's bars in Draft and Live.
- **Enemy red** (`--enemy`, `--enemy-ink`, `--enemy-wash`): the rival, "rival ahead", a loss, negative lane effects, the rival's bars, the enemy win condition card.
- **Gold** (`--accent`, `--accent-ink`, `--accent-wash`): what you press and what you selected: primary buttons, the active nav pill, the selected node and minute in the chart, focus rings, section-title bars, "YOU" / "your lane" / "confirmed" chips, notices.
- **Neutrals:** `--ground` (page, with a soft blue and gold glow at the top), `--paper` (cards), `--paper-2` (hover, active row), `--ink` / `--ink-2` / `--ink-3` (text), `--rule` / `--rule-strong` (dividers, borders), `--ash` (strokes for "not sure", never text).

### Rules
- **Sides, not sentiment.** Blue and red always mean your team and the rival, as in the client. Gold never means a side.
- **Doubt is grey.** Anything the model can't confirm is drawn in ash, dashed, with a hollow node and the words "not sure", however large the number.
- **Never color alone.** Win/loss chips carry the word; standing chips say "Your team ahead / Rival ahead / Too close to call"; chart halves are captioned.

## Typography

- **Geist** for everything people read: titles, the verdict, section titles, buttons, nav, names, prose.
- **Martian Mono** (narrowed to 87.5%) only for figures and small labels: percentages, gold, KDA, minute ticks, axis labels, kickers.
- **Scale:** 11px is the floor (labels, chips). Body 15px, lists 14 to 14.5px, figures 18 to 20px, headline 22 to 30px, display 40 to 84px.

## Surfaces and layout

- **Cards** (`.card`): paper, 1px rule border, 12px radius, a soft shadow. Each section of a view is one card: the verdict, the chart, the lane ranking, the win conditions, the rival list, the details.
- **Champion art** comes from Data Dragon's splash images (`champions.splash(id)`): behind the match title (masked into the card from the right), faded behind each filled Draft slot, and very faint behind the onboarding sample chart. Art is always under a gradient so text stays on solid paper.
- **Team cards** (Draft): a 3px top border and a tinted header in the side's color, the unit said once in the header, five slots below.
- **Profile layout:** a 368px sticky rail (match list in one card, then "Your pattern") and the match on the right, up to 1000px wide.
- **Header:** sticky, blurred; the nav is a pill group whose active item is gold. The Riot ID form is hidden when the deployment has no Riot key.
- **Responsive:** paired teams stack under 1100px; onboarding and the profile go one column under 960px (list and match shown one at a time); under 640px slots and lane rows reflow, and the nav takes a full row.

## Components

- **Buttons:** 40px, 6px radius, Geist 650 uppercase. Primary is gold with dark text; ghost is a 1px outline that turns gold on hover. Disabled buttons go flat grey with a visible outline.
- **Match list:** a card of rows: "WIN" (blue tint) or "LOSS" (red tint) chip, a 40px champion icon, name, role · KDA · minutes, and the story word when there is a timeline.
- **Timeline (signature chart):** time left to right, your team's win chance bottom to top. The upper half is tinted blue and captioned "your team ahead", the lower half red and "rival ahead". The line is ink through ring nodes; the doubt is two grey bands; the selected node, value and minute turn gold with a vertical gold guide. A dashed segment runs to a blue (win) or red (loss) end node, captioned "WIN · MIN 31" on the minute row so it never collides with the last value.
- **Force bar:** a 6px rounded track. Confirmed effects are a solid bar in the side's color ending in a filled node; not-sure effects are a dashed grey line with a hollow node. A thin whisker shows the 95% range. Diverging from the center for lane effects (blue right, red left); one-sided from the left for conversion values (Draft, Live, win conditions).
- **Champion icon:** 22% radius, ring in `--rule-strong`, scaled 1.14 to crop Data Dragon's border.
- **Tooltip:** a `--paper-2` bubble with a rule border, tied to its trigger by a short gold line.

## Copy

- Plain words on screen: "win chance", "sure / not sure", never "pp", "taut" or "slack".
- Bilingual (English default, Spanish); every component must hold both lengths.
- Notes that come from the server start with a capital letter in the UI (`cap()` in `lib/format.ts`).

## Don't

- Don't use red for something good or blue for the rival.
- Don't use green; win and loss are blue and red, as in the client.
- Don't put text straight on champion art; keep a gradient to solid paper under it.
- Don't go below 11px or put running sentences in `--ink-3`.
- Don't add a color for decoration: gold is for actions and selection only.
