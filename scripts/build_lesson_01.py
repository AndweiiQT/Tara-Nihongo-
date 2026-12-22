"""Rebuilds Lesson 1 content and computer-voice audio.
Needs the voice from scripts/voice.py, and pip install svgpathtools."""
import json,re,subprocess,sys,os,numpy as np
from voice import say as speak,mp3,WOMAN,MAN,RATE
OUT='src/content/';AUD='public/audio/lesson-01/';os.makedirs(AUD,exist_ok=True)
kana=lambda t:re.sub(r'\{(.+?)\|(.+?)\}',r'\2',t)
plain=lambda t:re.sub(r'\{(.+?)\|(.+?)\}',r'\1',t)
W=[ # id, text, spoken, english, taglish, type, group
('watashi','{私|わたし}','私','I, me','ako','people',''),
('anata','あなた','あなた','you','ikaw, kayo','people',''),
('anohito','あの{人|ひと}','あの人','that person, he, she','ang taong iyon, siya','people','that-person'),
('anokata','あの{方|かた}','あのかた','that person (polite)','siya po, magalang','people','that-person'),
('san','～さん','田中さん','Mr., Ms. (after a name)','G., Gng., Bb.','suffix',''),
('chan','～ちゃん','ななこちゃん','(added to a child’s name)','para sa pangalan ng bata','suffix',''),
('jin','～{人|じん}','フィリピン人','person from (a country)','taga-(bansa)','suffix',''),
('sensei','{先生|せんせい}','先生','teacher (not used for yourself)','guro, hindi para sa sarili','job','teacher'),
('kyoushi','{教師|きょうし}','教師','teacher (as a job)','guro, bilang trabaho','job','teacher'),
('gakusei','{学生|がくせい}','学生','student','estudyante','job',''),
('kaishain','{会社員|かいしゃいん}','会社員','company employee','empleyado','job','employee'),
('shain','{社員|しゃいん}','社員','employee of (a named company)','empleyado ng (kumpanya)','job','employee'),
('ginkouin','{銀行員|ぎんこういん}','銀行員','bank employee','empleyado sa bangko','job',''),
('isha','{医者|いしゃ}','医者','doctor','doktor','job',''),
('kenkyuusha','{研究者|けんきゅうしゃ}','研究者','researcher','mananaliksik','job',''),
('daigaku','{大学|だいがく}','大学','university','unibersidad','place',''),
('byouin','{病院|びょういん}','病院','hospital','ospital','place',''),
('dare','だれ','だれ','who','sino','question','who'),
('donata','どなた','どなた','who (polite)','sino po','question','who'),
('sai','～{歳|さい}','にじゅうよんさい','~ years old','~ taong gulang','suffix',''),
('nansai','{何歳|なんさい}','何歳','how old','ilang taon','question','age'),
('oikutsu','おいくつ','おいくつ','how old (polite)','ilang taon na po','question','age'),
('hai','はい','はい','yes','oo, opo','phrase',''),
('iie','いいえ','いいえ','no','hindi, hindi po','phrase',''),
('hajimemashite','{初|はじ}めまして。','はじめまして。','How do you do? (first meeting)','unang pagkikita','phrase','greet'),
('karakimashita','～から {来|き}ました。','フィリピンから来ました。','I came from ~.','galing ako sa ~','phrase',''),
('yoroshiku','どうぞ よろしく お{願|ねが}いします。','どうぞよろしくお願いします。','Pleased to meet you.','ikinagagalak kitang makilala','phrase','greet'),
('shitsurei','{失礼|しつれい}ですが','失礼ですが。','Excuse me, but …','mawalang-galang na po','phrase',''),
('onamae','お{名前|なまえ}は？','お名前は？','May I have your name?','ano po ang pangalan ninyo','phrase',''),
('kochira','こちらは ～さんです。','こちらは、リーさんです。','This is Mr./Ms. ~.','ito po si ~','phrase',''),
('amerika','アメリカ','アメリカ','U.S.A.','Amerika','country',''),
('igirisu','イギリス','イギリス','U.K.','UK','country',''),
('indo','インド','インド','India','India','country',''),
('indoneshia','インドネシア','インドネシア','Indonesia','Indonesia','country',''),
('kankoku','{韓国|かんこく}','韓国','South Korea','South Korea','country',''),
('tai','タイ','タイ','Thailand','Thailand','country',''),
('chuugoku','{中国|ちゅうごく}','中国','China','China','country',''),
('doitsu','ドイツ','ドイツ','Germany','Germany','country',''),
('nihon','{日本|にほん}','にほん','Japan','Japan','country',''),
('burajiru','ブラジル','ブラジル','Brazil','Brazil','country','')]
conf={'indo':['indoneshia'],'indoneshia':['indo'],'isha':['kaishain','gakusei'],'byouin':['ginkouin'],'ginkouin':['byouin','kaishain'],'kenkyuusha':['kaishain'],'kankoku':['chuugoku'],'chuugoku':['kankoku'],'anohito':['anata'],'dare':['nansai'],'karakimashita':['kochira']}
vocab=[]
for k,t,say,en,tl,ty,gr in W:
    x,_=speak(say);mp3(x,AUD+k+'.mp3')
    d=dict(id='l01-'+k,text=t,reading=kana(t),english=en,taglish=tl,type=ty,audio=k+'.mp3')
    if gr:d['group']=gr
    if '～' in t:d['spoken']=say
    if k in conf:d['confusedWith']=['l01-'+c for c in conf[k]]
    vocab.append(d)
