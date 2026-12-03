# The direction file

fiai is a filter, not a style guide. It has no opinion about your colours, fonts, or layout. Those come from the product, through the direction file.

Without one, the scanner reports `direction/missing` on any project that has interface files, and the agent treats the result as a draft. With one, the scanner can tell a deliberate choice from a default: a typeface that is declared is fine, and a colour that is in the palette is fine.

## Where it lives

`fiai.direction.md` in the project root, or the path in `direction` in the config. `fiai init` writes a starter.

## Format

Markdown with YAML front matter. The scanner reads the front matter; the agent reads the whole file.

```markdown
---
name: Northwind Freight
voice: plain, direct, no exclamation marks
audience: operations leads at small courier companies
language: en
palette:
  surface: "#ffffff"
  ink: "#111827"
  muted: "#4b5563"
  accent: "#c2410c"
type:
  display: Fraunces
  text: Inter
motion: subtle
---

# Direction

Northwind Freight is dispatch software for couriers with five to fifty riders.

It must never feel like an enterprise dashboard. The person reading it is
in a warehouse, on a phone, with one hand free.

One detail that could only belong here: every screen answers "where is the
parcel now?" before it answers anything else.
```

## Fields the scanner reads

| Field | Read by | Meaning |
|---|---|---|
| `palette` | `ui/palette-drift` | Every colour value in the map becomes an allowed colour. CSS custom properties that hold a colour are added too. |
| `type` | `ui/default-font` | Every typeface name in the map is treated as a decision, so a default typeface that is declared is not reported. |
| `language` | the agent | The language of the copy. |
| `voice` | the agent | How the product talks. |

Everything else is for the agent and for you.

## Writing a good one

- **Name the product in one sentence.** If you cannot, the direction is not ready.
- **Say what it must never feel like.** That is the half a model cannot guess.
- **Name one ownable detail.** A rhythm, a shape, a habit of the product that a competitor could not copy without lying.
- **Keep the palette small.** Four or five roles. Every extra colour is a decision nobody made.
- **Choose type for a reason.** "It is the default" is not a reason; "it is the one our print labels use" is.

## When there is no file

Ask for one, or write a draft and label the work as a draft. Do not invent a brand to fill the gap: a made-up palette is the same kind of problem as a made-up testimonial.
