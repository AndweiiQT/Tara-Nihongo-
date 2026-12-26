/** Drives the front page: the scroll moves the train, and each stop shows its part of the app. Returns a function that switches it off. */
export function startTrip(trip) {
const off=new AbortController(),on=(el,name,f,o)=>el.addEventListener(name,f,{...o,signal:off.signal})
const $=(q,e=trip)=>e.querySelector(q),$$=(q,e=trip)=>[...e.querySelectorAll(q)],clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),part=(x,a,b)=>clamp((x-a)/(b-a)),ease=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2,out=x=>1-(1-x)**3
const SKY=[['#bfe4ef','#e4f4f7'],['#b5dff0','#e2f3f6'],['#f7cfa0','#fdeccb'],['#a9d6f0','#e3f2fa'],['#131a42','#3b3f7c'],['#f3cfdc','#fdeee6'],['#c3d6ec','#eef4fb']],HILL=['#8cc3b4','#7dbb9e','#d9a35f','#79b083','#272b5c','#b98fa8','#ffffff'],SOIL=['#ebdfc8','#ebdfc8','#efdcb8','#e3e6c8','#8b86a8','#efdcd8','#f3f7fb'],ORB=['#fff6cf','#fff6cf','#ff9d5c','#fff6cf','#fff3c9','#ffd9b8','#ffffff']
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(L,w)=>{const i=Math.min(5,Math.floor(w)),f=w-i,a=hex(L[i]),b=hex(L[i+1]);return `rgb(${a.map((x,k)=>Math.round(x+(b[k]-x)*f))})`}
const stage=$('#t-stage'),stops=$$('.t-stop'),still=matchMedia('(prefers-reduced-motion:reduce)').matches
const unit=()=>$('.t-snap').offsetHeight
$('#t-stars').innerHTML=Array.from({length:46},(_,i)=>`<i style="left:${i*37%100}%;top:${i*53%61}%;opacity:${.4+i%5/9}"></i>`).join('')
$('#t-clouds').innerHTML=[[12,9,130,.22],[46,5,90,.12],[78,20,150,.3],[112,8,110,.18],[150,16,140,.26],[205,6,120,.2]].map(c=>`<svg class="t-cloud" data-x="${c[0]}" data-v="${c[3]}" style="top:${c[1]}%;width:clamp(64px,${c[2]/12}vw,${c[2]}px)" viewBox="0 0 120 50"><path d="M20 48a18 18 0 0 1 0-34A26 26 0 0 1 68 12a20 20 0 0 1 30 12 13 13 0 0 1 4 24Z"/></svg>`).join('')
$('#t-hills path').setAttribute('d','M0 200'+Array.from({length:21},(_,i)=>`${i?'':'V120'}Q${i*200+100} ${[10,70,30,90,45][i%5]} ${i*200+200} ${[120,100,135,95,125][i%5]}`).join('')+'V200Z')
$('#t-wheels').innerHTML=[60,120,250,310,440].map(x=>`<g data-x="${x}"><circle r="10" fill="#17303a"/><path d="M-10 0H10M0-10V10" stroke="#8fa3ad" stroke-width="2.4"/><circle r="3" fill="#dbe5ec"/></g>`).join('')
const ink=$('.t-ink');const inks=$$('path',ink),lens=inks.map(p=>p.getTotalLength());inks.forEach((p,i)=>p.style.strokeDasharray=lens[i]+' '+(lens[i]+9))
$('.t-wave').innerHTML=Array.from({length:34},(_,i)=>`<i data-h="${18+Math.abs(Math.sin(i*1.7)*Math.cos(i*.6))*78}"></i>`).join('');const bars=$$('.t-wave i')
const END=[['です','am','I am a student.','Estudyante ako.'],['じゃありません','am not','I am not a student.','Hindi ako estudyante.'],['ですか','question','Am I a student?','Estudyante ba ako?']];let endAt=-1,own=null
const setEnd=n=>{if(n===endAt)return;endAt=n;const b=$('.t-tiles .t-end');b.innerHTML=`<span lang="ja">${END[n][0]}</span><small>${END[n][1]}</small>`;$('.t-mean').innerHTML=`${END[n][2]}<small>${END[n][3]}</small>`;if(!still)b.animate([{transform:'rotateX(-80deg)'},{transform:'none'}],{duration:320,easing:'ease-out'})}
setEnd(0);$('.t-tiles .t-end').onclick=()=>{own=(endAt+1)%3;setEnd(own)}
$('#t-poles').innerHTML='<i></i>'.repeat(4);const poles=$$('#t-poles i'),places=$$('.t-place'),clouds=$$('.t-cloud'),wheels=$$('#t-wheels g'),tiles=$$('[data-t]'),dots=$$('#t-route button'),days=$$('.t-days span')
dots.forEach(b=>b.onclick=()=>go(+b.dataset.i,true))
// a = how far the train has come (things take their place on the way), q = the short extra after it has arrived.
// Rule: everything on a stop can be read the moment the train arrives. Nobody waits for an animation.
let turned=null
const demos=[()=>{},
 (a,q)=>{if(a<.2)turned=null;const t=turned??ease(part(q,.3,.8)),k=out(part(q,.78,1)),f=$('.t-front'),b=$('.t-back'),e=out(a);f.style.transform=`rotateY(${t*180}deg)`;b.style.transform=`rotateY(${t*180-180}deg)`;$('.t-know').style.transform=`scale(${k})`;$('.t-know').style.opacity=k;$('.t-c2').style.transform=`rotate(${3*e}deg)`;$('.t-c3').style.transform=`rotate(${-4*e}deg)`},
 a=>{if(a<.2)own=null;tiles.forEach((e,i)=>{const t=out(part(a,i*.12,.55+i*.12));e.style.opacity=t;e.style.transform=`translateY(${(1-t)*-60}px) rotate(${(1-t)*(i%2?9:-9)}deg)`});$('.t-mean').style.opacity=out(part(a,.6,.95));setEnd(own??0)},
 (a,q)=>{let n=-1,f=0;inks.forEach((p,i)=>{const t=part(q,i*.27,.26+i*.27);p.style.strokeDashoffset=lens[i]*(1-t);p.style.opacity=t>0?1:0;if(t>0&&t<1){n=i;f=t}});const tip=$('.t-tip');tip.style.opacity=n<0?0:1;if(n>=0){const a=inks[n].getPointAtLength(lens[n]*f);tip.setAttribute('cx',a.x);tip.setAttribute('cy',a.y)}const g=out(part(q,.8,1));$('.t-pic').style.opacity=.35+.65*g},
 (a,q)=>{const n=(a*.5+q*.5)*bars.length;bars.forEach((b,i)=>{b.classList.toggle('t-lit',i<n);const near=q<1?Math.max(0,1-Math.abs(i-n)/4):0;b.style.height=Math.min(100,b.dataset.h*(1+near*.35))+'%'});$('.t-o').classList.toggle('t-yes',q>.6)},
 (a,q)=>{days.forEach((d,i)=>d.classList.toggle('t-ok',a>.3+i*.14));const s=part(q,.1,.8),e=$('.t-stamp');e.style.opacity=part(s,0,.3);e.style.transform=`rotate(-10deg) scale(${1+(1-out(s))*.8})`},()=>{}]
