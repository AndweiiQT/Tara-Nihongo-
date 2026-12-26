import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { stations } from '../content'
import { hills, SCENES, Train } from '../art/journey'
import { Icon, Ja } from '../ui/parts'
import { REGIONS } from './Home'
import face from '../art/tara-face.svg?url'

/** What Tara says at each region: one sentence from its lessons. */
const SAYS = [
  { text: 'わたしは{学生|がくせい}です。', english: 'I am a student.', can: 'Introduce yourself' },
  { text: '{毎朝|まいあさ}コーヒーを{飲|の}みます。', english: 'I drink coffee every morning.', can: 'Talk about your day' },
  { text: '{写真|しゃしん}を{撮|と}ってもいいですか。', english: 'May I take a photo?', can: 'Ask politely' },
  { text: '{富士山|ふじさん}に{登|のぼ}ったことがあります。', english: 'I have climbed Mount Fuji.', can: 'Share what you have done' },
  { text: '{雨|あめ}が{降|ふ}ったら、うちにいます。', english: 'If it rains, I will stay home.', can: 'Say “if” and explain why' },
  { text: '{桜|さくら}が{咲|さ}いています。', english: 'The cherry trees are in bloom.', can: 'Describe what you see' },
  { text: 'お{荷物|にもつ}をお{持|も}ちします。', english: 'Let me carry your bags.', can: 'Speak with respect' }]
/** One color for each region, from morning in the south to a snowy night in the north. */
const COLORS = {
  top: ['#7cc4e8', '#69bdea', '#86c9e9', '#8fcdf0', '#5660a8', '#28316e', '#0e1a45'], low: ['#ffe9cf', '#e2f5f3', '#e6f3ec', '#fff0cd', '#ffb884', '#d79ab8', '#4763a6'],
  far: ['#a9d3cd', '#a5d2d4', '#a9d3c9', '#bcdccb', '#9a86ae', '#5a649c', '#6c82b8'], near: ['#7ab59f', '#6fae9f', '#7ab58f', '#86bd8b', '#6d6595', '#3c4a7e', '#8ea5cf'], ground: ['#5c9f86', '#4a9fc0', '#79b083', '#5aa268', '#2c2f57', '#3f5568', '#f4f8ff'],
  sun: ['#fff3c9', '#fff6d6', '#fff3c9', '#fff6d6', '#ffd873', '#f8f1dc', '#fdf8ea'], ink: ['#17303a', '#17303a', '#17303a', '#17303a', '#ffffff', '#ffffff', '#ffffff'] }
