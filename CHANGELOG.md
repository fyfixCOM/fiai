# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 1.1.0 - 2026-12-03

### Added

- `fiai explain <check>`: one check with what it catches, how to fix it, and the rule it proves. `--json` prints the same facts.
- `fiai verdict [file]`: checks an agent's hand-over report against H-01 to H-03. `--template` prints the report to fill in, and `--json` prints the result.
- `fiai mcp`: an MCP server on standard input and output, with `fiai_scan`, `fiai_checks`, `fiai_explain`, `fiai_rules`, `fiai_fix`, and `fiai_verdict`.
- `fiai scan --base <ref>`: reports only the findings that are not already in a base ref, with no baseline file.
- `fiai scan --watch`: scans again whenever a file changes.
- `fiai scan --cache` and `fiai cache`: a per-file cache of findings in `.fiai/cache/scan.json`, and a command that shows or clears it.
- `--format github`: findings as GitHub workflow commands, so they annotate a pull request.
- `fiai playground`: one self-contained HTML page where you paste markup and read the findings in the browser. It is also generated at `playground/index.html`.
- Word packs: `lexicon.packs` adds words to the lists from JSON files, which is how a project uses another language. See `examples/lexicon-packs/`.
- Mechanical fixes for `a11y/button-no-type`, `a11y/img-no-alt`, and `a11y/target-blank`. Six checks are fixable in total.
- One line of advice on every check, shown by `fiai explain`.
- A schema for word packs: `schema/fiai.lexicon-pack.schema.json`.

### Changed

- The repository URL is `https://github.com/fyfixCOM/fiai`, in the package metadata, the plugin manifest, and the schemas.
- `fiai fix` lists the changes that need your decision instead of applying them silently.
- The test suite has 137 tests.

### Fixed

- `fiai rules | head` no longer crashes when the reader closes the pipe early.

## 1.0.0 - 2026-12-03

First release.

### Added

- The rule model: 40 rules in four stages (Filter, Shape, Prove, Hand over), each with a tier (MUST, REASONED, TIDY).
- Eight agent skills generated from the rule source: `fiai`, `fiai-interface`, `fiai-copy`, `fiai-access`, `fiai-responsive`, `fiai-code`, `fiai-proof`, and `fiai-audit`.
- The `fiai` scanner: 56 checks in eight groups (copy, ui, a11y, resp, perf, code, proof, project), English word lists, text, JSON, SARIF, and Markdown output, a baseline, a gate, and mechanical fixes.
- The direction file and the evidence ledger, with JSON schemas for the config and the ledger.
- The installer for 17 coding agents, with a pointer block, an uninstaller, a doctor command, and a pre-commit hook.
- A Claude Code plugin manifest in `.claude-plugin/`.
- The `examples/slop-demo` project, which produces 75 findings on purpose.
- Documentation in `docs/` and the single-file rulebook in `dist/fiai.md`.