assert len(vocab)==40
S=[('s1','{初|はじ}めまして。アナ・クルスです。'),('s2','フィリピンから{来|き}ました。'),('s3','{私|わたし}は24{歳|さい}です。'),('s4','{学生|がくせい}じゃありません。'),('s5','あおぞら{電気|でんき}の{社員|しゃいん}です。'),
('s6','こちらは{田中|たなか}さんです。'),('s7','{田中|たなか}さんもあおぞら{電気|でんき}の{社員|しゃいん}です。'),('s8','あの{人|ひと}はリーさんです。'),('s9','リーさんは{中国人|ちゅうごくじん}です。'),('s10','{会社員|かいしゃいん}じゃありません。'),('s11','さくら{大学|だいがく}の{先生|せんせい}です。')]
L=[('A','すみません。マリオさんですか。'),('B','いいえ、{私|わたし}はマリオじゃありません。レオです。'),('A','あ、すみません。レオさんは{学生|がくせい}ですか。'),('B','いいえ、{医者|いしゃ}です。'),('A','あの{方|かた}はどなたですか。'),('B','マリオさんです。マリオさんも{医者|いしゃ}です。')]
seg=[];t=0;lines=[];sr=RATE
for who,tx in L:
    x,_=speak(plain(tx).replace('あの方','あのかた'),WOMAN if who=='A' else MAN)
    lines.append(dict(id=f'k1-l{len(lines)+1}',speaker=who,text=tx,start=round(t,2),end=round(t+len(x)/sr,2)));g=np.zeros(int(sr*.4),np.float32);seg+=[x,g];t+=(len(x)+len(g))/sr
