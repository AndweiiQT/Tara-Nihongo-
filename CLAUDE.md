# Tara, Nihongo!

A private study app for one learner: Minna no Nihongo lessons 1-50 (N5 to N4). It works offline and syncs between a Samsung S25 Ultra and a laptop. **The app, Lesson 1 and the grammar of Lessons 1-26 are finished. The work now is words and reading for lessons 2-50, grammar for 27-50, and fixing bugs.**

## How to work with me
- I am a full-stack JavaScript developer, not an expert coder. Explain decisions in plain English.
- Do one lesson or one bug at a time, then stop and tell me what to try.
- Ask before adding a dependency, changing the database, deploying, or deleting files.
- Never claim something works unless you ran it. Say what you could not test.

## Commands
- `npm run dev` start the app. `npm run dev -- --host` also opens it to a phone on the same Wi-Fi.
- `npm test` study logic and lesson content checks. Run after every content change.
- `npm run build` type check and production build.
- `npm run test:screens` the whole lesson in a real browser, offline use and kanji writing. First time: `npx playwright install chromium`.

## Where things are
- `src/content/` lesson data and `index.ts`, which switches lessons on. `src/lib/types.ts` is the data format.
- `src/content/teaching/NN.txt` the grammar of each lesson: teach first, examples after. `src/lib/teaching.ts` reads it.
- `src/content/words/NN.txt` the words of Lessons 2 to 50, and `voices.json`, where each word is in its sound file. `src/lib/words.ts` reads them.
- `src/lib/trip.js` and `src/trip.css` move the front page (`Landing.tsx`): one scroll or swipe is one station. Everything on a stop must be readable the moment the train arrives; nobody waits for an animation.
- `src/screens/` one file per screen. `src/ui/parts.tsx` shared pieces. `src/styles.css` all styling.
- `src/lib/store.ts` saves to the device. `sync.ts` and `cloud.ts` do the sync. `clips.ts` imports, uploads and downloads the 3A clips, sorted by lesson from names like `L04-2.mp3`. `quiz.ts`, `review.ts`, `progress.ts`, `strokes.ts` are plain tested functions.
- `docs/ADD_A_LESSON.md` how to add a lesson. `docs/DEPLOY.md` Vercel, phone and sync. `docs/DESIGN.md` the look now; `design/` holds the older pictures.

## Rules that must not break
1. **Local first.** Every answer is saved on the device before anything else. The screen never waits for the network.
2. **Events are never edited or deleted.** Stamps, scores and review dates are worked out from events.
3. **Never change an item id** in a lesson I have studied. My progress points to it. New ids are fine.
4. **Private files stay out.** Nothing from `source/` goes into git or the site, except word audio copied for a finished lesson. Book pages, 3A audio and "internal use only" pages never do. 3A clips live only on my devices and in my private Supabase `clips` bucket, which needs my sign-in. Never put them in `public/`, git or a public bucket.
5. **No secret keys in the app.** Only the Supabase URL and publishable key. I type keys myself into `.env.local` and Vercel.
6. **Lesson text is data.** Never put it inside a component. Mark new lessons `"status": "draft"` until I say a teacher has checked them.
7. **Database changes to Dexie** need a new `db.version(n)`. Never edit version 1.
8. **Links are plain names** such as `#lesson-1-reading`. No slashes, no router library.
9. **Keep the approved design** (`docs/DESIGN.md`): white pages, navy and yellow, bold rounded type, Tara, and one job per screen. Main pages sit in `Shell` (side menu from 760 px, bottom menu on phones: Learn, Kanji, Listening, Review, Settings). Lesson parts, kanji practice and clips use `Play`, a full-screen page with a close button, a train on the progress line and one main button at the bottom. Quizzes use `Question`: choose, **Check**, then Continue; keys 1 to 4 and Enter work. Movement is small and calm, never bouncing everywhere, and stops with reduced motion. A page with one task must not scroll. **Grammar pages never scroll**: `src/ui/pages.tsx` turns them like slides. Test at 360x740, 412x780, 800x1180, 820x1180, 1366x630, 1530x693, 1280x900 and 1920x950. On monitors lesson pages are enlarged and centered (`--z` at the end of `styles.css`).
10. **Vocabulary order:** word list, flashcards, quiz of every word, then recall of the missed words.

## Quality bar
No sideways scrolling from 360 to 1440 px. Touch targets at least 44 px. Japanese in `lang="ja"` with real `<ruby>`. Text contrast 4.5:1. Never show meaning by color alone. Respect reduced motion.

## Kanji practice
`#kanji-N` learn, `#kanji-N-write` trace, `#kanji-N-five` five empty boxes (`FiveTimes.tsx`). `judge()` in `src/lib/strokes.ts` moves and scales the drawing onto the model, checks each stroke, and refuses a look-alike such as 入 for 八. Five right counts as written from memory. The row of kanji appears only on the learn page: never show the answer on a memory screen. Kanji lesson names are in `sets` of `kanji-n5-n4.json`.
