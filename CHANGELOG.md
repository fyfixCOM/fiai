# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 1.3.1 - 2026-12-03

### Added

- Support for 4 more coding agents in `fiai install`: Kiro, Windsurf, Roo Code, and Trae (21 agents total).
- Example custom check in `examples/custom-checks/no-todo-banner.mjs`.
- Live Playground badge in `README.md`.

## 1.3.0 - 2026-12-03

### Added

- `fiai init --interactive`: terminal wizard to fill in `fiai.direction.md` (product name, voice, audience, and profile).
- Custom local checks: `fiai scan` automatically loads `.fiai/checks/*.mjs` from the project root.
- Lightweight VS Code / Cursor extension in `editors/vscode/`.

## 1.2.1 - 2026-12-03

### Added

- Auto-fix for `resp/100vh`: `fiai fix` replaces `100vh` with `100dvh` in CSS.

### Changed

- Updated `README.md`, `docs/ci.md`, and `docs/agents.md` with `fiai install --mcp`, the live Playground link, and the composite GitHub Action.

## 1.2.0 - 2026-12-03

### Added

- `fiai install --mcp`: writes or merges the `@fyfix/fiai` MCP server entry into `.mcp.json` (with `--dry-run` support).
- Composite GitHub Action (`action.yml`) for `uses: fyfixCOM/fiai@main`.
- GitHub Pages workflow (`.github/workflows/pages.yml`) deploying the live Playground to `https://fyfixcom.github.io/fiai/`.
- Automatic GitHub Release creation in `.github/workflows/publish.yml`.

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
