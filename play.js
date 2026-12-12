const names=['CHAU','SUM','LEO'],colors=['#ff6446','#49ffb3','#bc99ff'],roles=['鐵壁防守','重擊強攻','極速快閃'],moves=[['Microsoft 魔法','四格視窗','賭場圍骰'],['食環蛇王技','金錢攻勢','沒收你部機'],['100 米 9.9 衝擊','波動 Bitcoin','炒賣神技']],$=s=>document.getElementById(s),pi=Math.PI,sin=Math.sin,cos=Math.cos,abs=Math.abs,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
let p=0,q=1,type=0,silent=false,ac,renderer,scene,cam,F=[],keys={},shots=[],fx=[],superFX,state='menu',time,tick=0,last=0,shake=0,think=0,ai={},intro=0,ground,stage
function tone(f,l=.1,to=50,v=.065,w='sawtooth'){if(!ac||silent)return;let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=w;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(to,t+l);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(ac.destination);o.start();o.stop(t+l)}
function sound(){if(!ac&&window.AudioContext)ac=new AudioContext();ac?.resume();tone(560,.09,910)}
function mute(){silent=!silent;document.querySelector('.sound').textContent='♫ 音效'+(silent?'關':'開');sound()}
function mode(x){type=x;document.querySelectorAll('.modes button').forEach((b,i)=>b.className=i===x?'on':'');select()}
function select(n){if(n!=null){sound();if(n===p)q=3-p-q;else{if(n===q)q=p;p=n}}
$('cards').innerHTML=names.map((a,i)=>'<button onclick="select('+i+')" class="card '+(p===i?'chosen':'')+'" style="--p:'+i*50+'%;--c:'+colors[i]+'">'+(p===i?'<b class=badge>1P</b>':q===i?'<b class="badge cpu">'+(type===1?'2P':'CPU')+'</b>':'')+'<div class=info><em>'+roles[i]+'</em><b class=name>'+a+'</b><span>'+moves[i][2]+'</span></div></button>').join('')
$('tips').innerHTML='<b>'+names[p]+'</b>　'+moves[p].join('　／　')+'<br>再撳已選角色可以換對手。'+(type===1?'雙人模式用同一個鍵盤。':type===2?'對手企定，無限必殺。':'按 Enter 開戰。')
$('vs').innerHTML='<small>1P　</small>'+names[p]+' <strong> VS </strong> '+names[q]+'<small>　'+(type===1?'2P':'CPU')+'</small>'}
mode(0)

let wins=[0,0],freeze=0,round=1,queued=false
const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),imgs=['0','1','2','stage'].map(n=>{let im=new Image;im.src=n+'.png';return im})
$('game').prepend(canvas)
function resize(){if(!canvas.clientWidth)return;canvas.width=Math.min(2048,canvas.clientWidth*devicePixelRatio);canvas.height=canvas.width*canvas.clientHeight/canvas.clientWidth;if(F.length&&state!=='menu')draw()}
onresize=resize
if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas)
function body(id,x,d){
return {id,x,d,combo:0,chain:0,blocking:0,crack:0,stamp:0,parry:0,hp:100,mp:type===2?100:35,cd:[0,0],stun:0,y:0,v:0,act:'',left:0,inv:0,guard:false,shield:0,walk:0,knock:0}}

