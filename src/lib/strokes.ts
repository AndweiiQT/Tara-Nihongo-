export type Point = [number, number]
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Evenly spaced points along a drawn line. */
export function resample(line: Point[], n = 16): Point[] {
  if (line.length === 0) return []
  const total = line.slice(1).reduce((s, p, i) => s + dist(line[i], p), 0)
  if (total === 0) return Array.from({ length: n }, () => line[0])
  const out: Point[] = [line[0]], step = total / (n - 1)
  let gone = 0, target = step
  for (let i = 1; i < line.length; i++) {
    const d = dist(line[i - 1], line[i])
    while (d > 0 && gone + d >= target - 1e-9 && out.length < n) {
      const t = (target - gone) / d
      out.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]); target += step
    }
    gone += d
  }
  while (out.length < n) out.push(line[line.length - 1])
  return out
}
const gap = (a: Point[], b: Point[]) => a.reduce((s, p, i) => s + dist(p, b[i]), 0) / a.length
export type StrokeResult = 'good' | 'backwards' | 'order' | 'shape'

/** Compares one drawn line with the model. Units are the 109 x 109 grid used by KanjiVG. */
export function checkStroke(drawn: Point[], model: Point[][], index: number): StrokeResult {
  const line = resample(drawn), want = model[index], back = [...line].reverse()
  const fits = (l: Point[], m: Point[]) => gap(l, m) < 16 && dist(l[0], m[0]) < 26 && dist(l[l.length - 1], m[m.length - 1]) < 28
  if (fits(line, want) && gap(line, want) <= gap(back, want)) return 'good'
  if (fits(back, want)) return 'backwards'
  if (model.some((m, i) => i > index && fits(line, m))) return 'order'
  return 'shape'
}

const known = new Map<string, Point[]>()
/** 16 points along a stroke. The browser measures the path when the file has no points. */
export function pointsOf(stroke: { d: string; points?: Point[] }): Point[] {
  if (stroke.points) return stroke.points
  let p = known.get(stroke.d)
  if (!p) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', stroke.d); const n = e.getTotalLength(); p = Array.from({ length: 16 }, (_, i) => { const q = e.getPointAtLength(n * i / 15); return [q.x, q.y] as Point }); known.set(stroke.d, p) }
  return p
}

export interface Verdict { right: boolean; stroke: number; why?: Exclude<StrokeResult, 'good'> | 'missing' | 'other'; as?: number }
const box = (all: Point[]) => { const x = all.map(p => p[0]), y = all.map(p => p[1]); return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y) } }
/** Checks a kanji written without a guide. Size and place may differ, so the drawing is first moved onto the model. */
export function judge(drawn: Point[][], model: Point[][], others: Point[][][] = []): Verdict {
  if (drawn.length !== model.length) return { right: false, stroke: drawn.length + 1, why: 'missing' }
  const own = place(drawn, model); if (own.bad) return own.bad
  // 入 and 八 pass for each other, so the closest of the kanji with as many strokes wins.
  const as = others.findIndex(o => { const t = place(drawn, o); return !t.bad && t.off < own.off * .75 })
  return as < 0 ? { right: true, stroke: 0 } : { right: false, stroke: 0, why: 'other', as }
}
function place(drawn: Point[][], model: Point[][]): { bad?: Verdict; off: number } {
  const a = box(drawn.flat()), b = box(model.flat()), size = (q: typeof a) => Math.max(q.r - q.l, q.b - q.t, 1), s = Math.min(2.2, Math.max(.55, size(b) / size(a)))
  const moved = drawn.map(l => l.map(([x, y]) => [(x - (a.l + a.r) / 2) * s + (b.l + b.r) / 2, (y - (a.t + a.b) / 2) * s + (b.t + b.b) / 2] as Point))
  for (let i = 0; i < model.length; i++) { const r = checkStroke(moved[i], model, i); if (r !== 'good') return { bad: { right: false, stroke: i + 1, why: r }, off: 99 } }
  let off = 0; moved.forEach((l, i) => { const a = resample(l), b = resample(model[i]); a.forEach((p, n) => { off += Math.hypot(p[0] - b[n][0], p[1] - b[n][1]) / a.length / model.length }) })
  return { off }
}
