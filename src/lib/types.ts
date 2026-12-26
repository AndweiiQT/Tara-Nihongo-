export interface Word { id: string; text: string; reading: string; english: string; taglish?: string; type: string; audio?: string; spoken?: string; group?: string; confusedWith?: string[] }
/** The words of one lesson. A full lesson has them too, so both work on the word screens. */
export interface WordList { id: string; number: number; vocabulary: Word[] }
export interface Example { text: string; english: string }
/** One grammar point. `build` shows how the sentence is made; `body` keeps notes and tables in teaching order. */
export interface Topic { id: string; pattern: string; title: string; idea: string; build?: { parts: { text: string; role: string }[]; english: string }; body: (string | string[][])[]; slip?: { bad: string; good: string; why: string }; taglish?: string; examples: Example[]; tries: Choice[] }
export interface Teaching { number: number; goal: string; kanji: string[]; reads: Example[]; topics: Topic[]; checks: Choice[] }
export interface Replay { start: number; end: number }
export interface Choice { id: string; kind: 'choice'; prompt: string; options: string[]; answer: string; explanation: string; replay?: Replay }
export interface TrueFalse { id: string; kind: 'trueFalse'; statement: string; answer: boolean; explanation: string; proof?: string; replay?: Replay }
export type Question = Choice | TrueFalse
export interface Sentence { id: string; text: string }
export interface Reading { id: string; title: string; english: string; sentences: Sentence[]; paragraphs: string[][]; questions: TrueFalse[] }
export interface Line { id: string; speaker: string; text: string; start: number; end: number }
export interface Clip { id: string; title: string; source: 'computer' | 'publisher'; audio?: string; file?: string; original?: string; length?: number; lines?: Line[]; questions: Question[] }
export interface Lesson {
  schemaVersion: number; id: string; number: number; level: string; contentVersion: number; status: string; title: string; scene: string
  vocabulary: Word[]; lesson: { ticketCheck: Choice[] }; reading: Reading[]; listening: Clip[]
}
export interface KanjiWord { id: string; text: string; english: string }
export interface Stroke { d: string; points?: [number, number][] }
export interface Kanji { id: string; set?: string; char: string; meaning: string; kun: string[]; on: string[]; words: KanjiWord[]; strokes: Stroke[] }

export type Part = 'vocabulary' | 'lesson' | 'reading' | 'listening'
export const PARTS: Part[] = ['vocabulary', 'lesson', 'reading', 'listening']

/** One thing the learner did. Events are added and never changed. */
export interface StudyEvent {
  id: string; deviceId: string; type: string; itemId: string
  payload: Record<string, unknown>; happenedAt: string
}
