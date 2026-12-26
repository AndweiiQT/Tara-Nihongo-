import { useEffect, useMemo, useRef, useState } from 'react'
import { kanji, kanjiSets, type KanjiSet } from '../content'
import { kanjiOptions, written } from '../lib/kanjiQuiz'
import { shuffle } from '../lib/random'
import { reading } from '../lib/ruby'
import { getMeta, newId, record, setMeta, useStore } from '../lib/store'
import { checkStroke, pointsOf, type Point } from '../lib/strokes'
import type { Kanji, KanjiWord } from '../lib/types'
import { Big, Chat, go, Icon, Ja, Me, Options, Scene, Tara, Them } from '../ui/parts'

const allWords = kanji.flatMap(k => k.words), short = (k: Kanji) => k.meaning.split(',')[0]
const at = (k: Kanji) => kanji.indexOf(k) + 1, setOf = (k: Kanji) => kanjiSets.findIndex(s => s.id === k.set) + 1
export function KanjiBook({ view }: { view: string }) {
  const [, name, mode] = view.split('-'), k = kanji[Number(name) - 1]
  if (name === 'quiz') return <Quiz key={mode} pool={mode ?? 'all'} />
  if (name === 'set' && kanjiSets[Number(mode) - 1]) return <OneSet key={mode} number={Number(mode)} />
  if (k && mode === 'write') return <Write key={k.id} k={k} />
  if (k) return <Learn k={k} />
  return <Sets />
}
const Head = ({ children }: { children: string }) => <Scene number={15} menu="kanji" small title={<h1>{children}</h1>} />
/** Kanji written from memory without a slip, and words answered right the last time. */
function useProgress() {
  const { events } = useStore()
  return useMemo(() => {
    const wrote = new Set<string>(), last = new Map<string, { at: string; right: boolean }>()
    for (const e of events) {
      if (e.type === 'kanji.drawn' && e.payload.level === 'memory' && e.payload.clean) wrote.add(e.itemId)
      if (e.type === 'kanji.answered' && e.happenedAt >= (last.get(e.itemId)?.at ?? '')) last.set(e.itemId, { at: e.happenedAt, right: e.payload.correct === true })
    }
    return { wrote, known: new Set([...last].filter(([, v]) => v.right).map(([id]) => id)) }
  }, [events])
}
function Sets() {
  const { wrote, known } = useProgress(), done = (s: KanjiSet) => s.kanji.every(k => wrote.has(k.id)), started = (s: KanjiSet) => s.kanji.some(k => wrote.has(k.id) || k.words.some(w => known.has(w.id)))
  const here = kanjiSets.find(s => !done(s) && started(s)) ?? kanjiSets.find(s => !done(s))
  return <div className="simple"><Head>Kanji notebook</Head><Chat turn="sets" top><p>{wrote.size} of {kanji.length} kanji written from memory. Lessons follow your class order.</p>
    {['N5', 'N4'].map(level => { const sets = kanjiSets.filter(s => s.level === level), all = sets.flatMap(s => s.kanji)
      return <details key={level} className="region" open={here?.level === level}><summary><span><b>{level} kanji</b><small>{sets.length} lessons</small></span><em>{all.filter(k => wrote.has(k.id)).length} of {all.length} written</em><Icon name="next" size={20} /></summary>
        <ol className="tickets">{sets.map(s => { const n = s.kanji.filter(k => wrote.has(k.id)).length
          return <li key={s.id}><a className={done(s) ? 'done' : s === here ? 'here' : ''} aria-label={`${level} lesson ${s.number}, ${s.title}, ${n} of ${s.kanji.length} written`} href={`#kanji-set-${kanjiSets.indexOf(s) + 1}`}><b className="stub">{s.number}</b><span><strong lang="ja">{s.kanji.map(k => k.char).join('')}</strong><small>{s.title}, {n} of {s.kanji.length}</small></span>{done(s) && <i className="stamp" lang="ja">済</i>}</a></li> })}</ol>
        <a className="quiz-link" href={`#kanji-quiz-${level.toLowerCase()}`}>Mixed {level} quiz</a></details> })}</Chat></div>
}
function OneSet({ number }: { number: number }) {
  const s = kanjiSets[number - 1], { wrote, known } = useProgress(), words = s.kanji.flatMap(k => k.words), next = s.kanji.find(k => !wrote.has(k.id)) ?? s.kanji[0], step = (n: number, label: string, icon: string) => kanjiSets[n - 1] ? <a href={`#kanji-set-${n}`} aria-label={label}><Icon name={icon} /></a> : <span className="end" aria-hidden="true"><Icon name={icon} /></span>
  return <div className="simple"><Scene number={15} menu="kanji" small title={<><h1 className="hidden">{s.level} kanji lesson {s.number}</h1><nav className="lesson-nav" aria-label="Change kanji lesson">{step(number - 1, 'Previous kanji lesson', 'back')}<b>{s.level} lesson {s.number}</b>{step(number + 1, 'Next kanji lesson', 'next')}</nav></>} /><Chat turn={number} top>
    <h2>{s.title}</h2><a className="back" href="#kanji"><Icon name="back" size={20} /> All kanji lessons</a>
    <div className="kanji-grid">{s.kanji.map(k => <a key={k.id} href={`#kanji-${at(k)}`} className={wrote.has(k.id) ? 'known' : ''}><b lang="ja">{k.char}</b><small>{short(k)}{wrote.has(k.id) ? ', written' : ''}</small></a>)}</div>
    <p className="count">{s.kanji.filter(k => wrote.has(k.id)).length} of {s.kanji.length} written from memory, {words.filter(w => known.has(w.id)).length} of {words.length} words right in the quiz</p></Chat>
    <div className="action"><div className="pair"><Big plain onClick={() => go(`kanji-quiz-${number}`)}>Quiz</Big><Big onClick={() => go(`kanji-${at(next)}-write`)}>Write</Big></div></div></div>
}
function Drawing({ k, shown, className = '' }: { k: Kanji; shown: number; className?: string }) {
  return <svg viewBox="0 0 109 109" className={`${className} ${k.strokes.length > 11 ? 'dense' : ''}`} aria-hidden="true">{k.strokes.slice(0, shown).map((s, i) => <path key={i} d={s.d} />)}</svg>
}
function Learn({ k }: { k: Kanji }) {
  const [n, setN] = useState(k.strokes.length), next = kanji[at(k) % kanji.length]
  useEffect(() => setN(k.strokes.length), [k])
  useEffect(() => { if (n >= k.strokes.length) return; const t = setTimeout(() => setN(n + 1), 550); return () => clearTimeout(t) }, [n, k])
  return <div className="simple"><Head>{`${short(k)[0].toUpperCase()}${short(k).slice(1)}`}</Head><Chat turn={k.id} top>
    <a className="back" href={`#kanji-set-${setOf(k)}`}><Icon name="back" size={20} /> {kanjiSets[setOf(k) - 1].level} lesson {kanjiSets[setOf(k) - 1].number}</a>
    <div className="kanji-card"><button type="button" onClick={() => setN(0)} aria-label="Show the stroke order"><Drawing k={k} shown={n} /><small>{k.strokes.length} strokes. Tap to see the order.</small></button>
      <dl><div><dt>Meaning</dt><dd className="meaning">{k.meaning}</dd></div><div><dt>Kun</dt><dd lang="ja">{k.kun.join('、') || '—'}</dd></div><div><dt>On</dt><dd lang="ja">{k.on.join('、') || '—'}</dd></div></dl></div>
    <div className="rows">{k.words.map(w => <div key={w.id}><Ja>{w.text}</Ja><span>{w.english}</span></div>)}</div></Chat>
    <div className="action"><div className="pair"><Big plain onClick={() => go(`kanji-${at(next)}`)}>Next: {next.char}</Big><Big onClick={() => go(`kanji-${at(k)}-write`)}>Write it</Big></div></div></div>
}
type Level = 'trace' | 'hint' | 'memory'
const LEVELS: Record<Level, string> = { trace: 'Trace', hint: 'First stroke', memory: 'From memory' }
function Write({ k }: { k: Kanji }) {
  const [penOnly, setPenOnly] = useState(getMeta<boolean>('penSeen') ?? false), penSeen = (v: boolean) => { setPenOnly(v); void setMeta('penSeen', v) }  // only for this device
  const [level, setLevel] = useState<Level>('trace'), [done, setDone] = useState<Point[][]>([]), [line, setLine] = useState<Point[]>([]), [note, setNote] = useState(''), [slips, setSlips] = useState(0)
  const pad = useRef<SVGSVGElement>(null), active = useRef<number | null>(null), points = useRef<Point[]>([]), finished = done.length === k.strokes.length, model = useMemo(() => k.strokes.map(pointsOf), [k])
  const following = kanji[at(k)], sameSet = following?.set === k.set
  const reset = (l = level) => { setLevel(l); setDone([]); setLine([]); setNote(''); setSlips(0) }
  const place = (e: { clientX: number; clientY: number }): Point => { const r = pad.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109] }
  const down = (e: React.PointerEvent) => {
    if (finished || active.current !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
    if (e.pointerType === 'pen' && !penOnly) penSeen(true)
    if (e.pointerType === 'touch' && penOnly) return setNote('Finger drawing is off because you used the S Pen.')
    e.preventDefault(); active.current = e.pointerId; try { pad.current!.setPointerCapture(e.pointerId) } catch { /* pen left early */ } points.current = [place(e)]; setLine(points.current)
  }
  const move = (e: React.PointerEvent) => {
    if (e.pointerId !== active.current) return
    const list = e.nativeEvent.getCoalescedEvents?.() ?? []; points.current = [...points.current, ...(list.length ? list : [e.nativeEvent]).map(place)]; setLine(points.current)
  }
  const up = (e: React.PointerEvent) => {
    if (e.pointerId !== active.current) return
    active.current = null; setLine([]); const drawn = points.current; if (drawn.length < 2) return
    const result = checkStroke(drawn, model, done.length)
    if (result === 'good') {
      const now = [...done, drawn]; setDone(now); setNote('')
      if (now.length === k.strokes.length) { void record('kanji.drawn', k.id, { level, slips, clean: slips === 0 }); setNote(slips ? `Written, with ${slips} ${slips === 1 ? 'slip' : 'slips'}. Try once more.` : 'Ayos! Every stroke was right.') }
    } else { setSlips(slips + 1); setNote({ backwards: 'Right stroke, but start from the other end.', order: `That is a later stroke. Draw stroke ${done.length + 1} first.`, shape: 'Not quite. Watch where the stroke starts and ends.' }[result]) }
  }
  const cancel = () => { active.current = null; setLine([]) }
  const guide = level === 'trace' || (level === 'hint' && done.length === 0) || slips - done.length > 2, next = k.strokes[done.length], d = (l: Point[]) => 'M' + l.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')
  const levels = Object.keys(LEVELS) as Level[], after = levels[levels.indexOf(level) + 1]
  return <div className="simple write"><Head>{`Write “${short(k)}”`}</Head>
    <div className="steps">{levels.map(l => <button key={l} type="button" aria-current={l === level ? 'step' : undefined} onClick={() => reset(l)}>{LEVELS[l]}</button>)}</div>
    <main className="pad-area"><p className="prompt"><b lang="ja">{reading(k.words[0].text)}</b>{k.words[0].english}</p><svg ref={pad} className={`pad ${k.strokes.length > 11 ? 'dense' : ''}`} viewBox="0 0 109 109" role="img" aria-label={`Writing area for ${short(k)}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onContextMenu={e => e.preventDefault()}>
      <path className="grid" d="M54.5 0V109M0 54.5H109" />{level === 'trace' && k.strokes.map((s, i) => <path key={i} className="ghost" d={s.d} />)}
      {!finished && guide && next && <><path className="guide" d={next.d} /><circle className="start" cx={model[done.length][0][0]} cy={model[done.length][0][1]} r="3" /></>}
      {done.map((_, i) => <path key={i} className="ink" d={k.strokes[i].d} />)}{line.length > 1 && <path className="ink live" d={d(line)} />}</svg>
      <p role="status">{note || `Stroke ${Math.min(done.length + 1, k.strokes.length)} of ${k.strokes.length}`}</p>
      {penOnly && <button type="button" className="link" onClick={() => { penSeen(false); setNote('') }}>Allow finger drawing</button>}</main>
    <div className="action">{finished ? <div className="pair"><Big plain onClick={() => reset()}>Again</Big>{after && !slips ? <Big onClick={() => reset(after)}>{LEVELS[after]}</Big> : <Big onClick={() => go(sameSet ? `kanji-${at(following)}-write` : `kanji-set-${setOf(k)}`)}>{sameSet ? 'Next kanji' : 'Lesson overview'}</Big>}</div>
      : <div className="pair"><Big plain disabled={!done.length} onClick={() => setDone(done.slice(0, -1))}>Undo</Big><Big plain disabled={!done.length} onClick={() => reset()}>Clear</Big></div>}</div></div>
}
const ROUND = 10
/** Half the questions ask for the reading, half for the right kanji, as in the JLPT. */
function Quiz({ pool }: { pool: string }) {
  const set = kanjiSets[Number(pool) - 1], words = set ? set.kanji.flatMap(k => k.words) : pool === 'all' ? allWords : kanjiSets.filter(s => s.level.toLowerCase() === pool).flatMap(s => s.kanji).flatMap(k => k.words), { known } = useProgress(), back = set ? `kanji-set-${pool}` : 'kanji'
  const make = () => { const seed = newId(), mixed = shuffle(words, seed), list = [...mixed.filter(w => !known.has(w.id)), ...mixed.filter(w => known.has(w.id))]; return { seed, list: list.slice(0, ROUND), i: 0, right: 0 } }   // words you do not know yet come first
  const [q, setQ] = useState(make), [picked, setPicked] = useState<string | null>(null), w = q.list[q.i], title = set ? `${set.level} lesson ${set.number} quiz` : pool === 'all' ? 'Kanji quiz' : `${pool.toUpperCase()} kanji quiz`
  if (!w) return <div className="simple"><Head>{title}</Head><Chat turn="end"><Tara>{q.right} of {q.list.length} right. Words you missed wait in Mistakes.</Tara></Chat><div className="action"><div className="pair"><Big plain onClick={() => go(back)}>Done</Big><Big onClick={() => { setPicked(null); setQ(make()) }}>Another {Math.min(ROUND, words.length)}</Big></div></div></div>
  const read = q.i % 2 === 0, options = kanjiOptions(w, kanji.find(k => k.words.includes(w))!.set ? kanjiSets.find(s => s.kanji.some(k => k.words.includes(w)))!.kanji.flatMap(k => k.words) : words, allWords, q.seed + w.id), right = picked === w.id
  const show = (x: KanjiWord) => <span lang="ja" className="ja">{read ? reading(x.text) : written(x.text)}</span>
  return <div className="simple"><Head>{title}</Head><Chat turn={`${q.i}${picked}`}><p className="count">{q.i + 1} of {q.list.length}</p>
    <Them><span lang="ja" className="ja large">{read ? written(w.text) : reading(w.text)}</span><small>{read ? 'How do you read it?' : `“${w.english}”. Which kanji is it?`}</small></Them>
    {picked && <><Me>{show(options.find(x => x.id === picked)!)}</Me><Tara live>{right ? 'Ayos! ' : 'Sayang! '}<Ja>{w.text}</Ja> means “{w.english}”.</Tara></>}</Chat>
    <div className="action">{picked ? <Big onClick={() => { setPicked(null); setQ({ ...q, i: q.i + 1, right: q.right + (right ? 1 : 0) }) }}>Next</Big>
      : <Options items={options.map(x => ({ key: x.id, node: show(x) }))} picked={picked} right={w.id} onPick={x => { setPicked(x); void record('kanji.answered', w.id, { correct: x === w.id, choice: x, kind: read ? 'read' : 'write' }) }} />}</div></div>
}