function burst(x,y,col,n=14){for(let i=0;i<n;i++){let a=Math.random()*pi*2,v=2+Math.random()*6;fx.push({x,y,col:i%3?col:'#fff',vx:cos(a)*v,vy:sin(a)*v,t:.16+Math.random()*.23})}}
function fly(f){shots.push({x:f.x+f.d*.72,id:f.id,f,v:[6,5,8][f.id]*f.d});tone(980,.27,155)}
function hit(a,b,dmg,force=false){
if(!force&&b.inv>0)return

if(!superFX&&b.guard&&b.blocking<.095&&b.parry<=0&&abs(a.x-b.x)<2){a.stun=.42;a.knock=-6*a.d;a.left=0;a.act='';b.parry=1;burst(b.x,1.7,'#56fffa',32);tone(1130,.28,680);freeze=.1;return}
if(b.guard&&dmg>=10&&!superFX){b.crack++;if(b.crack===3){b.guard=false;b.crack=0;b.broken=.85}}
let block=!force&&(b.guard||b.shield>0),damage=dmg*(a.id===1?1.2:a.id===2?.94:1)*(b.id===0?.77:1)*(block?(b.id===0?.05:.18):1)
b.hp=type===2?Math.max(1,b.hp-damage):Math.max(0,b.hp-damage)
b.mp=Math.min(100,b.mp+damage*1.45);if(!superFX)a.mp=Math.min(100,a.mp+(block?5:14))

freeze=block?.037:dmg>10?.105:.067
if(!block){
a.combo=a.chain>0?a.combo+1:1;a.chain=.68;b.combo=b.chain=0;b.crack=0
b.stun=b.broken>.8?.62:dmg===6?(a.combo>2?.12:.29):.33;b.act='';b.left=0;b.knock=a.d*(dmg===6?.85:dmg>10?5:3)
if(a.act==='k'&&a.combo>=3){b.v=5.5;b.stun=.55;b.knock=a.d*2}
if(a.act==='sweep'){b.down=.48;b.stun=.5}
if(a.act==='j'||a.act==='k')a.cancel=.21
}
shake=block?.04:.136;burst(b.x-.23*a.d,b.y+1.55,block?'#57fafa':'#ffb41b',block?9:23);tone(block?790:185,.17,39,.16,'square')}
function ultimate(f,b){
if(f.id===1&&(abs(f.x-b.x)>1.85||b.y>.35)){notify('貼身先掟到！',.7);return}
f.mp=type===2?100:0;superFX={f,b,d:f.d,t:0,fall:0,x:b.x,y:b.y,guard:b.guard||b.shield>0,items:[]};let a=superFX
$('cut').style.setProperty('--p',f.id*152.38+'%');$('cut').innerHTML='<div><small>'+names[f.id]+'　/　SUPER</small><br>'+moves[f.id][2]+'</div>';$('cut').style.color=colors[f.id];$('cut').hidden=false;tone(97,.85,1250,.16)

shots=[]}
function cine(dt){
let a=superFX,{f,b,d}=a,t=a.t+=dt,u=a.u=clamp((t-.83)/1.62,0,1)
$('cut').hidden=t>.83
if(!u)return
if(!f.id){for(let i=0;i<3;i++)if(u>.54+i*.14&&!a.items[i]){a.items[i]=1;burst(a.x+(i-1)*.86,.55,'#ff451a',34);shake=.17;tone(210,.28,30,.22)}}
if(f.id===1){let r=Math.min(1,u*1.24);b.x=f.x+cos(pi*r)*d*1.35;b.y=sin(pi*r)*1.75;a.fall=r*pi*2.5}
if(f.id===2){b.y=Math.max(0,Math.min(u*2.5,(.82-u)*7));let n=Math.floor(u*15);if(n!==a.note){a.note=n;tone(310+b.y*560,.12,180)}}
if(u>.81&&!a.hit){a.hit=true;b.guard=a.guard;f.d=Math.sign(b.x-f.x)||d;hit(f,b,[32,31,33][f.id],f.id===1);burst(b.x,.6,colors[f.id],52);shake=.23;tone(85,.67,22,.3,'square')}
if(u===1){superFX=null;b.y=b.v=0;b.x=clamp(b.x,-5,5);b.stun=.32;f.left=.22;f.len=.22}}
let tapped={},messageTime=0
function notify(s,t){$('msg').textContent=s;messageTime=t}
function act(f,b,k,dt){
for(let n of ['left','inv','stun','shield'])f[n]=Math.max(0,f[n]-dt);f.cd=f.cd.map(n=>Math.max(0,n-dt))
f.x+=f.knock*dt;f.knock*=Math.exp(-10*dt);f.v-=15*dt;f.y=Math.max(0,f.y+f.v*dt);if(!f.y)f.v=0

for(let prop of ['cancel','chain','down','broken','parry'])f[prop]=Math.max(0,(f[prop]||0)-dt)
if(!f.chain)f.combo=0
f.blocking=k.s?f.blocking+dt:0
if(!k.s)f.crack=0
if(f.cancel&&(f.act==='j'&&((k.j&&f.combo<2)||k.k)||k.i||k.o)&&f.left<f.len-.16){f.left=f.cancel=0}
let dist=abs(f.x-b.x);f.guard=false;f.walk=0
if(f.stun)return
if(!f.left){f.act='';f.d=Math.sign(b.x-f.x)||f.d;f.guard=k.s&&!k.k&&!f.y
if(k.o&&f.mp>=100){ultimate(f,b);return}
if(f.guard)return
if(k.w&&!f.y){f.v=6.75;tone(120,.16,470)}
let a=k.u&&!f.cd[0]?'u':k.i&&!f.cd[1]?'i':k.j?'j':k.k?k.s&&!f.y?'sweep':'k':''
if(a){f.cancel=0;f.act=a;f.left=f.len={j:.32,sweep:.57,k:.48,u:.51,i:.55}[a];f.done=false;tone(160,.12,53)
if(a==='u'){f.cd[0]=[5,3.5,2.8][f.id];if(!f.id)f.shield=1.75;else f.inv=.41}
if(a==='i')f.cd[1]=[1.65,2,1.48][f.id]}
else{f.walk=+!!k.d-+!!k.a;f.x+=f.walk*[3.3,3.45,4.95][f.id]*dt}}
let a=f.act,t=f.len-f.left
if(a==='u'&&f.id===2&&t<.35){f.x+=dt*12*f.d;burst(f.x,1,'#9f66ff',2)}
if(!f.done&&a&&t>=({i:.22,j:.115,sweep:.19,k:.175,u:.215}[a])){
if(a==='i')fly(f)
if(a==='u'&&f.id===1){burst(f.x,1,'#30ff82');f.x=b.x+f.d*1.06;f.d*=-1;burst(f.x,1,'#46ff91')}
if(a==='u'&&f.id===2&&dist>1.56&&t<.37)return
if((a==='j'||a==='k'||a==='sweep'||a==='u'&&f.id===2)&&dist<(a==='j'?1.57:1.93)&&abs(b.y-f.y)<1.04)hit(f,b,a==='j'?6:a==='k'?10:a==='sweep'?8:15)
f.done=true}}
const controls=[['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyU','KeyI','KeyO'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Digit1','Digit2','Digit4','Digit5','Digit6']],letters='adwsjk uio'.replace(' ','')
const pad=$('pad'), contacts=new Map(),touchKeys=new Set()
const shortMoves=[['魔盾','視窗'],['蛇王','金錢'],['衝刺','比特']]
let pads=[]
function contact(id,b){
 const prev=contacts.get(id)
 if(prev===b)return
 contacts.delete(id)
 if(prev&&![...contacts.values()].includes(prev)){
   touchKeys.delete(prev.dataset.key)
   prev.classList.remove('pressed')
 }
 if(b&&state==='play'){
   contacts.set(id,b)
   touchKeys.add(b.dataset.key)
   tapped[b.dataset.key]=true
   b.classList.add('pressed')
 }
}
function resetInput(){
 for(const b of contacts.values())b.classList.remove('pressed')
 contacts.clear();touchKeys.clear();keys={};tapped={}
}
function atPoint(x,y){
 const el=document.elementFromPoint(x,y)?.closest('button[data-key]')
 return el&&pad.contains(el)?el:null
}
function track(e){
 if(e.cancelable)e.preventDefault()
 for(const t of e.changedTouches){
   const id='touch'+t.identifier
   if(e.type==='touchend'||e.type==='touchcancel'){contact(id,null);continue}
   const next=atPoint(t.clientX,t.clientY)
   if(!next&&e.type==='touchmove'){
     const prior=contacts.get(id)?.getBoundingClientRect()
     if(prior&&t.clientX>=prior.left-6&&t.clientX<=prior.right+6&&t.clientY>=prior.top-6&&t.clientY<=prior.bottom+6)continue
   }
   contact(id,next)
 }
}
for(const name of ['touchstart','touchmove','touchend','touchcancel'])pad.addEventListener(name,track,{passive:false})
pad.onpointerdown=e=>{
 if(e.pointerType==='touch')return
 const target=atPoint(e.clientX,e.clientY)
 if(!target)return
 e.preventDefault();pad.setPointerCapture(e.pointerId);contact(e.pointerId,target)
}
pad.onpointermove=e=>{
 if(e.pointerType!=='touch'&&pad.hasPointerCapture(e.pointerId))contact(e.pointerId,atPoint(e.clientX,e.clientY))
}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>contact(e.pointerId,null)
for(const name of ['selectstart','contextmenu','dragstart','gesturestart']){
 $('game').addEventListener(name,e=>e.preventDefault(),{passive:false})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(state==='play')pauseGame()}})
