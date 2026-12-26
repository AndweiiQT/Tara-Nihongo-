# Start here

The app is built. Lesson 1 is complete, and the grammar of Lessons 1 to 26 is ready.

## Open it on your laptop
1. Install Node.js 22 or newer.
2. Unzip this folder, for example into `Documents/tara-nihongo`, and open it in VS Code.
3. In the terminal: `npm install`, then `npm run dev`. Open the link it prints.

## Put it on your phone
Follow `docs/DEPLOY.md`. Part 1 (Vercel) is enough to study offline. Part 2 (Supabase) turns on sync.

## Add the next lesson
Start Claude Code inside this folder and paste:

```text
Read CLAUDE.md and docs/ADD_A_LESSON.md. Prepare the words, reading and
listening of Lesson 2 from source/vocabulary/lesson-02.json. Its grammar is ready
in src/content/teaching/02.txt.
First show me the word list, the
passage and all questions in tables. Wait for my OK before writing files.
Then add it, run npm test and npm run build, and tell me what to try.
```
Change the numbers for later lessons.

## Add more kanji
All 310 N5 and N4 kanji are already in. Use this for N3 and up.
```text
Read CLAUDE.md and docs/ADD_A_LESSON.md. Add these kanji to the notebook:
[kanji]. Use standard readings and common words of your own choice, not text
copied from my PDFs. Show me the readings and words first.
```

## Fix a bug
```text
Reproduce this problem first: [what I did, what I expected, what happened,
phone or laptop]. Find the cause, explain it simply, make the smallest fix,
add a test that would have caught it, and run npm test and npm run test:screens.
```
