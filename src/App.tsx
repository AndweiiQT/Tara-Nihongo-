import { Component, useEffect, type ReactNode } from 'react'
import { lessonByNumber, partsOf } from './content'
import { lessonProgress } from './lib/progress'
import { useOffline } from './lib/offline'
import { getSetting, setSetting, useStore } from './lib/store'
import { Today, Route } from './screens/Home'
import { Clips } from './screens/Clips'
import { Landing } from './screens/Landing'
import { KanjiBook } from './screens/KanjiBook'
import { LessonPart } from './screens/LessonPart'
import { ListeningPart } from './screens/ListeningPart'
import { Mistakes } from './screens/Mistakes'
import { ReadingPart } from './screens/ReadingPart'
import { Settings } from './screens/Settings'
import { Soon } from './screens/Soon'
import { Stamp } from './screens/Stamp'
import { Vocabulary } from './screens/Vocabulary'
import { useHash } from './ui/parts'

const SCREENS = { vocabulary: Vocabulary, reading: ReadingPart, listening: ListeningPart, stamp: Stamp }
function Page({ hash }: { hash: string }) {
  const { events } = useStore(), m = hash.match(/^lesson-(\d+)(?:-(\w+))?$/), n = m ? Number(m[1]) : 0, lesson = lessonByNumber(n), open = partsOf(n).length > 0
  useEffect(() => { if (open && getSetting('lastLesson', 0) !== n) void setSetting('lastLesson', n) }, [n, open])
  const part = lesson && (m![2] ?? lessonProgress(lesson.id, events).next ?? 'stamp')
  if (open && (!lesson || part === 'lesson')) return <LessonPart key={n} number={n} />
  if (lesson) { const S = SCREENS[part as keyof typeof SCREENS] ?? Vocabulary; return <S key={hash} lesson={lesson} /> }
  if (n >= 1 && n <= 50) return <Soon number={n} />
  if (hash === 'route') return <Route />
  if (hash === 'mistakes') return <Mistakes />
  if (hash.startsWith('kanji')) return <KanjiBook view={hash} />
  if (/^listening(-\d+){0,2}$/.test(hash)) { const [, n, c] = hash.split('-').map(Number); return <Clips number={n ?? 0} clip={c ?? 0} /> }
  if (hash === 'offline') return <Settings />
  return hash === '' || hash === 'home' ? <Landing /> : <Today />
}
class Safe extends Component<{ children: ReactNode; at: string }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.broken) this.setState({ broken: false }) }
  render() { return this.state.broken ? <main className="broken"><h1>This screen stopped working</h1><p>Your progress is still saved.</p><a href="#today">Back to today</a></main> : this.props.children }
}
export function App() {
  const s = useStore(), hash = useHash(), { update } = useOffline()
  if (!s.ready) return null
  return <div className={`app ${getSetting('furigana', true) ? '' : 'no-furigana'} ${getSetting('cover', false) ? 'cover' : ''} ${getSetting('big', false) ? 'larger' : ''}`}>
    <Safe at={hash}><Page hash={hash} /></Safe>
    {update && <div className="update" role="status">A new version is ready. <button type="button" onClick={update}>Update now</button></div>}</div>
}
