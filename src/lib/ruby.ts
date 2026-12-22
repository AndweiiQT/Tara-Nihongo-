export type Piece = { base: string; ruby?: string }
/** Turns {漢字|かんじ} into pieces. The text is never used as HTML. */
export function parseRuby(text: string): Piece[] {
  const out: Piece[] = []; let last = 0
  for (const m of text.matchAll(/\{([^{}|]+)\|([^{}|]+)\}/g)) {
    if (m.index! > last) out.push({ base: text.slice(last, m.index) })
    out.push({ base: m[1], ruby: m[2] }); last = m.index! + m[0].length
  }
  if (last < text.length) out.push({ base: text.slice(last) })
  return out
}
export const plain = (t: string) => parseRuby(t).map(p => p.base).join('')
export const reading = (t: string) => parseRuby(t).map(p => p.ruby ?? p.base).join('')
