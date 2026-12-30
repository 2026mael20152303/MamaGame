// Monde créatif en blocs et jeu de cartes original.
const WorldArcade=(()=>{
 const N=24,V=12,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function fresh(){
  let cells=[];
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
   let h=Math.sin(x*.42)+Math.cos(z*.36)+Math.sin((x+z)*.28);
   cells.push(h<-.9?[5]:h>1.5?[2,2,1]:h>.2?[2,1]:[1]);
  }
  return {cells,x:12,z:12,selected:1,mode:'build'};
 }
 function start(id){
  if(id==='w_sandbox_0')return {id,world:fresh(),score:0,keys:{},ended:false,dirty:false,modified:0,faces:[]};
  let deck=[];for(let s=0;s<4;s++)for(let r=1;r<=13;r++)deck.push({s,r});
  for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  return {id,deck,hand:deck.splice(0,5),rival:deck.splice(0,5),round:0,wins:0,losses:0,score:0,keys:{},ended:false,reveal:null};
 }
 function valid(w){
  let size=w?.cells?.length===144?12:N;
  return !!w&&Array.isArray(w.cells)&&[144,N*N].includes(w.cells.length)&&w.cells.every(a=>Array.isArray(a)&&a.length<=4&&a.every(v=>Number.isInteger(v)&&v>=1&&v<=5))
   &&Number.isInteger(w.x)&&w.x>=0&&w.x<size&&Number.isInteger(w.z)&&w.z>=0&&w.z<size;
 }
 function load(e,w){if(valid(w)&&!e.modified){
  if(w.cells.length===144){let cells=fresh().cells;for(let z=0;z<12;z++)for(let x=0;x<12;x++)cells[(z+6)*N+x+6]=w.cells[z*12+x];w={cells,x:w.x+6,z:w.z+6}}
  e.world={cells:w.cells,x:w.x,z:w.z,selected:1,mode:'build'};e.view=null
 }}
 function changed(e){e.dirty=true;e.modified++}
 function key(e,k){
  if(e.id!=='w_sandbox_0'||e.ended)return;
  let w=e.world,dx=k==='left'?-1:k==='right'?1:0,dz=k==='up'?-1:k==='down'?1:0;
  if(dx||dz){w.x=clamp(w.x+dx,0,N-1);w.z=clamp(w.z+dz,0,N-1);e.repeat=.2;changed(e)}
 }
 function inside(p,poly){
  let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   let a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }return yes;
 }
 function next(e){
  e.reveal=null;if(e.round>=10){e.ended=true;e.feedback=e.wins>e.losses?'Victoire !':e.wins===e.losses?'Égalité !':'Le rival gagne';return}
  if(e.deck.length){e.hand.push(e.deck.shift());e.rival.push(e.deck.shift())}
 }
 function pointer(e,x,y,kind){
  if(kind!=='down'||e.ended)return;
  if(e.id==='w_sandbox_0'){
   let w=e.world;
   if(y<49){if(x>=8&&x<320)w.selected=clamp(Math.floor((x-8)/78)+1,1,4);
    else if(x>=325){w.mode=x<415?'build':x<505?'remove':'walk'}return}
   let face=e.faces.slice().reverse().find(f=>inside([x,y],f.poly));if(!face)return;
   let cx=face.x,cz=face.z,cell=w.cells[cz*N+cx];
   if(w.mode==='build'&&cell.length<4){cell.push(w.selected);changed(e)}
   if(w.mode==='remove'&&cell.length>0){cell.pop();changed(e)}
   if(w.mode==='walk'){w.x=cx;w.z=cz;changed(e)}
   return;
  }
  if(e.reveal&&y>=304){next(e);return}
  if(!e.reveal&&y>=225&&y<=345){
   let i=Math.floor((x-20)/112);if(i<0||i>=e.hand.length||x<20)return;
   let player=e.hand.splice(i,1)[0],rival=e.rival.splice(Math.floor(Math.random()*e.rival.length),1)[0];
   let value=c=>c.r===1?14:c.r,win=value(player)>value(rival)?1:value(player)<value(rival)?-1:0;
   if(win>0){e.wins++;e.score+=10}else if(win<0)e.losses++;else e.score+=5;
   e.round++;e.reveal={player,rival,win};
  }
 }
 function update(e,dt){
  if(e.id!=='w_sandbox_0')return;
  e.repeat=Math.max(0,(e.repeat||0)-dt);
  if(!e.repeat){let k=e.keys||{},dir=k.up?'up':k.down?'down':k.left?'left':k.right?'right':null;if(dir)key(e,dir)}
 }
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function poly(c,p,col){c.fillStyle=col;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
 function text(c,s,x,y,n=15,col='#fff'){c.fillStyle=col;c.font='700 '+n+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(s),x,y)}
 const blocks=[null,['#89cd65','#a57243','#815330'],['#b8bdca','#858d9f','#626b81'],['#d39b61','#a96b40','#794d34'],['#a9ebed','#62b9cf','#4386b1'],['#71bff0','#4d92cf','#3679ba']];
 function noise(n){let a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a)}
 function texture(c,p,b,face,seed){
  function point(u,v){return [p[0][0]*(1-u)*(1-v)+p[1][0]*u*(1-v)+p[2][0]*u*v+p[3][0]*(1-u)*v,
   p[0][1]*(1-u)*(1-v)+p[1][1]*u*(1-v)+p[2][1]*u*v+p[3][1]*(1-u)*v]}
  function patch(u,v,du,dv,col){poly(c,[point(u,v),point(u+du,v),point(u+du,v+dv),point(u,v+dv)],col)}
  let tones=b===1?(face===0?['#63aa4c','#a5db78','#75bb55']:['#95603a','#b98550','#70482d']):
   b===2?['#737c90','#a3acbb','#c6cad1']:b===3?['#8d5934','#c48a4d','#e3ad69']:
   b===4?['#d0f9f4','#76c5d5','#9bdde3']:['#8bd3f4','#4c9bd1','#a5ddf3'];
  for(let i=0;i<5;i++){let u=.07+noise(seed+i*3)*.72,v=.06+noise(seed+i*7+1)*.73;
   patch(u,v,b===3?.24:.12,b===3?.055:.10,tones[i%3])}
  if(b===1&&face!==0){patch(.02,.01,.95,.19,'#70ad4e');patch(.20,.15,.13,.16,'#70ad4e');patch(.62,.15,.12,.12,'#70ad4e')}
  if(b===4||b===5)patch(.15,.16,.50,.045,tones[0]);
 }
 function cube(c,x,y,h,b,faces,cx,cz){
  let a=[x,y-11],r=[x+21,y],d=[x,y+11],l=[x-21,y],down=p=>[p[0],p[1]+11],col=blocks[b]||blocks[1];
  let left=[l,d,down(d),down(l)],right=[d,r,down(r),down(d)],top=[a,r,d,l];
  let surfaces=[[left,col[2]],[right,col[1]],[top,col[0]]];
  surfaces.forEach(([p,color],face)=>{poly(c,p,color);texture(c,p,b,face,cx*79+cz*43+h*13+face*7);faces.push({poly:p,x:cx,z:cz})});
 }
 function drawWorld(e,c){
  let sky=c.createLinearGradient(0,0,0,360);sky.addColorStop(0,'#83c8ed');sky.addColorStop(.58,'#d7f0ef');sky.addColorStop(1,'#93b7a3');rect(c,0,0,600,360,sky);
  for(let i=0;i<10;i++){let x=(i*83+21)%600,y=58+(i*29)%170;rect(c,x,y,27,3,'#e1f4ef');rect(c,x+6,y-3,13,3,'#e1f4ef')}
  rect(c,0,0,600,50,'#25433f');
  for(let i=1;i<=4;i++){let x=8+(i-1)*78;rect(c,x,5,71,39,blocks[i][0]);text(c,['','Herbe','Pierre','Bois','Verre'][i],x+35,25,13,'#183b36');
   if(e.world.selected===i)rect(c,x,43,71,4,'#ffe077')}
  ['Poser','Retirer','Marcher'].forEach((s,i)=>{let x=326+i*90,on=e.world.mode===['build','remove','walk'][i];rect(c,x,5,85,39,on?'#ffcd70':'#426158');text(c,s,x+42,25,13,on?'#172e2b':'#e6f4ea')});
  let w=e.world,faces=[],ox=clamp(w.x-6,0,N-V),oz=clamp(w.z-6,0,N-V);
  for(let sum=0;sum<2*V-1;sum++)for(let lx=0;lx<V;lx++){
   let lz=sum-lx;if(lz<0||lz>=V)continue;let x=lx+ox,z=lz+oz,cell=w.cells[z*N+x],sx=300+(lx-lz)*21,base=87+(lx+lz)*10.5;
   cell.forEach((b,h)=>cube(c,sx,base-h*11,h,b,faces,x,z));
   if(!cell.length){let p=[[sx,base-11],[sx+21,base],[sx,base+11],[sx-21,base]];poly(c,p,'#8aaf91');faces.push({poly:p,x,z})}
   if(x===w.x&&z===w.z){let y=base-(cell.length-1)*11-15;poly(c,[[sx-6,y],[sx+6,y],[sx+7,y-14],[sx-5,y-14]],'#e35e91');rect(c,sx-5,y-23,11,10,'#ffe0ae')}
  }
  rect(c,534,54,62,70,'#25433f');for(let z=0;z<N;z++)for(let x=0;x<N;x++){
   let cell=w.cells[z*N+x],b=cell[cell.length-1]||5;rect(c,537+x*2.35,57+z*2.35,2.4,2.4,blocks[b][0])
  }
  rect(c,535+w.x*2.35,55+w.z*2.35,5,5,'#ff577d');
  e.faces=faces;rect(c,0,342,600,18,'#25433f');text(c,'Position '+(w.x+1)+' / '+(w.z+1)+' · Monde 24 × 24 · flèches pour explorer',300,351,11,'#fff');
 }
 const suits=['♠','♥','♦','♣'],ranks=['','As','2','3','4','5','6','7','8','9','10','Valet','Dame','Roi'];
 function card(c,x,y,w,h,v,back=false){
  rect(c,x+3,y+4,w,h,'#33254d');rect(c,x,y,w,h,back?'#7350ad':'#fff5df');
  if(back){rect(c,x+5,y+5,w-10,h-10,'#8967c5');text(c,'✦',x+w/2,y+h/2,25,'#f5d894');return}
  let col=v.s===1||v.s===2?'#c73d59':'#292047';text(c,ranks[v.r],x+w/2,y+h*.32,15,col);text(c,suits[v.s],x+w/2,y+h*.69,25,col);
 }
 function drawCards(e,c){
  let g=c.createLinearGradient(0,0,600,360);g.addColorStop(0,'#194d45');g.addColorStop(1,'#297b61');rect(c,0,0,600,360,g);
  text(c,'Duel de cartes · Manche '+Math.min(10,e.round+(e.reveal?0:1))+'/10',300,20,16,'#ffe19b');
  text(c,'Toi '+e.wins+'   ·   Rival '+e.losses,300,44,15);
  if(e.ended){text(c,e.feedback,300,150,28,'#ffe19b');text(c,e.score+' points',300,190,17);return}
  if(e.reveal){
   card(c,205,65,75,105,e.reveal.player);card(c,320,65,75,105,e.reveal.rival);
   text(c,e.reveal.win>0?'Manche gagnée !':e.reveal.win<0?'Manche perdue':'Égalité',300,199,18,'#ffe19b');
   rect(c,205,305,190,43,'#eab668');text(c,'Continuer',300,326,18,'#263b34');
  }else{
   for(let i=0;i<e.rival.length;i++)card(c,190+i*45,65,43,67,null,true);
   text(c,'Choisis une carte de ta main',300,195,17,'#ffe19b');
  }
  e.hand.forEach((v,i)=>card(c,20+i*112,230,92,70,v));
 }
 function draw(e,c){if(e.id==='w_sandbox_0')drawWorld(e,c);else drawCards(e,c)}
 return {start,key,pointer,update,draw,load,valid};
})();
