# Design

A train journey across Japan. Each lesson is a station, from かごしま to わっかない. Tara, a tarsier conductor, guides in English with a little Taglish. The pictures in `design/` are the first version, kept for reference only.

## Two kinds of page
- **Main pages** (`Shell`): Learn, Kanji, Listening, Review, Settings. Side menu from 760 px, bottom menu on phones.
- **Practice pages** (`Play`): full screen, one task. Close button and steps on top, a small train on the progress line, one main button at the bottom.

## Learn
The region's landmark (`src/art/places/1..7.svg`) behind a train. Each car is one part of the lesson. The yellow car is next. Below: next stations, next kanji, review.

## Look
- Colors: navy `#23407a` and yellow `#fbcf4a` lead, on white. Green is right, red is wrong, always with words too.
- Type: M PLUS Rounded 1c for the interface, BIZ UDPGothic for Japanese. Both are inside the app.
- Buttons and tiles have a solid lower edge and press down when tapped.

## Answers
Choose, **Check**, then Continue. The bottom bar turns green or red and gives the right answer. Tara reacts.

## Movement
Small and slow: Tara blinks and moves her tail, clouds drift, the train rolls in once. No sounds. Everything stops with reduced motion.
