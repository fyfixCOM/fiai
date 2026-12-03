## How to use this skill

Load this with the core when the task builds or edits an interface. Each entry below has the sign, why it reads as generic, and what to do instead. One occurrence is not a defect. A cluster with no reason is.

<!-- rules -->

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

<!-- checks -->

## Checklist

- [ ] Direction file read, or the result is labelled as a draft.
- [ ] Every gradient, glow, glass, and pattern has a reason in the verdict.
- [ ] No section exists only because templates have it.
- [ ] Sections differ in composition; the page has rhythm.
- [ ] Type and color come from the direction file.
- [ ] One ownable detail is named.
- [ ] Motion is finite and has a reduced-motion fallback.
- [ ] Images have a size, the hero is prioritised, scripts do not block.
