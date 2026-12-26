"""Packs the word voices of one lesson into one file, so 49 files replace 1,693. Run after changing words or voices."""
import json, os
root = os.path.join(os.path.dirname(__file__), '..'); index = {}
os.makedirs(f'{root}/public/audio/words', exist_ok=True)
for n in range(2, 51):
    nn = f'{n:02}'; at = [0]
    with open(f'{root}/public/audio/words/{nn}.mp3', 'wb') as out:
        for line in open(f'{root}/src/content/words/{nn}.txt', encoding='utf-8'):
            b = open(f'{root}/source/word-audio/lesson-{nn}/v{nn}-{line[:2]}.mp3', 'rb').read(); out.write(b); at.append(at[-1] + len(b))
    index[n] = at
json.dump(index, open(f'{root}/src/content/words/voices.json', 'w'), separators=(',', ':'))
