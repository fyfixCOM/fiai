// Stage 3 · Prove: show that it works and that it is true.

export const proveRules = [
  {
    id: 'P-01',
    title: 'Contrast',
    tier: 'must',
    scopes: ['access'],
    rule:
      'Text meets WCAG AA: 4.5:1 for body text and 3:1 for large text (24px regular, or 18.66px bold and above). Controls, meaningful icons, and focus indicators meet 3:1 against what is next to them.',
    why:
      'Low contrast is the most common accessibility defect in generated UI, and it is measurable.',
    fails: ['color: #9ca3af on #ffffff, a ratio of 2.5:1.'],
    passes: ['color: #4b5563 on #ffffff, a ratio of 7.6:1.'],
  },
  {
    id: 'P-02',
    title: 'Keyboard',
    tier: 'must',
    scopes: ['access'],
    rule:
      'Everything interactive can be reached with Tab in a sensible order and operated with the keyboard. Focus is always visible.',
    why:
      'A mouse-only interface excludes people and breaks automated testing.',
    fails: ['outline: none with no replacement.', 'A div with onClick, no role, and no tabindex.'],
    passes: ['A real button with a focus-visible ring.'],
  },
  {
    id: 'P-03',
    title: 'Semantics and names',
    tier: 'must',
    scopes: ['access'],
    rule:
      'Use real controls (button, a, input, label). Icon-only controls have an accessible name. Form fields have labels. Images have alt text, or alt="" when they are decorative.',
    why:
      'Assistive technology and keyboard users depend on the element and the name, not on the look.',
    fails: ['<img src="hero.jpg">', 'An icon button with no label.'],
    passes: ['<img src="hero.jpg" alt="A courier handing over a parcel">'],
  },
  {
    id: 'P-04',
    title: 'States',
    tier: 'must',
    scopes: ['access', 'interface'],
    rule:
      'Every control has hover, focus-visible, active, and disabled states. Every view that loads data has empty, loading, and error states.',
    why:
      'A screenshot only shows the happy path. Real use shows the rest.',
    fails: ['A list that renders nothing when there are no items.'],
    passes: ['An empty state that says what to do next.'],
  },
  {
    id: 'P-05',
    title: 'Responsive by construction',
    tier: 'must',
    scopes: ['responsive'],
    rule:
      'No horizontal overflow from 320px up. Layouts reflow instead of shrinking. Tap targets are at least 44 by 44 CSS pixels with space between them. Text can be scaled to 200%.',
    why:
      'Most visits are on phones, and a clipped page is a broken page.',
    fails: ['width: 1200px on a container.', 'A 24px icon button.'],
    passes: ['A fluid grid with a minimum column width, and targets of 44px or more.'],
  },
  {
    id: 'P-06',
    title: 'Touch parity',
    tier: 'must',
    scopes: ['responsive', 'access'],
    rule:
      'Nothing is available only on hover. Menus, tooltips, and actions have a tap and a keyboard path.',
    why: 'Hover does not exist on a phone.',
    fails: ['A table row that reveals its actions only on hover.'],
    passes: ['Actions that are always visible, or a menu that opens on tap and on focus.'],
  },
  {
    id: 'P-07',
    title: 'Motion respects the user',
    tier: 'must',
    scopes: ['interface', 'access'],
    rule:
      'Animation carries meaning, ends, and is reduced or removed under prefers-reduced-motion. No endless loops as decoration.',
    why:
      'Endless motion distracts, and for some people it causes real discomfort.',
    fails: ['A pulsing badge with no way to stop it.'],
    passes: ['A short transition, with a reduced-motion fallback.'],
  },
  {
    id: 'P-08',
    title: 'Performance budget',
    tier: 'reasoned',
    scopes: ['interface', 'responsive'],
    rule:
      'Images have an intrinsic size or an aspect ratio, the hero image is prioritised, fonts are subset and preloaded, and third-party scripts do not block rendering. Aim for LCP at or under 2.5s, CLS at or under 0.1, and INP at or under 200ms.',
    why:
      'A layout that shifts while loading looks broken, however good the design is.',
    fails: ['<img> with no width or height inside a card that loads late.'],
    passes: ['width, height, and fetchpriority="high" on the hero image.'],
  },
  {
    id: 'P-09',
    title: 'It runs',
    tier: 'must',
    scopes: ['code'],
    rule:
      'Before delivery, run the build, the tests, and the linter that the project has, and report the commands and their results. If you could not run them, say so.',
    why: 'Code that was never executed is a guess.',
    fails: ['"Done!" with no command output.'],
    passes: ['"npm test: 42 passing. npm run build: clean."'],
  },
  {
    id: 'P-10',
    title: 'Verify, do not assume',
    tier: 'must',
    scopes: ['code'],
    rule:
      'Do not call an API, a flag, or a path you have not seen in the codebase or the documentation. Read the source, or say you are unsure.',
    why:
      "Invented calls compile in the agent's head and fail in the browser.",
    fails: ['A method name that sounds right but does not exist in the installed version.'],
    passes: ['The call as it appears in the source you read.'],
  },
  {
    id: 'P-11',
    title: 'Every theme you ship works',
    tier: 'must',
    scopes: ['interface'],
    rule:
      'If a dark theme exists, every surface, text, border, and state is defined for it, and contrast holds in both themes.',
    why: 'A half-themed dark mode is a second set of bugs.',
    fails: ['A dark theme where muted text disappears on a dark card.'],
    passes: ['Both themes reviewed at every state, with contrast checked.'],
  },
  {
    id: 'P-12',
    title: 'Security basics',
    tier: 'must',
    scopes: ['code'],
    rule:
      'No secrets in source. No eval or new Function. No unsanitised HTML injection. External links that open a new tab set rel="noopener".',
    why:
      'These are the defects that turn a design problem into an incident.',
    fails: ['An API key in a config file.', 'dangerouslySetInnerHTML with user input.'],
    passes: ['A key from the environment, and sanitised content.'],
  },
]
