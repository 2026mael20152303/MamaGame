// Jeux originaux de MamaGame. Coordonnées communes 600 × 360.
const ExtraArcade=(()=>{
 const W=600,H=360,T=38, rand=n=>Math.floor(Math.random()*n),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const colors=['#ff668c','#56c9ff','#ffc45c','#70e2ae','#a988ff'];
 const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const circle=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 const txt=(c,s,x,y,n=18,col='#fff',align='center')=>{c.fillStyle=col;c.font='700 '+n+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y)};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const palette=['#49366f','#65509b','#8b55c8','#cf5d9c','#f08357','#e9b64d','#63b8a2','#56a5d6'];
 function start(id){
  const e={id,score:0,ended:false,elapsed:0,keys:{},feedback:'',flash:0,x:300,y:195,items:[],spawn:0};
  switch(id){
   case 'x_cibles':e.items=Array.from({length:5},target);break;
   case 'x_rugby':Object.assign(e,{x:300,y:319,stamina:1,def:[{x:210,y:190},{x:390,y:150},{x:300,y:92}]});break;
   case 'x_basket':Object.assign(e,{aim:0,power:0,stage:0});break;
   case 'x_course':Object.assign(e,{lane:1,items:[],spawn:0,track:0});break;
   case 'x_2048':e.board=Array(16).fill(0);addTile(e);addTile(e);break;
   case 'x_simon':Object.assign(e,{seq:[rand(4)],pos:0,show:0,stage:'show',lit:-1});break;
   case 'x_taquin':e.board=[1,2,3,4,5,6,7,8,0];for(let i=0;i<80;i++){let z=e.board.indexOf(0),opts=neighbors(z,3,3);let n=opts[rand(opts.length)];[e.board[z],e.board[n]]=[e.board[n],e.board[z]]}e.moves=0;break;
   case 'x_dix':{let a=Array.from({length:8},()=>1+rand(9));e.board=shuffle(a.flatMap(n=>[n,10-n]));e.open=-1;e.moves=0;break}
   case 'x_laby':e.maze=maze(12,6);e.col=0;e.row=0;e.moves=0;break;
   case 'x_vol':Object.assign(e,{x:135,y:180,vy:0,items:[],spawn:0});break;
   case 'x_etoiles':Object.assign(e,{x:300,y:308,lives:3,items:[],spawn:0});break;
   case 'x_bulles':e.board=Array.from({length:40},()=>rand(4));break;
   case 'x_orbite':Object.assign(e,{angle:0,lives:3,items:[],spawn:0});break;
   case 'x_gravite':Object.assign(e,{x:100,y:300,gravity:1,items:[],spawn:0});break;
   case 'x_chrono':e.stage='ready';break;
   case 'x_nuages':Object.assign(e,{x:300,y:310,items:[],spawn:0});break;
   case 'x_tri':e.goal=rand(4);e.options=shuffle([0,1,2,3]);e.lives=3;break;
   case 'x_golf':Object.assign(e,{ball:{x:90,y:270,vx:0,vy:0},hole:{x:490,y:100},strokes:0,drag:null});break;
   case 'x_pile':Object.assign(e,{stack:[{x:180,w:240}],moving:{x:0,w:240},dir:1});break;
  }
  if(['x_vol','x_gravite','x_course','x_nuages','x_etoiles','x_orbite','x_cibles','x_rugby','x_basket','x_tri','x_pile'].includes(id))e.wait=true;
  return e;
 }
 function target(){return {x:35+rand(530),y:65+rand(265),r:15+rand(12),life:1.6+Math.random(),color:rand(4)}}
 function shuffle(a){for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 function neighbors(n,cols,rows){let x=n%cols,y=Math.floor(n/cols);return [x>0?n-1:-1,x<cols-1?n+1:-1,y>0?n-cols:-1,y<rows-1?n+cols:-1].filter(i=>i>=0)}
 function maze(cols,rows){
  let cells=Array.from({length:cols*rows},()=>[1,1,1,1]),seen=new Set([0]),stack=[0];
  while(stack.length){let n=stack[stack.length-1],opts=neighbors(n,cols,rows).filter(v=>!seen.has(v));if(!opts.length){stack.pop();continue}
   let v=opts[rand(opts.length)],d=v===n-cols?0:v===n+1?1:v===n+cols?2:3;cells[n][d]=0;cells[v][(d+2)%4]=0;seen.add(v);stack.push(v)
  }return cells;
 }
 function addTile(e){let free=e.board.map((v,i)=>v?-1:i).filter(i=>i>=0);if(free.length)e.board[free[rand(free.length)]]=Math.random()<.9?2:4}
 function slide(e,k){
  let before=e.board.join(','),next=e.board.slice(),gain=0;
  for(let n=0;n<4;n++){
   let ix=Array.from({length:4},(_,j)=>k==='left'?n*4+j:k==='right'?n*4+3-j:k==='up'?j*4+n:(3-j)*4+n);
   let a=ix.map(i=>e.board[i]).filter(Boolean),b=[];
   for(let j=0;j<a.length;j++){if(a[j]===a[j+1]){b.push(a[j]*2);gain+=a[j]*2;j++}else b.push(a[j])}
   while(b.length<4)b.push(0);ix.forEach((v,j)=>next[v]=b[j]);
  }
  if(before!==next.join(',')){e.board=next;e.score+=gain;addTile(e)}
  if(e.board.includes(2048)){e.ended=true;e.feedback='2048 !';return}
  if(!e.board.includes(0)&&!e.board.some((v,i)=>neighbors(i,4,4).some(n=>e.board[n]===v)))e.ended=true;
 }
 function key(e,k){
  if(e.ended)return;
  if(e.wait){if(k!=='space')return;e.wait=false}
  if(e.id==='x_2048'&&['left','right','up','down'].includes(k))slide(e,k);
  if(e.id==='x_laby'){
   let d={up:0,right:1,down:2,left:3}[k];if(d===undefined)return;
   let n=e.row*12+e.col;if(!e.maze[n][d]){e.col+=[0,1,0,-1][d];e.row+=[-1,0,1,0][d];e.moves++;
    if(e.col===11&&e.row===5){e.ended=true;e.score=Math.max(1,1000-e.moves*3)}}
  }
  if(e.id==='x_course'){if(k==='left')e.lane=clamp(e.lane-1,0,2);if(k==='right')e.lane=clamp(e.lane+1,0,2)}
  if(k==='space'){
   if(e.id==='x_vol')e.vy=-230;
   if(e.id==='x_gravite')e.gravity*=-1;
   if(e.id==='x_basket')basketShot(e);
   if(e.id==='x_chrono')chrono(e);
   if(e.id==='x_pile')stackDrop(e);
  }
 }
 function basketShot(e){
  if(e.stage===0){e.stage=1;return}
  if(e.stage===1){let ok=Math.abs(e.aim-.5)<.2&&Math.abs(e.power-.68)<.23;e.score+=ok?3:0;e.feedback=ok?'Panier ! +3':'Raté';e.flash=1;e.stage=2}
 }
 function chrono(e){
  if(e.stage==='ready'){e.stage='run';e.elapsed=0;return}
  if(e.stage==='run'){e.stage='done';e.score=Math.max(0,1000-Math.round(Math.abs(e.elapsed-5)*200));e.ended=true}
 }
 function stackDrop(e){
  let top=e.stack[e.stack.length-1],m=e.moving,left=Math.max(top.x,m.x),right=Math.min(top.x+top.w,m.x+m.w);
  if(right-left<8){e.ended=true;return}
  e.stack.push({x:left,w:right-left});e.score=(e.stack.length-1)*10;e.moving={x:0,w:right-left};e.dir=1;
 }
 function pointer(e,x,y,kind){
  if(e.ended)return;
  if(e.wait&&kind==='down'){e.wait=false;if(e.id==='x_vol')e.vy=-230;return}
  if((e.id==='x_nuages'||e.id==='x_etoiles')&&(kind==='down'||kind==='move')){
   e.x=clamp(x,25,575);if(e.id==='x_etoiles')e.y=clamp(y,60,340);return;
  }
  if(e.id==='x_2048'){
   if(kind==='down')e.swipe={x,y};
   if(kind==='up'&&e.swipe){let dx=x-e.swipe.x,dy=y-e.swipe.y;if(Math.max(Math.abs(dx),Math.abs(dy))>25)slide(e,Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');e.swipe=null}return;
  }
  if(e.id==='x_cibles'&&kind==='down'){let i=e.items.findIndex(t=>Math.hypot(x-t.x,y-t.y)<t.r+4);if(i>=0){e.score+=10;e.items[i]=target()}}
  else if(e.id==='x_basket'&&kind==='down')basketShot(e);
  else if(e.id==='x_course'&&kind==='down')key(e,x<W/2?'left':'right');
  else if(e.id==='x_simon'&&kind==='down'&&e.stage==='input'){
   if(y<55)return;let n=(y>=195?2:0)+(x>=300?1:0);
   if(n!==e.seq[e.pos]){e.ended=true;e.feedback='Suite incorrecte';return}
   e.pos++;if(e.pos===e.seq.length){e.score+=10;e.seq.push(rand(4));e.pos=0;e.show=0;e.stage='show'}
  }else if(e.id==='x_taquin'&&kind==='down'){
   let col=Math.floor((x-150)/100),row=Math.floor((y-45)/100),n=row*3+col,z=e.board.indexOf(0);
   if(col>=0&&col<3&&row>=0&&row<3&&neighbors(z,3,3).includes(n)){
    [e.board[z],e.board[n]]=[e.board[n],e.board[z]];e.moves++;
    if(e.board.every((v,i)=>v===(i+1)%9)){e.ended=true;e.score=Math.max(1,1000-e.moves*5)}
   }
  }else if(e.id==='x_dix'&&kind==='down'){
   let col=Math.floor((x-108)/96),row=Math.floor((y-44)/76),n=row*4+col;
   if(col<0||col>=4||row<0||row>=4||e.board[n]===null)return;
   if(e.open<0){e.open=n;return}if(e.open===n){e.open=-1;return}
   if(e.board[e.open]+e.board[n]===10){e.board[e.open]=null;e.board[n]=null;e.score+=20;if(e.board.every(v=>v===null))e.ended=true}
   e.open=-1;e.moves++;
  }else if(e.id==='x_bulles'&&kind==='down'){
   let col=Math.floor((x-60)/60),row=Math.floor((y-45)/60),n=row*8+col;
   if(col<0||col>=8||row<0||row>=5)return;
   let color=e.board[n],group=new Set([n]),todo=[n];
   while(todo.length){let a=todo.pop();for(let b of neighbors(a,8,5))if(e.board[b]===color&&!group.has(b)){group.add(b);todo.push(b)}}
   if(group.size>=2){e.score+=group.size*5;for(let i of group)e.board[i]=rand(4)}
   else{e.feedback='Choisis un groupe';e.flash=.8}
  }else if(e.id==='x_tri'&&kind==='down'){
   if(y<135||y>300)return;let n=Math.floor((x-40)/130);
   if(n<0||n>3)return;if(e.options[n]===e.goal){e.score+=10;e.goal=rand(4);shuffle(e.options)}else if(--e.lives<=0)e.ended=true;
  }else if(e.id==='x_chrono'&&kind==='down')chrono(e);
  else if(e.id==='x_pile'&&kind==='down')stackDrop(e);
  else if(e.id==='x_vol'&&kind==='down')e.vy=-230;
  else if(e.id==='x_gravite'&&kind==='down')e.gravity*=-1;
  else if(e.id==='x_orbite'&&kind==='down')e.angle+=x<W/2?-.5:.5;
  else if(e.id==='x_golf'){
   let b=e.ball;
   if(kind==='down'&&Math.hypot(b.vx,b.vy)<8&&Math.hypot(x-b.x,y-b.y)<35)e.drag={x,y};
   if(kind==='move'&&e.drag)e.drag={x,y};
   if(kind==='up'&&e.drag){let dx=b.x-x,dy=b.y-y,n=Math.hypot(dx,dy);if(n>5){let v=Math.min(380,n*3);b.vx=dx/n*v;b.vy=dy/n*v;e.strokes++}e.drag=null}
  }
 }
 function update(e,dt){
  if(e.ended||e.wait)return;e.elapsed+=dt;e.flash=Math.max(0,e.flash-dt);
  let k=e.keys||{},dx=Number(!!k.right)-Number(!!k.left),dy=Number(!!k.down)-Number(!!k.up);
  if(e.id==='x_cibles'){e.items.forEach((t,i)=>{t.life-=dt;if(t.life<=0)e.items[i]=target()});if(e.elapsed>=30)e.ended=true}
  if(e.id==='x_rugby'){
   let sprint=k.space&&e.stamina>.04,v=sprint?185:120,n=Math.hypot(dx,dy)||1;
   e.stamina=clamp(e.stamina+(sprint?-.5:.25)*dt,0,1);e.x=clamp(e.x+dx/n*v*dt,22,578);e.y=clamp(e.y+dy/n*v*dt,55,339);
   e.def.forEach((d,i)=>{let x=e.x-d.x,y=e.y-d.y,n=Math.hypot(x,y)||1;d.x+=x/n*(45+i*7)*dt;d.y+=y/n*(45+i*7)*dt;
    if(n<19){e.x=300;e.y=319;d.y=100+i*35;e.feedback='Plaqué !';e.flash=1}});
   if(e.y<=57){e.score+=5;e.x=300;e.y=319;e.def=[{x:210,y:190},{x:390,y:150},{x:300,y:92}];e.feedback='Essai ! +5';e.flash=1}
   if(e.elapsed>=60)e.ended=true;
  }
  if(e.id==='x_basket'){if(e.stage===0)e.aim=(Math.sin(e.elapsed*3)+1)/2;if(e.stage===1)e.power=(Math.sin(e.elapsed*3.6)+1)/2;if(e.stage===2&&e.flash<=0)e.stage=0;if(e.elapsed>=45)e.ended=true}
  if(e.id==='x_course'||e.id==='x_nuages'){
   let speed=130+Math.min(110,e.elapsed*3);e.track=(e.track||0)+speed*dt;
   if(e.id==='x_nuages')e.x=clamp(e.x+dx*200*dt,25,575);
   e.spawn-=dt;if(e.spawn<=0){e.items.push({x:e.id==='x_course'?100+rand(3)*200:30+rand(540),y:T,passed:false});e.spawn=.8+Math.random()*.5}
   e.items.forEach(o=>{o.y+=speed*dt;let x=e.id==='x_course'?100+e.lane*200:e.x;
    if(!o.passed&&o.y>310){o.passed=true;e.score++}if(Math.abs(o.x-x)<(e.id==='x_course'?55:35)&&o.y>275&&o.y<333)e.ended=true});
   e.items=e.items.filter(o=>o.y<390);
  }
  if(e.id==='x_simon'&&e.stage==='show'){
   let n=Math.floor(e.show/.7),frac=e.show% .7;e.lit=n<e.seq.length&&frac<.45?e.seq[n]:-1;e.show+=dt;
   if(e.show>=e.seq.length*.7+.25){e.stage='input';e.lit=-1}
  }
  if(e.id==='x_vol'){
   e.vy+=530*dt;e.y+=e.vy*dt;e.spawn-=dt;if(e.spawn<=0){e.items.push({x:620,gap:100+rand(150),passed:false});e.spawn=1.65}
   e.items.forEach(o=>{o.x-=155*dt;if(!o.passed&&o.x+38<e.x){o.passed=true;e.score++}
    if(e.x+12>o.x&&e.x-12<o.x+38&&(e.y-12<o.gap-54||e.y+12>o.gap+54))e.ended=true});
   e.items=e.items.filter(o=>o.x>-45);if(e.y<50||e.y>348)e.ended=true;
  }
  if(e.id==='x_etoiles'){
   e.x=clamp(e.x+dx*220*dt,20,580);e.y=clamp(e.y+dy*180*dt,60,340);e.spawn-=dt;
   if(e.spawn<=0){e.items.push({x:20+rand(560),y:40,bad:Math.random()<.27});e.spawn=.45}
   e.items.forEach(o=>{o.y+=130*dt;if(dist(o,e)<24){o.gone=true;if(o.bad)e.lives--;else e.score+=5}});
   e.items=e.items.filter(o=>!o.gone&&o.y<380);if(e.lives<=0||e.elapsed>=60)e.ended=true;
  }
  if(e.id==='x_orbite'){
   e.angle+=dx*3.4*dt;e.spawn-=dt;if(e.spawn<=0){let a=Math.random()*Math.PI*2;e.items.push({a,r:175});e.spawn=.6}
   e.items.forEach(o=>{o.r-=65*dt;let diff=Math.atan2(Math.sin(o.a-e.angle),Math.cos(o.a-e.angle));
    if(o.r<58&&o.r>42&&Math.abs(diff)<.55){o.gone=true;e.score+=5}
    if(o.r<30&&!o.gone){o.gone=true;e.lives--}});
   e.items=e.items.filter(o=>!o.gone);if(e.lives<=0)e.ended=true;
  }
  if(e.id==='x_gravite'){
   e.y=e.gravity===1?305:68;e.spawn-=dt;if(e.spawn<=0){e.items.push({x:620,side:rand(2),passed:false});e.spawn=1.3}
   e.items.forEach(o=>{o.x-=210*dt;if(!o.passed&&o.x+28<e.x){o.passed=true;e.score++}
    if(o.x<e.x+13&&o.x+28>e.x-13&&((o.side===0&&e.gravity===1)||(o.side===1&&e.gravity===-1)))e.ended=true});
   e.items=e.items.filter(o=>o.x>-35);
  }
  if(e.id==='x_tri'&&Math.floor(e.elapsed/3)!==e.round){e.round=Math.floor(e.elapsed/3);e.goal=rand(4);shuffle(e.options);if(e.elapsed>=45)e.ended=true}
  if(e.id==='x_golf'){
   let b=e.ball;if(!e.drag){b.x+=b.vx*dt;b.y+=b.vy*dt;let f=Math.pow(.975,dt*60);b.vx*=f;b.vy*=f;
    if(b.x<20||b.x>580){b.x=clamp(b.x,20,580);b.vx*=-.75}if(b.y<55||b.y>340){b.y=clamp(b.y,55,340);b.vy*=-.75}
    if(dist(b,e.hole)<17&&Math.hypot(b.vx,b.vy)<100){e.ended=true;e.feedback='Trou réussi !';e.score=Math.max(1,1000-e.strokes*80)}}
  }
  if(e.id==='x_pile'){let m=e.moving;m.x+=e.dir*(140+e.stack.length*8)*dt;if(m.x<0||m.x+m.w>600){m.x=clamp(m.x,0,600-m.w);e.dir*=-1}}
 }
 function shape(c,n,x,y,r,col){
  c.fillStyle=col;c.beginPath();
  if(n===0){circle(c,x,y,r,col);return}
  if(n===1){rect(c,x-r,y-r,r*2,r*2,col);return}
  let sides=n===2?3:4;for(let i=0;i<sides;i++){let a=-Math.PI/2+i*Math.PI*2/sides,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py)}c.closePath();c.fill();
 }
 function draw(e,c){
  let g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#1c153a');g.addColorStop(1,'#45276c');rect(c,0,0,W,H,g);
  for(let x=0;x<W;x+=24)for(let y=0;y<H;y+=24)rect(c,x,y,1,1,'#806aa1');
  let id=e.id;
  if(id==='x_cibles')e.items.forEach(t=>{circle(c,t.x,t.y+3,t.r+2,'#19132f');circle(c,t.x,t.y,t.r,colors[t.color]);circle(c,t.x-4,t.y-5,4,'#fff')});
  if(id==='x_rugby'){
   rect(c,12,43,576,315,'#278958');for(let y=55;y<355;y+=42){rect(c,15,y,570,20,'#319961');rect(c,15,y,570,1,'#b4e5ba')}
   rect(c,14,44,572,15,'#145e3a');rect(c,15,45,2,310,'#dbf5d6');rect(c,583,45,2,310,'#dbf5d6');
   e.def.forEach(d=>circle(c,d.x,d.y,10,'#ff746d'));circle(c,e.x,e.y,11,'#57d6ff');circle(c,e.x+8,e.y+5,5,'#ffdb93');
  }
  if(id==='x_basket'){
   rect(c,60,58,480,165,'#a85e3b');rect(c,242,65,116,8,'#fff');rect(c,267,80,66,8,'#ff765a');circle(c,300,177,19,'#ff9b47');
   [['Visée',e.aim,270,120],['Puissance',e.power,313,240]].forEach(([s,v,y,a])=>{txt(c,s,75,y,15,'#fff','left');rect(c,170,y-8,380,16,'#30204c');rect(c,170+a*.76,y-8,id==='x_basket'&&y===270?152:174,16,'#4ec98c');rect(c,170+v*375,y-13,5,26,'#ffe077')});
  }
  if(id==='x_course'||id==='x_nuages'){
   if(id==='x_course'){rect(c,0,38,600,322,'#292744');for(let x=200;x<600;x+=200)for(let y=38+((e.track||0)%35);y<360;y+=35)rect(c,x-2,y,4,19,'#8885bb')}
   e.items.forEach(o=>{if(id==='x_course')rect(c,o.x-42,o.y,84,35,'#f66b94');else{circle(c,o.x,o.y,21,'#bac9ed');circle(c,o.x+15,o.y+5,17,'#bac9ed')}});
   circle(c,id==='x_course'?100+e.lane*200:e.x,305,15,'#4ce3ff');
  }
  if(id==='x_2048'||id==='x_taquin'||id==='x_dix'){
   let cols=id==='x_taquin'?3:4,sz=id==='x_taquin'?100:id==='x_dix'?96:77,sy=id==='x_dix'?76:sz,ox=(W-cols*sz)/2,oy=id==='x_taquin'?45:43;
   e.board.forEach((v,i)=>{let x=ox+i%cols*sz,y=oy+Math.floor(i/cols)*sy,col=v===0||v===null?'#34274e':palette[(id==='x_2048'?Math.floor(Math.log2(v))-1:v)%palette.length];
    rect(c,x+3,y+3,sz-6,sy-6,col);if(v!==0&&v!==null)txt(c,v,x+sz/2,y+sy/2,sy*.32);
    if(id==='x_dix'&&i===e.open)rect(c,x+3,y+3,sz-6,4,'#ffe177');
   });
  }
  if(id==='x_simon'){
   colors.slice(0,4).forEach((col,i)=>{let x=i%2*280+22,y=Math.floor(i/2)*148+48;rect(c,x,y,268,138,e.lit===i?'#fff':col);txt(c,i+1,x+134,y+69,32,e.lit===i?'#34244e':'#fff')});
   txt(c,e.stage==='show'?'Observe…':'À toi !',300,24,16);
  }
  if(id==='x_laby'){
   let sz=48,ox=12,oy=45;e.maze.forEach((walls,i)=>{let x=ox+i%12*sz,y=oy+Math.floor(i/12)*sz;
    rect(c,x,y,sz,sz,'#33254f');if(walls[0])rect(c,x,y,sz,3,'#b7a3ef');if(walls[1])rect(c,x+sz-3,y,3,sz,'#b7a3ef');if(walls[2])rect(c,x,y+sz-3,sz,3,'#b7a3ef');if(walls[3])rect(c,x,y,3,sz,'#b7a3ef')});
   circle(c,ox+11*sz+24,oy+5*sz+24,12,'#ffc45c');circle(c,ox+e.col*sz+24,oy+e.row*sz+24,12,'#5de5ff');
  }
  if(id==='x_vol'||id==='x_gravite'){
   if(id==='x_vol')e.items.forEach(o=>{rect(c,o.x,38,38,o.gap-54-38,'#56bb9c');rect(c,o.x,o.gap+54,38,360-o.gap-54,'#56bb9c')});
   else{rect(c,0,42,600,8,'#8a6fc4');rect(c,0,326,600,12,'#8a6fc4');e.items.forEach(o=>rect(c,o.x,o.side===0?288:50,28,38,'#ff668c'))}
   circle(c,e.x,e.y,12,'#ffcf65');
  }
  if(id==='x_etoiles'){e.items.forEach(o=>{if(o.bad)circle(c,o.x,o.y,15,'#b8c5e1');else txt(c,'★',o.x,o.y,25,'#ffd56d')});circle(c,e.x,e.y,13,'#5edbff')}
  if(id==='x_bulles')e.board.forEach((v,i)=>circle(c,90+i%8*60,72+Math.floor(i/8)*60,24,colors[v]));
  if(id==='x_orbite'){
   circle(c,300,200,25,'#7864b8');c.strokeStyle='#5de5ff';c.lineWidth=7;c.beginPath();c.arc(300,200,50,e.angle-.55,e.angle+.55);c.stroke();
   e.items.forEach(o=>circle(c,300+Math.cos(o.a)*o.r,200+Math.sin(o.a)*o.r,8,'#ffd166'));
  }
  if(id==='x_chrono'){txt(c,e.stage==='ready'?'Clique pour démarrer':e.stage==='done'?'Écart : '+Math.abs(e.elapsed-5).toFixed(2)+' s':e.elapsed<2?e.elapsed.toFixed(2)+' s':'Arrête à 5 secondes !',300,185,28,'#ffd166')}
  if(id==='x_tri'){
   txt(c,'Trouve la forme',300,66,17);shape(c,e.goal,300,105,24,'#ffd166');
   e.options.forEach((v,i)=>{rect(c,42+i*130,155,116,135,'#3b2b62');shape(c,v,100+i*130,220,32,colors[v])});
  }
  if(id==='x_golf'){
   rect(c,12,43,576,313,'#287b50');circle(c,e.hole.x,e.hole.y,15,'#152c29');circle(c,e.ball.x,e.ball.y,9,'#fff');
   if(e.drag){c.strokeStyle='#ffd166';c.lineWidth=3;c.beginPath();c.moveTo(e.ball.x,e.ball.y);c.lineTo(e.drag.x,e.drag.y);c.stroke()}
  }
  if(id==='x_pile'){
   let shown=e.stack.slice(-12),base=343;shown.forEach((b,i)=>rect(c,b.x,base-i*24,b.w,22,colors[i%4]));
   rect(c,e.moving.x,base-shown.length*24,e.moving.w,22,'#ffd166');
  }
  rect(c,0,0,600,36,'#18132e');txt(c,'Score '+e.score,12,18,16,'#ffd166','left');
  let info=e.lives!==undefined?'Vies '+e.lives:e.moves!==undefined?'Coups '+e.moves:['x_cibles','x_rugby','x_basket','x_tri','x_etoiles'].includes(id)?Math.max(0,Math.ceil(({x_cibles:30,x_rugby:60,x_basket:45,x_tri:45,x_etoiles:60}[id])-e.elapsed))+' s':'';
  txt(c,info,585,18,15,'#aeeaff','right');
  if(e.wait){rect(c,130,130,340,85,'#201638ed');txt(c,'Clique pour démarrer',300,170,24,'#ffd166')}
  if(e.flash>0&&e.feedback){rect(c,180,40,240,26,'#231940');txt(c,e.feedback,300,53,14,'#ffd166')}
  if(e.ended){rect(c,110,125,380,105,'#201638ed');txt(c,e.feedback||'Partie terminée',300,155,23);txt(c,'Score : '+e.score+' · Recommence pour rejouer',300,195,14,'#d7c6ff')}
 }
 return {start,key,pointer,update,draw};
})();
