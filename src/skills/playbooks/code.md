## How to use this skill

Load this with the core when the task writes or reviews source code. The rules are F-10, F-11, F-12, P-09, P-10, P-12, and H-04.

<!-- rules -->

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

<!-- checks -->

## Checklist

- [ ] No banner, narration, label, end marker, or emoji comments.
- [ ] Every comment left explains why, a constraint, a warning, or a link.
- [ ] No empty catch, no stub, no debug output.
- [ ] No TODO left unmentioned in the handover.
- [ ] No secrets, no eval, no unsanitised HTML.
- [ ] Build, tests, and linter were run, and the results are reported.
- [ ] The diff contains only what the task needs.
