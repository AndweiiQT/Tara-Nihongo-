// Gets stroke order for kanji from KanjiVG (CC BY-SA 3.0) and prints the "strokes" part of a kanji file.
// Run: node scripts/strokes.mjs 人 口 目 > strokes.json
import { chromium } from '@playwright/test'
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), p = await b.newPage(), out = {}
for (const c of process.argv.slice(2).flatMap(x => [...x])) {
  const r = await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${c.codePointAt(0).toString(16).padStart(5, '0')}.svg`)
  if (!r.ok) throw new Error(`KanjiVG has no file for ${c}`)
  const d = [...(await r.text()).matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(m => m[1])
  out[c] = await p.evaluate(d => d.map(d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const n = e.getTotalLength(); return { d, points: Array.from({ length: 16 }, (_, i) => { const q = e.getPointAtLength(n * i / 15); return [+q.x.toFixed(1), +q.y.toFixed(1)] }) } }), d)
}
await b.close(); console.log(JSON.stringify(out))
