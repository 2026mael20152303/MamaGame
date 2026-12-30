// Combats fantastiques et stratégie dans des arènes virtuelles.
const CombatArcade=(()=>{
 const colors=['#5ce0bc','#ffbd62','#b095ff','#ff709d'],clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function start(id){
  let [,mode,l]=id.split('_'),level=Number(l),seed=1021+level*541+mode.length*83;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},ri=n=>Math.floor(rand()*n);
  let e={id,mode,level,combat:true,keys:{},score:0,elapsed:0,ended:false,feedback:'',rand,ri,round:0,flash:0,items:[]};
  if(mode==='duel')Object.assign(e,{hp:100,enemy:100,energy:3,intent:1+ri(3)});
  if(mode==='tactics')Object.assign(e,{pos:20,rival:4,points:0,rivalPoints:0,beacons:[2+ri(3),11+ri(3),21+ri(3)]});
  if(mode==='defense')Object.assign(e,{hp:5,charges:[0,0,0,0],spawn:.4});
  if(mode==='dodge')Object.assign(e,{x:300,y:200,hp:3,spawn:0,target:null});
  if(mode==='runes')Object.assign(e,{seq:Array.from({length:3},()=>ri(4)),pos:0,errors:0});
  if(mode==='timing')Object.assign(e,{meter:0,zone:.2+rand()*.6,success:0,round:0,flash:0});
  return e;
 }
 function finish(e,msg){e.ended=true;e.feedback=msg}
 function key(e,k){
  if(e.ended)return;
  if(k==='space'&&e.mode==='timing')timing(e);
  if(e.mode==='tactics'){
   let dx=k==='left'?-1:k==='right'?1:0,dy=k==='up'?-1:k==='down'?1:0;
   if(dx||dy)move(e,e.pos%5+dx,Math.floor(e.pos/5)+dy);
  }
 }
 function move(e,x,y){
  let px=e.pos%5,py=Math.floor(e.pos/5);
  if(x<0||x>=5||y<0||y>=5||Math.abs(x-px)+Math.abs(y-py)!==1||y*5+x===e.rival)return;
  e.pos=y*5+x;e.round++;
  if(e.beacons.includes(e.pos)){e.points+=3;e.score+=30}
  let rx=e.rival%5,ry=Math.floor(e.rival/5),options=[[rx-1,ry],[rx+1,ry],[rx,ry-1],[rx,ry+1]]
   .filter(([a,b])=>a>=0&&a<5&&b>=0&&b<5&&b*5+a!==e.pos);
  options.sort((a,b)=>Math.min(...e.beacons.map(n=>Math.abs(n%5-a[0])+Math.abs(Math.floor(n/5)-a[1])))-Math.min(...e.beacons.map(n=>Math.abs(n%5-b[0])+Math.abs(Math.floor(n/5)-b[1]))));
  if(options.length)e.rival=options[0][1]*5+options[0][0];if(e.beacons.includes(e.rival))e.rivalPoints+=3;
  if(e.round>=16){e.score+=Math.max(0,(e.points-e.rivalPoints)*15);finish(e,e.points>e.rivalPoints?'Victoire !':'Fin de la bataille')}
 }
 function duel(e,action){
  let damage=0,guard=0;
  if(action===0){damage=e.energy?18:8;if(e.energy)e.energy--}
  if(action===1){guard=1;e.energy=Math.min(3,e.energy+1)}
  if(action===2){e.hp=Math.min(100,e.hp+12);e.energy=Math.min(3,e.energy+1)}
  e.enemy=Math.max(0,e.enemy-damage);e.score+=damage;e.round++;
  if(!e.enemy){finish(e,'Rival vaincu !');return}
  let incoming=e.intent*5+4;e.hp=Math.max(0,e.hp-(guard?Math.ceil(incoming*.2):incoming));
  e.feedback=guard?'Bouclier actif':action===2?'Énergie restaurée':'Échange terminé';e.intent=1+e.ri(3);
  if(!e.hp)finish(e,'Duel terminé');
 }
 function timing(e){
  if(e.flash>0)return;
  let ok=Math.abs(e.meter-e.zone)<.09-e.level*.008;
  if(ok){e.success++;e.score+=100}else e.score=Math.max(0,e.score-15);
  e.round++;e.feedback=ok?'Parfait !':'Trop loin';e.flash=.55;e.zone=.16+e.rand()*.68;
  if(e.round>=5)finish(e,e.success>=3?'Duel gagné !':'Duel terminé');
 }
 function pointer(e,x,y,kind){
  if(e.ended||kind!=='down')return;
  if(e.mode==='duel'&&y>=270&&y<=345){let a=Math.floor((x-20)/190);if(a>=0&&a<3)duel(e,a)}
  if(e.mode==='tactics'){let a=Math.floor((x-150)/60),b=Math.floor((y-53)/60);move(e,a,b)}
  if(e.mode==='defense'){let lane=Math.floor((x-60)/120);if(lane>=0&&lane<4&&y>=55&&y<=350)e.charges[lane]=Math.min(3,e.charges[lane]+1)}
  if(e.mode==='dodge')e.target={x:clamp(x,20,580),y:clamp(y,60,340)};
  if(e.mode==='runes'&&y>=140&&y<320){
   let n=(x>=300?1:0)+(y>=230?2:0);
   if(n===e.seq[e.pos]){e.score+=20;e.pos++;if(e.pos===3){e.round++;if(e.round===5){finish(e,'Sort dissipé !');return}e.seq=Array.from({length:3},()=>e.ri(4));e.pos=0}}
   else if(++e.errors>=3)finish(e,'Trois erreurs');else{e.pos=0;e.feedback='Recommence la suite'}
  }
  if(e.mode==='timing')timing(e);
 }
 function update(e,dt){
  if(e.ended)return;e.elapsed+=dt;e.flash=Math.max(0,e.flash-dt);
  if(e.mode==='timing')e.meter=(Math.sin(e.elapsed*(3+e.level*.45)-Math.PI/2)+1)/2;
  if(e.mode==='defense'){
   e.spawn-=dt;if(e.spawn<=0){e.items.push({lane:e.ri(4),y:55});e.spawn=.85-e.level*.06}
   e.items=e.items.filter(o=>{o.y+=(95+e.level*8)*dt;if(o.y>=292){
    if(e.charges[o.lane]){e.charges[o.lane]--;e.score+=20}else e.hp--;return false}return true});
   if(e.hp<=0||e.elapsed>=30)finish(e,e.hp>0?'Portail protégé !':'Portail épuisé');
  }
  if(e.mode==='dodge'){
   let k=e.keys,dx=Number(!!k.right)-Number(!!k.left),dy=Number(!!k.down)-Number(!!k.up);
   if(dx||dy)e.target=null;else if(e.target){dx=e.target.x-e.x;dy=e.target.y-e.y;if(Math.hypot(dx,dy)<5){e.target=null;dx=dy=0}}
   let len=Math.hypot(dx,dy)||1;e.x=clamp(e.x+dx/len*190*dt,18,582);e.y=clamp(e.y+dy/len*190*dt,60,342);
   e.spawn-=dt;if(e.spawn<=0){let a=e.rand()*Math.PI*2;e.items.push({x:300+Math.cos(a)*330,y:200+Math.sin(a)*180});e.spawn=.65-e.level*.04}
   e.items=e.items.filter(o=>{let dx=e.x-o.x,dy=e.y-o.y,n=Math.hypot(dx,dy)||1;o.x+=dx/n*(85+e.level*8)*dt;o.y+=dy/n*(85+e.level*8)*dt;
    if(n<23){e.hp--;return false}return n>8});
   e.score=Math.floor(e.elapsed*10);if(e.hp<=0||e.elapsed>=35)finish(e,e.hp>0?'Survie réussie !':'Arène terminée');
  }
 }
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function circle(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function text(c,s,x,y,n=16,col='#fff'){c.fillStyle=col;c.font='700 '+n+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(s),x,y)}
 function draw(e,c){
  let g=c.createLinearGradient(0,0,600,360);g.addColorStop(0,'#21183e');g.addColorStop(1,'#563176');rect(c,0,0,600,360,g);
  for(let x=0;x<600;x+=25)for(let y=0;y<360;y+=25)rect(c,x,y,2,2,'#765c96');
  text(c,'Arène '+(e.level+1)+' · '+e.score+' pts',300,20,15,'#ffdc8c');
  if(e.mode==='duel'){
   circle(c,150,155,42,'#5ce0bc');circle(c,450,155,42,'#ff709d');text(c,'Toi',150,155,20);text(c,'Rival',450,155,20);
   [[55,e.hp,'#5ce0bc'],[355,e.enemy,'#ff709d']].forEach(([x,h,col])=>{rect(c,x,78,190,12,'#402953');rect(c,x,78,190*h/100,12,col);text(c,h+' PV',x+95,65,13)});
   text(c,'Énergie '+e.energy,150,218);text(c,'Danger : '+(e.intent*5+4),450,218);
   ['✨ Pouvoir','◈ Bouclier','+ Soin'].forEach((s,i)=>{rect(c,20+i*190,270,180,65,colors[i]);text(c,s,110+i*190,302,18,'#28203e')});
   text(c,e.feedback||'Choisis ton action',300,248,14);
  }
  if(e.mode==='tactics'){
   for(let i=0;i<25;i++){let x=150+i%5*60,y=53+Math.floor(i/5)*60;rect(c,x+2,y+2,56,56,e.beacons.includes(i)?'#bc8543':'#534476');
    if(e.beacons.includes(i))text(c,'◆',x+30,y+30,22,'#ffe19b');if(i===e.pos)circle(c,x+30,y+30,18,'#5ce0bc');if(i===e.rival)circle(c,x+30,y+30,18,'#ff709d')}
   text(c,'Toi '+e.points+' · Rival '+e.rivalPoints+' · Tour '+e.round+'/16',300,349,13);
  }
  if(e.mode==='defense'){
   for(let i=0;i<4;i++){let x=60+i*120;rect(c,x+3,50,114,260,'#493763');rect(c,x+7,292,106,12,e.charges[i]?'#5ce0bc':'#725a94');text(c,'+'+e.charges[i],x+60,327,18)}
   e.items.forEach(o=>circle(c,120+o.lane*120,o.y,13,'#ff709d'));text(c,'Portail : '+e.hp+' · '+Math.ceil(30-e.elapsed)+' s',300,40,13);
  }
  if(e.mode==='dodge'){
   e.items.forEach(o=>circle(c,o.x,o.y,14,'#ff709d'));circle(c,e.x,e.y,13,'#5ce0bc');text(c,'Vies '+e.hp+' · '+Math.ceil(35-e.elapsed)+' s',300,43,14);
  }
  if(e.mode==='runes'){
   text(c,'Suite à reproduire · Manche '+(e.round+1),300,44,15);
   e.seq.forEach((v,i)=>{circle(c,240+i*60,85,19,colors[v]);text(c,v+1,240+i*60,85,15,'#28203e');if(i<e.pos)text(c,'✓',240+i*60,115,13)});
   colors.forEach((col,i)=>{let x=30+i%2*280,y=140+Math.floor(i/2)*90;rect(c,x,y,260,80,col);text(c,'Rune '+(i+1),x+130,y+40,20,'#28203e')});
  }
  if(e.mode==='timing'){
   text(c,'Manche '+Math.min(5,e.round+1)+'/5',300,90,22);rect(c,50,165,500,35,'#43305d');
   rect(c,50+(e.zone-(.09-e.level*.008))*500,165,(.09-e.level*.008)*1000,35,'#57c99b');
   rect(c,48+e.meter*500,154,5,57,'#ffce72');text(c,e.feedback||'Clique dans la zone verte',300,250,18);text(c,'Espace ou clic',300,295,15);
  }
  if(e.ended){rect(c,85,135,430,90,'#24183e');text(c,e.feedback,300,163,22,'#ffdc8c');text(c,e.score+' points',300,198,16)}
 }
 return {start,key,pointer,update,draw};
})();
