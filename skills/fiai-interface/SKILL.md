---
name: fiai-interface
description: "fiai rules for interface work: layout, color, type, components, motion, and page performance. Load with the core when building or editing any UI."
---

# fiai-interface

> Interface

Depth for visual work: the patterns that make an interface read as generic, and what to do instead. The rules are in the core; this skill is the catalogue.

## How to use this skill

Load this with the core when the task builds or edits an interface. Each entry below has the sign, why it reads as generic, and what to do instead. One occurrence is not a defect. A cluster with no reason is.

## Rules

### Stage 1 · Filter

Does this belong here at all? Remove what has no reason to exist. Invented facts, dead controls, default looks, filler text, and noise in code.

#### F-03 · Every control works

`MUST` · Absolute. One violation is a FAIL.

A button, link, toggle, input, or menu either does its job in the build you deliver or it is removed. No href="#", no handler that only logs, no form that only prevents default. A feature that is not built does not appear in primary navigation unless it is labelled as unavailable.

#### F-04 · No decoration pretending to be a product

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

A fake terminal, a typed-command hero, a skeleton "screenshot", or a mock dashboard is allowed only when it shows the real product or real data. Write the reason down.

#### F-05 · No default look

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

Gradient, glow, glass, pill radius, grid background, dark mode, and icon set are decisions. Use one only when it serves hierarchy, identity, or legibility, and name the reason in the verdict. A cluster of them with no reason is the default look.

#### F-06 · No AI ornament

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

Sparkles, magic wands, robots, and orbs are not a feature. Use them only where they are the real affordance of the product, and say why.

#### F-07 · Sections earn their place

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

A section exists because the content needs it. "How it works" with exactly three steps, a logo bar, three pricing tiers, a four-column footer, and an FAQ of template questions are layouts, not content.

#### F-08 · No cloned identity

`MUST` · Absolute. One violation is a FAIL.

Do not reproduce the look of a well-known product, or of a reference the user did not ask you to copy. A reference is a direction for mood, not a template for pixels.

### Stage 2 · Shape

Could this belong to any product, or does it belong to this one? Give the work a point of view. Direction, focus, rhythm, type, color, and voice come from the product, not from the average of everything.

#### S-01 · Direction first

`MUST` · Absolute. One violation is a FAIL.

Before visual work, read the direction file. If it does not exist, ask for it or write a draft and label the result as a draft without direction.

#### S-02 · One focal point per view

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

Each view has one primary message or action. Everything else is clearly subordinate. If two things compete, neither wins.

#### S-03 · Rhythm, not repetition

`TIDY` · Consistency and craft. Fix it unless you have a reason.

Vary composition, density, and scale between sections. Identical card grids, identical spacing, and alternating backgrounds are not rhythm.

#### S-04 · Type with intent

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

Choose typeface, scale, and line length for the voice and the reading task. A common typeface is fine when it is a decision; record it in the direction file.

#### S-05 · Color has roles

`TIDY` · Consistency and craft. Fix it unless you have a reason.

Every color has a role: surface, text, border, accent, or state. A hard-coded color outside the palette in the direction file needs a reason.

#### S-06 · Spacing on a scale

`TIDY` · Consistency and craft. Fix it unless you have a reason.

Spacing and sizes come from a small scale. Arbitrary values are a smell, not a style.

#### S-10 · Not sterile

`MUST` · Absolute. One violation is a FAIL.

Clean but lifeless is a failure. The result carries at least one specific, ownable detail from the product or the direction: a phrase, a shape, a relationship, a rhythm. Name it in the verdict. If you cannot name it, it is not there.

### Stage 3 · Prove

Does it work, for everyone, and is it true? Show that it works and that it is true. Contrast, keyboard, states, responsiveness, performance, security, and sources.

#### P-04 · States

`MUST` · Absolute. One violation is a FAIL.

Every control has hover, focus-visible, active, and disabled states. Every view that loads data has empty, loading, and error states.

#### P-07 · Motion respects the user

`MUST` · Absolute. One violation is a FAIL.

Animation carries meaning, ends, and is reduced or removed under prefers-reduced-motion. No endless loops as decoration.

#### P-08 · Performance budget

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

Images have an intrinsic size or an aspect ratio, the hero image is prioritised, fonts are subset and preloaded, and third-party scripts do not block rendering. Aim for LCP at or under 2.5s, CLS at or under 0.1, and INP at or under 200ms.

#### P-11 · Every theme you ship works

`MUST` · Absolute. One violation is a FAIL.

If a dark theme exists, every surface, text, border, and state is defined for it, and contrast holds in both themes.

## Patterns

### The default gradient
- **Sign:** blue to purple, purple to pink, or indigo to cyan as the main color treatment, or a blurred color orb behind the hero.
- **Why:** it is the same on every generated page, so it says "no brand" before anything else is read.
- **Instead:** take color from the direction file. Keep a gradient only where it separates one level from another, and record the reason (F-05).

### Glass on everything
- **Sign:** backdrop blur on the navbar, the cards, the modal, and the sidebar at once.
- **Why:** when every surface is frosted, nothing is in front, and the page loses its depth.
- **Instead:** one blurred surface at most, where something really floats over content.

### Glow as emphasis
- **Sign:** colored shadow on cards, buttons, badges, and icons at the same time.
- **Why:** emphasis that is everywhere is no emphasis.
- **Instead:** reserve glow for the one thing that is alive, such as a live status.

