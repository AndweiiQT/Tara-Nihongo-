import { useState } from 'react'
import { kanji, partLink, stations, teaching } from '../content'
import { journey, nextPart } from '../lib/journey'
import { getSetting, useStore } from '../lib/store'
import { Icon, Menu, Sign } from '../ui/parts'
import { Builder } from '../ui/teach'
import { REGIONS } from './Home'
import kyoto from '../art/scene-15-kyoto.svg?url'
import taraArt from '../art/tara.svg?url'

const SAY = [
  { name: 'Say it', parts: [['{私|わたし}', 'topic'], ['は', 'as for'], ['{学生|がくせい}', 'what'], ['です', 'am, politely']], english: 'I am a student.', note: 'は points at the topic. です closes the sentence politely.' },
  { name: 'Say no', parts: [['{私|わたし}', 'topic'], ['は', 'as for'], ['{学生|がくせい}', 'what'], ['じゃありません', 'am not']], english: 'I am not a student.', note: 'Only the end changes. The “no” always comes last, so listen until the end.' },
  { name: 'Ask', parts: [['アナさん', 'topic'], ['は', 'as for'], ['{学生|がくせい}', 'what'], ['です', 'is'], ['か', 'question']], english: 'Is Ana a student?', note: 'Add か. The order of the words stays the same, unlike English.' },
  { name: 'Say “too”', parts: [['アナさん', 'topic'], ['も', 'too'], ['{学生|がくせい}', 'what'], ['です', 'is']], english: 'Ana is a student too.', note: 'も takes the place of は when the same thing is true again.' }]
const ORDER = [['1', 'Understand it', 'Tara explains when you need the pattern and how to build it, with tables of every form.'], ['2', 'See it used', 'Short sentences with the pattern in red, furigana, English and the kanji inside.'], ['3', 'Use it', 'One question right after each point, then a ticket check for the whole lesson.'], ['4', 'Keep it', 'What you miss comes back the same evening, then after 1, 3, 7 and 14 days.']]
const pick = kanji.findIndex(k => k.char === '旅')

export function Landing() {
  const { events } = useStore(), [on, setOn] = useState(0), j = journey(events, getSetting('lastLesson', 0)), n = j.current || j.open[j.open.length - 1], fresh = !events.length, s = SAY[on], k = kanji[pick]
  const start = '#' + (j.current ? partLink(n, nextPart(n, events) ?? 'lesson') : 'today'), label = `${fresh ? 'Start with' : 'Continue'} Lesson ${n}`
  return <div className="landing">
    <header className="hero"><div className="bar"><Menu current="home" /></div>
      <div className="hero-text"><h1>Learn Japanese, one station at a time</h1><p>Minna no Nihongo as a train trip across Japan. 50 lessons, from Kagoshima in the south to Wakkanai in the north.</p>
        <div className="hero-go"><a className="big-button" href={start}>{label}</a><a className="big-button plain" href="#today">{fresh ? 'Look around' : 'Today'}</a></div></div>
      <div className="hero-art"><img className="bg" src={kyoto} alt="" /><div className="on-platform"><Sign number={n} /><img src={taraArt} alt="Tara, the tarsier conductor" /></div></div></header>
    <main>
      <section className="band"><div className="split"><div><h2>First you understand it</h2><p>Every point starts with the idea, not with a list of examples. Try the first one now.</p>
          <div className="say" role="group" aria-label="Change the sentence">{SAY.map((x, i) => <button key={x.name} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{x.name}</button>)}</div></div>
        <div className="demo" aria-live="polite"><Builder parts={s.parts.map(([text, role]) => ({ text, role }))} english={s.english} /><p>{s.note}</p></div></div></section>
      <section className="band tint"><h2>How each lesson goes</h2><ol className="order">{ORDER.map(([i, name, text]) => <li key={i}><b>{i}</b><h3>{name}</h3><p>{text}</p></li>)}</ol>
        <p className="ready">Ready now: grammar for Lessons {teaching[0].number} to {teaching[teaching.length - 1].number}, words and reading for Lesson 1, and listening questions for all 50.</p></section>
      <section className="band"><div className="split"><a className="brush" href={`#kanji-${pick + 1}-write`} aria-label="Write 旅, trip"><svg viewBox="0 0 109 109" aria-hidden="true"><path className="grid" d="M54.5 0V109M0 54.5H109" />{k.strokes.map((x, i) => <path key={i} d={x.d} style={{ animationDelay: `${.4 + i * .28}s` }} pathLength={1} />)}</svg></a>
        <div><h2>{kanji.length} kanji, by hand</h2><p>All N5 and N4 kanji in your class order. Trace, then write from memory with your S Pen. The app checks every stroke, its order and its direction.</p><a className="more" href="#kanji">Open the kanji notebook <Icon name="next" size={18} /></a></div></div></section>
      <section className="band tint"><h2>The route</h2><ol className="line">{REGIONS.map(([name, from, to]) => { const d = [...j.done].filter(x => x >= from && x <= to).length
        return <li key={name}><a href="#route"><b>{name}</b><span lang="ja">{stations[from - 1].kana}から</span><small>Lessons {from} to {to}</small><i><em style={{ width: `${100 * d / (to - from + 1)}%` }} /></i><small>{d} of {to - from + 1} done</small></a></li> })}</ol></section>
      <section className="band last"><img src={taraArt} alt="" /><div><h2>Tara na!</h2><p>It works offline, and your phone and laptop stay in sync.</p><a className="big-button" href={start}>{label}</a></div></section>
    </main></div>
}
