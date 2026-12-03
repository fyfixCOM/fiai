# Configuration

The scanner reads `fiai.config.json` from the project root. `fiai.config.mjs` works too, when you want to compute a value:

```js
export default {
  profile: 'product',
  exclude: ['**/node_modules/**', '**/dist/**', '**/vendor/**'],
}
```

Add `"$schema": "./node_modules/fiai/schema/fiai.config.schema.json"` to the JSON file and your editor will complete the keys. The full schema is in [../schema/fiai.config.schema.json](../schema/fiai.config.schema.json).

An unknown key, an unknown check id, or an unknown severity is reported as a warning and then ignored. The scan still runs.

## Settings

| Key | Default | What it does |
|---|---|---|
| `profile` | `"product"` | Which groups of checks run. See below. |
| `direction` | `"fiai.direction.md"` | Path to the direction file. |
| `evidence` | `"fiai.evidence.json"` | Path to the evidence ledger. |
| `include` | `["**/*"]` | Glob patterns of files to scan. |
| `exclude` | built-in list | Glob patterns of files to skip. |
| `maxFileBytes` | `524288` | Files larger than this are skipped. |
| `severities` | `{}` | Change the severity of a check, or switch it off with `"off"`. |
| `disable` | `[]` | Checks to switch off. |
| `lexicon.extra` | `[]` | Extra words to treat as empty adjectives. |
| `lexicon.allow` | `[]` | Words that are never flagged. |
| `lexicon.capsAllow` | `[]` | All-caps words that are names or acronyms. |
| `lexicon.packs` | `[]` | Paths to word packs: JSON files that add words to the lists. |
| `palette.allow` | `[]` | Extra brand colours, so `ui/palette-drift` does not report them. |
| `gate.failOn` | `"error"` | The lowest severity that makes the scan fail: `info`, `warning`, or `error`. |
| `gate.maxWarnings` | `null` | Fail when there are more warnings than this. |
| `baseline` | `".fiai/baseline.json"` | Path to the baseline file. |
| `cache` | `false` | Reuse the findings of files that have not changed. |

`exclude` replaces the built-in list, it does not add to it. The defaults are:

```json
[
  "**/node_modules/**", "**/.git/**", "**/dist/**", "**/build/**", "**/out/**",
  "**/coverage/**", "**/.next/**", "**/.nuxt/**", "**/.svelte-kit/**", "**/.turbo/**",
  "**/.cache/**", "**/vendor/**", "**/target/**", "**/__pycache__/**", "**/.venv/**",
  "**/venv/**", "**/*.min.*", "**/*.map", "**/package-lock.json", "**/pnpm-lock.yaml",
  "**/yarn.lock", "**/.fiai/**"
]
```

The scanner also honours `.gitignore`, and always skips `.git`, `node_modules`, and `.fiai`.

A path you name on the command line is scanned even when the exclude list or `.gitignore` would skip it, together with everything under it. That is how `fiai scan examples/slop-demo` works in this repository, where `examples/**` is excluded. A path that is not excluded keeps the excludes for whatever is under it, so `fiai scan .` is the same as `fiai scan`.

## Profiles

| Profile | Groups that run | For |
|---|---|---|
| `product` | copy, ui, a11y, resp, perf, code, proof, project | Interfaces, copy, and code. |
| `docs` | copy, code, proof | Prose and documentation. |
| `library` | code, proof | Source code with no interface. |

## Changing a check

```json
{
  "severities": {
    "copy/em-dash": "warning",
    "ui/grid-bg": "off"
  },
  "disable": ["code/todo"]
}
```

Run `fiai rules --checks` for the ids. `fiai rules <rule>` explains the rule behind a check.

## Suppressing one line

Put a comment on the line, or on the line above it:

```html
<p>Fast — simple</p> <!-- fiai-ignore copy/em-dash -->
<!-- fiai-ignore-next-line copy/em-dash -->
<p>Fast — simple</p>
```

`fiai-ignore` with no check id silences every check on that line. A suppression that hides a real problem is a decision, so say why in the comment beside it.

## The gate

The scan exits with code 1 when the gate fails:

- any finding at `gate.failOn` or above, or
- more warnings than `gate.maxWarnings`.

It exits with 0 when the gate passes and 2 when the command itself is wrong (an unknown format, an unknown severity, an unknown agent).

## The baseline

A project that already has findings can accept them once, and then fail only on new ones:

```sh
fiai baseline          # record the current findings
fiai scan              # passes, and says how many were suppressed
fiai baseline --clear  # forget them
```

A fingerprint is built from the check, the file, and the text of the finding, not its line number, so moving code does not break the baseline. The file is `.fiai/baseline.json`; commit it so that everyone shares the same starting point.

## Words

The word list is English and lives in `src/lexicon/en.json`. To change the scanner's vocabulary for one project, use `lexicon.extra`, `lexicon.allow`, and `lexicon.capsAllow` in the config rather than editing the package.

```json
{
  "lexicon": {
    "extra": ["synergy", "holistic"],
    "allow": ["premium"],
    "capsAllow": ["KPB"]
  }
}
```

## Word packs

A pack is a JSON file that adds words to the lists for one project. The path is relative to the config file:

```json
{
  "lexicon": {
    "packs": ["./words-health.json"]
  }
}
```

Every key is optional: `strong`, `soft`, `cta`, `vague`, `chatbot`, `claims`, `names`, and `caps`. A pack that is missing or malformed is reported as a warning, and the scan still runs. [examples/lexicon-packs/README.md](../examples/lexicon-packs/README.md) describes each key, and [../schema/fiai.lexicon-pack.schema.json](../schema/fiai.lexicon-pack.schema.json) is the schema.

The lists in the package are English. A pack for another language uses the same keys with the words of that language.

## The cache

`fiai scan --cache` stores the findings of each file in `.fiai/cache/scan.json` and reuses them on the next scan. An entry is reused when the file's content, the settings, and the project facts its checks read are unchanged. `"cache": true` in the config turns it on for every scan, and `--no-cache` skips it once.

`fiai cache` shows how many files are cached, and `fiai cache --clear` removes the file. The scanner always skips `.fiai/`, so the cache never produces findings.
