import type { Kanji, Lesson, Part, Question, Teaching, Word } from '../lib/types'
import { PARTS } from '../lib/types'
import { parseTeaching } from '../lib/teaching'
import one from './lesson-01.json'
import clipQuestions from './clip-questions.json'
import kanjiOne from './kanji-01.json'
import kanjiMore from './kanji-n5-n4.json'
import scene1 from '../art/scene-01-kagoshima.svg?url'
import scene4 from '../art/scene-04-shimonoseki.svg?url'
import scene15 from '../art/scene-15-kyoto.svg?url'

/** Add each new lesson here. */
export const lessons: Lesson[] = [one as unknown as Lesson]
/** Kanji keep their place in this list, because links use it. Add new ones at the end. */
export const kanji: Kanji[] = [...(kanjiOne.kanji as unknown as Kanji[]).map(k => ({ ...k, set: 'n5-01' })), ...kanjiMore.kanji as unknown as Kanji[]]
export interface KanjiSet { id: string; level: string; number: number; title: string; kanji: Kanji[] }
/** The class order: N5 lessons 1 to 11, then N4 lessons 1 to 20. */
export const kanjiSets: KanjiSet[] = kanjiMore.sets.map(s => ({ ...s, kanji: kanji.filter(k => k.set === s.id) }))
/** The grammar of each lesson, one text file per lesson. A new file is picked up by itself. */
const texts = import.meta.glob<string>('./teaching/*.txt', { query: '?raw', import: 'default', eager: true })
export const teaching: Teaching[] = Object.keys(texts).sort().map(f => parseTeaching(Number(f.match(/(\d+)\.txt/)![1]), texts[f]))
export const teachingByNumber = (n: number) => teaching.find(t => t.number === n)
/** The parts a lesson has now. Only a full lesson file has words and reading. */
export const partsOf = (n: number): Part[] => lessonByNumber(n) ? PARTS : teachingByNumber(n) ? ['lesson', 'listening'] : []
export const partLink = (n: number, p: Part) => p === 'listening' && !lessonByNumber(n) ? `listening-${n}` : `lesson-${n}-${p}`
export const lessonByNumber = (n: number) => lessons.find(l => l.number === n)
const words = new Map(lessons.flatMap(l => l.vocabulary.map(w => [w.id, { word: w, lesson: l }] as const)))
export const findWord = (id: string): { word: Word; lesson: Lesson } | undefined => words.get(id)
const checks = new Map([...lessons.flatMap(l => l.lesson.ticketCheck), ...teaching.flatMap(t => t.checks)].map(q => [q.id, q] as const))
export const findCheck = (id: string) => checks.get(id)
export const findKanjiWord = (id: string) => { const k = kanji.find(k => k.words.some(w => w.id === id)); return k && { kanji: k, word: k.words.find(w => w.id === id)! } }

const S = `かごしま|鹿児島|Names, countries and jobs
くまもと|熊本|This and that, whose it is
はかた|博多|Places and prices
しものせき|下関|Time, days, phone numbers
ひろしま|広島|Going places, dates
おかやま|岡山|Daily activities
ひめじ|姫路|Tools, giving and receiving
あかし|明石|Describing things
すま|須磨|Likes, skills, reasons
こうべ|神戸|Where things and people are
あしや|芦屋|Counting, how often
にしのみや|西宮|Past descriptions, comparing
あまがさき|尼崎|Wants, going to do something
おおさか|大阪|Requests, what is happening now
きょうと|京都|Permission and rules
なごや|名古屋|Steps in order
とよはし|豊橋|Must and must not
はままつ|浜松|Abilities and hobbies
かけがわ|掛川|Experiences and changes
しずおか|静岡|Casual speech
ふじ|富士|Opinions, what someone said
あたみ|熱海|Describing with longer phrases
かまくら|鎌倉|When, and directions
よこはま|横浜|Giving and receiving favors
とうきょう|東京|If, and even if
おおみや|大宮|Explaining reasons
うつのみや|宇都宮|What you can do
なすしおばら|那須塩原|Two things at once, habits
しらかわ|白河|States, finishing, regret
こおりやま|郡山|Things prepared in advance
あいづわかまつ|会津若松|Plans and intentions
ふくしま|福島|Advice and probability
やまがた|山形|Commands and signs
せんだい|仙台|Following instructions
まつしま|松島|If, choosing the best option
ひらいずみ|平泉|Goals and changes
はなまき|花巻|Passive
もりおか|盛岡|Talking about actions
はちのへ|八戸|Giving causes
あおもり|青森|Whether or not, trying things
はこだて|函館|Polite giving and receiving
おおぬま|大沼|Purpose
とうや|洞爺|Looks like, about to
のぼりべつ|登別|Too much, easy or hard to do
とまこまい|苫小牧|In case of, even though
さっぽろ|札幌|Just about to, just did
おたる|小樽|Hearsay, seems like
あさひかわ|旭川|Making or letting someone do
ふらの|富良野|Respectful language
わっかない|稚内|Humble language`
export interface Station { number: number; kana: string; kanji: string; topic: string }
export const stations: Station[] = S.split('\n').map((l, i) => { const [kana, k, topic] = l.split('|'); return { number: i + 1, kana, kanji: k, topic } })
const scenes: Record<number, string> = { 1: scene1, 4: scene4, 15: scene15 }
export const lessonTitle = (n: number) => lessonByNumber(n)?.title ?? stations[n - 1].topic
export const sceneFor = (n: number) => scenes[n] ?? [scene15, scene1, scene4][n % 3]

export interface ClipPractice { task: string; length?: number; questions: Question[] }
/** Questions for a 3A clip such as L04-2.mp3: from the finished lesson, or from clip-questions.json. */
export function practiceFor(file: string): ClipPractice {
  const own = lessons.flatMap(l => l.listening).find(c => c.file === file)
  return own ? { task: own.title, length: own.length, questions: own.questions } : (clipQuestions as unknown as Record<string, ClipPractice>)[file.replace('.mp3', '')]
}
