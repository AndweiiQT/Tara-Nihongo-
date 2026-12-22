# Add a lesson

Copy the shape of `src/content/lesson-01.json`. The format is in `src/lib/types.ts`. `npm test` finds most mistakes.

## Steps for lesson NN
1. **Words.** Read `source/vocabulary/lesson-NN.json`. Use every word with `"extra": false` and skip the rest.
   - Keep the order. Ids look like `lNN-word`, and never change later.
   - Many words in lessons 11-25 have no `reading`. Add it, and show me those words so I can check them.
   - Write the text as `{漢字|かんじ}`. Add a short Taglish meaning where it helps.
   - Give words that are easy to mix up, or have nearly the same meaning, a shared `confusedWith` or `group`, so a quiz never has two right answers.
2. **Word audio.** It is already made in `source/word-audio/lesson-NN/`, named by the original id such as `v02-01.mp3`. The voice is VOICEVOX and the pitch follows a standard accent dictionary. Copy only the study words to `public/audio/lesson-NN/` and put the file name in `audio`.
3. **Lesson.** One topic per grammar point, at most two examples each. Remove repeated questions. At most six summary lines. Six ticket checks.
4. **Reading.** Write an original passage of about 120-300 characters, using only words and grammar up to this lesson. Add 3-4 true or false statements, each with one clear `proof` sentence.
5. **Listening.** See below.
6. **Switch it on.** Lessons are never locked: I can open any of them in any order. Import the file in `src/content/index.ts` and add it to `lessons`. A scene picture is optional: put an SVG in `src/art/` and add it to `scenes`.
7. Run `npm test` and `npm run build`. Keep `"status": "draft"`.

## Listening
3A clips are named by lesson and task: Lesson 2 has `L02-1.mp3` to `L02-4.mp3`. All 204 clips already show under **Listening**, grouped by lesson. A finished lesson adds questions to them.

Claude Code cannot hear audio. Never guess what a clip says. Write questions for a clip only when I give its script or answers. Without them, leave the clip out of the lesson file. It can still be played under **Listening**.

Every lesson can also have one original computer-voice conversation. `scripts/voice.py` has the voice and its setup, and `scripts/build_lesson_01.py` shows how the Lesson 1 clip was made. The voice tool can be hard to install on Windows, so I may make that audio elsewhere and give you the MP3 and line times.

If a lesson has no listening clip yet, tell me. Do not invent one.

## Kanji
1. `node scripts/strokes.mjs 人 口 目 > strokes.json` gets the stroke order.
2. Add each kanji to a file like `src/content/kanji-01.json` and join the lists in `src/content/index.ts`. Always add new kanji after the old ones.
3. Word ids look like `k02-人-0`. Quiz words need different readings from each other.

## Credits
Keep the credits in `src/screens/Settings.tsx`. They are required for KanjiVG, the voice and the fonts.
