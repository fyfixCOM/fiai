// Where each coding agent reads skills from, at project and user scope.
// Folder names change as agents change, so this table is best-effort. Any
// other location works with "fiai install --dir <path>".

export const AGENTS = [
  { id: 'claude', label: 'Claude Code', dir: '.claude/skills', entry: 'CLAUDE.md' },
  { id: 'codex', label: 'Codex', dir: '.codex/skills', globalDir: '.agents/skills', entry: 'AGENTS.md', readsAlso: ['.agents/skills'] },
  { id: 'cursor', label: 'Cursor', dir: '.cursor/skills', entry: 'AGENTS.md' },
  { id: 'cline', label: 'Cline', dir: '.cline/skills', entry: 'AGENTS.md', readsAlso: ['.claude/skills'] },
  {
    id: 'opencode',
    label: 'OpenCode',
    dir: '.opencode/skills',
    globalDir: '.config/opencode/skills',
    entry: 'AGENTS.md',
    readsAlso: ['.claude/skills', '.agents/skills'],
  },
  { id: 'gemini', label: 'Gemini CLI', dir: '.gemini/skills', entry: 'GEMINI.md' },
  { id: 'copilot', label: 'GitHub Copilot', dir: '.agents/skills', entry: 'AGENTS.md', readsAlso: ['.claude/skills'] },
  { id: 'amp', label: 'Amp', dir: '.agents/skills', globalDir: '.config/agents/skills', entry: 'AGENTS.md', readsAlso: ['.claude/skills'] },
  { id: 'qwen', label: 'Qwen Code', dir: '.qwen/skills', globalDir: '.agents/skills', entry: 'QWEN.md', readsAlso: ['.agents/skills'] },
  { id: 'kimi', label: 'Kimi Code', dir: '.agents/skills', entry: 'AGENTS.md' },
  { id: 'kilo', label: 'Kilo Code', dir: '.agents/skills', entry: 'AGENTS.md' },
  { id: 'hermes', label: 'Hermes', dir: '.hermes/skills', entry: 'AGENTS.md', readsAlso: ['.agents/skills'] },
  { id: 'pi', label: 'Pi', dir: '.pi/skills', globalDir: '.pi/agent/skills', entry: 'AGENTS.md', readsAlso: ['.agents/skills'] },
  { id: 'qoder', label: 'Qoder', dir: '.qoder/skills', entry: 'AGENTS.md' },
  { id: 'antigravity', label: 'Antigravity', dir: '.agents/skills', globalDir: '.gemini/config/skills', entry: 'AGENTS.md' },
  { id: 'muse', label: 'Muse Code', dir: '.agents/skills', entry: 'AGENTS.md', readsAlso: ['.codex/skills', '.claude/skills'] },
  { id: 'deepseek', label: 'DeepSeek Harness', dir: '.agents/skills', entry: 'AGENTS.md' },
  { id: 'kiro', label: 'Kiro', dir: '.kiro/skills', entry: 'AGENTS.md', readsAlso: ['.agents/skills'] },
  { id: 'windsurf', label: 'Windsurf', dir: '.windsurf/skills', entry: 'AGENTS.md', readsAlso: ['.agents/skills'] },
  { id: 'roo', label: 'Roo Code', dir: '.roo/skills', entry: 'AGENTS.md', readsAlso: ['.agents/skills'] },
  { id: 'trae', label: 'Trae', dir: '.trae/skills', entry: 'AGENTS.md', readsAlso: ['.agents/skills'] },
]

export const AGENT_IDS = AGENTS.map((a) => a.id)

export function agentById(id) {
  return AGENTS.find((a) => a.id === id) || null
}
