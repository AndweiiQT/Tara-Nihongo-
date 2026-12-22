import { Component, useEffect, type ReactNode } from 'react'
import { lessonByNumber } from './content'
import { lessonProgress } from './lib/progress'
import { useOffline } from './lib/offline'
import { getSetting, setSetting, useStore } from './lib/store'
import { Today, Route } from './screens/Home'
import { Clips } from './screens/Clips'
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

const SCREENS = { vocabulary: Vocabulary, lesson: LessonPart, reading: ReadingPart, listening: ListeningPart, stamp: Stamp }
function Page({ hash }: { hash: string }) {
  const { events } = useStore(), m = hash.match(/^lesson-(\d+)(?:-(\w+))?$/), lesson = m && lessonByNumber(Number(m[1]))
  useEffect(() => { if (lesson && getSetting('lastLesson', 0) !== lesson.number) void setSetting('lastLesson', lesson.number) }, [lesson])
  if (lesson) { const S = SCREENS[(m![2] ?? lessonProgress(lesson.id, events).next ?? 'stamp') as keyof typeof SCREENS] ?? Vocabulary; return <S key={hash} lesson={lesson} /> }
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 50) return <Soon number={Number(m[1])} />
  if (hash === 'route') return <Route />
  if (hash === 'mistakes') return <Mistakes />
  if (hash.startsWith('kanji')) return <KanjiBook view={hash} />
  if (/^listening(-\d+)?$/.test(hash)) return <Clips number={Number(hash.split('-')[1] ?? 0)} />
  if (hash === 'offline') return <Settings />
  return <Today />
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
