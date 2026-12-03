---
name: fiai-responsive
description: "fiai rules for small screens: reflow, tap targets, touch parity, and text scaling. Load with the core for responsive work."
---

# fiai-responsive

> Responsive

Depth for small screens: how layouts break on a phone, what to do instead, and a testing recipe that finds the breaks quickly.

## How to use this skill

Load this with the core when the task builds or reviews a page that will be used on a phone. The rule is P-05: no horizontal overflow from 320px up.

## Rules

### Stage 3 · Prove

Does it work, for everyone, and is it true? Show that it works and that it is true. Contrast, keyboard, states, responsiveness, performance, security, and sources.

#### P-05 · Responsive by construction

`MUST` · Absolute. One violation is a FAIL.

No horizontal overflow from 320px up. Layouts reflow instead of shrinking. Tap targets are at least 44 by 44 CSS pixels with space between them. Text can be scaled to 200%.

#### P-06 · Touch parity

`MUST` · Absolute. One violation is a FAIL.

Nothing is available only on hover. Menus, tooltips, and actions have a tap and a keyboard path.

#### P-08 · Performance budget

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

Images have an intrinsic size or an aspect ratio, the hero image is prioritised, fonts are subset and preloaded, and third-party scripts do not block rendering. Aim for LCP at or under 2.5s, CLS at or under 0.1, and INP at or under 200ms.

## Patterns

### Desktop-first leftovers
- **Sign:** fixed pixel widths, `min-width` on containers, content that only fits above 1200px.
- **Why:** the layout was designed on a wide screen and then shrunk.
- **Fix:** fluid widths with a `max-width`, and grid columns that collapse.

### The 100vh trap
- **Sign:** `height: 100vh` or `h-screen` on a hero or a full-screen panel.
- **Why:** on a phone, the browser bars are not part of 100vh, so the bottom is cut off.
- **Fix:** `100dvh`, or `min-height` with `svh`.

### Tiny type
- **Sign:** body text under 14px.
- **Why:** it is unreadable on a phone at arm's length.
- **Fix:** at least 16px for body text, in `rem`.

### Small targets
- **Sign:** icon buttons and chips under 44px.
- **Why:** fingers miss them.
- **Fix:** 44px or larger, or enough padding to reach it.

### Hover-only
- **Sign:** menus, tooltips, and row actions that appear on hover.
- **Why:** a phone has no hover.
- **Fix:** tap and focus do the same thing as hover (P-06).

### The wide table
- **Sign:** a multi-column table squeezed onto a phone.
- **Why:** either it scrolls sideways or the text is unreadable.
- **Fix:** on small screens, stack each row as a card, or show the two columns that matter.

### Navigation that eats the screen
- **Sign:** a sticky header and a sticky bottom bar that leave a small strip of content.
- **Why:** it takes the space the content needs.
- **Fix:** a compact header, and a menu that opens and closes.

### Breakpoints from devices
- **Sign:** breakpoints named for specific phones.
- **Why:** devices change; content does not.
- **Fix:** put a breakpoint where the content starts to look wrong.

## A testing recipe

1. Set the viewport to 320px wide. Scroll the page horizontally. Anything moving sideways is a defect.
2. Try 375px, 768px, 1024px, and 1440px. Check that the layout changes where the content needs it.
3. Zoom to 200% at 375px. Check for clipped text and overlapping controls.
4. Rotate to landscape. Check that the height is not the constraint.
5. Tap every control with a finger, not a mouse.

## Machine checks

These run in `fiai scan`. The scanner proves the mechanical rules; it does not replace judgement.

| Check | Severity | Rule | What it catches |
|---|---|---|---|
| `resp/fixed-width` | warning | P-05 | Fixed width wider than a small phone. |
| `resp/small-type` | warning | P-05 | Font size below 14px. |
| `resp/small-target` | warning | P-05 | Tap target smaller than 44px. |
| `resp/viewport-height` | info | P-05 | 100vh, which is taller than the visible area on mobile browsers. |
| `resp/hover-only` | warning | P-06 | Content that appears only on hover. |

## Checklist

- [ ] No horizontal scroll at 320px.
- [ ] No fixed width above 320px outside a min-width media query.
- [ ] Body text is at least 16px and scales.
- [ ] Tap targets are at least 44px.
- [ ] Nothing is available only on hover.
- [ ] Tables and data views have a small-screen form.
- [ ] Full-height sections use dvh or svh.
- [ ] Navigation leaves room for content.
