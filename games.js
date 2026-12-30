let current=null, engine=null, raf=0, pendingSave=0;
const isArcade=id=>typeof id==='string'&&(id.startsWith('x_')||id.startsWith('w_')||id.startsWith('v_'));
const arcadeFor=id=>id.startsWith('v_')?NovaArcade:id.startsWith('w_')?WorldArcade:ExtraArcade;
const W=600,H=360;
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function rand(n){return Math.floor(Math.random()*n)}
async function launch(id){
 let g=getGame(id);if(!g)return;
 if(state.family?.needsProfile){go('account');toast('Complète ton profil avant de jouer.');return}
 let play;
 try{state=await api('/api/play/start',{game:id});play=state.play;delete state.play;draw();if(page==='rank')renderRank();if(page==='library')renderLibrary()}catch(e){return}
 current=id;$('gameTitle').textContent=g.title;$('gameDialog').showModal();startEngine();beginPlayClock(play);enterGameScreen();
}
function saveScore(){
 if(current&&engine&&engine.score>0&&state.user&&engine.saved!==engine.score){let e=engine,n=e.score;e.saved=n;api('/api/score',{game:current,score:n}).then(s=>{state.scores=s.scores}).catch(()=>{e.saved=0})}
}
function closeGame(){leaveGameScreen();endPlayClock();stopGameRecording();saveScore();cancelAnimationFrame(raf);engine=null;current=null;$('gameDialog').close();$('gameArea').innerHTML=''}
function worldKey(){return 'mamagame-world-'+(state.user||'guest')}
function loadWorld(e){
 try{let w=JSON.parse(localStorage.getItem(worldKey()));if(w)WorldArcade.load(e,w)}catch(err){}
 if(state.user)fetch('/api/world').then(r=>r.ok?r.json():null).then(j=>{if(j?.world&&!e.modified)WorldArcade.load(e,j.world)}).catch(()=>{});
}
function saveWorld(e){
 if(!e.dirty)return;e.dirty=false;
 let w=JSON.parse(JSON.stringify(e.world)),key=worldKey(),logged=!!state.user;
 try{localStorage.setItem(key,JSON.stringify(w))}catch(err){}
 if(logged){clearTimeout(pendingSave);pendingSave=setTimeout(()=>api('/api/world',{world:w}).catch(()=>{}),500)}
}
$('gameDialog').addEventListener('cancel',e=>{e.preventDefault();closeGame()});
function restartGame(){stopGameRecording();saveScore();startEngine()}
function startEngine(){
 cancelAnimationFrame(raf);let area=$('gameArea');area.innerHTML='';$('pad').innerHTML='';$('score').textContent='Score 0';
 $('recordGame').hidden=true;
 let g=getGame(current);
 if(!games.some(x=>x.id===current)){
  let f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts allow-pointer-lock');f.title=g.title;
  if(window.MAMAGAME_OFFLINE)f.srcdoc=window.localGameHTML(current);
  else f.src='/uploads/'+current+'/'+g.entry.split('/').map(encodeURIComponent).join('/');
  area.append(f);engine=null;$('instructions').textContent='Jeu importé. Les scores de ce jeu ne sont pas synchronisés.';return
 }
 let canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;canvas.tabIndex=0;area.append(canvas);
 $('recordGame').hidden=false;
 let ctx=canvas.getContext('2d');engine={score:0,ctx,canvas,keys:{},last:0,elapsed:0,ended:false,id:current};
 let e=engine;
 if(isArcade(current)){
  e=engine=Object.assign(arcadeFor(current).start(current),{ctx,canvas});
  $('instructions').textContent=getGame(current).help;
  if(current==='v_nova')addPad([['↑ Avancer','up'],['← Tourner','left'],['↓ Reculer','down'],['→ Tourner','right'],['Cible','space'],['Véhicule','interact']]);
  else if(current==='w_sandbox_0'){loadWorld(e);addPad([['↑','up'],['←','left'],['↓','down'],['→','right']])}
  else if(current.startsWith('w_convoy_')||current.startsWith('w_shield_'))addPad([['←','left'],['→','right']]);
  else if(['x_rugby','x_laby','x_2048','x_etoiles'].includes(current))addPad([['↑','up'],['←','left'],['↓','down'],['→','right'],...(current==='x_rugby'?[['Sprint','space']]:[])]);
  else if(['x_course','x_nuages','x_orbite'].includes(current))addPad([['←','left'],['→','right']]);
  else if(['x_vol','x_gravite','x_basket','x_chrono','x_pile'].includes(current))addPad([['Action','space']]);
 }else if(current==='snake'){
  Object.assign(e,{body:[[9,8],[8,8],[7,8]],dir:[1,0],next:[1,0],tick:0,food:[19,8]});
  $('instructions').textContent='Utilise les flèches ou les boutons pour guider le serpent.';
  addPad([['↑','up'],['←','left'],['↓','down'],['→','right']]);
 }else if(current==='memory'){
  Object.assign(e,{tiles:shuffle(['★','◆','●','☀','♥','♫','★','◆','●','☀','♥','♫']),open:[],matched:[],hideAt:0});
  $('instructions').textContent='Retourne deux cartes pour retrouver les paires.';
 }else if(current==='ttt'){
  Object.assign(e,{board:Array(9).fill(''),turn:'X',winner:''});$('instructions').textContent='Tu joues X. Aligne trois symboles face à l’ordinateur.';
 }else if(current==='click'){
  Object.assign(e,{target:[300,180],remaining:20});$('instructions').textContent='Clique sur les cibles pendant 20 secondes.';
 }else if(current==='reaction'){
  Object.assign(e,{phase:'ready',goAt:0,startAt:0,result:''});$('instructions').textContent='Clique pour commencer, puis attends le signal vert avant de cliquer.';
 }else if(current==='bricks'){
  Object.assign(e,{paddle:250,ball:[300,270,145,-185],bricks:Array.from({length:40},()=>true)});
  $('instructions').textContent='Déplace la raquette avec la souris, le doigt ou les flèches.';
  addPad([['←','left'],['→','right']]);
 }else if(current==='pong'){
  Object.assign(e,{paddle:130,ai:130,ball:[300,180,210,110],lost:0});$('instructions').textContent='Déplace ta raquette pour renvoyer la balle. Trois vies.';
  addPad([['↑','up'],['↓','down']]);
 }
 canvas.addEventListener('pointerdown',ev=>{canvas.setPointerCapture(ev.pointerId);pointer(ev,true)});
 canvas.addEventListener('pointermove',ev=>pointer(ev,false));
 canvas.addEventListener('pointerup',ev=>{if(isArcade(engine?.id)){let p=canvas.getBoundingClientRect();arcadeFor(engine.id).pointer(engine,(ev.clientX-p.left)*W/p.width,(ev.clientY-p.top)*H/p.height,'up')}});
 canvas.focus();raf=requestAnimationFrame(loop);
}
function addPad(items){$('pad').innerHTML=items.map(([t,k])=>'<button data-key="'+k+'">'+t+'</button>').join('');
 $('pad').querySelectorAll('button').forEach(b=>{let k=b.dataset.key;b.onpointerdown=ev=>{ev.preventDefault();b.setPointerCapture(ev.pointerId);input(k,true)};b.onpointerup=()=>input(k,false);b.onpointercancel=()=>input(k,false)});}
