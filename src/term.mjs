const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR

const CODES = { bold: 1, red: 31, green: 32, yellow: 33, cyan: 36, gray: 90 }

export function paint(text, color) {
  return useColor ? `\x1b[${CODES[color]}m${text}\x1b[0m` : text
}

export function out(s) {
  process.stdout.write(s)
}

export function err(s) {
  process.stderr.write(s)
}
