import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { parseRuby } from '../lib/ruby'
import face from '../art/tara-face.svg?url'
import wave from '../art/tara-wave.svg?url'
import ask from '../art/tara-ask.svg?url'
import yay from '../art/tara-yay.svg?url'
import oops from '../art/tara-oops.svg?url'
import { partsOf, stations } from '../content'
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
const MENU = [
  { id: 'today', name: 'Learn', also: /^(today|route|learn-|lesson-)/, c: '#23407a', d: '#fff', a: 'M9 2h14a6 6 0 0 1 6 6v12a5 5 0 0 1-5 5l3 5h-4l-2-4H11l-2 4H5l3-5a5 5 0 0 1-5-5V8a6 6 0 0 1 6-6Z', b: 'M8 7h16v7H8zM8 18h4v3H8zM20 18h4v3h-4z' },
  { id: 'kanji', name: 'Kanji', also: /^kanji/, c: '#c43c22', d: '#ffd9ad', a: 'M23 2l7 7L13 26l-7-7Z', b: 'M6 19l7 7-11 4Z' },
  { id: 'listening', name: 'Listening', also: /^listening/, c: '#17303a', d: '#3e93b5', a: 'M3 20v-3a13 13 0 0 1 26 0v3h-4v-3a9 9 0 0 0-18 0v3Z', b: 'M3 18h6a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a3 3 0 0 1-3-3ZM29 18h-6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3a3 3 0 0 0 3-3Z' },
  { id: 'mistakes', name: 'Review', also: /^mistakes/, c: '#23734f', d: '#fff', a: 'M7 3h18a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z', b: 'M14 22l-6-6 3-3 3 3 7-7 3 3Z' },
  { id: 'offline', name: 'Settings', also: /^offline/, c: '#8fa3ae', d: '#fff', a: 'M4 6h24v5H4zM4 14h24v5H4zM4 22h24v5H4z', b: 'M9 4h5v9H9zM19 12h5v9h-5zM11 20h5v9h-5z' }]
const says = { off: '', 'signed-out': 'Not signed in', syncing: 'Syncing…', synced: 'Synced', waiting: 'Waiting for internet', 'other-account': 'Another account', refused: 'Account not allowed' }
/** The menu: a side bar on tablets and laptops, a bottom bar on phones. */
export function Shell({ at, due, children }: { at: string; due: number; children: ReactNode }) {
  const cloud = useCloud()
  return <div className="shell"><nav className="rail" aria-label="Main"><a className="brand" href="#home"><img src={face} alt="" /><span>Tara, Nihongo!</span></a>
    {MENU.map(m => <a key={m.id} className="to" href={'#' + m.id} aria-current={m.also.test(at) ? 'page' : undefined}><svg viewBox="0 0 32 32" aria-hidden="true"><path d={m.a} fill={m.c} /><path d={m.b} fill={m.d} /></svg><span>{m.name}</span>{m.id === 'mistakes' && due > 0 && <em aria-label={`${due} to review now`}>{due > 99 ? '99+' : due}</em>}</a>)}
    {says[cloud] && <p>{says[cloud]}</p>}</nav><div className="room">{children}</div></div>
}
/** The way there: a small train on its track. */
export function Line({ done, of, text }: { done: number; of: number; text?: string }) {
  const at = `${10 + (of ? done / of : 0) * 90}%`
  return <div className="line"><div role="img" aria-label={text ?? `${done} of ${of}`}><i style={{ width: at }} /><svg style={{ left: at }} viewBox="0 0 84 40" aria-hidden="true"><path d="M0 8Q0 2 6 2H40Q66 4 82 28Q86 34 78 34H0Z" fill="#23407a" /><path d="M46 8Q60 12 68 22H50Q45 22 45 17Z" fill="#c5e6ef" /><path d="M7 9h12v10H7zM24 9h12v10H24z" fill="#fbcf4a" /><path d="M0 26H76L80 31H0Z" fill="#fff" /></svg></div><b className="count">{text ?? `${done} of ${of}`}</b></div>
}
export interface Step { name: string; on: boolean; go?: () => void }
export const Steps = ({ steps }: { steps?: Step[] }) => steps?.length ? <div className="steps">{steps.map(s => <button key={s.name} type="button" aria-current={s.on ? 'step' : undefined} disabled={!s.go} onClick={s.go}>{s.name}</button>)}</div> : null
/** A page with one task: a way out, the steps, then the work. No menu. */
export function Play({ close, title, steps, nav, line, className = '', children }: { close: string; title: string; steps?: Step[]; nav?: ReactNode; line?: ReactNode; className?: string; children: ReactNode }) {
  return <div className={`play ${className}`}><h1 className="hidden">{title}</h1><header className={`top ${steps?.length ? 'has-steps' : ''}`}><a className="x" href={'#' + close} aria-label="Close"><Icon name="close" size={26} /></a><Steps steps={steps} />{nav}</header>{line}{children}</div>
}
export type Mood = 'wave' | 'ask' | 'yay' | 'oops'
const POSE: Record<Mood, string> = { wave, ask, yay, oops }
export const Figure = ({ mood, alt = '' }: { mood: Mood; alt?: string }) => <img className={`figure ${mood}`} key={mood} src={POSE[mood]} alt={alt} />
/** Tara with a speech bubble. */
export const Says = ({ mood = 'ask', label, children }: { mood?: Mood; label?: ReactNode; children?: ReactNode }) => <div className="who"><Figure mood={mood} /><div className="them">{label && <small>{label}</small>}{children}</div></div>
export const Foot = ({ mood = '', children }: { mood?: '' | 'ok' | 'no'; children: ReactNode }) => <footer className={`foot ${mood}`}><div>{children}</div></footer>
export interface Item { key: string; node: ReactNode }
/** One question: choose, check, then see why. Keys 1 to 4 choose, Enter goes on. Give it a new `key` for each question. */
export function Question({ label, prompt, items, right, stack, why, onAnswer, onNext, next = 'Continue', above, extra }: { label: ReactNode; prompt?: ReactNode; items: Item[]; right: string; stack?: boolean; why: (ok: boolean) => ReactNode; onAnswer: (choice: string, ok: boolean) => void; onNext: (ok: boolean) => void; next?: string; above?: ReactNode; extra?: ReactNode }) {
  const [sel, setSel] = useState<string | null>(null), [checked, setChecked] = useState(false), ok = sel === right, mood = !checked ? '' : ok ? 'ok' : 'no', stage = useRef<HTMLElement>(null)
  const act = () => { if (checked) return onNext(ok); if (sel === null) return; setChecked(true); onAnswer(sel, ok) }
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const el = e.target as Element, option = el.closest?.('.options button'); if (el.closest?.('input, select, summary')) return
      const n = Number(e.key); if (n >= 1 && n <= items.length && !checked) return setSel(items[n - 1].key)
      if (e.key === 'Enter' && (option ? sel !== null : !el.closest?.('button, a'))) { e.preventDefault(); act() } }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  })
  useLayoutEffect(() => { if (checked) stage.current?.querySelector('.right')?.scrollIntoView({ block: 'nearest' }) }, [checked])
  return <><main className={`stage ${above ? 'with-player' : ''}`} ref={stage}>{above}<Says mood={mood === 'ok' ? 'yay' : mood === 'no' ? 'oops' : 'ask'} label={label}>{prompt}</Says>
    <div className={`options ${stack ? 'stack' : ''} ${items.length === 3 ? 'three' : ''}`}>{items.map((o, i) => <button key={o.key} type="button" disabled={checked} aria-pressed={sel === o.key} className={checked ? o.key === right ? 'right' : o.key === sel ? 'wrong' : 'quiet' : ''} onClick={() => setSel(o.key)}><kbd aria-hidden="true">{i + 1}</kbd><span>{o.node}</span></button>)}</div></main>
    <Foot mood={mood}><div className="why" aria-live="polite">{checked ? <><b>{ok ? 'Ayos, that is right.' : <>Sayang! The answer: {items.find(x => x.key === right)?.node}</>}</b><div>{why(ok)}</div></> : extra}</div>
      <button type="button" className={`big-button ${mood}`} disabled={sel === null} onClick={act}>{checked ? next : 'Check'}</button></Foot></>
}
/** The end of a task. */
export const End = ({ title, note, stats, stamp, children }: { title: string; note?: ReactNode; stats?: [string | number, string][]; stamp?: boolean; children?: ReactNode }) => <main className="finish"><div className="duo"><Figure mood="yay" />{stamp && <span className="stamp big" role="img" aria-label="Lesson stamp"><span lang="ja">済</span></span>}</div><h2>{title}</h2>
  {stats && <ul className="res">{stats.map(([n, t]) => <li key={t}><b>{n}</b>{t}</li>)}</ul>}{note && <p>{note}</p>}{children}</main>
