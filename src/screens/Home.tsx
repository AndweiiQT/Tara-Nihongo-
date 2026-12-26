import { useState } from 'react'
import { lessonByNumber, partLink, partsOf, sceneFor, stations } from '../content'
import { journey, lessonId, nextPart, studied } from '../lib/journey'
import { lessonProgress } from '../lib/progress'
import { dueNow, reviewList } from '../lib/review'
import { getSetting, useStore } from '../lib/store'
import { Big, go, Icon, Scene, Sign } from '../ui/parts'
import { PART_NAME } from './Frame'
import taraArt from '../art/tara.svg?url'

export const REGIONS = [['Kyushu', 1, 3], ['Chugoku', 4, 6], ['Kansai', 7, 15], ['Chubu', 16, 22], ['Kanto', 23, 28], ['Tohoku', 29, 40], ['Hokkaido', 41, 50]] as const
/** One train ticket per lesson. A finished lesson has its stamp on the ticket. */
function Tickets({ from, to, current }: { from: number; to: number; current: number }) {
  const { events } = useStore()
  return <ol className="tickets">{stations.slice(from - 1, to).map(s => {
    const l = partsOf(s.number).length > 0, done = l && studied(s.number, events), here = s.number === current, state = done ? 'Done' : here ? 'Next stop' : l ? 'Ready' : 'Clips only'
    return <li key={s.number}><a className={done ? 'done' : here ? 'here' : l ? '' : 'soon'} aria-label={`Lesson ${s.number}, ${s.kana}, ${s.topic}, ${state}`} href={`#lesson-${s.number}${done && lessonByNumber(s.number) ? '-stamp' : ''}`}>
      <b className="stub">{s.number}</b><span><strong lang="ja">{s.kana}</strong><small>{s.topic}</small></span>{done ? <i className="stamp" lang="ja">済</i> : here && <em>Next stop</em>}</a></li>
  })}</ol>
}
export function Today() {
  const { events } = useStore(), j = journey(events, getSetting('lastLesson', 0)), current = j.current, n = current || j.open[j.open.length - 1], p = lessonProgress(lessonId(n), events), next = nextPart(n, events), parts = partsOf(n)
  const due = dueNow(reviewList(events)).length, started = p.done.length > 0 || events.some(e => e.itemId.startsWith('l' + String(n).padStart(2, '0'))), from = Math.min(Math.max(1, n - 1), 47)
  return <div className="home"><Scene number={n} menu="today" title={<h1>{current ? `Next stop, Lesson ${n}` : `Lesson ${n} is done!`}</h1>}><div className="on-platform"><Sign number={n} /><img src={taraArt} alt="Tara, the tarsier conductor" /></div></Scene>
    <main><div className="main-col"><Big onClick={() => go(current ? partLink(n, next ?? 'listening') : `lesson-${n}`)}>{!current ? `Open Lesson ${n} again` : started && next ? `Continue: ${PART_NAME[next].toLowerCase()}` : `Tara! Start Lesson ${n}`}</Big>
      <div className="tiles"><a href="#mistakes" className={due ? 'due' : ''}><b>{due}</b> to review now</a><a href="#kanji">Kanji notebook</a></div>
      <ul className="today-parts" aria-label={`Lesson ${n}`}>{parts.map(x => <li key={x}><a href={`#${partLink(n, x)}`}><Icon name={x} /><span>{PART_NAME[x]}</span><small>{p.done.includes(x) ? 'Done' : next === x ? 'Next' : ''}</small></a></li>)}</ul></div>
      <section><h2>Your route <a href="#route">All 50 stations</a></h2><Tickets from={from} to={from + 3} current={current} /></section></main></div>
}
export function Route() {
  const { events } = useStore(), { done, current } = journey(events, getSetting('lastLesson', 0)), spot = current || 1, [at, setAt] = useState(() => Math.max(0, REGIONS.findIndex(([, a, b]) => spot >= a && spot <= b))), [, from, to] = REGIONS[at]
  return <div className="simple route"><Scene number={current || 1} menu="route" small title={<h1>Route</h1>} /><main className="chat"><p className="lead">{done.size} of 50 lessons done</p>
    <div className="regions" role="group" aria-label="Region">{REGIONS.map(([name, a, b], i) => { const n = [...done].filter(x => x >= a && x <= b).length; return <button key={name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}><b>{name}</b><small>{n} of {b - a + 1}</small></button> })}</div>
    <Tickets from={from} to={to} current={current} /><img className="scenery" src={sceneFor(from)} alt="" /></main></div>
}
