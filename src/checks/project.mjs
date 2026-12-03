// Checks that look at the whole project instead of one file.

export const projectChecks = [
  {
    id: 'direction/missing',
    rule: 'S-01',
    group: 'project',
    severity: 'warning',
    summary: 'Interface files with no direction file.',
    advice: 'Write fiai.direction.md with the palette, the type, and the voice before visual work.',
    run(ctx) {
      if (!ctx.project.hasUi || ctx.direction.exists) return
      ctx.add({
        file: ctx.config.direction,
        message:
          'Interface files with no direction file. Without direction the result is a draft; create the file, or label the work as a draft.',
        hint: 'Run "fiai init" to create a starter direction file.',
      })
    },
  },
  {
    id: 'ui/no-reduced-motion',
    rule: 'P-07',
    group: 'project',
    severity: 'warning',
    summary: 'Animation in the project with no reduced-motion handling.',
    advice: 'Add a prefers-reduced-motion rule that stops the animation.',
    run(ctx) {
      if (!ctx.project.hasAnimation || ctx.project.hasReducedMotion) return
      ctx.add({
        file: ctx.project.animationFile || ctx.config.direction,
        message:
          'Animation in the project, and nothing anywhere for prefers-reduced-motion. Add a reduced-motion rule, or use the motion-reduce variant.',
      })
    },
  },
]
