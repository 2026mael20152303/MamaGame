// Missions fictives de stratégie et de secours.
const MissionArcade=(()=>{
 const W=600,H=360,colors=['#52c9bf','#ffb45c','#8c8cf5','#f4779e','#72d589'];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function start(id){
  let [,mode,level]=id.split('_'),n=Number(level),seed=3917+n*197+mode.split('').reduce((a,c)=>a+c.charCodeAt(0),0)*79;
  if(['duel','tactics','defense','dodge','runes','timing'].includes(mode))return CombatArcade.start(id);
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const ri=k=>Math.floor(rand()*k);
  let e={id,mode,level:n,score:0,elapsed:0,ended:false,keys:{},items:[],rand,ri,flash:0,feedback:'',spawn:0};
  if(mode==='flood'){e.board=Array.from({length:40},()=>ri(5));e.turns=0;e.owned=new Set([0]);expand(e,e.board[0])}
  if(mode==='pipes'){
   e.board=Array.from({length:24},()=>[3,5,7,9,10,12,15][ri(7)]);
   let x=0,y=0;e.board[0]=0;
   while(x<5||y<3){let right=x<5&&(y===3||rand()<.6),a=y*6+x,b=right?a+1:a+6;
    e.board[a]|=right?2:4;e.board[b]|=right?8:1;if(right)x++;else y++}
   e.board=e.board.map(v=>rotate(v,ri(4)));e.turns=0;
  }
  if(mode==='convoy'){e.lane=1;e.items=[];e.spawn=.4}
  if(mode==='rescue'){e.x=300;e.y=305;e.carry=0;e.delivered=0;e.items=Array.from({length:5},(_,i)=>({x:55+ri(490),y:65+ri(170),id:i}))}
  if(mode==='shield'){e.angle=-Math.PI/2;e.lives=3;e.items=[];e.spawn=.3}
  if(mode==='memory'){e.seq=Array.from({length:4+n%3},()=>ri(4));e.stage='show';e.pos=0}
  if(mode==='budget'){e.goal=[2+ri(5),2+ri(5),2+ri(5)];e.amount=[0,0,0];e.turns=0}
  if(mode==='route'){
   e.board=Array.from({length:40},()=>rand()<.27?1:0);let x=0,y=0;e.board[0]=0;
   while(x<7||y<4){if(x<7&&(y===4||rand()<.55))x++;else y++;e.board[y*8+x]=0}e.pos=0;e.turns=0;
  }
  if(mode==='target'){e.duration=30;e.misses=0;e.spawn=0;e.goal=ri(4);newTarget(e)}
  return e;
 }
 function newTarget(e){
  e.items=Array.from({length:3},(_,i)=>({x:85+e.ri(430),y:90+e.ri(220),r:22+e.ri(13),
   color:e.ri(4),phase:e.rand()*Math.PI*2,life:.65+e.rand()*.7}));
  if(e.level===4)e.items[0].color=e.goal;
 }
 function rotate(v,n=1){while(n-->0)v=((v<<1)&15)|((v>>3)&1);return v}
 function near(i,w,h){return [i%w>0?i-1:-1,i%w<w-1?i+1:-1,i>=w?i-w:-1,i<w*(h-1)?i+w:-1].filter(n=>n>=0)}
 function expand(e,color){
  let todo=[...e.owned];while(todo.length){let i=todo.pop();for(let j of near(i,8,5))if(!e.owned.has(j)&&e.board[j]===color){e.owned.add(j);todo.push(j)}}
  for(let i of e.owned)e.board[i]=color;
 }
 function flood(e,c){if(c<0||c>4||c===e.board[0])return;e.turns++;expand(e,c);e.score=e.owned.size*10;
  if(e.owned.size===40||e.turns>=18){e.ended=true;e.feedback=e.owned.size===40?'Carte complète !':'Fin des coups';if(e.owned.size===40)e.score+=Math.max(0,18-e.turns)*20}}
 function pipesConnected(e){
  let seen=new Set([0]),todo=[0];while(todo.length){let i=todo.pop(),x=i%6,y=Math.floor(i/6),opts=[[y>0?i-6:-1,1,4],[x<5?i+1:-1,2,8],[y<3?i+6:-1,4,1],[x>0?i-1:-1,8,2]];
   for(let [j,a,b] of opts)if(j>=0&&!seen.has(j)&&(e.board[i]&a)&&(e.board[j]&b)){seen.add(j);todo.push(j)}}
  if(seen.has(23)){e.ended=true;e.feedback='Réseau relié !';e.score=Math.max(50,1000-e.turns*12)}
 }
 function key(e,k){
  if(e.combat)return CombatArcade.key(e,k);
  if(e.ended)return;
  let dx=k==='left'?-1:k==='right'?1:0,dy=k==='up'?-1:k==='down'?1:0;
  if(e.mode==='convoy'&&dx)e.lane=clamp(e.lane+dx,0,2);
  if(e.mode==='shield'&&dx)e.angle+=dx*.5;
  if(e.mode==='route'&&(dx||dy)){let x=e.pos%8+dx,y=Math.floor(e.pos/8)+dy;
   if(x>=0&&x<8&&y>=0&&y<5&&!e.board[y*8+x]){e.pos=y*8+x;e.turns++;if(e.pos===39){e.ended=true;e.feedback='Relais atteint !';e.score=Math.max(50,1000-e.turns*10)}}}
 }
 function pointer(e,x,y,kind){
  if(e.combat)return CombatArcade.pointer(e,x,y,kind);
  if(e.ended||kind!=='down')return;
  if(e.mode==='target'){
   let hit=e.items.findIndex(o=>Math.hypot(x-o.x,y-o.y)<=o.r);
   if(hit<0){e.misses++;e.score=Math.max(0,e.score-2)}
   else{
    let o=e.items[hit],valid=e.level===4?o.color===e.goal:e.level===5?o.color!==3:true;
    if(valid){e.score+=e.level===3?Math.max(1,Math.round((1-Math.hypot(x-o.x,y-o.y)/o.r)*20)):10;
     e.items[hit]={x:65+e.ri(470),y:90+e.ri(220),r:22+e.ri(13),color:e.ri(4),phase:e.rand()*6.28,life:.7+e.rand()*.7};
     if(e.level===4){e.goal=e.ri(4);e.items[hit].color=e.goal}
    }else{e.misses++;e.score=Math.max(0,e.score-5)}
   }
   if(e.level===5&&e.misses>=3){e.ended=true;e.feedback='Trois erreurs'}
   return;
  }
  if(e.mode==='flood'&&y>=302&&y<=355){flood(e,Math.floor((x-100)/80));return}
  if(e.mode==='pipes'){let col=Math.floor((x-108)/64),row=Math.floor((y-53)/72);
   if(col>=0&&col<6&&row>=0&&row<4){let i=row*6+col;e.board[i]=rotate(e.board[i]);e.turns++;pipesConnected(e)}}
  if(e.mode==='convoy'||e.mode==='shield'){key(e,x<W/2?'left':'right')}
  if(e.mode==='rescue'){e.target={x:clamp(x,20,580),y:clamp(y,55,335)}}
  if(e.mode==='memory'&&e.stage==='input'){
   let col=x>=300?1:0,row=y>=200?1:0,i=row*2+col;
   if(y<55)return;if(i!==e.seq[e.pos]){e.ended=true;e.feedback='Signal incorrect';return}
   e.pos++;e.score+=15;if(e.pos===e.seq.length){e.ended=true;e.feedback='Transmission réussie !';e.score+=100}}
  if(e.mode==='budget'){
   for(let i=0;i<3;i++){let yy=90+i*74;if(y>=yy&&y<yy+55){if(x>180&&x<250)e.amount[i]=Math.max(0,e.amount[i]-1);
    if(x>350&&x<420)e.amount[i]=Math.min(12,e.amount[i]+1);return}}
   if(y>305&&x>205&&x<395){e.turns++;if(e.amount.every((v,i)=>v===e.goal[i])){e.ended=true;e.feedback='Base approvisionnée !';e.score=Math.max(100,1000-e.turns*30)}else{e.feedback='Répartition à ajuster';e.flash=2}}}
 }
 function update(e,dt){
  if(e.combat)return CombatArcade.update(e,dt);
  if(e.ended)return;e.elapsed+=dt;e.flash=Math.max(0,e.flash-dt);
  if(e.mode==='target'){
   if(e.level===1||e.level===3)e.items.forEach(o=>{o.x=300+Math.sin(e.elapsed*(1+e.level*.25)+o.phase)*220;o.y=195+Math.cos(e.elapsed*.8+o.phase)*105});
   if(e.level===2)e.items.forEach(o=>{o.life-=dt;if(o.life<=0){o.x=65+e.ri(470);o.y=90+e.ri(220);o.life=.65+e.rand()*.7}});
   if(e.elapsed>=e.duration){e.ended=true;e.feedback='Temps écoulé'}
  }
  if(e.mode==='convoy'){
   e.spawn-=dt;if(e.spawn<=0){e.items.push({lane:e.ri(3),y:48,passed:false});e.spawn=.9-e.level*.025}
   e.items.forEach(o=>{o.y+=(125+e.level*8)*dt;if(o.y>280&&o.y<325&&o.lane===e.lane){e.ended=true;e.feedback='Convoi arrêté'}
    if(o.y>330&&!o.passed){o.passed=true;e.score+=10}});
   e.items=e.items.filter(o=>o.y<385);if(e.elapsed>=45){e.ended=true;e.feedback='Convoi arrivé !'}
  }
  if(e.mode==='rescue'){
   let k=e.keys,dx=Number(!!k.right)-Number(!!k.left),dy=Number(!!k.down)-Number(!!k.up);
   if(dx||dy)e.target=null;else if(e.target){dx=e.target.x-e.x;dy=e.target.y-e.y;if(Math.hypot(dx,dy)<5){e.target=null;dx=dy=0}}
   let norm=Math.hypot(dx,dy)||1;e.x=clamp(e.x+dx/norm*170*dt,20,580);e.y=clamp(e.y+dy/norm*170*dt,55,335);
   e.items=e.items.filter(o=>{if(Math.hypot(o.x-e.x,o.y-e.y)<22){e.carry++;return false}return true});
   if(e.carry&&Math.hypot(e.x-300,e.y-305)<35){e.delivered+=e.carry;e.score+=e.carry*100;e.carry=0;if(e.delivered===5){e.ended=true;e.feedback='Tout le monde est à l’abri !';e.score+=Math.max(0,300-Math.floor(e.elapsed*3))}}
  }
  if(e.mode==='shield'){
   let dx=Number(!!e.keys.right)-Number(!!e.keys.left);e.angle+=dx*3.2*dt;e.spawn-=dt;
   if(e.spawn<=0){e.items.push({a:e.rand()*Math.PI*2,r:175});e.spawn=.65-e.level*.02}
   e.items=e.items.filter(o=>{o.r-=(65+e.level*3)*dt;let diff=Math.atan2(Math.sin(o.a-e.angle),Math.cos(o.a-e.angle));
    if(o.r<58&&o.r>40&&Math.abs(diff)<.65){e.score+=15;return false}if(o.r<30){e.lives--;return false}return true});
   if(e.lives<=0||e.elapsed>=45){e.ended=true;e.feedback=e.lives>0?'Centre protégé !':'Bouclier épuisé'}
  }
  if(e.mode==='memory'&&e.stage==='show'){if(e.elapsed>e.seq.length*.8+.4)e.stage='input'}
 }
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function circle(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function text(c,s,x,y,n=17,col='#fff'){c.fillStyle=col;c.font='700 '+n+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(s),x,y)}
 function draw(e,c){
  if(e.combat)return CombatArcade.draw(e,c);
  rect(c,0,0,W,H,'#211b3c');for(let x=0;x<W;x+=24)for(let y=0;y<H;y+=24)rect(c,x,y,2,2,'#514471');
  text(c,'Mission '+(e.level+1)+' · '+e.score+' pts',300,20,16,'#ffe09b');
  if(e.mode==='flood'){
   e.board.forEach((v,i)=>{let x=60+i%8*60,y=49+Math.floor(i/8)*49;rect(c,x+2,y+2,56,45,colors[v]);if(e.owned.has(i))text(c,'✓',x+30,y+24,18,'#24324b')});
   colors.forEach((col,i)=>{rect(c,102+i*80,304,70,47,col);text(c,i+1,137+i*80,328,18,'#24324b')});
  }
  if(e.mode==='pipes'){
   e.board.forEach((v,i)=>{let x=108+i%6*64,y=53+Math.floor(i/6)*72,cx=x+32,cy=y+36;
    rect(c,x+2,y+2,60,68,'#453663');rect(c,cx-7,cy-7,14,14,'#8ddbd4');
    [[0,-36],[32,0],[0,36],[-32,0]].forEach(([dx,dy],d)=>{if(v&(1<<d)){c.strokeStyle='#8ddbd4';c.lineWidth=12;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+dx,cy+dy);c.stroke()}});
    if(i===0||i===23)text(c,i===0?'D':'A',cx,cy,14,'#28203e')});
  }
  if(e.mode==='convoy'){
   rect(c,75,43,450,317,'#51466d');for(let x=225;x<=375;x+=150)for(let y=48;y<360;y+=38)rect(c,x,y,3,19,'#d7c6f5');
   e.items.forEach(o=>{rect(c,100+o.lane*150,o.y,100,30,'#f4779e');text(c,'×',150+o.lane*150,o.y+15,20)});
   rect(c,100+e.lane*150,298,100,35,'#52c9bf');text(c,'C',150+e.lane*150,315);
  }
  if(e.mode==='rescue'){
   circle(c,300,305,32,'#397b65');text(c,'Refuge',300,343,13);
   e.items.forEach(o=>{circle(c,o.x,o.y,12,'#ffc45c');text(c,'+',o.x,o.y,15,'#312443')});
   circle(c,e.x,e.y,13,'#68deff');text(c,'Transport : '+e.carry+' · À l’abri : '+e.delivered+'/5',300,43,13);
  }
  if(e.mode==='shield'){
   circle(c,300,200,25,'#ffc45c');c.strokeStyle='#52c9bf';c.lineWidth=9;c.beginPath();c.arc(300,200,50,e.angle-.65,e.angle+.65);c.stroke();
   e.items.forEach(o=>circle(c,300+Math.cos(o.a)*o.r,200+Math.sin(o.a)*o.r,9,'#f4779e'));text(c,'Intégrité : '+e.lives,300,44,14);
  }
  if(e.mode==='memory'){
   let step=Math.floor(e.elapsed/.8),lit=e.stage==='show'&&e.elapsed%.8<.52?e.seq[step]:-1;
   colors.slice(0,4).forEach((col,i)=>{let x=25+i%2*280,y=55+Math.floor(i/2)*148;rect(c,x,y,265,135,lit===i?'#fff':col);text(c,i+1,x+132,y+67,30,lit===i?'#302348':'#fff')});
   text(c,e.stage==='show'?'Observe la suite':'À toi · '+(e.pos+1)+'/'+e.seq.length,300,40,13);
  }
  if(e.mode==='budget'){
   ['Énergie','Eau','Matériaux'].forEach((s,i)=>{let y=90+i*74;text(c,s,95,y+25,17);rect(c,185,y,60,50,'#68518f');text(c,'−',215,y+25,24);
    text(c,e.amount[i],300,y+25,24,'#ffe09b');rect(c,355,y,60,50,'#68518f');text(c,'+',385,y+25,24);text(c,'Besoin '+e.goal[i],505,y+25,16)});
   rect(c,205,307,190,43,'#398b77');text(c,'Valider',300,329);
  }
  if(e.mode==='route'){
   e.board.forEach((v,i)=>{let x=60+i%8*60,y=49+Math.floor(i/8)*60;rect(c,x+2,y+2,56,56,v?'#372748':'#596c93');
    if(i===39)text(c,'★',x+30,y+30,22,'#ffcb64');if(i===e.pos)circle(c,x+30,y+30,13,'#52c9bf')});
  }
  if(e.mode==='target'){
   let palette=['#52c9bf','#ffb45c','#8c8cf5','#f4779e'];
   for(let x=0;x<600;x+=30)rect(c,x,55,1,300,'#514471');
   e.items.forEach(o=>{
    circle(c,o.x,o.y,o.r+3,'#211b3c');circle(c,o.x,o.y,o.r,palette[o.color]);
    circle(c,o.x,o.y,o.r*.65,'#eee4ff');circle(c,o.x,o.y,o.r*.38,palette[o.color]);circle(c,o.x,o.y,o.r*.12,'#fff');
    if(e.level===4&&o.color!==e.goal||e.level===5&&o.color===3)text(c,'×',o.x,o.y,24,'#40204d');
   });
   text(c,Math.max(0,Math.ceil(e.duration-e.elapsed))+' s · '+e.misses+' erreurs',300,44,14,'#ffe09b');
   if(e.level===4){circle(c,100,22,10,palette[e.goal]);text(c,'Couleur à toucher',190,22,13)}
  }
  if(e.ended){rect(c,95,137,410,80,'#211b3c');text(c,e.feedback||'Mission terminée',300,162,20,'#ffe09b');text(c,e.score+' points',300,194,16)}
 }
 return {start,key,pointer,update,draw};
})();
