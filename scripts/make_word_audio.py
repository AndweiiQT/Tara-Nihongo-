"""Makes the computer-voice audio for source/vocabulary/lesson-XX.json, using scripts/voice.py.
Already run for lessons 2-50: the results are in source/word-audio. Finished files are skipped, so delete one to make it again."""
import json, os, re, sys
import pyopenjtalk
from voice import mp3, say as speak
src, out = 'source/vocabulary', 'source/word-audio'
def tidy(t):
    t = re.sub(r'\{(.+?)\|.+?\}', r'\1', t or '')
    t = re.sub(r'[\[［〔](.*?)[\]］〕]', lambda m: '' if re.search('[～〜~]', m[1]) or m[1] == 'な' else m[1], t)   # [お]みやげ keeps お; [な] and [しゃしんを～] go
    t = re.sub(r'（.*?）|\(.*?\)', '', t)
    t = re.sub(r'[ 　]+', '', t); t = re.sub(r'^[－‐\-]+', '', t)
    return re.sub(r'[～〜~…／/]+', '、', t).strip('、。')
# The class list has no furigana for some words, so the voice needs help with these.
SAY = json.load(open(os.path.join(os.path.dirname(__file__), 'say.json'))) if os.path.exists(os.path.join(os.path.dirname(__file__), 'say.json')) else {}
norm = lambda t: re.sub(r"[^ァ-ヴー]", '', pyopenjtalk.g2p(t, kana=True))
made, odd = 0, []
for n in range(2, 51):
    d = json.load(open(f'{src}/lesson-{n:02}.json')); os.makedirs(f'{out}/lesson-{n:02}', exist_ok=True)
    for w in d['words']:
        if w['extra']: continue
        text, read = tidy(w['text']), SAY.get(w['id']) or tidy(w['reading'])
        say = text if text and (not read or norm(text) == norm(read)) else read   # the kana reading wins when the voice would misread the kanji
        if not say or not norm(say): odd.append((w['id'], w['text'], w['reading'])); continue
        if '--list' in sys.argv:
            if not read: print(w['id'], w['text'], norm(say))
            continue
        path = f"{out}/lesson-{n:02}/{w['id']}.mp3"
        if os.path.exists(path): continue
        x, kana = speak(say); mp3(x, path); made += 1
print(made, 'files made; could not say:', odd)
