const names=['CHAU','SUM','LEO'],colors=['#ff6446','#49ffb3','#bc99ff'],roles=['鐵壁防守','重擊強攻','極速快閃'],moves=[['Microsoft 魔法','四格視窗','賭場圍骰'],['食環蛇王技','金錢攻勢','沒收你部機'],['100 米 9.9 衝擊','波動 Bitcoin','炒賣神技']],$=s=>document.getElementById(s),pi=Math.PI,sin=Math.sin,cos=Math.cos,abs=Math.abs,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
let p=0,q=1,type=0,silent=false,ac,renderer,scene,cam,F=[],keys={},shots=[],fx=[],superFX,state='menu',time,tick=0,last=0,shake=0,think=0,ai={},intro=0,ground,stage
function tone(f,l=.1,to=50,v=.065,w='sawtooth'){if(!ac||silent)return;let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=w;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(to,t+l);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(ac.destination);o.start();o.stop(t+l)}
function sound(){if(!ac&&window.AudioContext)ac=new AudioContext();ac?.resume();tone(560,.09,910)}
function mute(){silent=!silent;document.querySelector('.sound').textContent='♫ 音效'+(silent?'關':'開');sound()}
function mode(x){type=x;document.querySelectorAll('.modes button').forEach((b,i)=>b.className=i===x?'on':'');select()}
function select(n){if(n!=null){sound();if(n===p)q=3-p-q;else{if(n===q)q=p;p=n}}
$('cards').innerHTML=names.map((a,i)=>'<button onclick="select('+i+')" class="card '+(p===i?'chosen':'')+'" style="--p:'+i*50+'%;--c:'+colors[i]+'">'+(p===i?'<b class=badge>1P</b>':q===i?'<b class="badge cpu">'+(type===1?'2P':'CPU')+'</b>':'')+'<div class=info><em>'+roles[i]+'</em><b class=name>'+a+'</b><span>'+moves[i][2]+'</span></div></button>').join('')
$('tips').innerHTML='<b>'+names[p]+'</b>　'+moves[p].join('　／　')+'<br>再撳角色換對手。蹲擋／跳起＋第二招變招。'+(type===1?'雙人模式用同一個鍵盤。':type===2?'對手企定，無限必殺。':'按 Enter 開戰。')
$('vs').innerHTML='<small>1P　</small>'+names[p]+' <strong> VS </strong> '+names[q]+'<small>　'+(type===1?'2P':'CPU')+'</small>'}
mode(0)

let wins=[0,0],freeze=0,round=1,queued=false
const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),imgs=['0','1','2','stage','motion0','motion1','motion2'].map(n=>{let im=new Image;im.src=n+'.png';return im})
$('game').prepend(canvas)
function resize(){if(!canvas.clientWidth)return;canvas.width=Math.min(2048,canvas.clientWidth*devicePixelRatio);canvas.height=canvas.width*canvas.clientHeight/canvas.clientWidth;if(F.length&&state!=='menu')draw()}
onresize=resize
if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas)
function body(id,x,d){
return {id,x,d,dx:0,take:0,land:0,stride:0,crouch:0,combo:0,chain:0,blocking:0,crack:0,stamp:0,parry:0,hp:100,mp:type===2?100:35,cd:[0,0],stun:0,y:0,v:0,act:'',left:0,inv:0,guard:false,shield:0,walk:0,knock:0}}

