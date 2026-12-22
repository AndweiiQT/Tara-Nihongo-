import { lessonByNumber, lessons, stations } from '../content'
import { lessonProgress } from '../lib/progress'
import { dueNow, reviewList } from '../lib/review'
import { getSetting, useStore } from '../lib/store'
import { PARTS } from '../lib/types'
import { Big, go, Icon, Scene, Sign } from '../ui/parts'
import { PART_NAME } from './Frame'
import taraArt from '../art/tara.svg?url'

const REGIONS = [['Kyushu', 1, 3], ['Chugoku', 4, 6], ['Kansai', 7, 15], ['Chubu', 16, 22], ['Kanto', 23, 28], ['Tohoku', 29, 40], ['Hokkaido', 41, 50]] as const
/** One train ticket per lesson. A finished lesson has its stamp on the ticket. */
function Tickets({ from, to, current }: { from: number; to: number; current: number }) {
  const { events } = useStore()
  return <ol className="tickets">{stations.slice(from - 1, to).map(s => {
    const l = lessonByNumber(s.number), done = !!l && lessonProgress(l.id, events).stamped, here = s.number === current, state = done ? 'Done' : here ? 'Next stop' : l ? 'Ready' : 'Clips only'
    return <li key={s.number}><a className={done ? 'done' : here ? 'here' : l ? '' : 'soon'} aria-label={`Lesson ${s.number}, ${s.kana}, ${s.topic}, ${state}`} href={`#lesson-${s.number}${done ? '-stamp' : ''}`}>
      <b className="stub">{s.number}</b><span><strong lang="ja">{s.kana}</strong><small>{s.topic}</small></span>{done ? <i className="stamp" lang="ja">済</i> : here && <em>Next stop</em>}</a></li>
  })}</ol>
}
export function Today() {
  const { events } = useStore(), open = lessons.filter(l => !lessonProgress(l.id, events).stamped), last = getSetting('lastLesson', 0), current = open.find(l => l.number === last) ?? open[0], l = current ?? lessons[lessons.length - 1], p = lessonProgress(l.id, events)
  const due = dueNow(reviewList(events)).length, started = p.done.length > 0 || events.some(e => e.itemId.startsWith('l' + String(l.number).padStart(2, '0')))
  return <div className="home"><Scene number={l.number} menu="today" title={<h1>{current ? `Next stop, Lesson ${l.number}` : `Lesson ${l.number} is done!`}</h1>}><div className="on-platform"><Sign number={l.number} /><img src={taraArt} alt="Tara, the tarsier conductor" /></div></Scene>
    <main><div className="main-col"><Big onClick={() => go(`lesson-${l.number}${current ? '-' + (p.next ?? 'listening') : ''}`)}>{!current ? `Open Lesson ${l.number} again` : started && p.next ? `Continue: ${PART_NAME[p.next].toLowerCase()}` : `Tara! Start Lesson ${l.number}`}</Big>
      <div className="tiles"><a href="#mistakes" className={due ? 'due' : ''}><b>{due}</b> to review now</a><a href="#kanji">Kanji notebook</a></div>
      <ul className="today-parts" aria-label={`Lesson ${l.number}`}>{PARTS.map(x => <li key={x}><a href={`#lesson-${l.number}-${x}`}><Icon name={x} /><span>{PART_NAME[x]}</span><small>{p.done.includes(x) ? 'Done' : p.next === x ? 'Next' : ''}</small></a></li>)}</ul></div>
      <section><h2>Your route <a href="#route">All 50 stations</a></h2><Tickets from={Math.min(Math.max(1, l.number - 1), 47)} to={Math.min(Math.max(1, l.number - 1), 47) + 3} current={current ? l.number : 0} /></section></main></div>
}
export function Route() {
  const { events } = useStore(), stamped = new Set(lessons.filter(l => lessonProgress(l.id, events).stamped).map(l => l.number)), current = lessons.find(l => !stamped.has(l.number))?.number ?? 0, spot = current || Math.max(1, ...stamped)
  return <div className="home"><Scene number={current || 1} menu="route" small title={<h1>Route</h1>} /><main className="wide"><p className="lead">{stamped.size} of 50 stamps. Choose a region, then any lesson in it.</p>
    {REGIONS.map(([name, from, to]) => { const n = [...stamped].filter(x => x >= from && x <= to).length
      return <details key={name} className="region" open={spot >= from && spot <= to}><summary><span><b>{name}</b><small>Lessons {from} to {to}, {to <= 25 ? 'N5' : from > 25 ? 'N4' : 'N5 and N4'}</small></span><em>{n} of {to - from + 1} stamps</em><Icon name="next" size={20} /></summary><Tickets from={from} to={to} current={current} /></details> })}</main></div>
}
