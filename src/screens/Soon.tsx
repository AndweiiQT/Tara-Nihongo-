import { stations } from '../content'
import { clipsFor } from '../lib/clips'
import { Big, Chat, go, Ja, LessonNav, Scene, Tara } from '../ui/parts'
/** A station whose lesson file is not added yet. */
export function Soon({ number }: { number: number }) {
  const s = stations[number - 1]
  return <div className="simple"><Scene number={number} menu="" small title={<><h1 className="hidden">Lesson {number}</h1><LessonNav number={number} to={n => `lesson-${n}`} /></>} /><Chat turn={number} top>
    <div className="pattern"><Ja className="large">{s.kana}</Ja><p>{s.topic}</p></div>
    <Tara>The grammar for Lesson {number} is not added yet. You can already practice its {clipsFor(number).length} listening clips, with questions.</Tara></Chat>
    <div className="action"><div className="pair"><Big plain onClick={() => go('route')}>See the route</Big><Big onClick={() => go(`listening-${number}`)}>Practice listening</Big></div></div></div>
}
