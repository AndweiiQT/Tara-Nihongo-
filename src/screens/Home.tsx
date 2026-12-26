import { useMemo, useState } from 'react'
import { SCENES } from '../art/journey'
import { kanji, kanjiSets, lessonByNumber, partLink, partsOf, stations } from '../content'
import { clipsFor } from '../lib/clips'
import { journey, lessonId, nextPart, studied } from '../lib/journey'
import { wroteFromMemory } from '../lib/kanjiQuiz'
import { lessonProgress } from '../lib/progress'
import { dueNow, reviewList } from '../lib/review'
import { getSetting, useStore } from '../lib/store'
import type { Part } from '../lib/types'
import { Big, Figure, go, Head, Icon, LessonNav } from '../ui/parts'
import { PART_NAME } from './Frame'
import face from '../art/tara-face.svg?url'
import p1 from '../art/places/1.svg?url'
import p2 from '../art/places/2.svg?url'
import p3 from '../art/places/3.svg?url'
import p4 from '../art/places/4.svg?url'
import p5 from '../art/places/5.svg?url'
import p6 from '../art/places/6.svg?url'
import p7 from '../art/places/7.svg?url'

export const REGIONS = [['Kyushu', 1, 3], ['Chugoku', 4, 6], ['Kansai', 7, 15], ['Chubu', 16, 22], ['Kanto', 23, 28], ['Tohoku', 29, 40], ['Hokkaido', 41, 50]] as const
export const PLACES = [p1, p2, p3, p4, p5, p6, p7]
export const regionOf = (n: number) => Math.max(0, REGIONS.findIndex(([, a, b]) => n >= a && n <= b))
export const Clouds = () => <>{['c1', 'c2'].map(c => <svg key={c} className={`cloud ${c}`} viewBox="0 0 150 60" aria-hidden="true"><path d="M20 58a19 19 0 0 1 0-38 32 32 0 0 1 58-10 24 24 0 0 1 38 14 17 17 0 0 1 12 34Z" fill="#fff" /></svg>)}</>

/** One key per lesson. A finished lesson has its stamp on it. */
function Tickets({ from, to, current }: { from: number; to: number; current: number }) {
  const { events } = useStore()
  return <ol className="tickets">{stations.slice(from - 1, to).map(s => {
    const l = partsOf(s.number).length > 0, done = l && studied(s.number, events), here = s.number === current, state = done ? 'Done' : here ? 'Next stop' : l ? 'Ready' : 'Clips only'
    return <li key={s.number}><a className={done ? 'done' : here ? 'here' : l ? '' : 'soon'} aria-label={`Lesson ${s.number}, ${s.kana}, ${s.topic}, ${state}`} href={`#learn-${s.number}`}>
      <b className="num">{s.number}</b><span><strong lang="ja">{s.kana}</strong><small>{s.topic}</small></span>{done && <i className="stamp" lang="ja">済</i>}</a></li>
  })}</ol>
}
const ART: Record<Part, React.ReactNode> = {
  vocabulary: <><path d="M9 3h17a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3h-2V11a4 4 0 0 0-4-4H6a3 3 0 0 1 3-4Z" fill="#8fb9d0" /><path d="M6 9h13a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3Z" fill="#23407a" /></>,
  lesson: <><path d="M5 4h22a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H15l-7 6v-6H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z" fill="#3e93b5" /><path d="M8 10h16v3H8zM8 15h10v3H8z" fill="#fff" /></>,
  reading: <><path d="M2 6c5-2 10-1 14 2v20c-4-3-9-4-14-2Z" fill="#23734f" /><path d="M30 6c-5-2-10-1-14 2v20c4-3 9-4 14-2Z" fill="#57b98a" /></>,
  listening: <><path d="M3 20v-3a13 13 0 0 1 26 0v3h-4v-3a9 9 0 0 0-18 0v3Z" fill="#17303a" /><path d="M3 18h6a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a3 3 0 0 1-3-3ZM29 18h-6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3a3 3 0 0 0 3-3Z" fill="#c43c22" /></> }
