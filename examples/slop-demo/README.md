# Slop demo

This folder is deliberately bad. It is a small landing page for a fictional shop, written the way an AI agent writes when nobody is checking: the default gradient, glass on every surface, three identical steps, invented social proof, a fake terminal, and code with banners, stubs, and a secret.

It exists so that you can see what `fiai scan` reports before you point it at your own work.

## Run it

From the project root:

```sh
node bin/fiai.mjs scan examples/slop-demo --no-baseline
```

Or, with the package installed:

```sh
npx fiai scan examples/slop-demo --no-baseline
```

You should see 75 findings: 24 errors, 44 warnings, and 7 notes.

## What each file shows

| File | Findings |
|---|---|
| `index.html` | Em dashes and emoji in headings, empty adjectives, generic calls to action, invented numbers and claims, a made-up testimonial, sample names, dead links, a fake terminal, and controls with no accessible name. |
| `styles.css` | The blue-to-purple gradient, stacked glass and glow, pill corners, a grid background, a default typeface, an endless animation with no reduced-motion rule, a fixed width, small type, small tap targets, removed focus, and hover-only content. |
| `app.js` | A banner comment, a restated comment, narration, a hard-coded secret, an empty catch, unsafe HTML, `eval`, a timer called with a string, and a TODO. |

## Notes

- The demo has no direction file and no evidence ledger, so the project checks report that too. That is the point: without direction the result is a draft.
- `console.log` is not reported here. The scanner treats `examples/`, `scripts/`, `bin/`, and `tools/` as places where printing is the job. Scanning the folder as its own project (`fiai scan --root examples/slop-demo`) reports one more finding, `code/debug-leftover` on the `console.log` in `app.js`, because the path no longer sits under `examples/`. That is 76.
- The secret in `app.js` is fake. It is there so that `code/hardcoded-secret` has something to find.

## Fixing it

`fiai fix` repairs the mechanical findings (the em dashes and the emoji in headings). The rest needs a person: real numbers with sources, a real quote, a direction file, and a layout that is not a template.
