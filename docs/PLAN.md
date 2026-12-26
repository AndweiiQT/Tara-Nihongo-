> Original plan. Milestones M1 to M6 are built. React Router was replaced by a small built-in link switcher. Current instructions are in `CLAUDE.md`.

# Plan

## Learning flow for one lesson
1. **Vocabulary cards.** Sort each word as "I know it" or "Not yet". Study "Not yet" words in groups of 10, with audio.
2. **Vocabulary quiz.** Every word appears, including known ones. Mix three types: Japanese to meaning, meaning to Japanese, audio to meaning. A missed word returns after at least three other questions, or as late as possible when fewer remain. The quiz ends when every word has been answered correctly once. Show the first-try score.
3. **Recall round.** For missed words only: see the meaning, say the Japanese, reveal, mark "Got it" or "Again".
4. **Lesson.** For each point: the situation, how to build the sentence, form tables, common mistakes, then about four examples and one question. After all points: kanji, summary and ticket check.
5. **Ticket check.** Short multiple-choice grammar check.
6. **Reading.** Passage, then 3-4 true or false statements. After each answer, tap the sentence that proves it.
7. **Listening.** The script stays hidden until the first answer. Play, repeat line, slower speed. True/false or multiple choice.
8. **Stamp.** 済, then the next station.

Steps can be revisited at any time. Closing the app and coming back resumes at the same place.

## Review timing
A wrong answer makes the item due the same evening (18:00 local time, or 4 hours later if it is already past 14:00). Correct reviews move it to the next morning, then 3, 7 and 14 days. A wrong review sends it back to the start. Keep this in one tested function.

## Milestones
Each one ends with a stop for my review.

| No. | Milestone | Done when |
| --- | --- | --- |
| M1 | App shell, Today screen, fixed phone lesson screen, hamburger menu, laptop layout | Matches `design/screens`; sample Lesson 1 loads from JSON and passes the schema |
| M2 | Vocabulary cards, quiz and recall round, saved as events | Every word must be correct once; a reload in the middle resumes; quiz logic has unit tests |
| M3 | Lesson, ticket check, reading, listening and stamp | The sample lesson works from start to stamp on phone and laptop |
| M4 | Offline install | After "Save for offline", the lesson can be finished in airplane mode after a restart |
| M5 | Sign-in and automatic sync | Two devices study offline, reconnect, and both keep all results |
| M6 | Real Lesson 1 content from `source/` | I have approved the word list, lesson points and questions |
| M7 | Private deployment | Works on my S25 Ultra; signed-out visitors cannot open real lesson files |

## Later, not now
Kanji notebook (quiz and S Pen drawing), 50-station route map, weekly mini mock, open my own book PDF from the device, publisher audio import, backup export, lessons 2-50. Keep the structure ready for them, but do not build them yet. Menu items that are not built are hidden, not dead links.

## Acceptance test for Lesson 1
1. Sign in on the phone and save Lesson 1 for offline.
2. Turn on airplane mode, close the app completely and reopen it.
3. Finish the whole lesson with several wrong answers and earn the stamp.
4. On the laptop, also offline, answer some vocabulary.
5. Reconnect both. Within a minute of opening, both show the same stamp, mistakes and review dates, and nothing is lost or doubled.