### The pill-everything radius
- **Sign:** buttons, inputs, cards, badges, and modals all fully rounded.
- **Why:** one radius on every element makes a page look like a set of stickers.
- **Instead:** a small radius scale: one value for controls, one for containers.

### The grid and the dots
- **Sign:** a faint grid, blueprint lines, or a dot pattern behind the hero.
- **Why:** it is decoration with no job, and it is on a thousand landing pages.
- **Instead:** plain space, or a texture that belongs to the product.

### Dark by default
- **Sign:** a dark page because it looks technical, with no brand reason.
- **Why:** it is a mood chosen by the model, not by the product.
- **Instead:** follow the direction file. If both themes ship, both are complete (P-11).

### Card grid sameness
- **Sign:** a grid of identical cards, same size, same icon position, same length of text.
- **Why:** it is the layout the model reaches for when it has nothing to say about hierarchy.
- **Instead:** let the content decide: one large item and two small ones, a list, a table, a single statement.

### Three steps, always
- **Sign:** "How it works" as three numbered circles.
- **Why:** three is the number of steps the model picks, whatever the product does.
- **Instead:** the real number of steps, in the order they happen, with the actual labels.

### The logo bar
- **Sign:** a row of company logos under the hero.
- **Why:** with real logos it is proof; with invented ones it is a lie. Most generated ones are invented.
- **Instead:** real customers, named, with permission. Otherwise nothing.

### Pricing theatre
- **Sign:** three tiers with the middle one highlighted and a "Most popular" badge.
- **Why:** it is a template applied before anyone knows the pricing.
- **Instead:** the real plans. If there is one plan, say so.

### The fake terminal
- **Sign:** a terminal window with typed commands as the hero image.
- **Why:** it shows a command line, not the product.
- **Instead:** the real output of the real command, or the product itself (F-04).

### The eyebrow badge
- **Sign:** a small pill above the headline that repeats the headline, such as "New", "AI-powered", or "Beta".
- **Why:** it adds a line of noise in the most valuable space on the page.
- **Instead:** put the information in the headline, or leave it out.

### Sparkles and robots
- **Sign:** a sparkle, wand, or robot icon wherever AI is mentioned.
- **Why:** it is ornament standing in for a feature.
- **Instead:** say what the feature does (F-06).

### Arrows on everything
- **Sign:** a small arrow on every button and link.
- **Why:** it is decoration that implies movement where there is none.
- **Instead:** arrows only where they carry meaning, such as a next step or an external link.

### Motion for its own sake
- **Sign:** every element fades up, floats, or pulses, and the page never settles.
- **Why:** it hides a static layout and ignores the user's motion setting.
- **Instead:** one or two transitions that explain a change, with a reduced-motion fallback (P-07).

### The sterile page
- **Sign:** flat white, thin grey borders, a default font, a headline, two buttons, nothing else.
- **Why:** it is what is left when slop is removed and nothing is added. It is as obviously generated as a page full of gradients.
- **Instead:** one specific detail from the product: its words, its shape, its rhythm (S-10).

## The direction file

The direction file is the source of the point of view. It holds:

- **name**: the product.
- **voice**: how it talks.
- **audience**: who reads it.
- **palette**: surface, ink, accent, and any other named roles.
- **type**: the display and text typefaces.
- **motion**: none, subtle, or expressive.

If the file does not exist, ask for it, or write a draft and label the work as a draft (S-01).

## Machine checks

These run in `fiai scan`. The scanner proves the mechanical rules; it does not replace judgement.

| Check | Severity | Rule | What it catches |
|---|---|---|---|
| `ui/default-gradient` | warning | F-05 | Blue-to-purple gradient, the default look. |
| `ui/glass-stack` | warning | F-05 | Backdrop blur on many surfaces in one file. |
| `ui/glow-stack` | warning | F-05 | Coloured glow on many elements in one file. |
| `ui/pill-radius` | info | F-05 | Full-radius corners on many elements in one file. |
| `ui/grid-bg` | info | F-05 | Grid or dot pattern used as a background. |
| `ui/sparkle-icon` | warning | F-06 | Sparkle, wand, or robot used as an AI ornament. |
| `ui/fake-terminal` | warning | F-04 | Fake terminal or typed command presented as the product. |
| `ui/uniform-cards` | info | S-03 | The same card class repeated many times in one file. |
| `ui/default-font` | info | S-04 | Default typeface without a recorded decision. |
| `ui/palette-drift` | info | S-05 | Hard-coded color outside the palette in the direction file. |
| `ui/infinite-animation` | warning | P-07 | Animation that loops forever. |
| `ui/dead-link` | error | F-03 | Link with no destination. |
| `ui/noop-handler` | error | F-03 | Event handler that does nothing. |
| `perf/img-no-size` | warning | P-08 | Image with no intrinsic size, which shifts the layout while loading. |
| `perf/blocking-script` | warning | P-08 | External script that blocks rendering. |

## Checklist

- [ ] Direction file read, or the result is labelled as a draft.
- [ ] Every gradient, glow, glass, and pattern has a reason in the verdict.
- [ ] No section exists only because templates have it.
- [ ] Sections differ in composition; the page has rhythm.
- [ ] Type and color come from the direction file.
- [ ] One ownable detail is named.
- [ ] Motion is finite and has a reduced-motion fallback.
- [ ] Images have a size, the hero is prioritised, scripts do not block.
