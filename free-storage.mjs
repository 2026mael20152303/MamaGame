import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
const url=(process.env.SUPABASE_URL||'').replace(/\/$/,'');
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket='mamagame-private',object='state.json.gz',limit=40*1024*1024;
const headers=()=>key?.startsWith('sb_secret_') ? {apikey:key} : {apikey:key,Authorization:'Bearer '+key};
async function call(endpoint,opts={}){
 return fetch(url+'/storage/v1/'+endpoint,{...opts,headers:{...headers(),...opts.headers},signal:AbortSignal.timeout(60000)});
}
export async function putVideo(id,body,mime){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Vidéo invalide.');
 let r=await call('object/'+bucket+'/videos/'+id,{method:'POST',headers:{'Content-Type':mime},body});
 if(!r.ok)throw Error('Stockage vidéo indisponible ou plein.');
}
export async function getVideo(id,range){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Vidéo invalide.');
 return call('object/authenticated/'+bucket+'/videos/'+id,{headers:range?{Range:range}:{}});
}
export async function removeVideo(id){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Vidéo invalide.');
 let r=await call('object/'+bucket,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:['videos/'+id]})});
 if(!r.ok)throw Error('Suppression vidéo indisponible.');
}
export async function restore(data){
 if(!url||!key||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url))throw Error('Configure SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY.');
 let b=await call('bucket/'+bucket);
 if(!b.ok){
  if(b.status===401||b.status===403)throw Error('Supabase refuse la clé serveur (HTTP '+b.status+'). Vérifie la clé secrète du même projet.');
  throw Error('Impossible de vérifier le dossier privé '+bucket+' (HTTP '+b.status+'). Vérifie le nom du dossier et le projet Supabase.');
 }
 if((await b.json()).public)throw Error('Le bucket doit être privé.');
 let r=await call('object/authenticated/'+bucket+'/'+object);
 if(!r.ok){
  let msg=await r.text();
  if((r.status===400||r.status===404)&&/not found|not_found|does not exist/i.test(msg))return;
  throw Error('Impossible de lire la sauvegarde Supabase.');
 }
 let packed=Buffer.from(await r.arrayBuffer());
 if(packed.length>limit)throw Error('Sauvegarde trop volumineuse.');
 let snap=JSON.parse(gunzipSync(packed,{maxOutputLength:80*1024*1024}).toString());
 for(let [name,b64] of Object.entries(snap)){
  if(name!=='mamagame.sqlite'&&(!name.startsWith('uploads/')||name.split('/').some(x=>!x||x==='..'||x==='.'||x.includes('\\')||x.includes(':'))))throw Error('Chemin de sauvegarde invalide.');
  let dest=path.join(data,name);mkdirSync(path.dirname(dest),{recursive:true});writeFileSync(dest,Buffer.from(b64,'base64'));
 }
}
export async function save(data){
 let snap={};
 function visit(dir,prefix=''){
  if(!existsSync(dir))return;
  for(let entry of readdirSync(dir,{withFileTypes:true})){
   let name=prefix+entry.name,full=path.join(dir,entry.name);
   if(entry.isDirectory())visit(full,name+'/');
   else if(entry.isFile()&&(name==='mamagame.sqlite'||name.startsWith('uploads/')))snap[name]=readFileSync(full).toString('base64');
  }
 }
 visit(data);
 let packed=gzipSync(Buffer.from(JSON.stringify(snap)));
 if(packed.length>limit)throw Error('Limite de sauvegarde gratuite atteinte.');
 let r=await call('object/'+bucket+'/'+object,{method:'POST',headers:{'Content-Type':'application/gzip','x-upsert':'true'},body:packed});
 if(!r.ok)throw Error('Sauvegarde Supabase indisponible.');
}