function makePad(){
 resetInput()
 $('game').classList.toggle('withPad',type!==1)
 document.documentElement.classList.add('inMatch')
 pads=[]
 if(type===1){pad.innerHTML='<b>ADWS　J K U I O</b><b>← → ↑ ↓　1 2 4 5 6</b>';return}
 pad.innerHTML='<div></div><div></div>'
 const short=['←','→','跳','擋','拳','踢',...shortMoves[p],'必殺']
 const labels=['向左','向右','跳躍','防守','出拳','踢腳',...moves[p]]
 const full=['◀','▶','跳','擋','J 拳','K 踢','U '+moves[p][0],'I '+moves[p][1],'O '+moves[p][2]]
 pads=short.map((label,i)=>{
   const b=document.createElement('button')
   b.dataset.n=i;b.dataset.key=controls[0][i];b.setAttribute('aria-label',labels[i])
   b.innerHTML='<span class="full">'+full[i]+'</span><span class="short">'+label+'</span><small></small>'
   pad.children[i<4?0:1].append(b)
   return b
 })
}
function updatePad(f){
 if(!pads.length)return
 for(let i=0;i<2;i++){
   const b=pads[i+6],v=f.cd[i]?f.cd[i].toFixed(1):''
   if(b.lastChild.textContent!==v){b.lastChild.textContent=v;b.classList.toggle('cool',!!v)}
 }
 const b=pads[8],percent=f.mp>=100?'':Math.floor(f.mp)+'%'
 if(b.lastChild.textContent!==percent)b.lastChild.textContent=percent
 b.classList.toggle('ready',f.mp>=100)
}