function burst(x,y,col,n=14){for(let i=0;i<n;i++){let a=Math.random()*pi*2,v=2+Math.random()*6;fx.push({x,y,col:i%3?col:'#fff',vx:cos(a)*v,vy:sin(a)*v,t:.16+Math.random()*.23})}}
const variants=[['地窗','俯射'],['散銀','金雨'],['滾幣','彈幣']]
function fly(f,kind){
 const low=kind==='low',air=kind==='air',id=f.id
 const speeds=air?[[3.3,6.4],[1.4,3.7,6],[6.5]][id]:low?[[4.8],[5,6.4],[9.6]][id]:[[6],[5],[8]][id]
 speeds.forEach((speed,i)=>{
  const x=f.x+f.d*(air?.67:1),y=air?f.y+1.26:low?.36+i*.21:1.6
  shots.push({x,y,id,f,v:speed*f.d,vy:air?-(id===0?6:id===1?7:5.5):0,kind,age:0,damage:air?[8,6,13][id]:low?[11,7,10][id]:12,history:[]})
 })
 if(air){f.v=Math.max(f.v,1.2);f.dx=-f.d*[.6,1.1,2.1][id]}
 tone(air?1370:low?490:980,.27,155)
}
function projectiles(dt,a,b){
 for(const s of shots){
  s.age+=dt
  if(!s.history.length||abs(s.x-s.history[0].x)+abs(s.y-s.history[0].y)>.10){
   s.history.unshift({x:s.x,y:s.y});if(s.history.length>6)s.history.pop()
  }
  s.x+=s.v*dt;s.y+=s.vy*dt
  if(s.bounced)s.vy-=dt*16
  if(s.kind==='low'&&!s.id&&!s.returned&&s.age>.75){s.v*=-1.45;s.returned=true}
  if(s.y<.25){
   burst(s.x,.2,colors[s.id],8)
   if(s.id===2&&!s.bounced){s.bounced=true;s.vy=5.3;s.y=.25}
   else if(s.id===1&&!s.fan){s.fan=true;s.y=.3;s.vy=0;s.v*=1.2;s.expire=s.age+.2}
   else{s.dead=true;continue}
  }
  const target=s.f===a?b:a
  if(abs(target.x-s.x)<.58&&s.y>=target.y-.06&&s.y<=target.y+(target.guard?1.42:2.43)){
   if(target.shield){s.f=target;s.v*=-1.15;s.vy=0;s.bounced=false;s.x=target.x+Math.sign(s.v)*.75;burst(target.x,s.y,'#26bdff')}
   else{hit(s.f,target,s.damage,false,s.y,true);s.dead=true}
  }
  if(abs(s.x)>6.1||s.age>(s.expire||2.6))s.dead=true
 }
 shots=shots.filter(s=>!s.dead)
}
function hit(a,b,dmg,force=false,at=b.y+1.55,projectile=false){
if(!force&&b.inv>0)return

if(!projectile&&!superFX&&b.guard&&b.blocking<.095&&b.parry<=0&&abs(a.x-b.x)<2){a.stun=.42;a.knock=-6*a.d;a.left=0;a.act='';b.parry=1;burst(b.x,1.7,'#56fffa',32);tone(1130,.28,680);freeze=.1;return}
if(b.guard&&dmg>=10&&!superFX){b.crack++;if(b.crack===3){b.guard=false;b.crack=0;b.broken=.85}}
let block=!force&&(b.guard||b.shield>0),damage=dmg*(a.id===1?1.2:a.id===2?.94:1)*(b.id===0?.77:1)*(block?(b.id===0?.05:.18):1)
b.hp=type===2?Math.max(1,b.hp-damage):Math.max(0,b.hp-damage)
b.mp=Math.min(100,b.mp+damage*1.45);if(!superFX)a.mp=Math.min(100,a.mp+(block?5:14))

freeze=block?.037:dmg>10?.105:.067
if(!block){
a.combo=a.chain>0?a.combo+1:1;a.chain=.68;b.combo=b.chain=0;b.crack=0
b.stun=b.broken>.8?.62:dmg===6?(a.combo>2?.12:.29):.33;b.act='';b.left=0;b.knock=a.d*(dmg===6?.85:dmg>10?5:3)
if(!projectile&&a.act==='k'&&a.combo>=3){b.v=5.5;b.stun=.55;b.knock=a.d*2}
if(!projectile&&a.act==='sweep'){b.down=.48;b.stun=.5}
if(!projectile&&(a.act==='j'||a.act==='k'))a.cancel=.21
}
shake=block?.04:.136;burst(b.x-.23*a.d,at,block?'#57fafa':'#ffb41b',block?9:23);tone(block?790:185,.17,39,.16,'square')}
const cinema=$('cinema')
let reel=null,clipsEnabled=true
try{clipsEnabled=localStorage.hkCinema!=='off'}catch{}
$('enableClips').checked=clipsEnabled
$('enableClips').onchange=e=>{
 clipsEnabled=e.target.checked
 try{localStorage.hkCinema=clipsEnabled?'on':'off'}catch{}
}
function finishClip(skip=false,failed=false){
 const r=reel
 if(!r)return
 reel=null
 clearInterval(r.watch)
 r.video.pause()
 r.video.removeAttribute('src')
 r.video.load()
 cinema.hidden=true
 resetInput()
 if(!skip&&!failed&&r.next!=null){showClip(r.next,false);return}
 if(r.special&&!failed&&superFX){
  superFX.t=.83
  $('cut').hidden=true
 }
 last=performance.now()
 if(document.hidden||!document.hasFocus())pauseGame()
}
function showClip(id,special,next=null){
 if(!clipsEnabled||reel)return
 const video=document.createElement('video')
 const r=reel={video,special,next}
 resetInput()
 video.muted=true
 video.playsInline=true
 video.disablePictureInPicture=true
 video.setAttribute('muted','')
 video.setAttribute('playsinline','')
 $('screen').replaceChildren(video)
 cinema.style.setProperty('--accent',colors[id])
 $('billing').textContent=special?names[id]+'   /   SUPER':(next==null?(type===1?'2P':'CPU'):'1P')+'   /   '+roles[id]
 $('headline').textContent=special?moves[id][2]:names[id]
 $('skip').textContent=special?'跳過動畫  »':'跳過登場  »'
 cinema.hidden=false
 let deadline=performance.now()+1800,stamp=0
 const fail=()=>{if(reel===r)finishClip(true,true)}
 r.watch=setInterval(()=>{
  if(reel!==r)return
  if(video.currentTime>stamp){
   stamp=video.currentTime
   deadline=performance.now()+1100
  }else if(performance.now()>deadline)fail()
 },150)
 video.onended=()=>{if(reel===r)finishClip()}
 video.onerror=fail
 video.onplaying=()=>{if(reel===r&&!r.started){
  r.started=true
  tone(185,.29,32,.11)
 }}
 video.ontimeupdate=()=>{
  if(reel!==r||!special||r.impact||video.currentTime<[2.67,.47,2.1][id])return
  r.impact=true
  tone(122,.55,23,.18,'square')
 }
 video.src=(special?'super':'intro')+id+'.mp4'
 try{video.play().catch(fail)}catch{fail()}
}
$('skip').onclick=()=>finishClip(true)

