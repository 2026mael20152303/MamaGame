// Monde créatif en blocs et jeu de cartes original.
const WorldArcade=(()=>{
 const N=12,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function fresh(){
  let cells=[];
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
   let h=Math.sin(x*.65)+Math.cos(z*.54)+Math.sin((x+z)*.4);
   cells.push(h<-.9?[5]:h>1.5?[2,2,1]:h>.2?[2,1]:[1]);
  }
  return {cells,x:6,z:6,selected:1,mode:'build'};
 }
 function start(id){
  if(id==='w_sandbox_0')return {id,world:fresh(),score:0,keys:{},ended:false,dirty:false,modified:0,faces:[]};
  let deck=[];for(let s=0;s<4;s++)for(let r=1;r<=13;r++)deck.push({s,r});
  for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  return {id,deck,hand:deck.splice(0,5),rival:deck.splice(0,5),round:0,wins:0,losses:0,score:0,keys:{},ended:false,reveal:null};
 }
 function valid(w){
  return !!w&&Array.isArray(w.cells)&&w.cells.length===144&&w.cells.every(a=>Array.isArray(a)&&a.length<=4&&a.every(v=>Number.isInteger(v)&&v>=1&&v<=5))
   &&Number.isInteger(w.x)&&w.x>=0&&w.x<N&&Number.isInteger(w.z)&&w.z>=0&&w.z<N;
 }
 function load(e,w){if(valid(w)&&!e.modified){e.world={cells:w.cells,x:w.x,z:w.z,selected:1,mode:'build'};e.view=null}}
 function changed(e){e.dirty=true;e.modified++}
 function key(e,k){
  if(e.id!=='w_sandbox_0'||e.ended)return;
  let w=e.world,dx=k==='left'?-1:k==='right'?1:0,dz=k==='up'?-1:k==='down'?1:0;
  if(dx||dz){w.x=clamp(w.x+dx,0,11);w.z=clamp(w.z+dz,0,11);changed(e)}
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
 function update(){}
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function poly(c,p,col){c.fillStyle=col;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
 function text(c,s,x,y,n=15,col='#fff'){c.fillStyle=col;c.font='700 '+n+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(s),x,y)}
 const blocks=[null,['#80ce73','#509348','#39743e'],['#b8bdca','#858d9f','#626b81'],['#d39b61','#a96b40','#794d34'],['#9be5ed','#62b9cf','#4386b1'],['#72bbf0','#4d92cf','#3679ba']];
 function cube(c,x,y,h,b,faces,cx,cz){
  let a=[x,y-11],r=[x+21,y],d=[x,y+11],l=[x-21,y],down=p=>[p[0],p[1]+11],col=blocks[b]||blocks[1];
  let left=[l,d,down(d),down(l)],right=[d,r,down(r),down(d)],top=[a,r,d,l];
  for(let [p,color] of [[left,col[2]],[right,col[1]],[top,col[0]]]){poly(c,p,color);faces.push({poly:p,x:cx,z:cz})}
 }
 function drawWorld(e,c){
  rect(c,0,0,600,360,'#a8def4');rect(c,0,0,600,50,'#25433f');
  for(let i=1;i<=4;i++){let x=8+(i-1)*78;rect(c,x,5,71,39,blocks[i][0]);text(c,['','Herbe','Pierre','Bois','Verre'][i],x+35,25,13,'#183b36');
   if(e.world.selected===i)rect(c,x,43,71,4,'#ffe077')}
  ['Poser','Retirer','Marcher'].forEach((s,i)=>{let x=326+i*90;rect(c,x,5,85,39,e.world.mode===['build','remove','walk'][i]?'#ffcd70':'#426158');text(c,s,x+42,25,13,'#172e2b')});
  let w=e.world,faces=[];for(let sum=0;sum<23;sum++)for(let x=0;x<N;x++){
   let z=sum-x;if(z<0||z>=N)continue;let cell=w.cells[z*N+x],sx=300+(x-z)*21,base=87+(x+z)*10.5;
   cell.forEach((b,h)=>cube(c,sx,base-h*11,h,b,faces,x,z));
   if(!cell.length){let p=[[sx,base-11],[sx+21,base],[sx,base+11],[sx-21,base]];poly(c,p,'#8aaf91');faces.push({poly:p,x,z})}
   if(x===w.x&&z===w.z){let y=base-(cell.length-1)*11-15;poly(c,[[sx-6,y],[sx+6,y],[sx+7,y-14],[sx-5,y-14]],'#e35e91');rect(c,sx-5,y-23,11,10,'#ffe0ae')}
  }
  e.faces=faces;rect(c,0,347,600,13,'#25433f');text(c,'Choisis un bloc et un mode · flèches pour marcher',300,353,10,'#fff');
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
