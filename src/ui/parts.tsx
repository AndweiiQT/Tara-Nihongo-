import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { parseRuby } from '../lib/ruby'
import face from '../art/tara-face.svg?url'
import { partsOf, sceneFor, stations } from '../content'
import { play } from '../lib/audio'
import { useCloud } from '../lib/cloud'
import { getSetting, setSetting, useStore } from '../lib/store'

export function Ja({ children, className = '' }: { children: string; className?: string }) {
  return <span lang="ja" className={`ja ${className}`}>{parseRuby(children).map((p, i) => p.ruby ? <ruby key={i}>{p.base}<rt>{p.ruby}</rt></ruby> : p.base)}</span>
}
/** Shows Japanese in the Japanese font and English in the English one. */
const JP = /((?:\{[^}]+\}|[\u3000-\u30ff\u3400-\u9fff\uff01-\uff5e])+)/
export const Mixed = ({ children }: { children: string }) => {
  if (!JP.test(children)) return <>{children}</>
  if (!/[A-Za-z]{3}/.test(children)) return <Ja>{children}</Ja>
  return <span className="mixed">{children.split(JP).map((t, i) => i % 2 ? <Ja key={i}>{t}</Ja> : t)}</span>
}
export const En = ({ children }: { children: ReactNode }) => <span className="en">{children}</span>
export const Tara = ({ children, live }: { children: ReactNode; live?: boolean }) =>
  <div className="tara" aria-live={live ? 'polite' : undefined}><img src={face} alt="" width="40" height="40" /><div className="bubble">{children}</div></div>