$('.t-deck').onclick=()=>{turned=(turned??(play>=.6?1:0))?0:1;$('.t-front').style.transition=$('.t-back').style.transition='transform .35s';wake();setTimeout(()=>$('.t-front').style.transition=$('.t-back').style.transition='',380)}
// the extra lasts this many seconds at each stop
const LONG=[.1,1.1,.1,1.3,.9,.6,.1];let cur=-1,play=0,shown=-1
function draw(y,dt){
 const i=Math.min(5,Math.floor(y)),m=y-i,w=i+ease(part(m,.06,.94)),W=innerWidth,H=innerHeight,narrow=W<=820,D=W*(narrow?1.5:1.25)
 $('#t-sky').style.background=`linear-gradient(${mix(SKY.map(s=>s[0]),w)},${mix(SKY.map(s=>s[1]),w)} 80%)`;$('#t-hills path').style.fill=mix(HILL,w);$('#t-ground').style.backgroundColor=mix(SOIL,w)
 const night=clamp(1-Math.abs(w-4)*1.6);$('#t-stars').style.opacity=night;$('.t-win').style.fill=night>.5?'#ffe28a':'#4e8ca8'
 const orb=$('#t-orb');orb.style.background=mix(ORB,w);orb.style.transform=`translate(-50%,${[16,12,46,14,12,34,16].reduce((a,v,k)=>a+v*clamp(1-Math.abs(w-k)),0)*(narrow||H<520?.2:1)*H/100}px)`
 $('#t-hills').style.transform=`translateX(${-(w*.32*W)}px)`
 places.forEach((e,k)=>{const x=(narrow?.74:.76)*W+(k-w)*D-e.offsetWidth/2;e.style.transform=`translateX(${x}px)`;e.style.visibility=x>W||x<-e.offsetWidth?'hidden':'visible'})
 clouds.forEach(c=>{const span=230;c.style.transform=`translateX(${(((+c.dataset.x-w*100*c.dataset.v)%span+span)%span-20)*W/100}px)`;c.style.opacity=.85*(1-night*.85)})
 poles.forEach((e,k)=>{const span=W*1.6,x=((k*span/4+W*.62-w*D)%span+span)%span-60;e.style.transform=`translateX(${x}px)`})
 $('#t-ties').style.transform=`translateX(${-(w*D%68)}px)`
 $('#t-train').style.transform=`translateX(${Math.sin((w-i)*Math.PI)*W*.08}px)`
 wheels.forEach(g=>g.setAttribute('transform',`translate(${g.dataset.x} 90) rotate(${w*D/3})`))
 const near=Math.round(y),off=Math.abs(y-near)
 if(near!==shown){shown=near;play=0}
 if(off<.22&&play<1)play=still?1:Math.min(1,play+dt/1000/LONG[near])
 stops.forEach((s,k)=>{const d=y-k,o=1-part(Math.abs(d),.2,.47);s.classList.toggle('t-live',o>0);if(o>0){s.style.opacity=o;s.style.transform=`translateY(${-d*60}px)`;demos[k](still?1:part(1-Math.abs(d),.5,.94),k===near?play:0)}})
 $('#t-more').style.opacity=1-part(y,.04,.3);$('#t-fillbar').style.transform=`scaleX(${w/6})`
 if(near!==cur){cur=near;dots.forEach((b,k)=>{b.classList.toggle('t-on',k===near);b.classList.toggle('t-past',k<near);k===near?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')})}
 return off<.22&&play<1
}
// follows the scroll with a little weight, so a mouse wheel looks smooth
const aim=()=>clamp((scrollY-trip.offsetTop)/unit(),0,6);let now=aim(),run=0,last=0
const tick=t=>{const dt=Math.min(50,Math.max(0,t-last));last=t;const a=aim();now+=(a-now)*(still?1:1-Math.exp(-dt/90));const moving=Math.abs(a-now)>.0006;if(!moving)now=a;const playing=draw(now,dt);run=moving||playing?requestAnimationFrame(tick):0}
const wake=()=>{if(!run){last=performance.now();run=requestAnimationFrame(tick)}}
// Mouse and trackpad: a small scroll is enough. One push of the wheel is one station.
let base=Math.round(now),glide=0,rest=0
const stopGlide=()=>{cancelAnimationFrame(glide);glide=0}
function go(k){stopGlide();clearTimeout(rest);k=clamp(k,0,6);base=k;const from=scrollY,to=trip.offsetTop+k*unit(),far=Math.abs(to-from)/unit(),ms=still?0:Math.min(1300,380+far*400),t0=performance.now()
 if(!ms||far<.002)return scrollTo(0,to)
 const step=t=>{const x=clamp((t-t0)/ms);scrollTo(0,from+(to-from)*(x<.5?2*x*x:1-(-2*x+2)**2/2));if(x<1)glide=requestAnimationFrame(step);else glide=0};glide=requestAnimationFrame(step)}
const settle=()=>go(Math.round(aim()))
let took=-1e4,prev=0,seen=-1e4
on(window,'wheel',e=>{if(e.ctrlKey||!e.deltaY)return;e.preventDefault()
 const t=performance.now(),size=Math.abs(e.deltaY)*(e.deltaMode?33:1),dir=Math.sign(e.deltaY),gap=t-seen
 // a new push starts after a pause, or is as strong as the last one. The fading tail of a trackpad push is neither.
 if(t-took>320&&(gap>140||size>=80&&size>=prev)){took=t;go((glide?base:Math.round(aim()))+dir)}
 prev=size;seen=t},{passive:false})
// after dragging the scrollbar, roll to the nearest station
// finger or pen: the train follows it, and a short flick is enough for the next station
let f=null
on(stage,'pointerdown',e=>{if(e.pointerType==='mouse'||!e.isPrimary||e.target.closest('.try-pad'))return f=null;f={id:e.pointerId,y:e.clientY,top:scrollY,k:glide?base:Math.round(aim()),t:performance.now(),on:0}})
on(stage,'pointermove',e=>{if(!f||e.pointerId!==f.id)return;const d=f.y-e.clientY;if(!f.on){if(Math.abs(d)<9)return;f.on=1;stopGlide();clearTimeout(rest);f.top=scrollY;f.y=e.clientY;try{stage.setPointerCapture(f.id)}catch{}return}scrollTo(0,f.top+d*1.25)})
const lift=e=>{if(!f||e.pointerId!==f.id)return;const g=f,d=g.y-e.clientY;f=null;if(!g.on)return;go(e.type==='pointercancel'?g.k:Math.abs(d)>24?g.k+Math.sign(d):g.k)}
on(stage,'pointerup',lift);on(stage,'pointercancel',lift)
on(window,'scroll',()=>{clearTimeout(rest);if(!f&&!glide)rest=setTimeout(settle,600)},{passive:true})
on(stage,'scroll',()=>{stage.scrollLeft=stage.scrollTop=0}) // the picture itself never moves, also when the browser brings a button into view
on(window,'scroll',wake,{passive:true});on(window,'resize',()=>{stopGlide();scrollTo(0,trip.offsetTop+base*unit());now=aim();wake()})
$$('.t-place img').forEach(p=>p.onload=wake);draw(now,0);wake()
// keys: arrows, Page Up and Down, Space, Home and End
on(window,'keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,select'))return;const d={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1,Home:-9,End:9,' ':e.shiftKey?-1:1}[e.key];if(!d||e.key===' '&&e.target.closest('a,button'))return;e.preventDefault();go(base+d)})
return () => { off.abort(); cancelAnimationFrame(run); cancelAnimationFrame(glide); clearTimeout(rest) }
}
