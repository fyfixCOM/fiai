## How to use this skill

Load this with the core when the task builds or reviews a page that will be used on a phone. The rule is P-05: no horizontal overflow from 320px up.

<!-- rules -->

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

<!-- checks -->

## Checklist

- [ ] No horizontal scroll at 320px.
- [ ] No fixed width above 320px outside a min-width media query.
- [ ] Body text is at least 16px and scales.
- [ ] Tap targets are at least 44px.
- [ ] Nothing is available only on hover.
- [ ] Tables and data views have a small-screen form.
- [ ] Full-height sections use dvh or svh.
- [ ] Navigation leaves room for content.
