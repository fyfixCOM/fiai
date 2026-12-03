// Stage 1 · Filter: remove what has no reason to exist.
// Each rule is the single source of truth for the rulebook, the skills, the
// docs, and the `fiai rules` command. Machine checks link back by rule id.

export const filterRules = [
  {
    id: 'F-01',
    title: 'Nothing is invented',
    tier: 'must',
    scopes: ['copy', 'proof'],
    rule:
      'Never create a name, logo, face, testimonial, award, certification, customer logo, or statistic that the user did not give you and that you cannot verify. If the brief lacks it, ask. If you cannot ask, insert a visible placeholder such as [LOGO], [NAME], or [NUMBER] and list it in the handover.',
    why:
      'Invented specifics are the most harmful kind of slop because they look real. A made-up customer logo or award is not a style problem; it is a trust and legal problem.',
    fails: [
      'A testimonial from "Dana, Head of Ops" that you wrote yourself.',
      'A row of five invented company logos under the hero.',
    ],
    passes: [
      'A placeholder that says what is missing: [TESTIMONIAL: ask the customer for one sentence].',
      'No social proof section at all.',
    ],
  },
  {
    id: 'F-02',
    title: 'Every number has a source',
    tier: 'must',
    scopes: ['copy', 'proof'],
    rule:
      'A number presented as fact comes from the user or from a source you actually opened. Record it in the evidence ledger with its source and the date you checked it. No source, no number.',
    why:
      'Numbers are the easiest thing for an agent to fabricate and the hardest for a reader to doubt. One invented statistic makes every other number on the page suspect.',
    fails: [
      '"10,000+ users" with nothing behind it.',
      '"3x faster" with no benchmark, no baseline, and no method.',
    ],
    passes: [
      '"12,400 orders in November" with a ledger entry that points at the dashboard.',
      'No numbers.',
    ],
  },
  {
    id: 'F-03',
    title: 'Every control works',
    tier: 'must',
    scopes: ['interface', 'code'],
    rule:
      'A button, link, toggle, input, or menu either does its job in the build you deliver or it is removed. No href="#", no handler that only logs, no form that only prevents default. A feature that is not built does not appear in primary navigation unless it is labelled as unavailable.',
    why:
      'A dead control is worse than a missing one: it teaches the user that the interface cannot be trusted.',
    fails: [
      '<a href="#">Pricing</a> on a site with no pricing page.',
      'onClick={() => console.log("clicked")} as the only behaviour of a button.',
    ],
    passes: [
      'A real destination or a real handler.',
      'The link is removed until the page exists.',
    ],
  },
  {
    id: 'F-04',
    title: 'No decoration pretending to be a product',
    tier: 'reasoned',
    scopes: ['interface'],
    rule:
      'A fake terminal, a typed-command hero, a skeleton "screenshot", or a mock dashboard is allowed only when it shows the real product or real data. Write the reason down.',
    why:
      'These props read as a product demo and carry no information. They are the most recognisable filler an agent produces.',
    fails: [
      'A terminal window typing "npm install" on a landing page for a product with no command line.',
    ],
    passes: [
      'The real output of the real command.',
      'A screenshot of the product, or nothing.',
    ],
  },
  {
    id: 'F-05',
    title: 'No default look',
    tier: 'reasoned',
    scopes: ['interface'],
    rule:
      'Gradient, glow, glass, pill radius, grid background, dark mode, and icon set are decisions. Use one only when it serves hierarchy, identity, or legibility, and name the reason in the verdict. A cluster of them with no reason is the default look.',
    why:
      'The defaults are the same for every product, so they erase identity. The technique is not the problem; the missing reason is.',
    fails: [
      'Blue-to-purple gradient, glow, glass cards, and a dot grid on one page because they look modern.',
    ],
    passes: [
      'One gradient that separates the hero from the page, with the reason recorded.',
      'A flat surface with a strong type scale and one accent.',
    ],
  },
  {
    id: 'F-06',
    title: 'No AI ornament',
    tier: 'reasoned',
    scopes: ['interface', 'copy'],
    rule:
      'Sparkles, magic wands, robots, and orbs are not a feature. Use them only where they are the real affordance of the product, and say why.',
    why:
      'They signal "AI" without saying what the product does, and every product in the category has the same ones.',
    fails: ['A sparkle icon on every button that mentions AI.'],
    passes: [
      'A label that says what the action does.',
      "The product's own icon for its own AI feature, used once.",
    ],
  },
  {
    id: 'F-07',
    title: 'Sections earn their place',
    tier: 'reasoned',
    scopes: ['interface', 'copy'],
    rule:
      'A section exists because the content needs it. "How it works" with exactly three steps, a logo bar, three pricing tiers, a four-column footer, and an FAQ of template questions are layouts, not content.',
    why:
      'Template sections walk the reader through a script that has nothing to do with this product.',
    fails: ['Three pricing tiers for a product with one plan.'],
    passes: [
      'One plan, one price, one paragraph.',
      'Three steps because the product really has three steps.',
    ],
  },
  {
    id: 'F-08',
    title: 'No cloned identity',
    tier: 'must',
    scopes: ['interface'],
    rule:
      'Do not reproduce the look of a well-known product, or of a reference the user did not ask you to copy. A reference is a direction for mood, not a template for pixels.',
    why:
      'A clone is generic in a different way: it belongs to someone else.',
    fails: [
      'A dashboard that looks like a specific popular product because that is what "a dashboard" looks like.',
    ],
    passes: ['The direction of this product applied to the same kind of screen.'],
  },
  {
    id: 'F-09',
    title: 'No filler text',
    tier: 'must',
    scopes: ['copy', 'code'],
    rule:
      'No lorem ipsum, no sample names, no TBD or TODO left as if it were final copy. If the real text is missing, mark it as a placeholder and list it in the handover.',
    why:
      'Filler hides the fact that the content was never written, and it ships.',
    fails: ['"John Doe, CEO at Acme" as a testimonial.', 'Lorem ipsum in a hero.'],
    passes: ['[HEADLINE: what the product does, in one line].'],
  },
  {
    id: 'F-10',
    title: 'No noise in code',
    tier: 'reasoned',
    scopes: ['code'],
    rule:
      'Remove comments, banners, emoji, and narration that add nothing. Keep a comment when it explains why, records a constraint, or warns about something the code cannot show.',
    why:
      'Noise comments make the real ones invisible, and they make the file look generated.',
    fails: [
      '// ===== Helpers ===== above a group of functions.',
      '// loop over the items above for (const item of items).',
    ],
    passes: ['// The API rejects batches over 500, so chunk before sending.'],
  },
  {
    id: 'F-11',
    title: 'No dead code presented as done',
    tier: 'must',
    scopes: ['code'],
    rule:
      'No empty catch blocks, no stubs that throw "not implemented", no debug logging left in shipped paths. If something is not implemented, say so in the handover instead of hiding it in the code.',
    why:
      'It looks finished and fails in production.',
    fails: ['catch (e) {}', 'throw new Error("Not implemented") in a delivered route.'],
    passes: ['The handler is implemented, or it is not in the diff and the handover says so.'],
  },
  {
    id: 'F-12',
    title: 'No silent patching',
    tier: 'must',
    scopes: ['code'],
    rule:
      'Edit source files directly. Do not rewrite source or styles with ad-hoc string-replace scripts, and do not touch files outside the task.',
    why:
      'Scripted patching leaves the repository in a state nobody can reproduce or review.',
    fails: ['A helper script that reads a CSS file, replaces strings, and writes it back to add a theme.'],
    passes: ['A direct edit to the stylesheet, in the diff, scoped to the task.'],
  },
]
