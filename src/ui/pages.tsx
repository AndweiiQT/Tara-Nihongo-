import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useStore, getSetting } from '../lib/store'
export interface Block { key: string; node: ReactNode; alone?: boolean; table?: boolean }
/** One part of a point, such as the explanation or the examples. It always starts on a new page. */
export interface Section { name: string; blocks: Block[] }
export interface Fit { section: number; cols: number[][] }
const GAP = 12, wide = (min = 800) => matchMedia(`(min-width: ${min}px)`).matches

/** Fills columns from top to bottom. `alone` starts a new column. */
export function fill(heights: number[], alone: boolean[], limit: number): number[][] {
  const cols: number[][] = [[]]; let used = 0
  heights.forEach((h, i) => { const last = cols[cols.length - 1], need = last.length ? GAP + h : h; if (last.length && (used + need > limit || alone[i])) { cols.push([i]); used = h } else { last.push(i); used += need } })
  return cols
}
/** The fewest pages, then the lowest height that keeps that number, so columns come out even. */
export function balance(heights: number[], alone: boolean[], limit: number, perPage: number): number[][] {
  const pages = (l: number) => Math.ceil(fill(heights, alone, l).length / perPage), want = pages(limit); let low = Math.max(0, ...heights), high = Math.max(low, limit)
  if (perPage === 1 && want === 1) return fill(heights, alone, limit)
  while (high - low > 4) { const mid = (low + high) / 2; if (pages(mid) <= want) high = mid; else low = mid }
  return fill(heights, alone, high)
}
/** Two lanes for a laptop: text on the left, tables on the right. */
export function lanes(heights: number[], table: boolean[], limit: number): number[][] {
  const side = (t: boolean) => { const ids = heights.map((_, i) => i).filter(i => table[i] === t); return ids.length ? balance(ids.map(i => heights[i]), ids.map(() => false), limit, 1).map(c => c.map(i => ids[i])) : [] }
  const text = side(false), right = side(true), out: number[][] = []
  while (text.length || right.length) { out.push(text.shift() ?? right.shift()!); const r = right.shift() ?? text.shift(); if (r) out.push(r) }
  return out
}
/** Lays the sections out in pages that fit the screen, so nothing scrolls. Measures once, before the first paint. */
export function usePages(id: string, make: (rows: number) => Section[], two = 1000) {
  useStore()
  const [fit, setFit] = useState({ id: '', rows: 9 })          // the most rows a table may have on one page
  const [size, setSize] = useState(''), key = [id, size, getSetting('furigana', true), getSetting('big', false)].join(), rows = fit.id === key ? fit.rows : 9, sections = make(rows), [made, setMade] = useState<{ key: string; pages: Fit[]; height: number } | null>(null), box = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = () => setSize(`${innerWidth}x${innerHeight}`), g = () => setSize(`${innerWidth}x${innerHeight}f${document.fonts.size}`); addEventListener('resize', f); document.fonts.addEventListener('loadingdone', g); return () => { removeEventListener('resize', f); document.fonts.removeEventListener('loadingdone', g) } }, [])
  const ready = made?.key === key
  useLayoutEffect(() => {
    if (ready || !box.current) return
    const tall = box.current.getBoundingClientRect().height, limit = box.current.offsetHeight, zoom = tall / (limit || 1) || 1, parts = [...box.current.querySelectorAll<HTMLElement>('.measure')]
    if (rows > 3 && limit > 0 && parts.some((el, s) => [...el.children].some((c, i) => sections[s].blocks[i].table && c.getBoundingClientRect().height > tall))) { setFit({ id: key, rows: rows - 1 }); return }
    const cols = wide(two) ? 2 : 1, pages: Fit[] = []; let height = 0
    parts.forEach((el, s) => {
      const h = [...el.children].map(c => c.getBoundingClientRect().height / zoom), tables = sections[s].blocks.map(b => !!b.table)
      let all = balance(h, sections[s].blocks.map(b => !!b.alone && cols === 2), limit, cols)
      if (cols === 2 && tables.some((t, i) => t && h[i] > limit * .5)) { const split = lanes(h, tables, limit); if (Math.ceil(split.length / 2) <= Math.ceil(all.length / 2)) all = split }
      for (let i = 0; i < all.length; i += cols) pages.push({ section: s, cols: all.slice(i, i + cols) })
      for (const c of all) height = Math.max(height, c.reduce((a, i) => a + h[i] + GAP, -GAP))
    })
    setMade({ key, pages, height: Math.min(limit, Math.max(cols === 2 ? 250 : 0, Math.ceil(height) + 10)) })
  })
  const view = (page: number) => {
    if (!ready) return <div ref={box} className={`pages measuring ${wide(two) ? '' : 'one'}`}>{sections.map((s, i) => <div key={i} className="measure">{s.blocks.map(b => <div key={b.key}>{b.node}</div>)}</div>)}</div>
    const p = made.pages[Math.min(page, made.pages.length - 1)], s = sections[p.section]
    return <div ref={box} className={`pages ${p.cols.length === 1 ? 'one' : ''}`} style={wide() ? { height: made.height } : undefined}>{p.cols.map((c, i) => <div key={`${id}${page}${i}`} className="col">{c.map(b => <div key={s.blocks[b].key}>{s.blocks[b].node}</div>)}</div>)}</div>
  }
  return { ready, sections, pages: ready ? made.pages : [], view }
}
