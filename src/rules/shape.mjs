// Stage 2 · Shape: give the work a point of view.

export const shapeRules = [
  {
    id: 'S-01',
    title: 'Direction first',
    tier: 'must',
    scopes: ['interface'],
    rule:
      'Before visual work, read the direction file. If it does not exist, ask for it or write a draft and label the result as a draft without direction.',
    why:
      'A filter can remove the generic, but it cannot decide what this product should feel like.',
    fails: ['A finished-looking page with no direction and no note that it is a draft.'],
    passes: [
      'The page follows the direction file.',
      'A draft, clearly labelled, with the questions needed to finish it.',
    ],
  },
  {
    id: 'S-02',
    title: 'One focal point per view',
    tier: 'reasoned',
    scopes: ['interface'],
    rule:
      'Each view has one primary message or action. Everything else is clearly subordinate. If two things compete, neither wins.',
    why: 'A page with three equal calls to action has none.',
    fails: ['Two primary buttons of equal weight in the hero.'],
    passes: ['One primary action, one secondary, and a clear reading order.'],
  },
  {
    id: 'S-03',
    title: 'Rhythm, not repetition',
    tier: 'tidy',
    scopes: ['interface'],
    rule:
      'Vary composition, density, and scale between sections. Identical card grids, identical spacing, and alternating backgrounds are not rhythm.',
    why: 'Repetition reads as a template; rhythm reads as a decision.',
    fails: ['Six sections that are each a centred title and a three-card grid.'],
    passes: ['A page that moves: dense, then open, then focused.'],
  },
  {
    id: 'S-04',
    title: 'Type with intent',
    tier: 'reasoned',
    scopes: ['interface'],
    rule:
      'Choose typeface, scale, and line length for the voice and the reading task. A common typeface is fine when it is a decision; record it in the direction file.',
    why:
      'The default font is the same on every generated page, so it says nothing about this one.',
    fails: ['A display typeface chosen because it was the default.'],
    passes: ['The typeface named in the direction file, used with a clear scale.'],
  },
  {
    id: 'S-05',
    title: 'Color has roles',
    tier: 'tidy',
    scopes: ['interface'],
    rule:
      'Every color has a role: surface, text, border, accent, or state. A hard-coded color outside the palette in the direction file needs a reason.',
    why:
      'Color without a role drifts, and drift is what makes a page look assembled rather than designed.',
    fails: ['A one-off #7c3aed in a single component.'],
    passes: ['A color token from the palette, or a state color with a reason.'],
  },
  {
    id: 'S-06',
    title: 'Spacing on a scale',
    tier: 'tidy',
    scopes: ['interface'],
    rule:
      'Spacing and sizes come from a small scale. Arbitrary values are a smell, not a style.',
    why:
      'Consistent spacing is the cheapest way to make a page feel deliberate.',
    fails: ['Padding of 13px, 27px, and 41px in three neighbouring cards.'],
    passes: ['A scale of four or five steps, used everywhere.'],
  },
  {
    id: 'S-07',
    title: 'Real content or honest placeholder',
    tier: 'must',
    scopes: ['copy'],
    rule:
      'Use the real copy when you have it. When you do not, write a placeholder that says what is needed, in the copy itself. Never write plausible filler.',
    why:
      'Plausible filler gets shipped by accident; a placeholder cannot.',
    fails: ['A paragraph of invented product history.'],
    passes: ['[DESCRIPTION: one sentence on what this does and for whom].'],
  },
  {
    id: 'S-08',
    title: 'Voice follows direction',
    tier: 'reasoned',
    scopes: ['copy'],
    rule:
      'Write in the voice and vocabulary of the direction file. Replace generic calls to action and empty adjectives with what the action or the thing actually is.',
    why:
      'Generic words are interchangeable between products, so they describe none of them.',
    fails: ['"Get Started", "Learn More", "Start Now", "the ultimate solution".'],
    passes: ['"Create your first order", "See a sample invoice".'],
  },
  {
    id: 'S-09',
    title: 'Plain punctuation',
    tier: 'must',
    scopes: ['copy'],
    rule:
      'In copy you write, do not use the em dash as sentence punctuation; use a comma, colon, period, semicolon, or parentheses. No emoji in headings. No all-caps words for emphasis.',
    why:
      'These are the surface marks of machine-written text. They are easy to avoid, and they change how the page reads.',
    fails: ['"Fast, secure — and built for teams."', 'A rocket emoji in the H1.'],
    passes: ['"Fast, secure, and built for teams."'],
  },
  {
    id: 'S-10',
    title: 'Not sterile',
    tier: 'must',
    scopes: ['interface', 'copy'],
    rule:
      'Clean but lifeless is a failure. The result carries at least one specific, ownable detail from the product or the direction: a phrase, a shape, a relationship, a rhythm. Name it in the verdict. If you cannot name it, it is not there.',
    why:
      'Removing slop leaves a void. A page with no character is as obviously generated as a page full of gradients.',
    fails: ['A grey page with a headline and two buttons and nothing else.'],
    passes: ['A page whose layout, words, and one detail could only belong to this product.'],
  },
]