function read(i){return Object.fromEntries(controls[i].map((a,j)=>[letters[j],keys[a]||touchKeys.has(a)||tapped[a]]))}
onkeydown=e=>{if(e.repeat||$('help').open)return;if(e.code==='Escape')pauseGame();if(e.code==='Enter'&&['menu','end'].includes(state))start();if(controls.flat().includes(e.code)){e.preventDefault();keys[e.code]=tapped[e.code]=true}}
onkeyup=e=>keys[e.code]=false
onblur=()=>{resetInput();if(state==='play')pauseGame()}
function home(){resetInput();document.documentElement.classList.remove('inMatch');state='menu';$('game').hidden=true;$('menu').hidden=false;keys={}}
function pauseGame(){resetInput();if(state==='play'){state='paused';$('end').hidden=false;$('again').textContent='繼續';$('again').onclick=pauseGame;notify('PAUSE',1);keys={}}else if(state==='paused'){state='play';$('end').hidden=true;notify('',0)}}

function start(next=false){
if(next!==true){wins=[0,0];round=1}
if(!imgs.every(im=>im.complete&&im.naturalWidth)){
if(queued)return;queued=true;document.querySelector('.go').textContent='載入中…'
Promise.all(imgs.map(im=>im.decode())).then(()=>{queued=false;document.querySelector('.go').textContent='開戰　→';start()}).catch(()=>{queued=false;document.querySelector('.go').textContent='重新載入';document.querySelector('.go').onclick=()=>location.reload()});return}
sound();freeze=0;shake=0;F=[body(p,-1.96,1),body(q,1.96,-1)]
superFX=null;keys={};tapped={};shots=[];fx=[];ai={};think=.44;time=99;intro=1.2;state='play';$('game').hidden=false;$('menu').hidden=true;$('cut').hidden=$('end').hidden=true;$('again').onclick=start;$('again').textContent='再戰';$('pause').hidden=false
document.querySelectorAll('section').forEach((s,i)=>s.innerHTML=names[F[i].id]+' <small>'+(i?type===1?'2P':'CPU':'1P')+'　'+('◆'.repeat(wins[i]))+('◇'.repeat(2-wins[i]))+'</small><div><i></i></div><div><i></i></div>')
makePad()
notify(type===2?'練習':'ROUND '+round,.72);resize();draw()}
function update(dt){
if(freeze>0){freeze-=dt;return}tick+=dt;shake*=Math.exp(-12*dt)

for(let a of fx){a.t-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy-=dt*9}fx=fx.filter(a=>a.t>0)
if((messageTime-=dt)<=0)$('msg').textContent=''
if(intro>0){intro-=dt;if(intro<.48&&intro+dt>=.48){notify('FIGHT!',.53);tone(440,.42,80)}return}
let [a,b]=F
if(superFX)cine(dt)
else{
if(type!==2)time-=dt
if(type===0&&(think-=dt)<0){let r=Math.random(),dist=abs(b.x-a.x);think=.16+Math.random()*.26;ai={}
if(b.mp>=100&&(b.id!==1||dist<1.64)&&r<.75)ai.o=true
else if(r<.16)ai.s=true
else if(r<.24)ai.w=true
else if(dist<1.6)ai[r<.56?'j':r<.91?'k':'u']=true
else if(r<.42&&!b.cd[1])ai.i=true
else if(r<.59&&!b.cd[0])ai.u=true
else ai[b.x<a.x?'d':'a']=true}
act(a,b,read(0),dt);if(!superFX&&b.hp>0)act(b,a,type===0?ai:type===1?read(1):{},dt)
for(let s of shots){s.x+=s.v*dt;
let t=s.f===a?b:a
if(abs(t.x-s.x)<.61&&t.y<1.11){
if(t.shield){s.f=t;s.v*=-1.18;s.x=t.x+Math.sign(s.v)*.77;burst(t.x,1,'#26bdff')}
else {hit(s.f,t,12);s.dead=true}}
if(abs(s.x)>6)s.dead=true;}
shots=shots.filter(s=>!s.dead)
for(let f of F)f.x=clamp(f.x,-5,5)
let d=b.x-a.x;if(abs(d)<1.16&&abs(a.y-b.y)<1){let m=clamp((a.x+b.x)*.5,-4.42,4.42),s=d<0?-1:1;a.x=m-.58*s;b.x=m+.58*s}}

if(!superFX&&(time<=0||!a.hp||!b.hp)){
let winner=a.hp===b.hp?-1:+(a.hp<b.hp)
if(winner>=0)wins[winner]++
let over=wins.includes(2);if(!over&&winner>=0)round++
resetInput();state='end';notify((winner<0?'DRAW':names[F[winner].id]+(over?' WINS':' K.O.')),9)
$('end').hidden=false;$('pause').hidden=true;$('again').textContent=(over?'再戰':'下一局')+'　'+wins.join(' – ');$('again').onclick=()=>start(!over);tone(167,.77,659)}}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()}
function text(s,x,y,h,col='white'){c.font='italic 1000 '+h+'px Arial';c.textAlign='center';c.lineWidth=h*.11;c.strokeStyle='#130d21';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
function token(id,x,y,sc=1){c.save();c.translate(x,y);c.scale(sc,sc);c.shadowBlur=24;c.shadowColor=colors[id]
if(!id)for(let i=0;i<4;i++)rect(i%2*36-35,(i>>1)*36-35,33,33,['#ff420f','#79e318','#08beff','#ffbf00'][i])
if(id===1)for(let i=0;i<6;i++){c.save();c.rotate(i*1.02+tick*4);rect(1,-13,51,27,'#49ee94');text('$',26,9,22);c.restore()}
if(id===2){dot(0,0,42,'#ff9b00');dot(0,0,36,'#ffda36');text('₿',0,22,60)}
c.restore()}
function draw(){
let [a,b]=F,W=canvas.width,H=canvas.height,S=superFX,u=S?.u||0
const widePad=type!==1&&W>H&&matchMedia("(any-pointer:coarse),(max-width:940px),(max-height:550px)").matches
let scale=Math.min(H/(u?819:(widePad?795:720)+Math.max(a.y,b.y)*112),W/((u?6.5:abs(a.x-b.x)+3.25)*150)),w=W/scale,h=H/scale,mid=(a.x+b.x)/2
if(u)mid=S.f.id===1?S.f.x:S.x-S.d*.7
let X=x=>w/2+(x-mid)*150,Y=y=>h*(widePad?.775:.82)-y*150
c.setTransform(scale,0,0,scale,0,0);c.save()
let width=Math.max(w*1.14,h*1.78),height=width/1.78
c.drawImage(imgs[3],(w-width)*.5-mid*width*.012,(h-height)*.71,width,height)
rect(0,0,w,h,S?'#09011bbd':'#0e052b44')
let grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#060017f9');grad.addColorStop(.26,'#09031000');grad.addColorStop(.79,'#06021400');grad.addColorStop(1,'#0a0124ce');rect(0,0,w,h,grad)
c.translate((Math.random()-.5)*shake*125,(Math.random()-.5)*shake*90)
if(S){c.save();c.translate(w*.5,h*.5);for(let i=0;i<87;i++){c.rotate(.0722);rect(290+140*sin(i+tick*27),0,w,i%4+1,colors[S.f.id]+'60')}c.restore()}
for(let f of F){
let {id,d,act,y}=f,x=X(f.x),t=f.len-f.left||0,r=f.left/f.len||0,atk=f.act&&r<.83&&r>.19,down=!f.hp||f.down
let n=down||f.stun||S?.b===f&&u?7:S?.f===f?u>.34?8:5:f.guard?2:atk?({j:3,k:4,sweep:4,i:8,u:[8,2,6][id]})[act]:y?6:f.walk&&sin(18*tick)>0?1:0
if(n===4&&f.combo>=3&&act==='k'&&f.done)n=5
let sx=n%3*418,sy=n<3?0:n<6?415:834,sw=418,sh=n<3?414:n<6?418:420
if(id===1&&n===7){sx=397;sw=370}if(id===1&&n===8){sx=766;sw=488}
let pivot=[199,195,198,158,122,197,181,199,165][n],foot=[410,409,405,409,409,414,398,406,408][n]
c.save();c.translate(x,Y(0));c.scale(1,.125);dot(0,0,155,'#0a0317aa');c.restore()
c.save();c.translate(x,Y(y));c.scale(d,1)
if(down||S?.b===f&&S.fall){c.translate(0,down?-72:-150);c.rotate(down?-pi*.5:-S.fall);c.translate(0,172)}
if(!n)c.translate(0,sin(tick*5)*3)
if(act==='sweep'&&atk){c.translate(-43,47);c.rotate(.78);c.translate(25,0)}
if(f.inv&&id===1)c.globalAlpha=.26
if(atk&&[3,4,5,6].includes(n)){c.save();c.globalAlpha=.48;for(let i=0;i<11;i++)rect(-70-i*10,-300+i*12,215+sin(i)*95,2+i%4,colors[id]);c.restore()}
if(f.stun&&freeze)c.filter='brightness(2.3)'
if(f.inv&&id===2)for(let i=3;i>0;i--){c.globalAlpha=.38/i;c.drawImage(imgs[id],sx,sy,sw,sh,-pivot-58*i,-foot,sw,sh)}
if(id!==1||!f.inv)c.globalAlpha=1
c.drawImage(imgs[id],sx,sy,sw,sh,-pivot,-foot,sw,sh);c.restore()
if(f.shield){c.save();c.globalAlpha=.69;token(0,x+120*d,Y(1.35),2.45);c.restore()}
if(f.broken>0)text('BREAK!',x,Y(2.88),39,'#ffd533')
if(f.combo>=2&&f.chain>.05)text(f.combo+' HIT',f===a?w*.14:w*.86,h*.31,54,'#ffdc4e')
}
for(let s of shots)token(s.id,X(s.x),Y(1.6))
if(u){
let x=X(S.x),d=S.d
if(!S.f.id)for(let i=0;i<3;i++){let k=clamp((u-.14*i)/.54,0,1);c.save();c.translate(x+141*(i-1),Y(.52+5.1*(1-k*k)));c.rotate(10*(1-k));rect(-66,-66,132,138,'#a84231');rect(-65,-65,130,130,'#fff4db');for(let j of [-1,1])for(let v of [-1,0,1])dot(j*31,v*39,15,'#d31724');c.restore()}
if(S.f.id===1){c.save();c.translate(X(S.f.x+d*(1-u*2)),Y(1.68+sin(pi*u)*2.1));c.rotate(2*pi*u);rect(-60,-104,120,208,'#09091e');rect(-55,-97,110,182,'#348de0');text('沒收',0,10,42,'#ff463a');c.restore();if(u>.79)text('充公！',X(S.b.x),Y(2),92,'#ff5939')}
if(S.f.id===2){for(let j=0;j<Math.min(13,Math.floor(16*u));j++){let v=x+(j-8)*47*d,z=Y(.9+(j<8?j*.37:2.96-(j-8)*.85)),col=j<8?'#39ffac':'#ff2856';rect(v,z,34,98,col);rect(v+15,z-28,4,164,col)}
token(2,x,Y(S.b.y+2.17),2.3);text(u<.64?'ALL IN':'爆倉！',w*.5,h*.27,64,u<.64?'#38ffba':'#ff4433')}}
for(let z of fx){c.save();c.translate(X(z.x),Y(z.y));c.rotate(Math.atan2(-z.vy,z.vx));c.globalAlpha=Math.min(1,z.t*6);rect(0,0,z.t*210,5,z.col);c.restore()}
if(freeze>.06)rect(0,0,w,h,'#fff4ce42')
c.restore()
for(let [i,f] of F.entries()){let bars=document.querySelectorAll('section')[i].querySelectorAll('i');bars[0].style.width=f.hp+'%';bars[1].style.width=f.mp+'%';bars[1].style.background=f.mp>=100?'#ff5823':'#41ffec'}
$('clock').textContent=type===2?'∞':Math.max(0,Math.ceil(time))
updatePad(a)

}
function frame(now){let dt=Math.min(.068,(now-last)/1000);last=now;requestAnimationFrame(frame);if(state!=='play')return;while(dt>0&&state==='play'){update(Math.min(.016,dt));dt-=.016;if(freeze<=0)tapped={}}draw()}
requestAnimationFrame(frame)