function ultimate(f,b){
if(f.id===1&&(abs(f.x-b.x)>1.85||b.y>.35)){notify('貼身先掟到！',.7);return}
f.mp=type===2?100:0;superFX={f,b,d:f.d,t:0,fall:0,x:b.x,y:b.y,guard:b.guard||b.shield>0,items:[]};let a=superFX
$('cut').style.setProperty('--p',f.id*152.38+'%');$('cut').innerHTML='<div><small>'+names[f.id]+'　/　SUPER</small><br>'+moves[f.id][2]+'</div>';$('cut').style.color=colors[f.id];$('cut').hidden=false;tone(97,.85,1250,.16)

shots=[];showClip(f.id,true)}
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
const lengths={j:.32,k:.48,sweep:.55,jab:.31,airJ:.33,airK:.44,u:.51,i:.55,air:.41,low:.46}
const startup={j:.115,k:.175,sweep:.19,jab:.10,airJ:.085,airK:.115,u:.215,i:.22,air:.105,low:.165}
function act(f,b,k,dt){
 for(const key of ['left','inv','stun','shield','cancel','chain','down','broken','parry','land','buffer'])f[key]=Math.max(0,(f[key]||0)-dt)
 f.cd=f.cd.map(n=>Math.max(0,n-dt))
 if(!f.chain)f.combo=0
 const prev=f.prev||{}
 for(const key of ['o','i','u','k','j'])if(k[key]&&!prev[key]){f.want=key;f.buffer=.145;break}
 if(k.w&&!prev.w)f.jumpQueue=.135
 else f.jumpQueue=Math.max(0,(f.jumpQueue||0)-dt)
 const jump=f.jumpQueue>0
 f.prev={...k}
 f.blocking=k.s?f.blocking+dt:0
 if(!k.s)f.crack=0
 f.x+=f.knock*dt;f.knock*=Math.exp(-10*dt)
 let axis=+!!k.d-+!!k.a
 if(f.y>0||f.v>0){
  if(!f.stun&&!f.act)f.dx+=(axis*[3.1,3.35,4.3][f.id]-f.dx)*(1-Math.exp(-7*dt))
  if(!f.stun)f.x+=f.dx*dt
  f.v-=dt*(f.v>0&&f.jumping&&!k.w?23:16.8)
  f.y=Math.max(0,f.y+f.v*dt)
  if(!f.y){
    f.dx=f.v=0;f.jumping=false;f.land=.115;burst(f.x,.03,'#e4e4e7',5)
    if(['air','airK','airJ'].includes(f.act)){f.act='';f.left=0}
  }
 }
 f.guard=false;f.walk=0
 if(f.stun){f.take=0;f.crouch=0;f.dx=0;f.buffer=0;return}
 let req=f.buffer?f.want:''
 if(f.cancel&&(f.act==='j'&&(((k.j||req==='j')&&f.combo<2)||k.k||req==='k')||k.i||req==='i'||k.o)&&f.left<f.len-.16){f.left=f.cancel=0}
 if(!f.left){
  f.act='';f.d=Math.sign(b.x-f.x)||f.d
  if(jump&&!f.y&&!f.take){f.jumpQueue=0;f.take=.074;f.launch=axis;f.land=0}
  if(f.take){
   f.take=Math.max(0,f.take-dt)
   if(!f.take){
    f.jumping=true;f.v=8.55;f.y=.025;f.dx=(axis||f.launch)*[3.45,3.65,4.65][f.id]
    tone(130,.17,500);burst(f.x,.09,'#ffeabd',6)
   }else return
  }
  if(!req)req=k.o&&f.mp>=100?'o':k.u&&!f.cd[0]?'u':k.i&&!f.cd[1]?'i':k.j?'j':k.k?'k':''
  let air=f.y>0,low=k.s&&!air
  if(req==='o'&&f.mp>=100&&!air){f.buffer=0;ultimate(f,b);return}
  let a=req==='i'&&!f.cd[1]?(air?'air':low?'low':'i'):req==='u'&&!f.cd[0]&&!air?'u':req==='j'?(air?'airJ':low?'jab':'j'):req==='k'?(air?'airK':low?'sweep':'k'):''
  if(a){
   f.buffer=0;f.cancel=0;f.act=a;f.left=f.len=lengths[a];f.done=false;f.land=0;tone(160,.12,53)
   if(a==='u'){f.cd[0]=[5,3.5,2.8][f.id];if(!f.id)f.shield=1.75;else f.inv=.41}
   if(['air','low','i'].includes(a))f.cd[1]=[1.65,2,1.48][f.id]+(a==='air'?.26:0)
   if(a==='airK'){f.dx=f.d*3.1;f.v=Math.min(-1.7,f.v)}
   if(a==='air'&&f.v<0)f.v=Math.max(f.v,1.05)
  }else if(low){f.guard=true;f.crouch+=dt;return}
  else if(!air){f.walk=axis;f.stride+=dt*abs(axis);f.x+=axis*[3.3,3.45,4.95][f.id]*dt}
 }
 if(f.crouch>.06&&!f.act&&!f.y)f.land=.06
 f.crouch=0
 let a=f.act,t=f.len-f.left,dist=abs(f.x-b.x)
 if(a==='u'&&f.id===2&&t<.35){f.x+=dt*12*f.d;burst(f.x,1,'#9f66ff',2)}
 if(!a||f.done||t<startup[a])return
 if(['air','low','i'].includes(a))fly(f,a)
 if(a==='u'&&f.id===1){burst(f.x,1,'#30ff82');f.x=b.x+f.d*1.06;f.d*=-1;burst(f.x,1,'#46ff91')}
 const melee={j:[1.59,6,1.82],k:[1.96,10,1.9],sweep:[2.03,8,.28],jab:[1.55,6,.95],airJ:[1.6,8,.94],airK:[2.03,12,.25],u:[1.67,15,1.15]}[a]
 if(melee&&(a!=='u'||f.id===2)){
  let [range,damage,height]=melee,impact=f.y+height
  if(dist<range&&(b.x-f.x)*f.d>=-.14&&impact>=b.y-.09&&impact<=b.y+(b.guard?1.64:2.5))hit(f,b,damage,false,impact)
  else if(t<startup[a]+(a==='airK'?.205:a==='u'?.145:.075))return
 }
 f.done=true
}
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
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(reel)finishClip(true);if(state==='play')pauseGame()}})
function makePad(){
 resetInput()
 $('game').classList.toggle('withPad',type!==1)
 document.documentElement.classList.add('inMatch')
 pads=[]
 if(type===1){pad.innerHTML='<b>ADWS　J K U I O</b><b>← → ↑ ↓　1 2 4 5 6</b>';return}
 pad.innerHTML='<div></div><div></div>'
 const short=['←','→','跳','蹲擋','拳','踢',...shortMoves[p],'必殺']
 const labels=['向左','向右','跳躍','蹲低防守','出拳','踢腳',...moves[p]]
 const full=['◀','▶','跳','蹲擋','J 拳','K 踢','U '+moves[p][0],'I '+moves[p][1],'O '+moves[p][2]]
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
 const pose=f.y||f.take?'air':f.guard||['low','jab','sweep'].includes(f.act)?'low':'base'
 if(pads[7].dataset.pose!==pose){
  const titles=pose==='air'?['俯拳','飛踢',variants[f.id][1]]:pose==='low'?['低拳','掃腿',variants[f.id][0]]:['拳','踢',shortMoves[f.id][1]]
  ;[4,5,7].forEach((idx,i)=>{
   const el=pads[idx],label=pose==='base'&&idx===7?moves[f.id][1]:titles[i]
   el.children[1].textContent=titles[i];el.children[0].textContent=['J ','K ','I '][i]+label
   el.setAttribute('aria-label',label);el.dataset.pose=pose
  })
 }
 for(let i=0;i<2;i++){
   const b=pads[i+6],v=f.cd[i]?f.cd[i].toFixed(1):''
   if(b.lastChild.textContent!==v){b.lastChild.textContent=v;b.classList.toggle('cool',!!v)}
 }
 const b=pads[8],percent=f.mp>=100?'':Math.floor(f.mp)+'%'
 if(b.lastChild.textContent!==percent)b.lastChild.textContent=percent
 b.classList.toggle('ready',f.mp>=100)
}