mp3(np.concatenate(seg),AUD+'listening-1.mp3')
ch=lambda i,p,o,a,w,**k:dict(id=i,kind='choice',prompt=p,options=o,answer=a,explanation=w,**k)
tf=lambda i,s,a,w,**k:dict(id=i,kind='trueFalse',statement=s,answer=a,explanation=w,**k)
E_=lambda t,e:dict(text=t,english=e)
part=lambda a,b:dict(replay=dict(start=a,end=b))
D=dict(schemaVersion=2,id='lesson-01',number=1,level='N5',contentVersion=1,status='draft',title='Names, countries and jobs',scene='scene-01-kagoshima',
vocabulary=vocab,
lesson=dict(topics=[
 dict(id='t1',pattern='A は B です',key='です',point='Say what someone is. As a particle, は is read わ.',taglish='Parang “Si A ay B.”',examples=[E_('{私|わたし}はアナです。','I am Ana.'),E_('リーさんは{先生|せんせい}です。','Mr. Lee is a teacher.')]),
 dict(id='t2',pattern='A は B じゃありません',point='Say what someone is not. ではありません means the same and sounds more formal.',taglish='Parang “Hindi B si A.”',examples=[E_('{私|わたし}は{学生|がくせい}じゃありません。','I am not a student.'),E_('レオさんは{医者|いしゃ}じゃありません。','Leo is not a doctor.')]),
 dict(id='t3',pattern='A は B ですか',point='Put か at the end to ask. The word order stays the same. Answer with はい or いいえ.',taglish='Parang “Si A po ba ay B?”',examples=[E_('マリオさんは{会社員|かいしゃいん}ですか。','Is Mario a company employee?'),E_('はい、{会社員|かいしゃいん}です。','Yes, he is.')]),
 dict(id='t4',pattern='A も B です',point='Use も in place of は when the same thing is true again.',taglish='Parang “Si A rin ay B.”',examples=[E_('{田中|たなか}さんは{銀行員|ぎんこういん}です。','Tanaka is a bank employee.'),E_('アナさんも{銀行員|ぎんこういん}です。','Ana is a bank employee too.')]),
 dict(id='t5',pattern='N1 の N2',point='の links two nouns. In this lesson, N1 is the company or school that N2 belongs to.',taglish='Parang “N2 ng N1.”',examples=[E_('あおぞら{電気|でんき}の{社員|しゃいん}です。','I am an employee of Aozora Electric.'),E_('さくら{大学|だいがく}の{先生|せんせい}です。','I am a teacher at Sakura University.')]),
 dict(id='t6',pattern='～さん',point='Add さん to other people’s names to be polite. Never add it to your own name.',taglish='Huwag gamitin sa sarili mong pangalan.',examples=[E_('あの{方|かた}は{田中|たなか}さんです。','That person is Mr. Tanaka.'),E_('{私|わたし}は{田中|たなか}です。','I am Tanaka.')])],
 summary=['は marks the topic, and です ends a polite sentence.','じゃありません makes it negative.','か at the end makes it a question.','も means “too” and replaces は.','の links two nouns: company の employee.','さん is for other people, never for yourself.'],
 ticketCheck=[
 ch('l01-c1','リーさん＿＿{先生|せんせい}です。',['は','か','の'],'は','は marks who you are talking about.'),
 ch('l01-c2','{私|わたし}は{学生|がくせい}＿＿。{会社員|かいしゃいん}です。',['です','じゃありません','ですか'],'じゃありません','The second sentence says 会社員です, so the first one is negative.'),
 ch('l01-c3','アナさんは{医者|いしゃ}です。レオさん＿＿{医者|いしゃ}です。',['の','か','も'],'も','The same thing is true again, so use も.'),
 ch('l01-c4','あおぞら{電気|でんき}＿＿{社員|しゃいん}です。',['は','の','も'],'の','の links the company and its employee.'),
 ch('l01-c5','Your name is Ana. Which one do you say?',['{私|わたし}はアナです。','{私|わたし}はアナさんです。','{私|わたし}もアナさんですか。'],'{私|わたし}はアナです。','Do not add さん to your own name.'),
 ch('l01-c6','A：＿＿ですか。 B：24{歳|さい}です。',['だれ','{何歳|なんさい}','どなた'],'{何歳|なんさい}','The answer is an age, so ask 何歳.')]),
reading=[dict(id='l01-r1',title='{初|はじ}めまして',english='Nice to meet you',sentences=[dict(id=a,text=b) for a,b in S],paragraphs=[['s1','s2','s3','s4','s5'],['s6','s7'],['s8','s9','s10','s11']],questions=[
 tf('l01-rq1','アナさんは{学生|がくせい}です。',False,'She says 学生じゃありません.',proof='s4'),
 tf('l01-rq2','{田中|たなか}さんはあおぞら{電気|でんき}の{社員|しゃいん}です。',True,'田中さんも says that Tanaka works there too.',proof='s7'),
 tf('l01-rq3','リーさんは{会社員|かいしゃいん}です。',False,'The passage says 会社員じゃありません.',proof='s10'),
 tf('l01-rq4','リーさんはさくら{大学|だいがく}の{先生|せんせい}です。',True,'The last sentence says this about Lee.',proof='s11')])],
listening=[
 dict(id='l01-k0',title='Are you Mario?',source='computer',audio='listening-1.mp3',lines=lines,questions=[
  ch('l01-k0a','レオさんは…',['{学生|がくせい}です。','{医者|いしゃ}です。','{先生|せんせい}です。'],'{医者|いしゃ}です。','Leo says いいえ、医者です.',**part(lines[2]['start'],lines[3]['end'])),
  tf('l01-k0b','B の{人|ひと}はマリオさんです。',False,'B says 私はマリオじゃありません.',**part(lines[0]['start'],lines[1]['end'])),
  tf('l01-k0c','マリオさんも{医者|いしゃ}です。',True,'B says this at the end.',**part(lines[4]['start'],lines[5]['end']))]),
 dict(id='l01-k1',title='What is the name?',source='publisher',file='L01-1.mp3',original='CD_A-01.mp3',length=45.9,questions=[
  ch('l01-k1a','Example (れい): what is the person’s name?',['ますだ','まつだ','やまだ'],'ますだ','The other person says まつださん first, and the answer is いいえ、ますだです.',**part(6.7,14.8)),
  ch('l01-k1b','Number 1: what is the person’s name?',['さとう','さの','くどう'],'さの','The person says さのです at the start and again at the end.',**part(16,25.4)),
  ch('l01-k1c','Number 3: what is the person’s name?',['ごとう','かとう','くどう'],'くどう','The person says くどうです twice.',**part(34.7,44.6))]),
 dict(id='l01-k2',title='Where are they from?',source='publisher',file='L01-2.mp3',original='CD_A-02.mp3',length=75.5,questions=[
  ch('l01-k2a','Number 1: the new person came from…',['インドネシア','インド','タイ'],'インド','You hear インドから来ました.',**part(25.7,37.9)),
  ch('l01-k2b','Number 2: the new person came from…',['フランス','ドイツ','ブラジル'],'フランス','You hear フランスから来ました.',**part(39.3,56.9)),
  tf('l01-k2c','Number 3: コールさんはドイツから{来|き}ました。',True,'You hear ドイツから来ました.',**part(58.2,73.8))]),
 dict(id='l01-k3',title='What do they do?',source='publisher',file='L01-3.mp3',original='CD_A-03.mp3',length=93.1,questions=[
  ch('l01-k3a','Number 1: both people are…',['{教師|きょうし}','{医者|いしゃ}','{会社員|かいしゃいん}'],'{医者|いしゃ}','The other person answers 私も医者です. も means “too”.',**part(36.2,49.8)),
  tf('l01-k3b','Number 2: {山田|やまだ}さんは{銀行員|ぎんこういん}です。',True,'You hear 私は山田です。銀行員です.',**part(51,66.3)),
  tf('l01-k3c','Number 3: ミラーさんは{学生|がくせい}です。',False,'Miller is asked 会社員ですか and answers はい.',**part(67.6,91.4))]),
 dict(id='l01-k4',title='How old are they?',source='publisher',file='L01-4.mp3',original='CD_A-04.mp3',length=56.2,questions=[
  ch('l01-k4a','Example (れい): how old is the second speaker?',['18{歳|さい}','28{歳|さい}','38{歳|さい}'],'28{歳|さい}','You hear 私も二十八です.',**part(4.7,15.7)),
  ch('l01-k4b','Number 1: how old is the doctor?',['15{歳|さい}','41{歳|さい}','51{歳|さい}'],'51{歳|さい}','You hear 五十一歳です.',**part(17,29.9)),
  ch('l01-k4c','Number 2: how old is the child?',['4{歳|さい}','8{歳|さい}','10{歳|さい}'],'8{歳|さい}','You hear 八歳です.',**part(31.1,39.9))])])