function input(k,down){
 let e=engine;if(!e)return;if(down&&!e.keys[k]&&isArcade(e.id))arcadeFor(e.id).key(e,k);e.keys[k]=down;
 if(e.id==='snake'&&down){let d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[k];if(d&&!(d[0]===-e.dir[0]&&d[1]===-e.dir[1]))e.next=d}
}
const keyMap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',z:'up',s:'down',a:'left',q:'left',d:'right',e:'interact',' ':'space'};
document.addEventListener('keydown',ev=>{if(!current)return;if(ev.key==='Escape'&&!document.fullscreenElement){ev.preventDefault();closeGame();return}if(!ev.repeat&&!isTouchGame()&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey){if(ev.key.toLowerCase()==='v'){ev.preventDefault();toggleGameRecording();return}if(ev.key.toLowerCase()==='r'){ev.preventDefault();restartGame();return}}if(!engine)return;let k=keyMap[ev.key]||keyMap[ev.key.toLowerCase()];if(k){ev.preventDefault();input(k,true)}});
document.addEventListener('keyup',ev=>{let k=keyMap[ev.key]||keyMap[ev.key.toLowerCase()];if(k)input(k,false)});
window.addEventListener('blur',()=>{if(engine)engine.keys={}});
function pointer(ev,click){
 let e=engine;if(!e)return;let r=e.canvas.getBoundingClientRect(),x=(ev.clientX-r.left)*W/r.width,y=(ev.clientY-r.top)*H/r.height;
 if(isArcade(e.id)){arcadeFor(e.id).pointer(e,x,y,click?'down':'move');return}
 if(e.id==='bricks')e.paddle=clamp(x-50,0,500);
 if(e.id==='pong')e.paddle=clamp(y-48,0,264);
 if(!click||e.ended)return;
 if(e.id==='click'&&Math.hypot(x-e.target[0],y-e.target[1])<26){e.score++;e.target=[35+rand(530),35+rand(290)]}
 if(e.id==='memory'){
  let col=Math.floor((x-78)/112),row=Math.floor((y-12)/112),i=row*4+col;
  if(col<0||col>3||row<0||row>2||e.hideAt||e.matched.includes(i)||e.open.includes(i))return;
  e.open.push(i);
  if(e.open.length===2){if(e.tiles[e.open[0]]===e.tiles[e.open[1]]){e.matched.push(...e.open);e.open=[];e.score+=10;if(e.matched.length===12)e.ended=true}else e.hideAt=performance.now()+700}
 }
 if(e.id==='ttt'){
  let col=Math.floor((x-150)/100),row=Math.floor((y-30)/100),i=row*3+col;
  if(col<0||col>2||row<0||row>2||e.board[i])return;
  e.board[i]='X';checkTtt(e);if(!e.ended){let free=e.board.map((v,j)=>v?-1:j).filter(j=>j>=0);e.board[free[rand(free.length)]]='O';checkTtt(e)}
 }
 if(e.id==='reaction'){
  let now=performance.now();
  if(e.phase==='ready'){e.phase='wait';e.goAt=now+1200+rand(2600)}
  else if(e.phase==='wait'){e.phase='result';e.result='Trop tôt ! Clique pour réessayer.'}
  else if(e.phase==='go'){let ms=Math.round(now-e.startAt);e.score=Math.max(1,1000-ms);e.phase='result';e.result=ms+' ms · Clique pour réessayer.'}
  else if(e.phase==='result'){e.phase='ready';e.result=''}
 }
}
function checkTtt(e){
 let lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 for(let l of lines){if(e.board[l[0]]&&l.every(i=>e.board[i]===e.board[l[0]])){e.winner=e.board[l[0]];e.ended=true;e.score=e.winner==='X'?100:0;return}}
 if(e.board.every(Boolean)){e.winner='Nul';e.ended=true}
}
function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function circle(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function label(c,s,x,y,size=20,color='#fff'){c.fillStyle=color;c.font='700 '+size+'px Segoe UI, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)}
function loop(now){
 let e=engine;if(!e)return;let dt=e.last?Math.min(.04,(now-e.last)/1000):0;e.last=now;
 if(isArcade(e.id)){arcadeFor(e.id).update(e,dt);if(e.id==='w_sandbox_0'){
   saveWorld(e);let view=e.modified+'|'+e.world.selected+'|'+e.world.mode;if(e.view!==view){arcadeFor(e.id).draw(e,e.ctx);e.view=view}
  }else arcadeFor(e.id).draw(e,e.ctx);
  $('score').textContent=e.id==='w_sandbox_0'?'Monde créatif':'Score '+e.score;if(e.ended&&!e.endSaved){e.endSaved=true;saveScore()}raf=requestAnimationFrame(loop);return}
 e.elapsed+=dt;
 let c=e.ctx;rect(c,0,0,W,H,'#21183a');
 for(let x=0;x<W;x+=20)for(let y=0;y<H;y+=20)rect(c,x,y,1,1,'#59477a');
 if(e.id==='snake'){
  if(!e.ended){e.tick+=dt;if(e.tick>.13){e.tick=0;e.dir=e.next;let h=[e.body[0][0]+e.dir[0],e.body[0][1]+e.dir[1]];
   let eat=h[0]===e.food[0]&&h[1]===e.food[1],body=eat?e.body:e.body.slice(0,-1);
   if(h[0]<0||h[0]>=30||h[1]<0||h[1]>=18||body.some(p=>p[0]===h[0]&&p[1]===h[1]))e.ended=true;
   else{e.body.unshift(h);if(eat){e.score+=10;let free=[];for(let x=0;x<30;x++)for(let y=0;y<18;y++)if(!e.body.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);if(!free.length)e.ended=true;else e.food=free[rand(free.length)]}else e.body.pop()}
  }}
  e.body.forEach(([x,y],i)=>rect(c,x*20+1,y*20+1,18,18,i?'#41d6a5':'#b0ffd1'));circle(c,e.food[0]*20+10,e.food[1]*20+10,8,'#ffb34d');
 }else if(e.id==='memory'){
  if(e.hideAt&&now>e.hideAt){e.open=[];e.hideAt=0}
  e.tiles.forEach((v,i)=>{let x=78+(i%4)*112,y=12+Math.floor(i/4)*112,show=e.open.includes(i)||e.matched.includes(i);
   rect(c,x+3,y+3,103,103,e.matched.includes(i)?'#248c74':show?'#7953db':'#49356e');label(c,show?v:'?',x+54,y+54,40)});
 }else if(e.id==='ttt'){
  for(let i=1;i<3;i++){rect(c,150+i*100-2,30,4,300,'#7953db');rect(c,150,30+i*100-2,300,4,'#7953db')}
  e.board.forEach((v,i)=>label(c,v,200+i%3*100,80+Math.floor(i/3)*100,60,v==='X'?'#65e4b7':'#ffb65c'));
 }else if(e.id==='click'){
  if(e.elapsed>=20)e.ended=true;else{circle(c,...e.target,26,'#ed4d8c');circle(c,...e.target,17,'#ffe7c0');circle(c,...e.target,8,'#ed4d8c')}
  label(c,Math.max(0,20-e.elapsed).toFixed(1)+' s',55,22,15);
 }else if(e.id==='reaction'){
  if(e.phase==='wait'&&now>=e.goAt){e.phase='go';e.startAt=now}
  let bg={ready:'#6040a7',wait:'#b33c62',go:'#15875f',result:'#6040a7'}[e.phase];rect(c,0,0,W,H,bg);
  label(c,{ready:'Clique pour commencer',wait:'Attends le vert…',go:'MAINTENANT !',result:e.result}[e.phase],300,180,26);
 }else if(e.id==='bricks'){
  if(!e.ended){
   e.paddle=clamp(e.paddle+((e.keys.right?1:0)-(e.keys.left?1:0))*360*dt,0,500);
   let b=e.ball;b[0]+=b[2]*dt;b[1]+=b[3]*dt;
   if(b[0]<7||b[0]>593){b[0]=clamp(b[0],7,593);b[2]*=-1}if(b[1]<7){b[1]=7;b[3]=Math.abs(b[3])}
   if(b[3]>0&&b[1]>=313&&b[1]<=335&&b[0]>=e.paddle-7&&b[0]<=e.paddle+107){b[1]=312;b[3]=-Math.abs(b[3]);b[2]=(b[0]-e.paddle-50)*4}
   for(let i=0;i<40;i++){let x=20+(i%10)*56,y=28+Math.floor(i/10)*23;if(e.bricks[i]&&b[0]>=x-6&&b[0]<=x+54&&b[1]>=y-6&&b[1]<=y+26){e.bricks[i]=false;b[3]*=-1;e.score+=10;break}}
   if(b[1]>370||e.bricks.every(v=>!v))e.ended=true;
  }
  e.bricks.forEach((v,i)=>{if(v)rect(c,20+i%10*56,28+Math.floor(i/10)*23,52,19,['#ffb14f','#ff806d','#e85290','#9262e9'][Math.floor(i/10)])});
  rect(c,e.paddle,320,100,12,'#72e9bc');circle(c,e.ball[0],e.ball[1],7,'#fff0c1');
 }else if(e.id==='pong'){
  if(!e.ended){
   e.paddle=clamp(e.paddle+((e.keys.down?1:0)-(e.keys.up?1:0))*310*dt,0,264);
   let b=e.ball;e.ai=clamp(e.ai+clamp(b[1]-48-e.ai,-155*dt,155*dt),0,264);b[0]+=b[2]*dt;b[1]+=b[3]*dt;
   if(b[1]<7||b[1]>353){b[1]=clamp(b[1],7,353);b[3]*=-1}
   if(b[2]<0&&b[0]<28&&b[0]>12&&b[1]>=e.paddle-7&&b[1]<=e.paddle+103){b[0]=28;b[2]=Math.abs(b[2])*1.04;e.score+=5}
   if(b[2]>0&&b[0]>572&&b[0]<588&&b[1]>=e.ai-7&&b[1]<=e.ai+103){b[0]=572;b[2]=-Math.abs(b[2])}
   if(b[0]>610||b[0]<-10){if(b[0]<0)e.lost++;else e.score+=25;e.ball=[300,180,b[0]<0?210:-210,100];if(e.lost>=3)e.ended=true}
  }
  for(let y=0;y<360;y+=20)rect(c,298,y,4,10,'#66508c');
  rect(c,14,e.paddle,12,96,'#70e8bb');rect(c,574,e.ai,12,96,'#ffb450');circle(c,e.ball[0],e.ball[1],7,'white');label(c,'Vies : '+(3-e.lost),65,20,15);
 }
 if(e.ended){rect(c,125,137,350,85,'#30214f');label(c,e.id==='ttt'?(e.winner==='X'?'Tu as gagné !':e.winner==='Nul'?'Match nul':'L’ordinateur gagne'):'Partie terminée',300,170,24);label(c,'Recommence pour rejouer',300,199,15,'#d7c6ff')}
 $('score').textContent='Score '+e.score;raf=requestAnimationFrame(loop);
}

function isTouchGame(){return window.matchMedia?.('(pointer: coarse)').matches||false}
let gameFullscreen=false,stickPointer=null,stickKeys=new Set();
function enterGameScreen(){
 let dlg=$('gameDialog');dlg.classList.toggle('touch-game',isTouchGame());
 if(!isTouchGame()&&document.documentElement.requestFullscreen&&!document.fullscreenElement){
  document.documentElement.requestFullscreen().then(()=>{if(!current&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}).catch(()=>{});
 }
}
function resetStick(){
 for(let k of stickKeys)input(k,false);stickKeys.clear();stickPointer=null;
 let knob=$('stickKnob');if(knob)knob.style.transform='translate(0,0)';
}
function leaveGameScreen(){
 resetStick();
 if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});
}
document.addEventListener('fullscreenchange',()=>{
 let full=!!document.fullscreenElement;
 if(gameFullscreen&&!full&&current)closeGame();
 gameFullscreen=full;
});
const stick=$('touchStick');
if(stick){
 function moveStick(ev){
  if(ev.pointerId!==stickPointer)return;
  let r=stick.getBoundingClientRect(),dx=ev.clientX-(r.left+r.width/2),dy=ev.clientY-(r.top+r.height/2),max=r.width*.32;
  let mag=Math.hypot(dx,dy),scale=mag>max?max/mag:1;
  $('stickKnob').style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
  let next=new Set();if(mag>r.width*.13){if(dx>Math.abs(dy)*.45)next.add('right');if(-dx>Math.abs(dy)*.45)next.add('left');if(dy>Math.abs(dx)*.45)next.add('down');if(-dy>Math.abs(dx)*.45)next.add('up')}
  for(let k of stickKeys)if(!next.has(k))input(k,false);
  for(let k of next)if(!stickKeys.has(k))input(k,true);stickKeys=next;
 }
 stick.addEventListener('pointerdown',ev=>{ev.preventDefault();stickPointer=ev.pointerId;stick.setPointerCapture(ev.pointerId);moveStick(ev)});
 stick.addEventListener('pointermove',moveStick);
 for(let event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,ev=>{if(ev.pointerId===stickPointer)resetStick()});
}