const SUN = [[60, 30], [62, 20], [60, 16], [59, 20], [61, 44], [88, 16], [91, 13]], SUN_PHONE = [[84, 45], [82, 43], [84, 42], [84, 43], [30, 50], [86, 43], [86, 42]]
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (list: string[], p: number, sharp = false) => { const i = Math.min(5, Math.floor(p)), raw = p - i, t = sharp ? (raw < .5 ? 0 : 1) : raw, a = rgb(list[i]), b = rgb(list[i + 1]); return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join()})` }
const last = SCENES.length - 1, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The front window of the train: drag it, tap a stop, or use the arrow keys. */
export function Trip({ start, children }: { start: number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), pos = useRef(calm() ? start : Math.max(-.4, start - .9)), frame = useRef(0), drag = useRef<{ x: number; y: number; from: number; on: boolean; v: number; t: number; lx: number } | null>(null)
  const [at, setAt] = useState(start), [moving, setMoving] = useState(false), [size, setSize] = useState({ w: 1200, h: 640 })
  useLayoutEffect(() => { const f = () => setSize({ w: box.current!.clientWidth, h: box.current!.clientHeight }); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const phone = size.w < 700, land = phone ? Math.min(400, size.h * .49) : Math.min(580, size.h * .67), scale = land / 460, span = Math.max(size.w * 1.05, 1200 * scale * .98), focus = size.w * (phone ? .7 : size.w < 860 ? .74 : .77)
  const far = useMemo(() => hills(size.w + span * 6 * .25 + 400, 100, 260, 1), [size.w, span]), near = useMemo(() => hills(size.w + span * 6 * .55 + 400, 100, 340, 4), [size.w, span])
  const paint = useCallback(() => {
    const el = box.current; if (!el) return
    const p = pos.current, shift = el.clientWidth >= 700 && el.clientWidth < 1000 ? 14 : 0, c = Math.min(last, Math.max(0, p)), s = el.style, sun = el.clientWidth < 700 ? SUN_PHONE : SUN, i = Math.min(last - 1, Math.floor(c)), t = c - i
    for (const k of Object.keys(COLORS) as (keyof typeof COLORS)[]) s.setProperty('--' + k, mix(COLORS[k], c, k === 'ink'))
    s.setProperty('--sun-x', `${sun[i][0] + (sun[i + 1][0] - sun[i][0]) * t + (i < 4 ? shift : 0)}%`); s.setProperty('--sun-y', `${sun[i][1] + (sun[i + 1][1] - sun[i][1]) * t}%`)
    s.setProperty('--stars', String(Math.min(1, Math.max(0, c - 4.3)))); s.setProperty('--dark', String(Math.min(1, Math.max(0, c - 3)))); s.setProperty('--go', String(c / last)); s.setProperty('--cam', `${-p * span}px`); s.setProperty('--rail', `${-(p * span) % 60}px`)
  }, [span])
  useLayoutEffect(paint, [paint])
  const travel = useCallback((to: number) => {
    to = Math.min(last, Math.max(0, to)); setAt(to); cancelAnimationFrame(frame.current)
    const from = pos.current, far = Math.abs(to - from); if (far < .001) return
    if (calm()) { pos.current = to; paint(); return }
    const time = 1100 + 420 * far, begin = performance.now(); setMoving(true)
    const step = (now: number) => { const t = Math.min(1, (now - begin) / time), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; pos.current = from + (to - from) * e; paint(); if (t < 1) frame.current = requestAnimationFrame(step); else setMoving(false) }
    frame.current = requestAnimationFrame(step)
  }, [paint])
  useEffect(() => { const t = setTimeout(() => travel(start), 250); return () => { clearTimeout(t); cancelAnimationFrame(frame.current) } }, [])   // the train arrives at your region
  const down = (e: React.PointerEvent) => { if ((e.target as Element).closest('a, button')) return; drag.current = { x: e.clientX, y: e.clientY, from: pos.current, on: false, v: 0, t: e.timeStamp, lx: e.clientX } }
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return; const dx = e.clientX - d.x
    if (!d.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return; d.on = true; cancelAnimationFrame(frame.current); d.from = pos.current; d.x = e.clientX; box.current!.setPointerCapture(e.pointerId); setMoving(true); return }
    d.v = (e.clientX - d.lx) / Math.max(1, e.timeStamp - d.t); d.t = e.timeStamp; d.lx = e.clientX
    pos.current = Math.min(last + .15, Math.max(-.15, d.from - dx / span * 1.25)); setAt(Math.min(last, Math.max(0, Math.round(pos.current)))); paint()
  }
  const up = () => { const d = drag.current; drag.current = null; if (d?.on) travel(Math.round(pos.current - d.v * .55)) }
  const [name, from, to] = REGIONS[at], say = SAYS[at]
  return <header ref={box} className={`trip ${moving ? 'moving' : ''} ${at > 3 ? 'dark' : ''} at-${at}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={e => { if (e.key === 'ArrowRight') travel(at + 1); if (e.key === 'ArrowLeft') travel(at - 1) }}>
    <div className="view" aria-hidden="true"><i className="stars" /><i className="sun" /><i className="cloud c1" /><i className="cloud c2" /><i className="cloud c3" />
      <svg className="hills far" style={{ height: land * .62, width: size.w + span * 1.5 + 400 }} viewBox={`0 0 ${size.w + span * 1.5 + 400} 100`} preserveAspectRatio="none"><path d={far} /></svg><svg className="hills near" style={{ height: land * .42, width: size.w + span * 3.3 + 400 }} viewBox={`0 0 ${size.w + span * 3.3 + 400} 100`} preserveAspectRatio="none"><path d={near} /></svg>
      <i className="ground" style={{ height: land * .14 }} />
      <div className="world">{SCENES.map((S, i) => <svg key={i} viewBox="0 0 1200 460" style={{ height: land, width: 1200 * scale, left: i * span + focus - 600 * scale }} overflow="visible"><S /></svg>)}</div>
      <div className="fall">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 1.37) % 9}s`, animationDuration: `${7 + i % 5}s` }} />)}</div></div>
    <div className="trip-text">{children}</div>
    <div className="ride"><div className="speech" key={at} aria-live="polite"><p>{name}, lessons {from} to {to}</p><Ja>{say.text}</Ja><span>{say.english}</span><a href={`#lesson-${from}`}>{say.can}<Icon name="next" size={16} /></a></div><Train tara={face} /></div>
    <div className="platform"><i className="rails" aria-hidden="true" /><nav aria-label="Choose a region"><button type="button" className="step" aria-label="Previous region" disabled={!at} onClick={() => travel(at - 1)}><Icon name="back" /></button>
      <ol><i className="track-line" aria-hidden="true"><em /></i>{REGIONS.map(([n, f], i) => <li key={n}><button type="button" aria-current={i === at ? 'step' : undefined} aria-label={`${n}, from ${stations[f - 1].kana}`} onClick={() => travel(i)}><i /><span>{n}</span></button></li>)}</ol>
      <button type="button" className="step" aria-label="Next region" disabled={at === last} onClick={() => travel(at + 1)}><Icon name="next" /></button></nav></div>
  </header>
}
