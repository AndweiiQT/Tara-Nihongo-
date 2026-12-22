# Start here

The app is built, with Lesson 1 complete.

## Open it on your laptop
1. Install Node.js 22 or newer.
2. Unzip this folder, for example into `Documents/tara-nihongo`, and open it in VS Code.
3. In the terminal: `npm install`, then `npm run dev`. Open the link it prints.

## Put it on your phone
Follow `docs/DEPLOY.md`. Part 1 (Vercel) is enough to study offline. Part 2 (Supabase) turns on sync.

## Add the next lesson
Start Claude Code inside this folder and paste:

```text
Read CLAUDE.md and docs/ADD_A_LESSON.md. Prepare Lesson 2 from
source/vocabulary/lesson-02.json and my class file in source/lessons/.
First show me the word list, the grammar points with their examples, the
passage and all questions in tables. Wait for my OK before writing files.
Then add it, run npm test and npm run build, and tell me what to try.
```
Change the numbers for later lessons.

## Add more kanji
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