function read(i){return Object.fromEntries(controls[i].map((a,j)=>[letters[j],keys[a]||touchKeys.has(a)||tapped[a]]))}
onkeydown=e=>{if(e.repeat||$('help').open)return;if(reel){e.preventDefault();if(['Escape','Enter','Space'].includes(e.code))finishClip(true);return}if(e.code==='Escape')pauseGame();if(e.code==='Enter'&&['menu','end'].includes(state))start();if(controls.flat().includes(e.code)){e.preventDefault();keys[e.code]=tapped[e.code]=true}}
onkeyup=e=>keys[e.code]=false
onblur=()=>{resetInput();if(reel)finishClip(true);if(state==='play')pauseGame()}
function home(){resetInput();document.documentElement.classList.remove('inMatch');state='menu';$('game').hidden=true;$('menu').hidden=false;keys={}}
function pauseGame(){resetInput();if(state==='play'){state='paused';$('end').hidden=false;$('again').textContent='繼續';$('again').onclick=pauseGame;notify('PAUSE',1);keys={}}else if(state==='paused'){state='play';$('end').hidden=true;notify('',0)}}

function start(next=false){
if(next!==true){wins=[0,0];round=1}
const required=[imgs[3],imgs[p],imgs[q],imgs[p+4],imgs[q+4]]
if(!required.every(im=>im.complete&&im.naturalWidth)){
if(queued)return;queued=true;document.querySelector('.go').textContent='載入中…'
Promise.all(required.map(im=>im.decode())).then(()=>{queued=false;document.querySelector('.go').textContent='開戰　→';start()}).catch(()=>{queued=false;document.querySelector('.go').textContent='重新載入';document.querySelector('.go').onclick=()=>location.reload()});return}
sound();freeze=0;shake=0;F=[body(p,-1.96,1),body(q,1.96,-1)]
superFX=null;keys={};tapped={};shots=[];fx=[];ai={};think=.44;time=99;intro=1.2;state='play';$('game').hidden=false;$('menu').hidden=true;$('cut').hidden=$('end').hidden=true;$('again').onclick=start;$('again').textContent='再戰';$('pause').hidden=false
document.querySelectorAll('section').forEach((s,i)=>s.innerHTML=names[F[i].id]+' <small>'+(i?type===1?'2P':'CPU':'1P')+'　'+('◆'.repeat(wins[i]))+('◇'.repeat(2-wins[i]))+'</small><div><i></i></div><div><i></i></div>')
makePad()
notify(type===2?'練習':'ROUND '+round,.72);resize();draw();if(next!==true)showClip(p,false,q)}
function update(dt){
if(freeze>0){freeze=Math.max(0,freeze-dt);return}tick+=dt;shake*=Math.exp(-12*dt)

for(let a of fx){a.t-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy-=dt*9}fx=fx.filter(a=>a.t>0)
if((messageTime-=dt)<=0)$('msg').textContent=''
if(intro>0){intro-=dt;if(intro<.48&&intro+dt>=.48){notify('FIGHT!',.53);tone(440,.42,80)}return}
let [a,b]=F
if(superFX)cine(dt)
else{
if(type!==2)time-=dt
if(type===0&&(think-=dt)<0){let r=Math.random(),dist=abs(b.x-a.x);think=.16+Math.random()*.26;ai={}
if(b.mp>=100&&(b.id!==1||dist<1.64)&&r<.75)ai.o=true
else if(b.y>.48&&!b.cd[1]&&dist<4.8)ai.i=true
else if(r<.1)ai.s=true
else if(r<.17){ai.s=true;ai[dist<1.75?'k':'i']=true}
else if(r<.24)ai.w=true
else if(dist<1.6)ai[r<.56?'j':r<.91?'k':'u']=true
else if(r<.42&&!b.cd[1])ai.i=true
else if(r<.59&&!b.cd[0])ai.u=true
else ai[b.x<a.x?'d':'a']=true}
act(a,b,read(0),dt);if(!superFX&&b.hp>0)act(b,a,type===0?ai:type===1?read(1):{},dt)
projectiles(dt,a,b)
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
// Source rectangle edges and horizontal stance anchor for each drawing.
const artBounds=[
[[24,5,266,313,144],[343,76,568,310,451],[624,76,928,312,746],[931,77,1254,315,1036],
[6,377,258,630,137],[385,312,560,634,463],[653,311,866,567,758],[936,318,1233,628,1099],
[6,635,275,938,142],[299,635,625,928,417],[630,623,891,880,732],[908,697,1254,929,1069],
[2,939,270,1254,139],[295,938,620,1254,436],[678,915,868,1254,752],[933,1008,1223,1254,1060]],
[[40,14,255,313,146],[342,86,547,311,442],[626,69,918,312,727],[922,83,1254,317,1026],
[19,403,259,632,138],[390,315,532,640,455],[660,325,846,573,751],[940,338,1208,628,1072],
[20,643,286,885,147],[303,648,628,936,426],[635,637,893,907,734],[895,702,1254,928,1052],
[20,935,289,1254,154],[319,941,616,1254,455],[676,928,862,1254,746],[965,1021,1232,1254,1081]],
[[47,9,253,309,145],[343,80,574,304,455],[626,84,933,307,734],[934,82,1254,310,1031],
[20,390,261,621,145],[379,304,555,626,461],[681,306,865,556,762],[941,310,1226,620,1090],
[45,626,289,915,151],[314,623,630,920,433],[635,622,903,874,731],[917,685,1254,922,1071],
[23,925,276,1254,146],[326,928,624,1254,439],[664,925,861,1254,746],[956,1013,1225,1254,1090]]]
const poseHeight=[360,253,283,235,263,420,280,344,312,300,288,252,392,385,389,264]
function poseIndex(f,S,u){
 if(!f.hp||f.down||f.stun||S?.b===f&&u)return 7
 if(S?.f===f)return u>.34?8:5
 if(f.take)return f.take>.045?9:13
 if(f.guard)return f.crouch<.05?9:f.crouch<.11?2:10
 const progress=1-f.left/f.len
 const seq=(...frames)=>frames[Math.min(frames.length-1,Math.floor(progress*frames.length))]
 switch(f.act){
 case 'j':return seq(21,22,3,3,22,21)
 case 'k':return seq(21,23,4,f.combo>=3&&f.done?5:4,23,21)
 case 'jab':return seq(10,11,11,10)
 case 'sweep':return seq(9,10,12,12,12,24,9)
 case 'airJ':return seq(15,17,17,16)
 case 'airK':return seq(15,18,18,18,16)
 case 'air':return seq(15,19,19,19,16)
 case 'low':return seq(10,13,20,20,20,24)
 case 'i':return seq(21,22,8,8,8,22)
 case 'u':return f.id===0?seq(21,8,8,2):f.id===1?seq(9,10,24,24,10,9):seq(13,6,6,6,24,9)
 }
 if(f.y)return f.v>6?14:f.v>3?6:f.v>-2?15:16
 if(f.land)return f.land>.062?24:9
 if(f.walk)return [1,0,21,0][Math.floor(f.stride*11)%4]
 return 0
}
function actor(f,S,u,X,Y){
 const {id,d,act,y}=f,x=X(f.x),down=!f.hp||f.down,n=poseIndex(f,S,u)
 let sx=n%3*418,sy=n<3?0:n<6?415:834,sw=418,sh=n<3?414:n<6?418:420
 if(id===1&&n===7){sx=397;sw=370}if(id===1&&n===8){sx=766;sw=488}
 let pivot=[199,195,198,158,122,197,181,199,165][n],foot=[410,409,405,409,409,414,398,406,408][n],img=imgs[id],factor=1
 if(n>=9){
  const [l,t,r,b,anchor]=artBounds[id][n-9]
  sx=l;sy=t;sw=r-l;sh=b-t;img=imgs[id+4]
  factor=Math.min(poseHeight[n-9]/sh,1.38);pivot=(anchor-l)*factor;foot=(sh-6)*factor
 }
 const motion=f.act?sin(pi*(1-f.left/f.len)):0
 const offset=motion*({j:21,k:22,sweep:26,jab:18,airK:17,airJ:12,low:11}[act]||0)
 c.save();c.translate(x,Y(0));c.scale(1,.125);dot(0,0,Math.max(70,150-y*27),'#0a0317aa');c.restore()
 c.save();c.translate(x,Y(y));c.scale(d,1)
 if(down||S?.b===f&&S.fall){c.translate(0,down?-72:-150);c.rotate(down?-pi*.5:-S.fall);c.translate(0,172)}
 else if(f.stun)c.translate(-18*sin(f.stun*8),0)
 else if(f.y)c.translate(0,-Math.min(1,y*3)*Math.max(0,(399-foot)*.56))
 else if(!f.act&&!f.take&&!f.land&&!f.guard)c.translate(sin(tick*4)*3,f.walk?-abs(sin(f.stride*17))*6:sin(tick*5)*2)
 if((act==='sweep'||act==='airK'||act==='airJ')&&motion>.52){
  c.save();c.translate(0,act==='sweep'?-19:-55)
  c.globalAlpha=.72*motion;c.lineCap='round'
  const sweep=act==='sweep',end=260*motion
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(-56,sweep?-i*13:-221-i*12)
   c.quadraticCurveTo(75,sweep?-60-i*13:-174-i*12,end,sweep?-8-i*8:18-i*8)
   c.strokeStyle=i===0?'#fffade':colors[id];c.lineWidth=(4-i)*motion*2;c.stroke()
  }
  c.restore()
 }
 if(f.inv&&id===1)c.globalAlpha=.29
 if([3,4,5,11,12,17,18,22].includes(n)&&act){
  c.save();c.globalAlpha=.43*motion;c.translate(0,n===12?-38:n===11?-173:n===18?-100:-290)
  if(n===18||n===17)c.rotate(.55)
  for(let j=0;j<7;j++)rect(-48-j*10,-25+j*10,185+sin(j)*68,2+j%3,colors[id]);c.restore()
 }
 if(f.stun&&freeze)c.filter='brightness(1.85)'
 function paint(dx){c.drawImage(img,sx,sy,sw,sh,-pivot+dx,-foot,sw*factor,sh*factor)}
 if(f.inv&&id===2){for(let i=3;i>0;i--){c.globalAlpha=.32/i;paint(-54*i)}c.globalAlpha=1}
 paint(offset);c.restore()
}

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
actor(f,S,u,X,Y)
const x=X(f.x),d=f.d
if(f.shield){c.save();c.globalAlpha=.69;token(0,x+120*d,Y(1.35),2.45);c.restore()}
if(f.broken>0)text('BREAK!',x,Y(2.88),39,'#ffd533')
if(f.combo>=2&&f.chain>.05)text(f.combo+' HIT',f===a?w*.14:w*.86,h*.31,54,'#ffdc4e')
}
for(const s of shots){
 c.save()
 for(let j=1;j<s.history.length;j++){const pos=s.history[j];dot(X(pos.x),Y(pos.y),22-j*3,colors[s.id]+'88')}
 c.translate(X(s.x),Y(s.y));if(s.id===2)c.rotate(tick*Math.sign(s.v)*6)
 token(s.id,0,0,s.kind==='i'?1:.75);c.restore()
}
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
function frame(now){let dt=Math.min(.068,(now-last)/1000);last=now;requestAnimationFrame(frame);if(state!=='play'||reel)return;while(dt>0&&state==='play'&&!reel){let held=freeze>0;update(Math.min(.012,dt));dt-=.012;if(!held)tapped={}}draw()}
requestAnimationFrame(frame)
