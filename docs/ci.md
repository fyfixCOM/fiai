# CI and hooks

The scanner exits with 1 when the gate fails, so it drops into any pipeline without a wrapper.

## GitHub Actions

```yaml
name: fiai
on: [push, pull_request]

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: fyfixCOM/fiai@main
        with:
          severity: error
```

Or run the CLI directly:

```yaml
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npx --yes @fyfix/fiai scan --severity error
```

`--severity error` reports only errors, which is what the gate fails on by default. To fail on warnings as well, set `gate.failOn` to `warning` in the config. To see them without failing the build, run the scan again with `--format markdown` and no `--severity`.

## Code scanning with SARIF

```yaml
      - run: npx --yes fiai scan --format sarif > fiai.sarif
        continue-on-error: true
      - uses: github/codeql-action/upload-sarif@v3
        with:
          sarif_file: fiai.sarif
```

The SARIF file lists every check as a rule, so code scanning shows the rule summary next to each finding. Fingerprints are stable for the same finding in the same place.

## Only what changed

```sh
fiai scan --changed   # files changed since the last commit, plus untracked files
fiai scan --staged    # files staged for the commit
fiai scan --base origin/main   # only the findings that are not already in a branch
```

The first two need a git repository, and respect the exclude list and `.gitignore`. `--changed` and `--staged` together scan the staged files.

`--base` is the one for a pull request: it scans the base ref in a temporary worktree and reports only what is new, with no baseline file. The ref must exist locally, so fetch the branch first:

```yaml
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - run: npx --yes fiai scan --base origin/main
```

`--base` cannot be combined with `--changed` or `--staged`.

## Annotations on a pull request

```yaml
      - run: npx --yes fiai scan --format github
```

Every finding becomes a GitHub workflow command (`::error`, `::warning`, or `::notice`) with the file, line, and column, so it shows on the diff of the pull request. The job still fails when the gate fails. Add `--severity error` when only errors should annotate.

## Pre-commit hook

```sh
fiai hook             # install
fiai hook uninstall   # remove
```

The hook scans the staged files at `--severity error` and blocks the commit when the gate fails on an error. It is written between two marker comments (`# fiai:start` and `# fiai:end`), so an existing hook is kept. It runs `fiai` when the binary is on the path, and `npx --yes fiai` otherwise. Run it from the root of a repository: it needs `.git/hooks`.

## Baseline on an existing project

A project with existing findings can accept them once:

```sh
fiai baseline
git add .fiai/baseline.json
```

From then on the gate fails only on findings that were not in the baseline. Rebuild the baseline deliberately, not to quiet a new finding.

## Other pipelines

```sh
fiai scan --format json > fiai.json
fiai scan --format markdown > fiai.md
fiai scan --format github
fiai scan --quiet
```

`--quiet` prints one line: the counts and the gate. The exit code is the same in every format.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | The gate passed. |
| 1 | The gate failed. |
| 2 | The command was wrong: an unknown format, an unknown severity, an unknown agent or skill, or `--changed` outside a git repository. |
