import { kanji, partLink, stations, teaching } from '../content'
import { ALL_CLIPS } from '../lib/clips'
import { journey, nextPart } from '../lib/journey'
import { dueNow, reviewList } from '../lib/review'
import { getSetting, useStore } from '../lib/store'
import { Icon, Menu, Sign } from '../ui/parts'
import { REGIONS } from './Home'
import kyoto from '../art/scene-15-kyoto.svg?url'
import taraArt from '../art/tara.svg?url'

/** The front page. Everything fits one screen on a laptop and on a phone. */
export function Landing() {
  const { events } = useStore(), j = journey(events, getSetting('lastLesson', 0)), n = j.current || j.open[j.open.length - 1], due = dueNow(reviewList(events)).length
  const start = '#' + (j.current ? partLink(n, nextPart(n, events) ?? 'lesson') : 'route')
  const tiles = [
    { href: '#route', mark: <Icon name="lesson" />, name: 'Grammar', text: `Lessons 1 to ${teaching[teaching.length - 1].number}` },
    { href: '#kanji', mark: <b lang="ja">字</b>, name: 'Kanji', text: `${kanji.length} to learn` },
    { href: '#listening', mark: <Icon name="listening" />, name: 'Listening', text: `${ALL_CLIPS.length} real clips` },
    { href: '#mistakes', mark: <Icon name="check" />, name: 'Review', text: due ? `${due} waiting for you` : 'Nothing due now' }]
  return <div className="front"><Menu current="home" />
    <div className="front-top"><div className="front-text"><h1>Learn Japanese, one station at a time</h1><p>Your Minna no Nihongo class as a train trip across Japan.</p><div><a className="big-button" href={start}>{events.length ? 'Continue' : 'Start'} Lesson {n}</a><a className="more" href="#today">Today’s plan <Icon name="next" size={18} /></a></div></div>
      <div className="front-art"><img className="bg" src={kyoto} alt="" /><div className="on-platform"><Sign number={n} /><img src={taraArt} alt="Tara, the tarsier conductor" /></div></div></div>
    <nav className="front-tiles" aria-label="Study">{tiles.map(t => <a key={t.name} href={t.href}>{t.mark}<span><strong>{t.name}</strong><small>{t.text}</small></span></a>)}</nav>
    <a className="front-route" href="#route" aria-label={`Route, ${j.done.size} of ${stations.length} lessons done`}><p><strong>Your route</strong><span>{j.done.size} of {stations.length} lessons done</span></p>
      <ol>{REGIONS.map(([name, from, to]) => { const d = [...j.done].filter(x => x >= from && x <= to).length, here = n >= from && n <= to
        return <li key={name} className={here ? 'here' : ''}><i><em style={{ width: `${100 * d / (to - from + 1)}%` }} /></i><span>{name}</span></li> })}</ol></a></div>
}
