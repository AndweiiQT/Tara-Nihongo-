import { Component, useEffect, type ReactNode } from 'react'
import { lessonByNumber, partsOf, wordsByNumber } from './content'
import { nextPart } from './lib/journey'
import { lessonProgress } from './lib/progress'
import { useOffline } from './lib/offline'
import { getSetting, setSetting, useStore } from './lib/store'
import { dueNow, reviewList } from './lib/review'
import { Learn, Route } from './screens/Home'
import { Clips } from './screens/Clips'
import { Landing } from './screens/Landing'
import { KanjiBook } from './screens/KanjiBook'
import { LessonPart } from './screens/LessonPart'
import { ListeningPart } from './screens/ListeningPart'
import { Mistakes } from './screens/Mistakes'
import { ReadingPart } from './screens/ReadingPart'
import { Settings } from './screens/Settings'
import { Stamp } from './screens/Stamp'
import { Vocabulary } from './screens/Vocabulary'
import { Shell, useHash } from './ui/parts'

const SCREENS = { reading: ReadingPart, listening: ListeningPart, stamp: Stamp }
function Page({ hash }: { hash: string }) {
  const { events } = useStore(), m = hash.match(/^lesson-(\d+)(?:-(\w+))?$/), n = m ? Number(m[1]) : 0, lesson = lessonByNumber(n), open = partsOf(n).length > 0
  useEffect(() => { if (open && getSetting('lastLesson', 0) !== n) void setSetting('lastLesson', n) }, [n, open])
  const part = lesson && (m![2] ?? lessonProgress(lesson.id, events).next ?? 'stamp')
  const own = open && !lesson ? m![2] ?? nextPart(n, events) ?? 'lesson' : part
  if (own === 'vocabulary') return <Vocabulary key={hash} lesson={wordsByNumber(n)!} />
  if (open && (!lesson || part === 'lesson')) return <LessonPart key={n} number={n} />
  if (lesson) { const S = SCREENS[part as keyof typeof SCREENS] ?? Stamp; return <S key={hash} lesson={lesson} /> }
  const learn = Number(hash.match(/^learn-(\d+)$/)?.[1] ?? n)
  if (learn >= 1 && learn <= 50) return <Learn number={learn} />
  if (hash === 'route') return <Route />
  if (hash === 'mistakes') return <Mistakes />
  if (hash.startsWith('kanji')) return <KanjiBook view={hash} />
  if (/^listening(-\d+){0,2}$/.test(hash)) { const [, n, c] = hash.split('-').map(Number); return <Clips number={n ?? 0} clip={c ?? 0} /> }
  if (hash === 'offline') return <Settings />
  return hash === '' || hash === 'home' ? <Landing /> : <Learn />
}
/** Pages with one task fill the screen, without the menu. */
const ALONE = /^(|home|kanji-\d+-(write|five)|kanji-quiz.*|listening-\d+-\d+)$/
class Safe extends Component<{ children: ReactNode; at: string }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.broken) this.setState({ broken: false }) }
  render() { return this.state.broken ? <main className="broken"><h1>This screen stopped working</h1><p>Your progress is still saved.</p><a href="#today">Back to Learn</a></main> : this.props.children }
}
export function App() {
  const s = useStore(), hash = useHash(), { update } = useOffline(), part = /^lesson-/.test(hash) && partsOf(Number(hash.split('-')[1])).length > 0
  useEffect(() => { scrollTo(0, 0) }, [hash])
  if (!s.ready) return null
  return <div className={`app ${getSetting('furigana', true) ? '' : 'no-furigana'} ${getSetting('cover', false) ? 'cover' : ''} ${getSetting('big', false) ? 'larger' : ''}`}>
    <Safe at={hash}>{ALONE.test(hash) || part ? <Page hash={hash} /> : <Shell at={hash || 'home'} due={dueNow(reviewList(s.events)).length}><Page hash={hash} /></Shell>}</Safe>
    {update && <div className="update" role="status">A new version is ready. <button type="button" onClick={update}>Update now</button></div>}</div>
}