/** Moves to any lesson, in any order. `to` makes the page name for a lesson number. */
export function LessonNav({ number, to }: { number: number; to: (n: number) => string }) {
  const step = (n: number, name: string, icon: string) => n >= 1 && n <= stations.length ? <a href={'#' + to(n)} aria-label={`${name}: Lesson ${n}`}><Icon name={icon} /></a> : <span className="end" aria-hidden="true"><Icon name={icon} /></span>
  return <nav className="lesson-nav" aria-label="Change lesson">{step(number - 1, 'Previous', 'back')}
    <label><span aria-hidden="true">Lesson {number} of {stations.length}</span><select aria-label="Choose a lesson" value={number} onChange={e => go(to(Number(e.target.value)))}>{stations.map(s => <option key={s.number} value={s.number}>Lesson {s.number}, {s.kana}{partsOf(s.number).length ? '' : ' (clips only)'}</option>)}</select></label>
    {step(number + 1, 'Next', 'next')}</nav>
}
/** The title row of a page. */
export const Head = ({ title, children }: { title: ReactNode; children?: ReactNode }) => <header className="page-head"><h1>{title}</h1>{children}</header>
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
export function Options({ items, picked, right, onPick, stack }: { items: { key: string; node: ReactNode }[]; picked: string | null; right: string; onPick: (k: string) => void; stack?: boolean }) {
  return <div className={`options ${stack ? 'stack' : ''} ${items.length === 3 ? 'three' : ''}`}>{items.map(o => <button key={o.key} type="button" disabled={picked !== null} className={picked === null ? '' : o.key === right ? 'right' : o.key === picked ? 'wrong' : 'quiet'} onClick={() => onPick(o.key)}>{o.node}</button>)}</div>
}
export const Big = ({ children, onClick, plain, disabled }: { children: ReactNode; onClick: () => void; plain?: boolean; disabled?: boolean }) => <button type="button" disabled={disabled} className={plain ? 'big-button plain' : 'big-button'} onClick={onClick}>{children}</button>
