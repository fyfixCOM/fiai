const vscode = require('vscode')
const { execFile } = require('node:child_process')

function severityOf(level) {
  if (level === 'error') return vscode.DiagnosticSeverity.Error
  if (level === 'warning') return vscode.DiagnosticSeverity.Warning
  return vscode.DiagnosticSeverity.Information
}

function scanDocument(doc, collection) {
  if (doc.uri.scheme !== 'file') return
  const folder = vscode.workspace.getWorkspaceFolder(doc.uri)
  const cwd = folder ? folder.uri.fsPath : require('node:path').dirname(doc.uri.fsPath)
  execFile('npx', ['--yes', '@fyfix/fiai', 'scan', doc.uri.fsPath, '--format', 'json'], { cwd }, (_err, stdout) => {
    try {
      const report = JSON.parse(stdout || '{}')
      const diags = (report.findings || []).map((f) => {
        const line = Math.max(0, (f.line || 1) - 1)
        const col = Math.max(0, f.col || 0)
        const range = new vscode.Range(line, col, line, col + 1)
        const diag = new vscode.Diagnostic(range, `[${f.check}] ${f.message}`, severityOf(f.severity))
        diag.source = 'fiai'
        return diag
      })
      collection.set(doc.uri, diags)
    } catch {
      collection.delete(doc.uri)
    }
  })
}

function activate(context) {
  const collection = vscode.languages.createDiagnosticCollection('fiai')
  context.subscriptions.push(
    collection,
    vscode.workspace.onDidSaveTextDocument((doc) => scanDocument(doc, collection)),
    vscode.commands.registerCommand('fiai.scanFile', () => {
      const editor = vscode.window.activeTextEditor
      if (editor) scanDocument(editor.document, collection)
    }),
  )
}

function deactivate() {}

module.exports = { activate, deactivate }
