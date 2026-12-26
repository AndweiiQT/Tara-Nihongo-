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
