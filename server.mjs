import http from 'node:http';
import extraCatalog from './catalog.js';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {restore,save,putVideo,getVideo,removeVideo} from './free-storage.mjs';
import {Readable} from 'node:stream';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,pbkdf2Sync,timingSafeEqual,createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateRawSync} from 'node:zlib';
const root=path.dirname(fileURLToPath(import.meta.url)),data=mkdtempSync(path.join(tmpdir(),'mamagame-free-'));
await restore(data);
mkdirSync(data,{recursive:true});
const db=new DatabaseSync(path.join(data,'mamagame.sqlite'));
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,salt BLOB,password BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS games(id TEXT PRIMARY KEY,title TEXT,owner INTEGER,entry TEXT);
CREATE TABLE IF NOT EXISTS likes(actor TEXT,game TEXT,PRIMARY KEY(actor,game));
CREATE TABLE IF NOT EXISTS plays(id INTEGER PRIMARY KEY,actor TEXT,game TEXT);
CREATE TABLE IF NOT EXISTS scores(user_id INTEGER,game TEXT,score INTEGER,PRIMARY KEY(user_id,game));
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,user_id INTEGER,text TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS moderation(user_id INTEGER PRIMARY KEY,strikes INTEGER DEFAULT 0,banned_until INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS admins(token TEXT PRIMARY KEY,expires INTEGER);
CREATE TABLE IF NOT EXISTS proprio_rooms(token TEXT PRIMARY KEY,expires INTEGER);
CREATE TABLE IF NOT EXISTS proprio_challenges(session TEXT PRIMARY KEY,expires INTEGER);
CREATE TABLE IF NOT EXISTS proprio_attempts(address TEXT PRIMARY KEY,count INTEGER,until INTEGER);
CREATE TABLE IF NOT EXISTS attempts(address TEXT PRIMARY KEY,count INTEGER,until INTEGER);
CREATE TABLE IF NOT EXISTS announcements(id INTEGER PRIMARY KEY,text TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS admin_identity(id INTEGER PRIMARY KEY CHECK(id=1),user_id INTEGER);
CREATE TABLE IF NOT EXISTS developer_draft(id INTEGER PRIMARY KEY CHECK(id=1),title TEXT,details TEXT,updated INTEGER);
CREATE TABLE IF NOT EXISTS worlds(user_id INTEGER PRIMARY KEY,data TEXT,updated INTEGER);
CREATE TABLE IF NOT EXISTS channels(user_id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,bio TEXT);
CREATE TABLE IF NOT EXISTS videos(id TEXT PRIMARY KEY,user_id INTEGER,title TEXT,mime TEXT,bytes INTEGER,created INTEGER);
CREATE TABLE IF NOT EXISTS family_profiles(user_id INTEGER PRIMARY KEY,birth TEXT,child INTEGER,minutes INTEGER,parent_salt BLOB,parent_hash BLOB);
CREATE TABLE IF NOT EXISTS child_devices(token TEXT PRIMARY KEY,user_id INTEGER);
CREATE TABLE IF NOT EXISTS play_usage(actor TEXT,day TEXT,seconds INTEGER,PRIMARY KEY(actor,day));
CREATE TABLE IF NOT EXISTS play_leases(actor TEXT PRIMARY KEY,token TEXT,day TEXT,last INTEGER);
CREATE TABLE IF NOT EXISTS direct_messages(id INTEGER PRIMARY KEY,sender INTEGER,recipient INTEGER,text TEXT,created INTEGER,read_at INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS dm_pair ON direct_messages(sender,recipient,id);
CREATE TABLE IF NOT EXISTS dm_blocks(owner INTEGER,other INTEGER,PRIMARY KEY(owner,other));
CREATE TABLE IF NOT EXISTS dm_reports(id INTEGER PRIMARY KEY,reporter INTEGER,message_id INTEGER,created INTEGER,UNIQUE(reporter,message_id));
`);
const builtins=['snake','bricks','memory','click','ttt','reaction','pong',...extraCatalog.map(g=>g.id)];
const get=(sql,...v)=>db.prepare(sql).get(...v),all=(sql,...v)=>db.prepare(sql).all(...v),run=(sql,...v)=>db.prepare(sql).run(...v);
const now=()=>Math.floor(Date.now()/1000), token=()=>randomBytes(32).toString('hex');
const hash=s=>createHash('sha256').update(s).digest('hex');
if(process.env.HOST==='0.0.0.0'&&!process.env.MAMAGAME_ADMIN_CODE&&!process.env.MAMAGAME_ADMIN_HASH){
 console.error('Configure MAMAGAME_ADMIN_CODE ou MAMAGAME_ADMIN_HASH avant la mise en ligne.');process.exit(1);
}
const adminHash=()=>process.env.MAMAGAME_ADMIN_CODE?hash(process.env.MAMAGAME_ADMIN_CODE):(process.env.MAMAGAME_ADMIN_HASH||'');
const digest=(p,s)=>pbkdf2Sync(p,s,310000,32,'sha256');
function fail(s){throw Error(s)}
const today=()=>new Date().toISOString().slice(0,10);
function birthAge(value){
 let b=String(value||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(b))fail('Indique une date de naissance valide.');
 let d=new Date(b+'T00:00:00Z'),t=new Date();if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==b||b>today())fail('Date de naissance invalide.');
 let age=t.getUTCFullYear()-d.getUTCFullYear();if(today().slice(5)<b.slice(5))age--;
 if(age<0||age>120)fail('Date de naissance invalide.');return age;
}
function setFamily(uid,birth,pin,minutes){
 let age=birthAge(birth),child=age<18,salt=null,pass=null,limit=60;
 if(child){
  if(!/^\d{4,8}$/.test(String(pin||'')))fail('Un parent doit choisir un code de 4 à 8 chiffres.');
  limit=Number(minutes??60);if(!Number.isInteger(limit)||limit<0||limit>180)fail('Limite de 0 à 180 minutes.');
  salt=randomBytes(16);pass=digest(String(pin),salt);
 }
 run('INSERT INTO family_profiles VALUES(?,?,?,?,?,?)',uid,birth,Number(child),limit,salt,pass);
}
function familyProfile(uid){
 let f=uid?get('SELECT * FROM family_profiles WHERE user_id=?',uid):null;
 if(f)f.child=Number(birthAge(f.birth)<18);return f;
}
function deviceChild(req){
 let t=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('mg_child='))?.slice(9);
 return t?get('SELECT user_id FROM child_devices WHERE token=?',t)?.user_id:null;
}
function bindChild(s){
 if(!familyProfile(s.uid)?.child)return;
 let t=token();run('INSERT INTO child_devices VALUES(?,?)',t,s.uid);s.childCookie=t;
}
function familyInfo(s){
 let f=familyProfile(s.uid),admin=isAdmin(s)||!!(s.uid&&s.uid===get('SELECT user_id FROM admin_identity WHERE id=1')?.user_id),childId=s.uid?(f?.child?s.uid:null):s.deviceUid;
 let child=childId?familyProfile(childId):null;
 return {needsProfile:!!(s.uid&&!f&&!admin&&s.uid!==get('SELECT user_id FROM admin_identity WHERE id=1')?.user_id),
  child:!!child,minutes:child?.minutes??(!s.uid?60:null),unlimited:admin||!!(s.uid&&f&&!f.child)};
}
function playAccess(s){
 if(isAdmin(s))return {unlimited:true};
 let f=familyProfile(s.uid);
 if(s.uid&&!f){if(s.uid===get('SELECT user_id FROM admin_identity WHERE id=1')?.user_id)return {unlimited:true};fail('Complète ta date de naissance dans Mon compte avant de jouer.')}
 if(f&&!f.child)return {unlimited:true};
 let childId=s.uid||s.deviceUid,child=childId?familyProfile(childId):null;
 return {actor:child?.child?'u:'+childId:'g:'+s.t,limit:(child?.minutes??60)*60};
}
function chargeLease(lease){
 if(!lease)return;
 let seconds=Math.max(0,Math.min(35,now()-lease.last));
 run('INSERT INTO play_usage VALUES(?,?,?) ON CONFLICT(actor,day) DO UPDATE SET seconds=seconds+excluded.seconds',lease.actor,lease.day,seconds);
}
function used(actor,day){return get('SELECT seconds FROM play_usage WHERE actor=? AND day=?',actor,day)?.seconds||0}
function startPlay(s){
 let a=playAccess(s);if(a.unlimited)return {unlimited:true};
 let old=get('SELECT * FROM play_leases WHERE actor=?',a.actor);chargeLease(old);
 run('DELETE FROM play_leases WHERE actor=?',a.actor);
 let day=today(),remaining=Math.max(0,a.limit-used(a.actor,day));
 if(!remaining)fail('Temps de jeu quotidien terminé.');
 let t=token();run('INSERT INTO play_leases VALUES(?,?,?,?)',a.actor,t,day,now());
 return {token:t,remaining};
}
function updatePlay(s,t,end){
 let a=playAccess(s);if(a.unlimited)return {unlimited:true};
 let lease=get('SELECT * FROM play_leases WHERE token=? AND actor=?',String(t||''),a.actor);
 if(!lease)return {allowed:false,remaining:0};
 let expired=now()-lease.last>35||lease.day!==today();chargeLease(lease);
 let remaining=Math.max(0,a.limit-used(a.actor,today()));
 if(end||expired||!remaining)run('DELETE FROM play_leases WHERE token=?',lease.token);
 else run('UPDATE play_leases SET last=? WHERE token=?',now(),lease.token);
 return {allowed:!expired&&remaining>0,remaining};
}
function session(req){
 let t=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('mg='))?.slice(3);
 let row=t&&get('SELECT user_id FROM sessions WHERE token=? AND expires>?',t,now());
 if(row)return {t,uid:row.user_id,cookie:null};
 t=token();run('INSERT INTO sessions VALUES(?,?,?)',t,null,now()+2592000);return {t,uid:null,cookie:t};
}
function setSession(s,uid){
 run('DELETE FROM sessions WHERE token=?',s.t);s.t=token();s.uid=uid;s.cookie=s.t;
 run('INSERT INTO sessions VALUES(?,?,?)',s.t,uid,now()+2592000);
}
const actor=s=>s.uid?'u:'+s.uid:'g:'+s.t;
const isAdmin=s=>!!(s.uid&&get('SELECT 1 FROM admins WHERE token=? AND expires>?',s.t,now()));
function adminAccount(){
 let identity=get('SELECT user_id FROM admin_identity WHERE id=1');
 if(identity)return identity.user_id;
 let name='MamaPro',i=1;
 while(get('SELECT 1 FROM users WHERE name=?',name))name='MamaProAdmin'+i++;
 let salt=randomBytes(16),uid=Number(run('INSERT INTO users(name,salt,password) VALUES(?,?,?)',name,salt,digest(token(),salt)).lastInsertRowid);
 run('INSERT INTO admin_identity VALUES(1,?)',uid);return uid;
}
adminAccount();
function verifyAdminCode(req,code){
 let addr=req.socket.remoteAddress,attempt=get('SELECT * FROM attempts WHERE address=?',addr);
 if(attempt?.until>now()&&attempt.count>=5)fail('Trop de tentatives. Réessaie dans 10 minutes.');
 let expected=adminHash();
 if(hash(String(code||''))!==expected){run('INSERT OR REPLACE INTO attempts VALUES(?,?,?)',addr,attempt?.until>now()?attempt.count+1:1,now()+600);fail('Code incorrect.')}
 run('DELETE FROM attempts WHERE address=?',addr);
}
function state(s){
 let games=all('SELECT * FROM games'),stats={},a=actor(s);
 for(let id of [...builtins,...games.map(g=>g.id)])stats[id]={
  plays:get('SELECT count(*) n FROM plays WHERE game=?',id).n,
  likes:get('SELECT count(*) n FROM likes WHERE game=?',id).n,
  liked:!!get('SELECT 1 FROM likes WHERE actor=? AND game=?',a,id)};
 return {user:s.uid?get('SELECT name FROM users WHERE id=?',s.uid)?.name:null,
  proprio:!!(s.proprioToken&&get('SELECT 1 FROM proprio_rooms WHERE token=? AND (expires=0 OR expires>?)',s.proprioToken,now())),
  games:games.map(g=>({id:g.id,title:g.title,entry:g.entry,mine:g.owner===s.uid})),stats,
  scores:Object.fromEntries(s.uid?all('SELECT game,score FROM scores WHERE user_id=?',s.uid).filter(r=>builtins.includes(r.game)||games.some(g=>g.id===r.game)).map(r=>[r.game,r.score]):[]),
  admin:isAdmin(s),family:familyInfo(s),unread:s.uid?get('SELECT count(*) n FROM direct_messages WHERE recipient=? AND read_at=0',s.uid).n:0,announcements:all('SELECT * FROM announcements ORDER BY id DESC LIMIT 5')};
}
function unzip(buf){
 let end=-1;for(let i=buf.length-22;i>=Math.max(0,buf.length-65557);i--)if(buf.readUInt32LE(i)===0x06054b50){end=i;break}
 if(end<0)fail('Archive ZIP invalide.');
 let count=buf.readUInt16LE(end+10),pos=buf.readUInt32LE(end+16),total=0,out=[];
 if(count>1000)fail('Trop de fichiers.');
 for(let i=0;i<count;i++){
  if(pos+46>buf.length||buf.readUInt32LE(pos)!==0x02014b50)fail('Archive invalide.');
  let method=buf.readUInt16LE(pos+10),packed=buf.readUInt32LE(pos+20),size=buf.readUInt32LE(pos+24),
   nl=buf.readUInt16LE(pos+28),xl=buf.readUInt16LE(pos+30),cl=buf.readUInt16LE(pos+32),off=buf.readUInt32LE(pos+42);
  let name=buf.subarray(pos+46,pos+46+nl).toString('utf8').replaceAll('\\','/');pos+=46+nl+xl+cl;
  if(name.endsWith('/'))continue;
  if(!name||name.startsWith('/')||name.split('/').some(p=>!p||p==='..'||p==='.'||p.includes(':'))||name.includes('\0'))fail('Chemin interdit.');
  total+=size;if(total>100*1024*1024||off+30>buf.length)fail('Archive trop volumineuse ou invalide.');
  let start=off+30+buf.readUInt16LE(off+26)+buf.readUInt16LE(off+28),raw=buf.subarray(start,start+packed);
  let content=method===0?raw:method===8?inflateRawSync(raw,{maxOutputLength:Math.max(size,1)}):fail('Compression non prise en charge.');
  if(content.length!==size)fail('Archive invalide.');out.push([name,content]);
 }return out;
}
const types={'.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.svg':'image/svg+xml','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.wasm':'application/wasm','.woff2':'font/woff2'};
let queue=Promise.resolve(),fatal=false;
const server=http.createServer((req,res)=>{queue=queue.then(()=>handle(req,res)).catch(()=>{if(!res.headersSent)res.writeHead(503);res.end()})});
async function handle(req,res){
 if(fatal){res.writeHead(503);res.end();return}
 let s,dirty=false;
 async function reply(code,obj){if(dirty){try{await save(data)}catch(e){fatal=true;res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Sauvegarde indisponible. Réessaie plus tard.'}),()=>process.exit(1));return}}let b=Buffer.from(JSON.stringify(obj)),cookies=[],secure=process.env.SECURE_COOKIES==='true'?'; Secure':'';
  if(s?.cookie)cookies.push('mg='+s.cookie+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000'+secure);
  if(s?.childCookie)cookies.push('mg_child='+s.childCookie+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000'+secure);
  if(s?.proprioCookie)cookies.push('mg_proprio='+s.proprioCookie+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=315360000'+secure);
  if(s?.clearProprioCookie)cookies.push('mg_proprio=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+secure);
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(cookies.length?{'Set-Cookie':cookies}:{})});res.end(b)}
 try{
  let url=new URL(req.url,'http://localhost'),p=decodeURIComponent(url.pathname);
  if(req.method==='GET'&&!p.startsWith('/api/')){
   let f;
   if(p==='/')f=path.join(root,'index.html');
   else if(['/app.js','/games.js','/catalog.js','/extra.js','/worlds.js','/nova.js','/streamer.js','/streamer.css','/family.js','/messages.js'].includes(p))f=path.join(root,p.slice(1));
   else if(p.startsWith('/uploads/')){
    let base=path.join(data,'uploads');f=path.resolve(data,'.'+p);
    if(!f.startsWith(base+path.sep))return reply(403,{error:'Accès refusé.'});
   }else return reply(404,{error:'Introuvable.'});
   if(!existsSync(f)||!statSync(f).isFile())return reply(404,{error:'Introuvable.'});
   let body=readFileSync(f);res.writeHead(200,{'Content-Type':types[path.extname(f).toLowerCase()]||'application/octet-stream','X-Content-Type-Options':'nosniff',...(p.startsWith('/uploads/')?{'Content-Security-Policy':'sandbox allow-scripts allow-pointer-lock'}:{})});res.end(body);return;
  }
  let videoPath=p.match(/^\/api\/videos\/([a-f0-9]{32})$/);
  if(req.method==='GET'&&videoPath){
   let v=get('SELECT mime FROM videos WHERE id=?',videoPath[1]);
   if(!v)return reply(404,{error:'Vidéo introuvable.'});
   let range=req.headers.range;
   if(range&&!/^bytes=\d*-\d*$/.test(range))return reply(416,{error:'Plage invalide.'});
   let r=await getVideo(videoPath[1],range);
   if(!r.ok||!r.body){res.writeHead(r.status===416?416:503);res.end();return}
   let headers={'Content-Type':v.mime,'X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=60','Accept-Ranges':'bytes'};
   for(let h of ['content-length','content-range'])if(r.headers.get(h))headers[h]=r.headers.get(h);
   res.writeHead(r.status,headers);let stream=Readable.fromWeb(r.body);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);return;
  }
  s=session(req);s.deviceUid=deviceChild(req);
  s.proprioToken=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('mg_proprio='))?.slice(11)||null;
  if(req.method==='GET'&&p==='/api/state')return reply(200,state(s));
  if(req.method==='GET'&&p==='/api/rankings'){
   let game=url.searchParams.get('game');
   if(game&&(!builtins.includes(game)&&!get('SELECT 1 FROM games WHERE id=?',game)))return reply(404,{error:'Jeu introuvable.'});
   let ranking=game?all('SELECT u.name,s.score FROM scores s JOIN users u ON u.id=s.user_id WHERE s.game=? AND s.score>0 ORDER BY s.score DESC,u.name COLLATE NOCASE LIMIT 50',game):
    all('SELECT u.name,sum(s.score) score,count(*) games FROM scores s JOIN users u ON u.id=s.user_id WHERE s.score>0 AND (s.game IN ('+builtins.map(()=>'?').join(',')+') OR s.game IN (SELECT id FROM games)) GROUP BY u.id ORDER BY score DESC,u.name COLLATE NOCASE LIMIT 50',...builtins);
   return reply(200,{ranking});
  }
  if(req.method==='GET'&&p==='/api/chat')return reply(200,{messages:all('SELECT m.id,u.name,m.text,m.created FROM messages m JOIN users u ON u.id=m.user_id ORDER BY m.id DESC LIMIT 80').reverse(),banned_until:s.uid?(get('SELECT banned_until FROM moderation WHERE user_id=?',s.uid)?.banned_until||0):0});
  if(req.method==='GET'&&p==='/api/dm/unread')return reply(200,{unread:s.uid?get('SELECT count(*) n FROM direct_messages WHERE recipient=? AND read_at=0',s.uid).n:0});
  if(req.method==='GET'&&p==='/api/dm'){
   if(!s.uid)return reply(401,{error:'Connecte-toi pour lire tes messages.'});
   let name=url.searchParams.get('with'),other=name?get('SELECT id,name FROM users WHERE name=?',name):null;
   if(name&&(!other||other.id===s.uid))return reply(404,{error:'Membre introuvable.'});
   let threads=all('SELECT u.id,u.name,max(m.id) latest FROM direct_messages m JOIN users u ON u.id=CASE WHEN m.sender=? THEN m.recipient ELSE m.sender END WHERE m.sender=? OR m.recipient=? GROUP BY u.id ORDER BY latest DESC LIMIT 100',s.uid,s.uid,s.uid);
   let messages=other?all('SELECT id,sender,text,created,read_at FROM direct_messages WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?) ORDER BY id DESC LIMIT 100',s.uid,other.id,other.id,s.uid).reverse().map(m=>({...m,mine:m.sender===s.uid,sender:undefined})):[];
   return reply(200,{threads:threads.map(t=>({name:t.name,unread:get('SELECT count(*) n FROM direct_messages WHERE sender=? AND recipient=? AND read_at=0',t.id,s.uid).n})),other:other?.name||null,blocked:!!(other&&get('SELECT 1 FROM dm_blocks WHERE owner=? AND other=?',s.uid,other.id)),messages,unread:get('SELECT count(*) n FROM direct_messages WHERE recipient=? AND read_at=0',s.uid).n});
  }
  if(req.method==='GET'&&p==='/api/admin/dm-reports'){
   if(!isAdmin(s))return reply(403,{error:'Accès administrateur requis.'});
   return reply(200,{reports:all('SELECT r.id,a.name reporter,b.name sender,c.name recipient,m.text,r.created FROM dm_reports r JOIN direct_messages m ON m.id=r.message_id JOIN users a ON a.id=r.reporter JOIN users b ON b.id=m.sender JOIN users c ON c.id=m.recipient ORDER BY r.id DESC LIMIT 100')});
  }
  if(req.method==='GET'&&p==='/api/admin'){
   if(!isAdmin(s))return reply(403,{error:'Accès administrateur requis.'});
   return reply(200,{users:all('SELECT u.name,coalesce(m.banned_until,0) banned_until FROM users u LEFT JOIN moderation m ON u.id=m.user_id ORDER BY u.name')});
  }
  if(req.method==='GET'&&p==='/api/developer'){
   if(!isAdmin(s))return reply(403,{error:'Accès administrateur requis.'});
   return reply(200,{draft:get('SELECT title,details,updated FROM developer_draft WHERE id=1')||null,
    counts:{games:builtins.length+get('SELECT count(*) n FROM games').n,users:get('SELECT count(*) n FROM users').n,
     plays:get('SELECT count(*) n FROM plays').n},catalog:builtins});
  }
  if(req.method==='GET'&&p==='/api/world'){
   if(!s.uid)return reply(401,{error:'Connecte-toi pour sauvegarder ton monde.'});
   let row=get('SELECT data FROM worlds WHERE user_id=?',s.uid);return reply(200,{world:row?JSON.parse(row.data):null});
  }
  if(req.method==='GET'&&p==='/api/streamer'){
   let channel=s.uid?get('SELECT name,bio FROM channels WHERE user_id=?',s.uid)||null:null;
   let videos=all('SELECT v.id,v.title,v.mime,v.bytes,v.created,v.user_id,c.name channel FROM videos v JOIN channels c ON c.user_id=v.user_id ORDER BY v.created DESC LIMIT 100')
    .map(v=>({id:v.id,title:v.title,mime:v.mime,bytes:v.bytes,created:v.created,channel:v.channel,mine:v.user_id===s.uid}));
   return reply(200,{channel,videos});
  }
  if(req.method==='GET'&&p==='/api/admin/family'){
   if(!isAdmin(s))return reply(403,{error:'Accès administrateur requis.'});
   return reply(200,{children:all('SELECT u.id,u.name,f.minutes FROM family_profiles f JOIN users u ON u.id=f.user_id WHERE f.child=1 ORDER BY u.name')
    .filter(u=>familyProfile(u.id)?.child)});
  }
  if(req.method!=='POST')return reply(404,{error:'Introuvable.'});
  if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply(403,{error:'Origine refusée.'});
  if(p==='/api/videos'&&(!s.uid||!get('SELECT 1 FROM channels WHERE user_id=?',s.uid)))return reply(403,{error:'Crée une chaîne avant de publier.'});
  let chunks=[],size=0,max=p==='/api/videos'?12*1024*1024:32*1024*1024;
  for await(let chunk of req){size+=chunk.length;if(size>max)fail(p==='/api/videos'?'Maximum 12 Mo par vidéo.':'Maximum 32 Mo.');chunks.push(chunk)}
  let raw=Buffer.concat(chunks),d=['/api/import','/api/videos'].includes(p)?{}:JSON.parse(raw.toString()||'{}');dirty=true;let playInfo=null;
  if(p==='/api/admin/access'){
   verifyAdminCode(req,d.code);
   let uid=adminAccount();run('DELETE FROM admins WHERE token=?',s.t);setSession(s,uid);
   run('INSERT OR REPLACE INTO admins VALUES(?,?)',s.t,now()+3600);
  }else if(p==='/api/proprio/access'){
   let addr=req.socket.remoteAddress,attempt=get('SELECT * FROM proprio_attempts WHERE address=?',addr);
   if(attempt?.until>now()&&attempt.count>=5)fail('Trop de tentatives. Réessaie dans 10 minutes.');
   if(d.step==='code'){
    let expected=String(process.env.MAMAGAME_PROPRIO_CODE||'');
    if(!expected)fail('Configure le code Proprio dans les variables d’environnement.');
    if(hash(String(d.code||''))!==hash(expected)){
     run('INSERT OR REPLACE INTO proprio_attempts VALUES(?,?,?)',addr,attempt?.until>now()?attempt.count+1:1,now()+600);fail('Code Proprio incorrect.');
    }
    run('INSERT OR REPLACE INTO proprio_challenges VALUES(?,?)',s.t,now()+300);
    return await reply(200,{challenge:true});
   }
   if(d.step!=='birth'||!get('SELECT 1 FROM proprio_challenges WHERE session=? AND expires>?',s.t,now()))fail('Recommence la connexion Proprio.');
   let expectedBirth=String(process.env.MAMAGAME_PROPRIO_BIRTH_DATE||'');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(expectedBirth))fail('Configure la date de naissance Proprio dans les variables d’environnement.');
   if(String(d.birth||'')!==expectedBirth){
    run('INSERT OR REPLACE INTO proprio_attempts VALUES(?,?,?)',addr,attempt?.until>now()?attempt.count+1:1,now()+600);fail('Date de naissance incorrecte.');
   }
   run('DELETE FROM proprio_challenges WHERE session=?',s.t);
   run('DELETE FROM proprio_attempts WHERE address=?',addr);
   s.proprioToken=token();s.proprioCookie=s.proprioToken;
   run('INSERT INTO proprio_rooms VALUES(?,0)',s.proprioToken);
  }else if(p==='/api/proprio/lock'){
   if(s.proprioToken)run('DELETE FROM proprio_rooms WHERE token=?',s.proprioToken);
   s.proprioToken=null;s.clearProprioCookie=true;
  }else if(p==='/api/register'||p==='/api/login'){
   let name=String(d.name||'').trim(),pw=String(d.password||'');
   if(!/^[\p{L}\p{N}_-]{3,24}$/u.test(name)||pw.length<8||pw.length>128)fail('Pseudo de 3 à 24 caractères, mot de passe de 8 caractères minimum.');
   let uid;
   if(p==='/api/register'){
    if(get('SELECT 1 FROM users WHERE name=?',name))fail('Ce pseudo existe déjà.');
    db.exec('BEGIN');try{
     let salt=randomBytes(16);uid=Number(run('INSERT INTO users(name,salt,password) VALUES(?,?,?)',name,salt,digest(pw,salt)).lastInsertRowid);
     setFamily(uid,d.birth,d.parentPin,d.minutes);db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e}
   }else{
    let u=get('SELECT * FROM users WHERE name=?',name);
    if(!u||!timingSafeEqual(Buffer.from(u.password),digest(pw,u.salt)))fail('Pseudo ou mot de passe incorrect.');
    uid=u.id;
   }
   if(!s.uid){let a=actor(s),b='u:'+uid;run('INSERT OR IGNORE INTO likes SELECT ?,game FROM likes WHERE actor=?',b,a);run('DELETE FROM likes WHERE actor=?',a);run('UPDATE plays SET actor=? WHERE actor=?',b,a)}
   setSession(s,uid);bindChild(s);
  }else if(p==='/api/logout'){run('DELETE FROM admins WHERE token=?',s.t);setSession(s,null)}
  else if(['/api/like','/api/play','/api/score'].includes(p)){
   let id=d.game;if(typeof id!=='string'||(!builtins.includes(id)&&!get('SELECT 1 FROM games WHERE id=?',id)))fail('Jeu introuvable.');
   if(p==='/api/like'){let a=actor(s);if(get('SELECT 1 FROM likes WHERE actor=? AND game=?',a,id))run('DELETE FROM likes WHERE actor=? AND game=?',a,id);else run('INSERT INTO likes VALUES(?,?)',a,id)}
   if(p==='/api/play')run('INSERT INTO plays(actor,game) VALUES(?,?)',actor(s),id);
   if(p==='/api/score'&&s.uid){let n=Math.max(0,Math.min(1000000,Math.floor(Number(d.score)||0)));run('INSERT INTO scores VALUES(?,?,?) ON CONFLICT(user_id,game) DO UPDATE SET score=max(score,excluded.score)',s.uid,id,n)}
  }else if(p==='/api/import'){
   if(!s.uid)fail('Connecte-toi pour importer un jeu.');
   let title=decodeURIComponent(req.headers['x-game-title']||'').trim().slice(0,60),filename=decodeURIComponent(req.headers['x-file-name']||'').toLowerCase();
   if(!title)fail('Ajoute un nom au jeu.');
   let files=/\.html?$/.test(filename)?[['index.html',raw]]:filename.endsWith('.zip')?unzip(raw):fail('Choisis un fichier HTML ou ZIP.');
   let entries=files.map(f=>f[0]).filter(n=>/\.html?$/i.test(n)).sort((a,b)=>(path.posix.basename(a).toLowerCase()!=='index.html')-(path.posix.basename(b).toLowerCase()!=='index.html')||a.split('/').length-b.split('/').length);
   if(!entries.length)fail('Une page HTML est nécessaire.');
   let id=randomBytes(12).toString('hex'),base=path.join(data,'uploads',id);
   for(let [n,b] of files){let dest=path.resolve(base,n);if(!dest.startsWith(base+path.sep))fail('Chemin interdit.');mkdirSync(path.dirname(dest),{recursive:true});writeFileSync(dest,b)}
   run('INSERT INTO games VALUES(?,?,?,?)',id,title,s.uid,entries[0]);
  }else if(p==='/api/chat'){
   if(!s.uid)fail('Connecte-toi pour discuter.');
   let mod=get('SELECT * FROM moderation WHERE user_id=?',s.uid);
   if(mod?.banned_until>now())fail('Discussion temporairement suspendue.');
   let msg=String(d.text||'').trim();if(!msg||msg.length>400)fail('Message de 1 à 400 caractères.');
   let norm=msg.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
   if(/\b(merde|putain|connard|connasse|salope|encule|batard|fdp|pute|idiot|imbecile|fuck|shit|bitch)\b/.test(norm)){
    let strikes=(mod?.strikes||0)+1,until=now()+Math.min(86400,600*2**Math.min(strikes-1,8));
    run('INSERT INTO moderation VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET strikes=excluded.strikes,banned_until=excluded.banned_until',s.uid,strikes,until);
    fail('Insulte détectée. Discussion suspendue temporairement.');
   }
   let last=get('SELECT created FROM messages WHERE user_id=? ORDER BY id DESC LIMIT 1',s.uid);
   if(last&&now()-last.created<2)fail('Attends un instant avant le prochain message.');
   run('INSERT INTO messages(user_id,text,created) VALUES(?,?,?)',s.uid,msg,now());
  }else if(p==='/api/dm/send'||p==='/api/dm/read'||p==='/api/dm/block'||p==='/api/dm/report'){
   if(!s.uid)fail('Connecte-toi pour utiliser les messages privés.');
   if(p==='/api/dm/report'){
    let m=get('SELECT * FROM direct_messages WHERE id=? AND recipient=?',Number(d.id)||0,s.uid);
    if(!m)fail('Message introuvable.');
    run('INSERT OR IGNORE INTO dm_reports(reporter,message_id,created) VALUES(?,?,?)',s.uid,m.id,now());
   }else{
    let other=get('SELECT id FROM users WHERE name=?',String(d.name||'').trim());
    if(!other||other.id===s.uid)fail('Membre introuvable.');
    if(p==='/api/dm/read')run('UPDATE direct_messages SET read_at=? WHERE sender=? AND recipient=? AND read_at=0',now(),other.id,s.uid);
    if(p==='/api/dm/block'){
     if(d.block)run('INSERT OR IGNORE INTO dm_blocks VALUES(?,?)',s.uid,other.id);
     else run('DELETE FROM dm_blocks WHERE owner=? AND other=?',s.uid,other.id);
    }
    if(p==='/api/dm/send'){
     if(get('SELECT 1 FROM dm_blocks WHERE (owner=? AND other=?) OR (owner=? AND other=?)',s.uid,other.id,other.id,s.uid))fail('Envoi bloqué pour cette conversation.');
     if((get('SELECT banned_until FROM moderation WHERE user_id=?',s.uid)?.banned_until||0)>now())fail('Discussion temporairement suspendue.');
     let msg=String(d.text||'').trim();if(!msg||msg.length>400)fail('Message de 1 à 400 caractères.');
     let norm=msg.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
     if(/\b(merde|putain|connard|connasse|salope|encule|batard|fdp|pute|idiot|imbecile|fuck|shit|bitch)\b/.test(norm))fail('Message refusé. Reste respectueux.');
     let last=get('SELECT created FROM direct_messages WHERE sender=? ORDER BY id DESC LIMIT 1',s.uid);
     if(last&&now()-last.created<2)fail('Attends un instant avant le prochain message.');
     run('INSERT INTO direct_messages(sender,recipient,text,created) VALUES(?,?,?,?)',s.uid,other.id,msg,now());
    }
   }
  }else if(p==='/api/family/setup'){
   if(!s.uid||familyProfile(s.uid)||s.uid===get('SELECT user_id FROM admin_identity WHERE id=1')?.user_id)fail('Profil déjà configuré ou accès refusé.');
   setFamily(s.uid,d.birth,d.parentPin,d.minutes);bindChild(s);
  }else if(p==='/api/family/limit'){
   let uid=isAdmin(s)&&Number.isInteger(d.userId)?d.userId:s.uid,f=familyProfile(uid);
   if(!f?.child)fail('Compte enfant introuvable.');
   if(!isAdmin(s)){
    let key='parent:'+uid,attempt=get('SELECT * FROM attempts WHERE address=?',key);
    if(attempt?.until>now()&&attempt.count>=5)fail('Trop de tentatives. Réessaie dans 10 minutes.');
    let pin=String(d.parentPin||''),ok=/^\d{4,8}$/.test(pin)&&f.parent_hash&&timingSafeEqual(Buffer.from(f.parent_hash),digest(pin,f.parent_salt));
    if(!ok){run('INSERT OR REPLACE INTO attempts VALUES(?,?,?)',key,attempt?.until>now()?attempt.count+1:1,now()+600);fail('Code parental incorrect.')}
    run('DELETE FROM attempts WHERE address=?',key);
   }
   let minutes=Number(d.minutes);if(!Number.isInteger(minutes)||minutes<0||minutes>180)fail('Limite de 0 à 180 minutes.');
   run('UPDATE family_profiles SET minutes=? WHERE user_id=?',minutes,uid);
  }else if(p==='/api/play/start'){
   let id=String(d.game||'');if(!builtins.includes(id)&&!get('SELECT 1 FROM games WHERE id=?',id))fail('Jeu introuvable.');
   playInfo=startPlay(s);run('INSERT INTO plays(actor,game) VALUES(?,?)',actor(s),id);
  }else if(p==='/api/play/ping'||p==='/api/play/end'){
   playInfo=updatePlay(s,d.token,p==='/api/play/end');
  }else if(p==='/api/channel'){
   if(!s.uid)fail('Connecte-toi pour créer une chaîne.');
   let name=String(d.name||'').trim(),bio=String(d.bio||'').trim();
   if(!/^[\p{L}\p{N} _-]{3,32}$/u.test(name)||bio.length>160)fail('Nom de 3 à 32 caractères et description de 160 caractères maximum.');
   let other=get('SELECT user_id FROM channels WHERE name=?',name);if(other&&other.user_id!==s.uid)fail('Ce nom de chaîne existe déjà.');
   run('INSERT INTO channels VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET name=excluded.name,bio=excluded.bio',s.uid,name,bio);
  }else if(p==='/api/videos'){
   let title=decodeURIComponent(req.headers['x-video-title']||'').trim(),mime=String(req.headers['content-type']||'').split(';')[0].toLowerCase();
   if(!title||title.length>80||!raw.length)fail('Ajoute un titre de 80 caractères maximum et une vidéo.');
   let webm=mime==='video/webm'&&raw.length>=4&&raw.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
   let mp4=mime==='video/mp4'&&raw.length>=12&&raw.toString('ascii',4,8)==='ftyp';
   if(!webm&&!mp4)fail('Choisis une vidéo WebM ou MP4 valide.');
   let totals=get('SELECT count(*) n,coalesce(sum(bytes),0) bytes FROM videos'),mine=get('SELECT count(*) n FROM videos WHERE user_id=?',s.uid).n;
   if(mine>=5||totals.n>=100||totals.bytes+raw.length>150*1024*1024)fail('Limite de stockage atteinte. Retire une ancienne vidéo.');
   let id=randomBytes(16).toString('hex');await putVideo(id,raw,mime);
   run('INSERT INTO videos VALUES(?,?,?,?,?,?)',id,s.uid,title,mime,raw.length,now());
  }else if(p==='/api/videos/remove'){
   let v=get('SELECT user_id FROM videos WHERE id=?',String(d.id||''));
   if(!v||v.user_id!==s.uid&&!isAdmin(s))fail('Suppression non autorisée.');
   await removeVideo(String(d.id));run('DELETE FROM videos WHERE id=?',String(d.id));
  }else if(p==='/api/world'){
   if(!s.uid)fail('Connecte-toi pour sauvegarder ton monde.');
   let w=d.world;
   let size=w?.cells?.length===144?12:24;
   if(!w||!Array.isArray(w.cells)||![144,576].includes(w.cells.length)||!w.cells.every(a=>Array.isArray(a)&&a.length<=4&&a.every(v=>Number.isInteger(v)&&v>=1&&v<=5))
    ||!Number.isInteger(w.x)||w.x<0||w.x>=size||!Number.isInteger(w.z)||w.z<0||w.z>=size)fail('Monde invalide.');
   run('INSERT OR REPLACE INTO worlds VALUES(?,?,?)',s.uid,JSON.stringify({cells:w.cells,x:w.x,z:w.z}),now());
  }else if(p==='/api/developer/draft'){
   if(!isAdmin(s))fail('Accès administrateur requis.');
   let title=String(d.title||'').trim(),details=String(d.details||'').trim();
   if(!title||title.length>100||details.length>5000)fail('Ajoute un titre de 100 caractères maximum et une description de 5 000 caractères maximum.');
   run('INSERT OR REPLACE INTO developer_draft VALUES(1,?,?,?)',title,details,now());
  }else if(p==='/api/admin/login'){
   if(!s.uid)fail('Connecte-toi d’abord.');
   let addr=req.socket.remoteAddress,attempt=get('SELECT * FROM attempts WHERE address=?',addr);
   if(attempt?.until>now()&&attempt.count>=5)fail('Trop de tentatives. Réessaie dans 10 minutes.');
   let expected=adminHash();
   if(hash(String(d.code||''))!==expected){run('INSERT OR REPLACE INTO attempts VALUES(?,?,?)',addr,attempt?.until>now()?attempt.count+1:1,now()+600);fail('Code incorrect.')}
   run('DELETE FROM attempts WHERE address=?',addr);run('INSERT OR REPLACE INTO admins VALUES(?,?)',s.t,now()+3600);
  }else if(p.startsWith('/api/admin/')){
   if(!isAdmin(s))fail('Accès administrateur requis.');
   if(p==='/api/admin/ban'){
    let u=get('SELECT id FROM users WHERE name=?',String(d.name||''));if(!u)fail('Compte introuvable.');
    run('INSERT INTO moderation VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET banned_until=excluded.banned_until',u.id,0,d.unban?0:now()+86400);
   }else if(p==='/api/admin/publish'){
    let text=String(d.text||'').trim();if(!text||text.length>1000)fail('Annonce de 1 à 1 000 caractères.');
    run('INSERT INTO announcements(text,created) VALUES(?,?)',text,now());
   }else fail('Action inconnue.');
  }else fail('Action inconnue.');
  if(p==='/api/play/ping'||p==='/api/play/end')return await reply(200,{play:playInfo});
  await reply(200,{...state(s),...(playInfo?{play:playInfo}:{})});
 }catch(e){if(!res.headersSent)await reply(400,{error:e.message||'Erreur.'});else res.end()}
}
const port=Number(process.env.PORT||8765);
await save(data);
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('MamaGame : port '+port));
