// Arène virtuelle à la première personne avec véhicules flottants.
const NovaArcade=(()=>{
 const map=[
  '################',
  '#..............#',
  '#..##.....##...#',
  '#..............#',
  '#.....##.......#',
  '#.....##..##...#',
  '#..............#',
  '#..##..........#',
  '#..##....##....#',
  '#..............#',
  '#.....##.......#',
  '#........##....#',
  '#...##.........#',
  '#..............#',
  '#..............#',
  '################'
 ];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),tau=Math.PI*2;
 function start(id){
  let e={id,x:2.5,y:1.5,angle:0,keys:{},score:0,elapsed:0,ended:false,vehicle:false,
   pads:[{x:2.5,y:3.5,type:'Éclaireur'},{x:13.5,y:9.5,type:'Transporteur'}],targets:[],flash:0,notice:'',drag:null,shots:0,hits:0};
  e.targets.push({x:6.5,y:1.5,phase:0});for(let i=0;i<7;i++)spawn(e);return e;
 }
 function open(x,y){return x>=0&&y>=0&&x<16&&y<16&&map[Math.floor(y)][Math.floor(x)]!== '#'}
 function spawn(e){
  for(let n=0;n<100;n++){let x=1.5+Math.floor(Math.random()*14),y=1.5+Math.floor(Math.random()*14);
   if(open(x,y)&&Math.hypot(x-e.x,y-e.y)>2){e.targets.push({x,y,phase:Math.random()*tau});return}}
 }
 function message(e,s){e.notice=s;e.flash=1.3}
 function activate(e){
  if(e.ended)return;
  e.shots++;e.pulse=.18;let best=null,dist=100;
  for(let t of e.targets){
   let dx=t.x-e.x,dy=t.y-e.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)-e.angle;
   a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<Math.atan(.33/d)&&d<dist&&visible(e,t)){best=t;dist=d}
  }
  if(best){e.targets=e.targets.filter(t=>t!==best);e.hits++;e.score+=25;spawn(e);message(e,'Cible validée +25')}
  else message(e,'Aucune cible au centre');
 }
 function visible(e,t){
  let d=Math.hypot(t.x-e.x,t.y-e.y),steps=Math.ceil(d*12);
  for(let i=1;i<steps;i++)if(!open(e.x+(t.x-e.x)*i/steps,e.y+(t.y-e.y)*i/steps))return false;
  return true;
 }
 function interact(e){
  if(e.ended)return;
  if(e.vehicle){e.vehicle=false;message(e,'Véhicule quitté');return}
  let pad=e.pads.find(p=>Math.hypot(p.x-e.x,p.y-e.y)<1.6);
  if(pad){e.vehicle=pad.type;message(e,pad.type+' activé')}
  else message(e,'Approche-toi d’un véhicule');
 }
 function key(e,k){if(k==='space')activate(e);if(k==='interact')interact(e)}
 function pointer(e,x,y,kind){
  if(e.ended)return;
  if(kind==='down')e.drag={x,start:x,y,travel:0};
  if(kind==='move'&&e.drag){let dx=x-e.drag.x;e.angle+=dx*.009;e.drag.travel+=Math.abs(dx)+Math.abs(y-e.drag.y);e.drag.x=x;e.drag.y=y}
  if(kind==='up'&&e.drag){if(e.drag.travel<8)activate(e);e.drag=null}
 }
 function update(e,dt){
  if(e.ended)return;e.elapsed+=dt;e.flash=Math.max(0,e.flash-dt);e.pulse=Math.max(0,(e.pulse||0)-dt);
  let k=e.keys,forward=Number(!!k.up)-Number(!!k.down),turn=Number(!!k.right)-Number(!!k.left);
  e.angle=(e.angle+turn*dt*(e.vehicle?1.7:2.2)+tau)%tau;
  let speed=(e.vehicle==='Éclaireur'?3.8:e.vehicle?2.9:1.9)*dt,dx=Math.cos(e.angle)*forward*speed,dy=Math.sin(e.angle)*forward*speed;
  if(open(e.x+dx,e.y))e.x+=dx;if(open(e.x,e.y+dy))e.y+=dy;
  if(e.elapsed>=90){e.ended=true;e.drag=null}
 }
 function ray(e,a){
  let dx=Math.cos(a),dy=Math.sin(a),mx=Math.floor(e.x),my=Math.floor(e.y),
   ddx=Math.abs(1/(dx||1e-9)),ddy=Math.abs(1/(dy||1e-9)),sx=dx<0?-1:1,sy=dy<0?-1:1,
   tx=(dx<0?e.x-mx:mx+1-e.x)*ddx,ty=(dy<0?e.y-my:my+1-e.y)*ddy,side=0,d=0;
  for(let i=0;i<48;i++){if(tx<ty){d=tx;tx+=ddx;mx+=sx;side=0}else{d=ty;ty+=ddy;my+=sy;side=1}
   if(!open(mx+.5,my+.5))break}
  let hit=side===0?e.y+d*dy:e.x+d*dx;return {d:Math.max(.05,d),side,hit:hit-Math.floor(hit),mx,my};
 }
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function circle(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 function text(c,s,x,y,n=14,col='#fff'){c.fillStyle=col;c.font='700 '+n+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(s),x,y)}
 function draw(e,c){
  let sky=c.createLinearGradient(0,0,0,180);sky.addColorStop(0,'#1d224c');sky.addColorStop(1,'#a37fbc');rect(c,0,0,600,180,sky);
  let floor=c.createLinearGradient(0,180,0,360);floor.addColorStop(0,'#5d527b');floor.addColorStop(1,'#242039');rect(c,0,180,600,180,floor);
  let fov=Math.PI/3,depth=[],count=150;
  for(let i=0;i<count;i++){
   let a=e.angle+(i/count-.5)*fov,r=ray(e,a),d=r.d*Math.cos(a-e.angle),h=Math.min(900,245/d),y=180-h/2,
    shade=clamp(72-d*3-r.side*13,18,72),stripe=Math.floor(r.hit*8)%2;
   rect(c,i*4,y,4.5,h,'hsl('+((r.mx+r.my)%2?260:220)+',32%,'+(shade-stripe*5)+'%)');
   if(r.hit<.055||r.hit>.945)rect(c,i*4,y,4.5,h,'#8179a1');
   depth.push(d);
  }
  let sprites=[...e.targets.map(t=>({...t,type:'target'})),...e.pads.map(p=>({...p,type:'vehicle'}))].map(t=>{
   let dx=t.x-e.x,dy=t.y-e.y,a=Math.atan2(dy,dx)-e.angle;
   a=Math.atan2(Math.sin(a),Math.cos(a));return {...t,a,d:Math.hypot(dx,dy)*Math.cos(a)};
  }).filter(t=>t.d>.12&&Math.abs(t.a)<fov*.72).sort((a,b)=>b.d-a.d);
  for(let t of sprites){
   let x=300+Math.tan(t.a)*300/Math.tan(fov/2),i=clamp(Math.floor(x/4),0,count-1);
   if(t.d>depth[i]+.3)continue;
   let r=clamp(50/t.d,5,85),y=t.type==='target'?180:180+65/t.d;
   if(t.type==='target'){circle(c,x,y,r,'#25385f');circle(c,x,y,r*.85,'#ffb969');circle(c,x,y,r*.57,'#f77baa');circle(c,x,y,r*.3,'#fff3c9')}
   else{rect(c,x-r*1.3,y-r*.45,r*2.6,r*.9,'#41c7c3');rect(c,x-r*.7,y-r*.85,r*1.4,r*.5,'#87e2ea');text(c,'V',x,y,Math.max(9,r*.5),'#174149')}
  }
  rect(c,0,0,600,30,'#211b3c');text(c,'Nova · '+(e.vehicle||'À pied')+' · '+Math.max(0,Math.ceil(90-e.elapsed))+' s',300,15,14,'#ffe19b');
  rect(c,294,179,12,2,'#fff');rect(c,299,174,2,12,'#fff');
  if(e.pulse>0){c.strokeStyle='#ffe59b';c.lineWidth=3;c.beginPath();c.arc(300,180,14,0,tau);c.stroke()}
  rect(c,8,36,82,82,'#211b3c');for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(map[y][x]==='#')rect(c,10+x*4.8,38+y*4.8,4.7,4.7,'#76668e');
  for(let t of e.targets)circle(c,10+t.x*4.8,38+t.y*4.8,1.8,'#ff9b80');
  circle(c,10+e.x*4.8,38+e.y*4.8,2.7,'#5ce0bc');
  if(e.flash>0)text(c,e.notice,300,326,16,'#ffe19b');
  if(e.ended){rect(c,100,130,400,95,'#211b3c');text(c,'Mission terminée',300,157,22,'#ffe19b');text(c,e.hits+' cibles · '+e.score+' points',300,193,16)}
 }
 return {start,key,pointer,update,draw};
})();
