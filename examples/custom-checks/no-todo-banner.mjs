// Example custom check for .fiai/checks/no-todo-banner.mjs
export default {
  id: 'custom/no-fixme-bang',
  rule: 'F-12',
  group: 'code',
  severity: 'warning',
  langs: ['clike', 'hash', 'markup'],
  summary: 'FIXME! comment left in source.',
  run(ctx) {
    for (let i = 0; i < ctx.lines.length; i++) {
      const col = ctx.lines[i].raw.indexOf('FIXME!')
      if (col !== -1) {
        ctx.add({
          message: 'Remove FIXME! before handing work over.',
          line: i + 1,
          col,
        })
      }
    }
  },
}