ids=[w['id'] for w in vocab]+[q['id'] for q in D['lesson']['ticketCheck']+[q for r in D['reading']+D['listening'] for q in r['questions']]]
assert len(ids)==len(set(ids))
for q in D['lesson']['ticketCheck']+[q for r in D['listening'] for q in r['questions']]:
    if q['kind']=='choice': assert q['answer'] in q['options'] and len(set(q['options']))==len(q['options'])
assert all(q['proof'] in dict(S) for q in D['reading'][0]['questions'])
json.dump(D,open(OUT+'lesson-01.json','w'),ensure_ascii=False,indent=1)
print('words',len(vocab),'reading chars',sum(len(plain(b)) for _,b in S),'clip',lines[-1]['end'])
# ---- kanji lesson 1: strokes from KanjiVG (CC BY-SA 3.0, Ulrich Apel)
from svgpathtools import parse_path
K=[('山','5c71','mountain',['やま'],['サン'],[('{山|やま}','mountain'),('{火山|かざん}','volcano')]),('川','5ddd','river',['かわ'],['セン'],[('{川|かわ}','river'),('{小川|おがわ}','stream')]),('田','7530','rice field',['た'],['デン'],[('{田|た}んぼ','rice field'),('{田中|たなか}さん','Mr./Ms. Tanaka')]),('日','65e5','sun, day',['ひ'],['ニチ','ジツ'],[('{日|ひ}','sun, day'),('{日曜日|にちようび}','Sunday')]),('月','6708','moon, month',['つき'],['ゲツ','ガツ'],[('{月|つき}','moon'),('{月曜日|げつようび}','Monday')]),('火','706b','fire',['ひ'],['カ'],[('{火|ひ}','fire'),('{火曜日|かようび}','Tuesday')]),('水','6c34','water',['みず'],['スイ'],[('{水|みず}','water'),('{水曜日|すいようび}','Wednesday')]),('木','6728','tree, wood',['き'],['モク'],[('{木|き}','tree'),('{木曜日|もくようび}','Thursday')]),('金','91d1','gold, money',['かね'],['キン'],[('お{金|かね}','money'),('{金曜日|きんようび}','Friday')]),('土','571f','soil, earth',['つち'],['ド','ト'],[('{土|つち}','soil'),('{土曜日|どようび}','Saturday')])]
kv=[]
for c,h,m,ku,on,ws in K:
    svg=open(os.environ.get('KVG','/home/claude/res/')+h+'.svg').read()
    ds=re.findall(r'<path id="kvg:0'+h+r'-s\d+"[^>]* d="([^"]+)"',svg);st=[]
    for d in ds:
        p=parse_path(d);st.append(dict(d=d,points=[[round(z.real,1),round(z.imag,1)] for z in [p.point(p.ilength(p.length()*i/15)) if 0<i<15 else p.point(i/15) for i in range(16)]]))
    kv.append(dict(id='k01-'+c,char=c,meaning=m,kun=ku,on=on,words=[dict(id=f'k01-{c}-{i}',text=a,english=b) for i,(a,b) in enumerate(ws)],strokes=st))
json.dump(dict(id='kanji-01',title='Nature and days',kanji=kv),open(OUT+'kanji-01.json','w'),ensure_ascii=False)
print([(k['char'],len(k['strokes'])) for k in kv])