export const Them = ({ children }: { children: ReactNode }) => <div className="bubble them">{children}</div>
export const Me = ({ children }: { children: ReactNode }) => <div className="bubble me">{children}</div>
export function Speak({ src, label = 'Play the sound' }: { src: string; label?: string }) {
  return <button type="button" className="speak" aria-label={label} onClick={() => void play(src)}><Icon name="sound" /></button>
}
const icons: Record<string, string> = {
  vocabulary: 'M4 6h13v14H4zM8 6V3h12v13h-3M7 11h7M7 15h5', lesson: 'M4 5h16v11H11l-5 4v-4H4z', reading: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2c2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14', listening: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h4v6H4zM16 14h4v6h-4z',
  menu: 'M3 6H21M3 12H21M3 18H21', close: 'M5 5L19 19M19 5L5 19', sound: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', check: 'M5 13l4 4L19 7', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7'
}
export const Icon = ({ name, size = 24 }: { name: string; size?: number }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"><path d={icons[name]} /></svg>

export const go = (hash: string) => { location.hash = hash }
export function useHash() {
  const [h, set] = useState(() => location.hash.slice(1))
  useEffect(() => { const f = () => set(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return h
}
const MENU = [['home', 'Home'], ['today', 'Today'], ['route', 'Route'], ['listening', 'Listening'], ['kanji', 'Kanji notebook'], ['mistakes', 'Mistakes'], ['offline', 'Offline and sync']] as const
const says = { off: '', 'signed-out': 'Not signed in. Progress is on this device.', syncing: 'Syncing…', synced: 'Synced', waiting: 'Saved on this device, waiting for internet', 'other-account': 'This device belongs to another account', refused: 'This account is not allowed yet' }
export function Menu({ current }: { current: string }) {
  const [open, setOpen] = useState(false), cloud = useCloud(), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }, out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    addEventListener('keydown', key); addEventListener('pointerdown', out); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out) }
  }, [open])
  return <div className="menu" ref={box}><a className="brand" href="#home"><img src={face} alt="" width="34" height="34" />Tara, Nihongo!</a>
    <button type="button" className="burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} size={26} /></button>
    <nav aria-label="Main" className={open ? 'open' : ''}>
      {MENU.map(([id, name]) => <a key={id} className={id} href={'#' + id} aria-current={current === id ? 'page' : undefined} onClick={() => setOpen(false)}>{name}</a>)}
      {says[cloud] && <p>{says[cloud]}</p>}
    </nav>
  </div>
}
/** Moves to any lesson, in any order. `to` makes the page name for a lesson number. */
export function LessonNav({ number, to }: { number: number; to: (n: number) => string }) {
  const step = (n: number, name: string, icon: string) => n >= 1 && n <= stations.length ? <a href={'#' + to(n)} aria-label={`${name}: Lesson ${n}`}><Icon name={icon} /></a> : <span className="end" aria-hidden="true"><Icon name={icon} /></span>
  return <nav className="lesson-nav" aria-label="Change lesson">{step(number - 1, 'Previous', 'back')}
    <label><span aria-hidden="true">Lesson {number} of {stations.length}</span><select aria-label="Choose a lesson" value={number} onChange={e => go(to(Number(e.target.value)))}>{stations.map(s => <option key={s.number} value={s.number}>Lesson {s.number}, {s.kana}{partsOf(s.number).length ? '' : ' (clips only)'}</option>)}</select></label>
    {step(number + 1, 'Next', 'next')}</nav>
}
/** Station sign: the name, then the station before and after in two equal halves. */
export function Sign({ number }: { number: number }) {
  const s = stations[number - 1], a = stations[number - 2], b = stations[number]
  return <div className="sign">
    <div className="name"><strong lang="ja">{s.kana}</strong><span lang="ja">{s.kanji}</span></div><i />
    <div className="next"><span className={a ? '' : 'edge'}><Icon name="back" size={14} />{a ? <span lang="ja">{a.kana}</span> : 'Start'}</span><span className={b ? '' : 'edge'}>{b ? <span lang="ja">{b.kana}</span> : 'End'}<Icon name="next" size={14} /></span></div>
  </div>
}
export function Scene({ number, menu, title, children, small }: { number: number; menu: string; title?: ReactNode; children?: ReactNode; small?: boolean }) {
  if (small) return <header className="page-head"><Menu current={menu} />{title}</header>
  return <header className={`scene ${small ? 'small' : ''}`}><img className={`bg ${number === 4 ? 'high' : ''}`} src={sceneFor(number)} alt="" /><div className="bar"><Menu current={menu} />{title}</div>{children}</header>
}
/** Two or more views of the same page. */
export function Tabs({ items, on, pick, label }: { items: { key: string; name: string }[]; on: string; pick: (k: string) => void; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{items.map(i => <button key={i.key} type="button" aria-pressed={i.key === on} onClick={() => pick(i.key)}>{i.name}</button>)}</div>
}
export function Help() {
  useStore()
  const f = getSetting('furigana', true), c = getSetting('cover', false), b = getSetting('big', false)
  return <div className="help" role="group" aria-label="Reading help">
    <button type="button" onClick={() => void setSetting('furigana', !f)}>{f ? 'Hide furigana' : 'Show furigana'}</button>
    <button type="button" onClick={() => void setSetting('cover', !c)}>{c ? 'Show English' : 'Cover English'}</button>
    <button type="button" onClick={() => void setSetting('big', !b)}>{b ? 'Smaller text' : 'Larger text'}</button>
  </div>
}
/** The same reading help behind one small button. */
export function TextMenu() {
  const box = useRef<HTMLDetailsElement>(null)
  useEffect(() => { const out = (e: PointerEvent) => { if (box.current?.open && !box.current.contains(e.target as Node)) box.current.open = false }; addEventListener('pointerdown', out); return () => removeEventListener('pointerdown', out) }, [])
  return <details className="text-menu" ref={box}><summary aria-label="Text options">Aa</summary><Help /></details>
}
/** The chat area scrolls to the newest message. */
export function Chat({ children, turn, top }: { children: ReactNode; turn: unknown; top?: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => { const e = ref.current; if (!e) return; e.scrollTop = top ? 0 : e.scrollHeight
    if (!matchMedia('(min-width: 800px)').matches) return            // on a laptop the page scrolls, not the chat
    if (top) scrollTo(0, 0); else e.lastElementChild?.scrollIntoView({ block: 'nearest' }) }, [turn, top])
  return <main className="chat" ref={ref}>{children}</main>
}
export function Options({ items, picked, right, onPick, stack }: { items: { key: string; node: ReactNode }[]; picked: string | null; right: string; onPick: (k: string) => void; stack?: boolean }) {
  return <div className={`options ${stack ? 'stack' : ''} ${items.length === 3 ? 'three' : ''}`}>{items.map(o => <button key={o.key} type="button" disabled={picked !== null} className={picked === null ? '' : o.key === right ? 'right' : o.key === picked ? 'wrong' : 'quiet'} onClick={() => onPick(o.key)}>{o.node}</button>)}</div>
}
export const Big = ({ children, onClick, plain, disabled }: { children: ReactNode; onClick: () => void; plain?: boolean; disabled?: boolean }) => <button type="button" disabled={disabled} className={plain ? 'big-button plain' : 'big-button'} onClick={onClick}>{children}</button>
