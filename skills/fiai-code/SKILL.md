---
name: fiai-code
description: "fiai rules for source code: comment hygiene, stubs, debug leftovers, secrets, and diff discipline. Load with the core when writing or reviewing code."
---

# fiai-code

> Code

Depth for source code: which comments earn their place, which stubs and leftovers must go, and how to keep a diff reviewable.

## How to use this skill

Load this with the core when the task writes or reviews source code. The rules are F-10, F-11, F-12, P-09, P-10, P-12, and H-04.

## Rules

### Stage 1 · Filter

Does this belong here at all? Remove what has no reason to exist. Invented facts, dead controls, default looks, filler text, and noise in code.

#### F-03 · Every control works

`MUST` · Absolute. One violation is a FAIL.

A button, link, toggle, input, or menu either does its job in the build you deliver or it is removed. No href="#", no handler that only logs, no form that only prevents default. A feature that is not built does not appear in primary navigation unless it is labelled as unavailable.

#### F-09 · No filler text

`MUST` · Absolute. One violation is a FAIL.

No lorem ipsum, no sample names, no TBD or TODO left as if it were final copy. If the real text is missing, mark it as a placeholder and list it in the handover.

#### F-10 · No noise in code

`REASONED` · Allowed with a reason. Keep it only with a one-line reason in the verdict.

Remove comments, banners, emoji, and narration that add nothing. Keep a comment when it explains why, records a constraint, or warns about something the code cannot show.

#### F-11 · No dead code presented as done

`MUST` · Absolute. One violation is a FAIL.

No empty catch blocks, no stubs that throw "not implemented", no debug logging left in shipped paths. If something is not implemented, say so in the handover instead of hiding it in the code.

#### F-12 · No silent patching

`MUST` · Absolute. One violation is a FAIL.

Edit source files directly. Do not rewrite source or styles with ad-hoc string-replace scripts, and do not touch files outside the task.

### Stage 3 · Prove

Does it work, for everyone, and is it true? Show that it works and that it is true. Contrast, keyboard, states, responsiveness, performance, security, and sources.

#### P-09 · It runs

`MUST` · Absolute. One violation is a FAIL.

Before delivery, run the build, the tests, and the linter that the project has, and report the commands and their results. If you could not run them, say so.

#### P-10 · Verify, do not assume

`MUST` · Absolute. One violation is a FAIL.

Do not call an API, a flag, or a path you have not seen in the codebase or the documentation. Read the source, or say you are unsure.

#### P-12 · Security basics

`MUST` · Absolute. One violation is a FAIL.

No secrets in source. No eval or new Function. No unsanitised HTML injection. External links that open a new tab set rel="noopener".

### Stage 4 · Hand over

Can the user check what I claim? Report honestly. Verdict, evidence, reasons, assumptions, and what was not done.

#### H-04 · Scoped diff

`TIDY` · Consistency and craft. Fix it unless you have a reason.

No unrelated reformatting, no generated artefacts unless asked, no lockfile churn without need.

## Comments that add nothing

### Banners
A line of repeated punctuation between sections. The structure is already visible from the code.

### Restating the line below
`// get the user` above `const user = getUser()`. The comment says what the code says.

### Narration
`// Now we loop over the items`, `// This function returns the total`. It describes the work, not the reason.

### Labels
`// Imports`, `// Helpers`, `// Configuration`. A label is not a reason.

### End markers
`// end of function`, `// end if`. The braces already do this.

### Emoji
Emoji in comments and in log messages. They make the file look generated.

## Comments worth keeping

- **Why**, when the reason is not obvious: `// The API rejects batches over 500, so chunk before sending.`
- **A constraint**: `// Must run before the router mounts.`
- **A warning**: `// Do not make this async; the caller holds a lock.`
- **A link**: an issue, a specification, a discussion.
- **A non-obvious number**: where it comes from.

If a comment would survive renaming everything below it, it is probably restating.

## Stubs and leftovers

- An empty catch block. Handle the error, or say in a comment why it is safe to ignore.
- `throw new Error('Not implemented')` in something described as finished.
- `console.log`, `debugger`, or `print` used for debugging and left behind.
- A `TODO` that was never done. Do it, or list it in the handover as not done.
- A file changed by a string-replace script instead of an edit.

## Before you hand over

1. Run the project's build, tests, and linter. Report the commands and the results (P-09).
2. Read the diff. Is every changed line part of the task (H-04)?
3. Did you call anything you did not verify exists (P-10)?
4. Are there secrets, `eval`, or unsanitised HTML in the change (P-12)?

## Machine checks

These run in `fiai scan`. The scanner proves the mechanical rules; it does not replace judgement.

| Check | Severity | Rule | What it catches |
|---|---|---|---|
| `code/banner` | warning | F-10 | Separator banner in a comment. |
| `code/emoji-comment` | warning | F-10 | Emoji in a comment. |
| `code/restated-comment` | warning | F-10 | Comment that only restates the line below it. |
| `code/narration` | warning | F-10 | Comment that narrates the work or labels a section. |
| `code/todo` | info | F-11 | TODO, FIXME, or HACK left in a comment. |
| `code/empty-catch` | error | F-11 | Error swallowed by an empty catch block. |
| `code/not-implemented` | error | F-11 | Stub that throws "not implemented". |
| `code/debug-leftover` | info | F-11 | Debug logging left in the code. |
| `code/ai-signature` | warning | F-10 | Text that names an AI assistant as the author. |
| `code/hardcoded-secret` | error | P-12 | Secret written into the source. |
| `code/eval` | error | P-12 | eval, new Function, or a timer called with a string. |
| `code/unsafe-html` | warning | P-12 | HTML injected without sanitising. |

## Checklist

- [ ] No banner, narration, label, end marker, or emoji comments.
- [ ] Every comment left explains why, a constraint, a warning, or a link.
- [ ] No empty catch, no stub, no debug output.
- [ ] No TODO left unmentioned in the handover.
- [ ] No secrets, no eval, no unsanitised HTML.
- [ ] Build, tests, and linter were run, and the results are reported.
- [ ] The diff contains only what the task needs.
