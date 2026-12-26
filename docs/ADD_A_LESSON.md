# Add a lesson

Copy the shape of `src/content/lesson-01.json`. The format is in `src/lib/types.ts`. `npm test` finds most mistakes.

## Steps for lesson NN
1. **Words.** Read `source/vocabulary/lesson-NN.json`. Use every word with `"extra": false` and skip the rest.
   - Keep the order. Ids look like `lNN-word`, and never change later.
   - Many words in lessons 11-25 have no `reading`. Add it, and show me those words so I can check them.
   - Write the text as `{漢字|かんじ}`. Add a short Taglish meaning where it helps.
   - Give words that are easy to mix up, or have nearly the same meaning, a shared `confusedWith` or `group`, so a quiz never has two right answers.
2. **Word audio.** It is already made in `source/word-audio/lesson-NN/`, named by the original id such as `v02-01.mp3`. The voice is VOICEVOX and the pitch follows a standard accent dictionary. Copy only the study words to `public/audio/lesson-NN/` and put the file name in `audio`.
3. **Lesson.** Lessons 1 to 26 are already written in `src/content/teaching/`. For later lessons, see Grammar below. When you add a full lesson file for 2 to 26, copy its `c:` questions into `ticketCheck` with the same ids (`l02-c1`, `l02-c2`…) and answers.
4. **Reading.** Write an original passage of about 120-300 characters, using only words and grammar up to this lesson. Add 3-4 true or false statements, each with one clear `proof` sentence.
5. **Listening.** See below.
6. **Switch it on.** Lessons are never locked: I can open any of them in any order. Import the file in `src/content/index.ts` and add it to `lessons`. A scene picture is optional: put an SVG in `src/art/` and add it to `scenes`.
7. Run `npm test` and `npm run build`. Keep `"status": "draft"`.

## Listening
3A clips are named by lesson and task: Lesson 2 has `L02-1.mp3` to `L02-4.mp3`. All 204 clips already show under **Listening**, grouped by lesson. A finished lesson adds questions to them.

Questions for every 3A clip in lessons 2-50 are already in `src/content/clip-questions.json`, and work under **Listening**. When you add a lesson, copy its clips from there into the lesson's `listening` list (`source: "publisher"`, the `file`, a short `title`, and the same `questions` with the same ids, so progress is kept).

Claude Code cannot hear audio. Never guess what a clip says or change an answer unless I tell you it is wrong.

Every lesson can also have one original computer-voice conversation. `scripts/voice.py` has the voice and its setup, and `scripts/build_lesson_01.py` shows how the Lesson 1 clip was made. The voice tool can be hard to install on Windows, so I may make that audio elsewhere and give you the MP3 and line times.

If a lesson has no listening clip yet, tell me. Do not invent one.

## Grammar (the lesson proper)
Lessons 1 to 26 are ready in `src/content/teaching/NN.txt`. A new file, such as `27.txt`, appears in the app by itself.
Every point teaches first and shows examples after. One line is one thing, and each line starts with a mark:
- `go:` what you can do after the lesson. `k:` kanji for the kanji step. `r:` a sentence to read, ` -- ` English. These come first.
- `## pattern ~ short title` starts a point.
- `i:` the situation. `b:` the sentence in pieces: `piece=job / piece=job -> English`.
- `p:` one short explanation. `t:` one table row, cells split by ` / `, the first row is the heading. `t2:` starts a second table.
- `x:` a common mistake: `wrong >> right ~ why`. `f:` a Tagalog hint.
- `e:` an example ` -- ` English. Put the taught part between stars: `わたし*は*`.
- `q:` a question after the examples, `c:` one for the ticket check: `question // right answer / wrong / wrong // why`.
Write furigana as `{学生|がくせい}`. Add new `c:` lines after the old ones, because answers are saved by their order. Lesson 1 keeps its ticket check in `lesson-01.json`.
Use your class slides only for the order of the points. Write the explanations and sentences yourself, because the slides are for internal use.

## Kanji
All 110 N5 and 200 N4 kanji are in. The first ten are in `src/content/kanji-01.json`, the rest in `src/content/kanji-n5-n4.json` (31 lessons in `sets`, class order).
1. For a new level, `node scripts/strokes.mjs 人 口 目 > strokes.json` gets the stroke order. Only `d` is needed; the browser works out the points.
2. Make a new file with `sets` and `kanji`, and join it at the END of the lists in `src/content/index.ts`. Links use the position, so the order never changes.
3. Word ids look like `n4-07-計-0`. Never change an id that exists: progress is saved under it.
4. One writing has one reading everywhere (`npm test` checks this), and quiz choices are picked by `src/lib/kanjiQuiz.ts`.
5. `npm run test:screens` draws every kanji and checks that each stroke is accepted.

## Credits
Keep the credits in `src/screens/Settings.tsx`. They are required for KanjiVG, the voice and the fonts.
