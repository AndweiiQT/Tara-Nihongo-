"""The Japanese computer voice: VOICEVOX (credit needed: "VOICEVOX:四国めたん" and "VOICEVOX:玄野武宏").
Setup, only needed to make new audio. Put these in one folder and set VOICEVOX_DIR to it:
  voicevox_core 0.16.0 wheel (pip install it), voicevox_onnxruntime 1.17.3 (unpacked), 0.vvm and 4.vvm,
  all from the VOICEVOX releases on GitHub. Also: pip install pyopenjtalk numpy, and ffmpeg."""
import glob, io, os, re, subprocess, wave
import numpy as np, pyopenjtalk
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
HOME = os.environ.get('VOICEVOX_DIR', '/home/claude/vv')
WOMAN, MAN, RATE = 2, 11, 24000
_dic = [p for p in glob.glob(os.path.dirname(pyopenjtalk.__file__) + '/open_jtalk_dic*') if os.path.isdir(p)][0]
_s = Synthesizer(Onnxruntime.load_once(filename=glob.glob(HOME + '/voicevox_onnxruntime-*/lib/*onnxruntime*.*')[0]), OpenJtalk(_dic), cpu_num_threads=2)
for f in ('0.vvm', '4.vvm'):
    with VoiceModelFile.open(f'{HOME}/{f}') as m: _s.load_voice_model(m)
# Accents that the dictionary splits or guesses badly. ' marks the drop in pitch.
ACCENT = {'初めまして': "ハジメマ'_シテ", 'あのかた': "アノカタ'", 'あの方': "アノカタ'", 'あの人': "アノ_ヒト'", 'だれ': "ダ'レ", 'おいくつ': "オイ_クツ'", '日本': "ニホ'ン", 'にほん': "ニホ'ン",
    '研究者': "ケンキュ'ウシャ", 'にじゅうよんさい': "ニ'ジュウ/ヨ'ンサイ", 'お名前は？': "オナマエワ'？", 'どうぞ よろしく お願いします': "ド'オゾ、ヨロ_シク'/オネガイシマ'_ス",
    'あのかたはどなたですか': "アノカタ'ワ/ド'ナタデ_スカ"}
VOWEL = {v: v + row for v, row in dict(ア='カサタナハマヤラワガザダバパャァ', イ='キシチニヒミリギジビピィ', ウ='クスツヌフムユルグズブプュゥヴ', エ='ケセテネヘメレゲゼデベペェ', オ='コソトノホモヨロヲゴゾドボポョォ').items()}
def shift(k):
    """The pitch cannot drop on ン, ッ or the second half of a long vowel: it drops one beat earlier."""
    k = re.sub(r"(?<=[ァ-ヴ])([ンッ])'(?=[ァ-ヴ_])", r"'\1", k)
    return re.sub(r"(.)([アイウエオ])'(?=[ァ-ヴ_])", lambda m: f"{m[1]}'{m[2]}" if m[1] in VOWEL[m[2]] else m[0], k)
def query(text, who=WOMAN):
    k = ACCENT.get(text.strip('。'))
    if not k:
        q = _s.create_audio_query(text, who); k = shift(q.kana)
        if k == q.kana: return q
    return _s.create_audio_query_from_kana(k, who)
def say(text, who=WOMAN, speed=None):
    q = query(text, who); beats = len(re.sub(r"[^ァ-ヴ]|[ャュョァィゥェォ]", '', q.kana))
    q.speed_scale = speed or (.78 if beats <= 3 else .88)   # short words need more time
    q.pre_phoneme_length = .1; q.post_phoneme_length = .14; q.output_sampling_rate = RATE; q.output_stereo = False
    w = wave.open(io.BytesIO(_s.synthesis(q, who))); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    loud = x[np.abs(x) > .02]; gain = min(.11 / max(1e-4, float(np.sqrt((loud ** 2).mean()))), .8 / float(np.abs(x).max()))   # same loudness everywhere, never near the limit
    return x * gain, q.kana
def mp3(x, path):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', path], input=x.astype(np.float32).tobytes(), check=True)
