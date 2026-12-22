# Design

The approved look is a train journey across Japan. Each lesson is a station. Lesson 1 is **かごしま**. Tara, a tarsier conductor, explains in Taglish.

## Files
- `design/screens/` approved pictures. These win if anything else disagrees, apart from the changes listed below.
- `design/reference/*.dc.html` source of those screens. Read them for sizes, spacing and SVG. They use a design tool's own tags (`x-dc`, `sc-if`, `dc-import`) and will not run by themselves. Do not copy that runtime.
- `design/art/` scenes and Tara as SVG. When two inline scenes are on one page, give their gradients different ids.
- `design/tokens.css` colors and type.

## Changes since the pictures
- Phone bottom bar is now **Vocabulary, Lesson, Reading, Listening**. "My book" moves to the menu later.
- Lesson 1 uses `scene-01-kagoshima.svg`, with previous station empty and next station くまもと.

## Phone lesson screen
Fixed height (`100dvh`), like a chat app. Only the middle can scroll, and normal steps should fit at 412 x 915 without scrolling.

1. **Top, fixed:** scene, hamburger, "Lesson 1 of 50", small station sign.
2. **Steps:** a slim row for the parts of the current section.
3. **Middle:** the content as chat. Tara is on the left in pale yellow, the learner on the right in blue, other people on the left in pale blue.
4. **Action area, fixed:** the reply choices or one main button.
5. **Bottom bar, fixed:** the four lesson parts, with the current one in yellow. Respect the phone's safe area.

## Screens without a picture yet
Build them with the same parts:

**Vocabulary cards.** One large card in the middle: Japanese at 44 px or more, furigana, audio button. Tap to show English and Taglish. Action area: "Not yet" and "I know it". Show "5 of 17".

**Vocabulary quiz.** The prompt is a chat bubble. Four large choices, 2 x 2 for short answers or stacked for long ones. The chosen answer becomes the learner's bubble, then Tara replies with the right answer. Wrong choices come from `confusedWith` first, then the same `type`, then any other word in the lesson. Never show two correct choices.

**Reading.** The passage fills the middle with generous line spacing and is the one place where scrolling is expected. The current statement stays in the action area with True and False. Then ask "Which sentence proves it?" and let the learner tap a sentence. Mark it with a yellow underline.

**Listening.** Player with play, repeat line, speed 0.75 and 1.0. After the first answer, the script appears as a chat and highlights the current line using `start` and `end`.

**Stamp.** Red circle with 済, slightly tilted, landing once with a short motion. With reduced motion it simply appears.

## Laptop
A wide scene on top, then two columns: study content on the left and the current check plus lesson parts on the right. Both columns start at the same height. No large empty areas.

## Reading help
Hide furigana, cover English, larger text. The choices are remembered and synced. The grammar highlight is a clean yellow underline **below** the characters, never across them.

## Fonts
BIZ UDPGothic for Japanese and Atkinson Hyperlegible for English. Host both inside the app (for example with Fontsource) so they work offline.
