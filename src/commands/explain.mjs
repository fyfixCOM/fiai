import { checkFacts, explainCheck, findCheck } from '../core/explain.mjs'
import { err, out } from '../term.mjs'

export async function run({ flags, positional }) {
  const query = positional[0]
  if (!query) throw new Error('Give a check id, for example "fiai explain a11y/contrast".')
  const { check, matches } = findCheck(query)
  if (!check) {
    if (matches.length > 1) {
      err(`"${query}" matches ${matches.length} checks: ${matches.map((c) => c.id).join(', ')}.\n`)
    } else {
      err(`Unknown check "${query}". Run "fiai rules --checks" for the list.\n`)
    }
    return 2
  }
  if (flags.json) {
    out(JSON.stringify(checkFacts(check), null, 2) + '\n')
    return 0
  }
  out(explainCheck(check))
  return 0
}
