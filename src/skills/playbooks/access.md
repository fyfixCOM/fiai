## How to use this skill

Load this with the core when the task builds or reviews an interface. Most entries here are measurable: the machine checks catch the common cases, and the manual test at the end catches the rest.

<!-- rules -->

## Thresholds

| What | Needs |
|---|---|
| Body text | 4.5:1 against its background |
| Large text (24px regular, or 18.66px bold and up) | 3:1 |
| Controls, meaningful icons, focus indicators | 3:1 against what is next to them |
| Tap targets | 44 by 44 CSS pixels, with space between them |

## Patterns

### Grey on grey
- **Sign:** muted text on a light or dark surface that looks fine and measures between 2:1 and 4:1.
- **Why:** it is the most common defect in generated UI, and it is invisible to the person who chose the color.
- **Fix:** darken the text until the ratio is met. The scanner measures literal colors in CSS and the neutral Tailwind classes.

### Text on a gradient or a photo
- **Sign:** white text over a hero image or a gradient that is light in places.
- **Why:** the contrast changes across the image.
- **Fix:** a solid or darkened layer behind the text, or a text color that holds across the whole area.

### Focus removed
- **Sign:** `outline: none` or `outline-none` with nothing in its place.
- **Why:** a keyboard user cannot see where they are.
- **Fix:** a `:focus-visible` style with at least 3:1 contrast against the surface.

### A div that acts as a button
- **Sign:** `<div onClick>` with no role, no tabindex, and no key handler.
- **Why:** it cannot be focused, activated with a key, or announced.
- **Fix:** a real `<button>`.

### An icon with no name
- **Sign:** a button whose only child is an icon.
- **Why:** a screen reader announces "button" and nothing else.
- **Fix:** `aria-label` on the control, or text that is visually hidden.

### A field with no label
- **Sign:** a placeholder used as the label.
- **Why:** the placeholder disappears when the user types, and it is not a reliable name.
- **Fix:** a `<label for>`, or `aria-label` when a visible label cannot fit.

### Color as the only signal
- **Sign:** status shown only by red or green.
- **Why:** color-blind users and grayscale displays miss it.
- **Fix:** add text, an icon, or a shape.

### The missing states
- **Sign:** a list with no empty state, a button with no disabled state, a form with no error state.
- **Why:** the screenshot shows the happy path; real use does not.
- **Fix:** design the empty, loading, error, and disabled states as part of the component (P-04).

### Text that cannot grow
- **Sign:** fixed heights on text containers, and `font-size` in pixels on the root.
- **Why:** users who set a larger text size lose content.
- **Fix:** relative units, and containers that grow with their content.

### Motion with no off switch
- **Sign:** animation and no `prefers-reduced-motion` rule.
- **Why:** some users get motion sickness from it.
- **Fix:** a reduced-motion rule that removes non-essential motion (P-07).

## A manual test in five minutes

1. Unplug the mouse. Tab through the page. Can you reach everything, in order, and see where you are?
2. Press Enter or Space on every control. Does it work?
3. Zoom to 200%. Is anything cut off or overlapping?
4. Turn on a screen reader and read the page by headings, then by controls. Does each control say what it is?
5. Set the system to reduce motion. Does the page settle?

<!-- checks -->

## Checklist

- [ ] Body text at 4.5:1 or better, large text at 3:1 or better.
- [ ] Every control is reachable and operable by keyboard.
- [ ] Focus is visible everywhere.
- [ ] Controls are real elements with accessible names.
- [ ] Form fields have labels.
- [ ] Images have alt text, or `alt=""` when decorative.
- [ ] Status is never shown by color alone.
- [ ] Empty, loading, error, and disabled states exist.
- [ ] Text scales to 200% without loss.
- [ ] Reduced motion is respected.
