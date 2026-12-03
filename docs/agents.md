# Agents

`fiai install` copies the skills into the folder a coding agent reads, and writes a short pointer into the instruction file that agent already uses. Nothing else in your setup changes.

## Install

```sh
npx fiai install                 # every agent it detects in this project
npx fiai install --agent claude  # one agent
npx fiai install --agent all     # every agent in the table
npx fiai install --global        # the user folder, for every project
npx @fyfix/fiai install --dir .agents/skills   # any folder you like
npx @fyfix/fiai install --mcp       # write the MCP server entry to .mcp.json
npx @fyfix/fiai install --dry-run   # show what would happen
```

With no `--agent`, the installer looks for each agent's folder in the project. If it finds none, it uses `.agents/skills`, which several agents read.

`--skill <name>` installs one skill instead of all eight. `--no-pointer` skips the instruction file.

Start a new agent session after installing. Agents load skills at the start of a session.

## Where each agent reads skills

| Agent | Project folder | User folder | Pointer |
|---|---|---|---|
| Claude Code | `.claude/skills` | | `CLAUDE.md` |
| Codex | `.codex/skills` | `.agents/skills` | `AGENTS.md` |
| Cursor | `.cursor/skills` | | `AGENTS.md` |
| Cline | `.cline/skills` | | `AGENTS.md` |
| OpenCode | `.opencode/skills` | `.config/opencode/skills` | `AGENTS.md` |
| Gemini CLI | `.gemini/skills` | | `GEMINI.md` |
| GitHub Copilot | `.agents/skills` | | `AGENTS.md` |
| Amp | `.agents/skills` | `.config/agents/skills` | `AGENTS.md` |
| Qwen Code | `.qwen/skills` | `.agents/skills` | `QWEN.md` |
| Kimi Code | `.kimi/skills` | | `AGENTS.md` |
| Kilo Code | `.kilo/skills` | | `AGENTS.md` |
| Hermes | `.hermes/skills` | | `AGENTS.md` |
| Pi | `.pi/skills` | `.pi/agent/skills` | `AGENTS.md` |
| Qoder | `.qoder/skills` | | `AGENTS.md` |
| Antigravity | `.agents/skills` | `.gemini/config/skills` | `AGENTS.md` |
| Muse Code | `.agents/skills` | | `AGENTS.md` |
| DeepSeek Harness | `.agents/skills` | | `AGENTS.md` |

Folder names change as agents change. The table is best-effort. When an agent is not listed, or the folder has moved, use `--dir`.

Several agents share `.agents/skills`. The installer copies the skills once per folder and writes one pointer per instruction file. When an agent reads two folders that both have the skills, the installer prints a warning.

## The pointer

The pointer is a block between two HTML comments in the instruction file:

```markdown
<!-- fiai:start -->
## fiai

This project uses fiai. For interface, copy, code, accessibility, or responsive work, read the matching skill before you start:

- Core rules: `.claude/skills/fiai`
- Interface: `.claude/skills/fiai-interface`
- Copy: `.claude/skills/fiai-copy`
- Access: `.claude/skills/fiai-access`
- Responsive: `.claude/skills/fiai-responsive`
- Code: `.claude/skills/fiai-code`
- Proof: `.claude/skills/fiai-proof`
- Audit: `.claude/skills/fiai-audit`

Direction for visual work is in `fiai.direction.md`. Facts that may appear in copy are in `fiai.evidence.json`. Run `npx fiai scan` before handing work over.
<!-- fiai:end -->
```

Installing again replaces the block. Everything else in the file is left alone.

## Uninstall

```sh
npx fiai uninstall
```

It removes the skill folders that carry a `FIAI_VERSION` file written by the installer, and takes the pointer block out of the instruction files. A folder you added yourself is never touched.

## The skills

| Skill | Load it when |
|---|---|
| `fiai` | Any task that produces an interface, copy, or code. The other skills refer to it. |
| `fiai-interface` | Building or editing a UI. |
| `fiai-copy` | Writing or editing text a person reads. |
| `fiai-access` | Building or reviewing an interface. |
| `fiai-responsive` | A page that will be used on a phone. |
| `fiai-code` | Writing or reviewing source code. |
| `fiai-proof` | Copy states numbers, claims, or quotes. |
| `fiai-audit` | Reviewing work that already exists. |

Each skill is one `SKILL.md` with front matter (`name`, `description`), which is the format Claude Code, Codex, and the other agents in the table read.

## The MCP server

`fiai mcp` runs the scanner as an MCP server on standard input and output, for agents that load tools over MCP:

```json
{
  "mcpServers": {
    "fiai": { "command": "npx", "args": ["--yes", "fiai", "mcp"] }
  }
}
```

It offers `fiai_scan`, `fiai_checks`, `fiai_explain`, `fiai_rules`, `fiai_fix`, and `fiai_verdict`. Paths are resolved inside the project root, and a path outside it is refused.

## Checking the verdict

An agent hands work over with a verdict report. `fiai verdict --template` prints the report to fill in, and `fiai verdict <file>` checks one against H-01 to H-03: every MUST rule has a result and evidence, every REASONED rule says what was kept and why, and the report says what was not done. It exits 1 when the report is not valid. `fiai explain <check>` gives the agent the check, the fix, and the rule behind it in one command.

## Without the installer

Every skill is a plain Markdown file. Copy `skills/` into the folder your agent reads, or paste [dist/fiai.md](../dist/fiai.md) into the instructions. The scanner and the skills are independent: you can use either one alone.

## Claude Code plugin

The repository also ships a plugin manifest at `.claude-plugin/plugin.json`, so the skills can be loaded as a Claude Code plugin. The manifest points at the same `skills/` folder that `fiai install` copies.
