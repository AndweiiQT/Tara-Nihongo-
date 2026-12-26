import type { Choice, Teaching, Topic } from './types'
const cut = (t: string) => t.split(/(?:^|\s)\/(?:\s|$)/).map(x => x.trim())
const two = (t: string, by: string) => { const i = t.indexOf(by); return i < 0 ? [t.trim(), ''] : [t.slice(0, i).trim(), t.slice(i + by.length).trim()] }
/** prompt // right answer / wrong / wrong // why */
function question(id: string, t: string): Choice { const [prompt, options, explanation] = t.split(' // ').map(x => x.trim()), list = cut(options ?? ''); return { id, kind: 'choice', prompt, options: list, answer: list[0], explanation } }
/** Reads one file of src/content/teaching. docs/ADD_A_LESSON.md explains the marks. */
export function parseTeaching(number: number, text: string): Teaching {
  const out: Teaching = { number, goal: '', kanji: [], reads: [], topics: [], checks: [] }, L = String(number).padStart(2, '0')
  let t: Topic | undefined, before = ''
  for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    if (line.startsWith('## ')) { const [pattern, title] = two(line.slice(3), ' ~ '); t = { id: `l${L}-t${out.topics.length + 1}`, pattern, title, idea: '', body: [], examples: [], tries: [] }; out.topics.push(t); before = ''; continue }
    const m = line.match(/^(\w+):\s?(.*)$/); if (!m) throw new Error(`Lesson ${number}: cannot read “${line}”`)
    const [, key, v] = m
    if (key === 'go') out.goal = v
    else if (key === 'k') out.kanji = [...v]
    else if (key === 'r') { const [text, english] = two(v, ' -- '); out.reads.push({ text, english }) }
    else if (!t) throw new Error(`Lesson ${number}: “${key}:” comes before the first point`)
    else if (key === 'i') t.idea = v
    else if (key === 'b') { const [parts, english] = two(v, ' -> '); t.build = { english, parts: cut(parts).map(p => { const [text, role] = two(p, '='); return { text, role } }) } }
    else if (key === 'p') t.body.push(v)
    else if (key === 't' || key === 't2') { if (before === key) (t.body[t.body.length - 1] as string[][]).push(cut(v)); else t.body.push([cut(v)]) }
    else if (key === 'x') { const [bad, rest] = two(v, ' >> '), [good, why] = two(rest, ' ~ '); t.slip = { bad, good, why } }
    else if (key === 'f') t.taglish = v
    else if (key === 'e') { const [text, english] = two(v, ' -- '); t.examples.push({ text, english }) }
    else if (key === 'q') t.tries.push(question(`${t.id}-q${t.tries.length + 1}`, v))
    else if (key === 'c') out.checks.push(question(`l${L}-c${out.checks.length + 1}`, v))
    else throw new Error(`Lesson ${number}: “${key}:” is not a known mark`)
    before = key
  }
  return out
}