/** One lesson as a train: each part is a carriage. */
export function Learn({ number }: { number?: number }) {
  const { events } = useStore(), j = journey(events, getSetting('lastLesson', 0)), n = number ?? (j.current || j.open[j.open.length - 1]), s = stations[n - 1], p = lessonProgress(lessonId(n), events), next = nextPart(n, events), open = partsOf(n), parts: Part[] = open.length ? open : ['listening'], region = regionOf(n), Place = SCENES[region]
  const due = dueNow(reviewList(events)).length, started = p.done.length > 0 || events.some(e => e.itemId.startsWith('l' + String(n).padStart(2, '0'))), done = open.length > 0 && studied(n, events)
  const char = useMemo(() => { const wrote = wroteFromMemory(events), set = kanjiSets.find(x => x.kanji.some(k => !wrote.has(k.id))); return set?.kanji.find(k => !wrote.has(k.id)) ?? kanji[0] }, [events])
  const link = (x: Part) => open.length ? partLink(n, x) : `listening-${n}`, ahead = stations.slice(n, n + 2)
  return <main className="learn"><section className={`scene place-${region + 1}`}><Clouds /><div className="land" aria-hidden="true"><svg viewBox="0 0 1200 460"><Place /></svg></div>
    <div className="title"><LessonNav number={n} to={x => `learn-${x}`} /><h1><small>Lesson {n}, <span lang="ja">{s.kana}</span></small>{s.topic}</h1>
      <div>{done && lessonByNumber(n) ? <Big onClick={() => go(`lesson-${n}-stamp`)}>See your stamp</Big> : <Big onClick={() => go(open.length ? partLink(n, next ?? 'listening') : `listening-${n}`)}>{!open.length ? 'Practice listening' : done ? 'Practice again' : started && next ? `Continue ${PART_NAME[next].toLowerCase()}` : `Start Lesson ${n}`}</Big>}{!open.length && <p>The grammar for this lesson is not added yet. Its {clipsFor(n).length} clips are ready.</p>}</div></div>
    <nav className={`cars n${parts.length}`} aria-label={`Parts of Lesson ${n}`}><i className="tail" />{parts.map(x => <a key={x} className={`car ${x === next && !done ? 'on' : ''}`} href={'#' + link(x)}><svg viewBox="0 0 32 32" aria-hidden="true">{ART[x]}</svg>{PART_NAME[x]}{p.done.includes(x) && <em aria-label="done"><Icon name="check" size={16} /></em>}</a>)}
      <span className="nose" aria-hidden="true"><svg viewBox="0 0 296 150"><path d="M0 34Q0 14 20 14H120C190 14 250 64 288 126Q298 150 272 150H0Z" fill="#fff" /><path d="M0 98H270L281 116H0Z" fill="#23407a" /><path d="M0 132H290Q290 150 272 150H0Z" fill="#dbe5ec" /><path d="M150 40Q196 54 224 84H166Q150 84 146 68Z" fill="#17303a" /><path d="M164 48Q190 58 206 74H174Z" fill="#7fc4e0" /><rect x="22" y="24" width="92" height="66" rx="16" fill="#fff0b8" stroke="#23407a" strokeWidth="5" /><svg x="25" y="27" width="86" height="60" viewBox="-43 -148 86 60"><image href={face} x="-46" y="-148" width="92" height="92" /></svg></svg></span><i className="rest" /></nav><i className="rails" /></section>
    <section className="under"><div className="next"><h2>{ahead.length ? 'Next stations' : 'All stations'} <a href="#route">All 50 stations</a></h2><Tickets from={ahead.length ? n + 1 : 49} to={ahead.length ? n + ahead.length : 50} current={0} /></div>
      <div><h2>Next kanji</h2><a className="key tall" href={`#kanji-${kanji.indexOf(char) + 1}`}><b lang="ja">{char.char}</b><span>Learn “{char.meaning.split(',')[0]}”</span></a></div>
      <div><h2>Review</h2><a className="key tall" href="#mistakes"><Figure mood={due ? 'ask' : 'wave'} /><span>{due ? `${due} waiting for you` : 'Nothing due now'}</span></a></div></section></main>
}
export function Route() {
  const { events } = useStore(), { done, current } = journey(events, getSetting('lastLesson', 0)), [at, setAt] = useState(() => regionOf(current || 1)), [, from, to] = REGIONS[at]
  return <div className="page route"><Head title="All stations"><p>{done.size} of 50 lessons done</p><a className="back" href="#today"><Icon name="back" size={20} />Learn</a></Head>
    <div className="regions" role="group" aria-label="Region">{REGIONS.map(([name, a, b], i) => { const n = [...done].filter(x => x >= a && x <= b).length; return <button key={name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}><span><img src={PLACES[i]} alt="" /></span><b>{name}</b><small>{n} of {b - a + 1}</small></button> })}</div>
    <Tickets key={at} from={from} to={to} current={current} /></div>
}
