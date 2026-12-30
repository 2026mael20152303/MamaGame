// Enregistrement local des parties et espace vidéo de la communauté.
let activeRecording=null,recordings=[],streamerRequest=0,streamerFilter='';
function resetRecordButton(){let b=$('recordGame');if(b){b.textContent='● Enregistrer';b.classList.remove('recording')}}
function toggleGameRecording(){
 if(activeRecording){stopGameRecording();return}
 if(!engine?.canvas?.captureStream||typeof MediaRecorder==='undefined'){toast('L’enregistrement vidéo n’est pas disponible dans ce navigateur.');return}
 if(recordings.length>=3){toast('Garde ou retire tes enregistrements dans Streamer avant de continuer.');return}
 try{
  let mime=['video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
  if(!mime)throw Error('format');
  let stream=engine.canvas.captureStream(20),rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1500000});
  let chunks=[],size=0,title=getGame(current)?.title||'Ma partie',timer;
  activeRecording={rec,stream,timer:null};
  rec.ondataavailable=ev=>{if(ev.data.size){chunks.push(ev.data);size+=ev.data.size;if(size>10*1024*1024)stopGameRecording()}};
  rec.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());
   if(size>0){let blob=new Blob(chunks,{type:rec.mimeType||mime}),url=URL.createObjectURL(blob);
    recordings.push({blob,url,title:'Ma partie de '+title});toast('Vidéo prête dans l’espace Streamer.');
    if(page==='streamer')renderStreamer();
   }
  };
  rec.onerror=()=>{stopGameRecording();toast('Enregistrement interrompu.')};
  rec.start(1000);timer=setTimeout(stopGameRecording,45000);activeRecording.timer=timer;
  $('recordGame').textContent='■ Arrêter';$('recordGame').classList.add('recording');toast('Enregistrement de la partie, sans micro.');
 }catch(err){activeRecording?.stream?.getTracks().forEach(t=>t.stop());activeRecording=null;resetRecordButton();toast('Impossible d’enregistrer dans ce navigateur.')}
}
function stopGameRecording(){
 if(!activeRecording)return;
 let a=activeRecording;activeRecording=null;clearTimeout(a.timer);
 if(a.rec.state!=='inactive')a.rec.stop();else a.stream.getTracks().forEach(t=>t.stop());
 resetRecordButton();
}
function videoMime(blob){
 let t=(blob.type||'').split(';')[0].toLowerCase();
 return t==='video/webm'||t==='video/mp4'?t:'';
}
function removeRecording(i){
 let item=recordings[i];if(!item||!confirm('Retirer cet enregistrement temporaire ?'))return;
 URL.revokeObjectURL(item.url);recordings.splice(i,1);renderStreamer();
}
async function renderStreamer(){
 let root=$('streamer'),request=++streamerRequest;
 root.innerHTML='<h2>Espace streamer</h2><p class="sub">Chaînes et vidéos de la communauté.</p><div class="panel">Chargement…</div>';
 try{
  let r=await fetch('/api/streamer'),j=await r.json();if(!r.ok)throw Error(j.error);if(request!==streamerRequest||page!=='streamer')return;
  let channel=j.channel;
  root.innerHTML='<h2>Espace streamer</h2><p class="sub">Crée ta chaîne et partage tes vidéos avec la communauté.</p><div class="stream-banner"><div><h3>Studio vidéo</h3><p>Enregistre une partie depuis le bouton ● Enregistrer du jeu, puis retrouve-la ici.</p></div><span>▶</span></div><div id="studio"></div><div id="localClips"></div><div class="section-head"><div><h2>Vidéos de la communauté</h2><p class="sub" id="streamFilter"></p></div></div><div id="videoGrid" class="video-grid"></div>';
  let studio=$('studio');
  if(!state.user)studio.innerHTML='<div class="panel"><h3>Créer ma chaîne</h3><p class="muted">Connecte-toi pour publier. Tu peux enregistrer une partie avant de te connecter.</p><button class="primary" onclick="go(\'account\')">Se connecter</button></div>';
  else{
   studio.innerHTML='<div class="panel"><h3>'+(channel?'Ma chaîne':'Créer ma chaîne')+'</h3><form id="channelForm" class="form"><label class="field">Nom public de la chaîne<input name="name" minlength="3" maxlength="32" required></label><label class="field">Description publique<textarea name="bio" maxlength="160" rows="2"></textarea></label><button class="secondary">'+(channel?'Enregistrer la chaîne':'Créer ma chaîne')+'</button></form></div>'+
    (channel?'<div class="panel"><h3>Publier une vidéo</h3><p class="muted">WebM ou MP4, 12 Mo maximum. Les vidéos publiées sont visibles par tous. Utilise des vidéos que tu as le droit de partager.</p><form id="videoForm" class="form"><label class="field">Titre public<input name="title" maxlength="80" required></label><label class="field">Fichier vidéo<input name="file" type="file" accept="video/webm,video/mp4"></label><p class="muted" id="selectedClip">Choisis un fichier ou un enregistrement ci-dessous.</p><video id="clipPreview" controls class="clip-preview" hidden></video><button class="primary">Publier publiquement</button></form></div>':'');
   let form=$('channelForm');form.elements.name.value=channel?.name||'';form.elements.bio.value=channel?.bio||'';
   form.onsubmit=async e=>{e.preventDefault();try{state=await api('/api/channel',Object.fromEntries(new FormData(form)));toast('Chaîne enregistrée.');renderStreamer()}catch(err){}};
  }
  let chosen=null,previewURL=null;
  function choose(blob,url,title){
   chosen=blob;let preview=$('clipPreview');if(!preview)return;
   if(previewURL)URL.revokeObjectURL(previewURL);previewURL=url?null:URL.createObjectURL(blob);
   preview.src=url||previewURL;preview.hidden=false;$('selectedClip').textContent='Vidéo sélectionnée · '+(blob.size/1024/1024).toFixed(1)+' Mo';
   if(title)$('videoForm').elements.title.value=title;
  }
  let vf=$('videoForm');
  if(vf){
   vf.elements.file.onchange=()=>{let file=vf.elements.file.files[0];if(file)choose(file,null,file.name.replace(/\.[^.]+$/,''))};
   vf.onsubmit=async e=>{e.preventDefault();if(!chosen||!videoMime(chosen)||chosen.size>12*1024*1024){toast('Choisis une vidéo WebM ou MP4 de 12 Mo maximum.');return}
    let b=vf.querySelector('button');b.disabled=true;b.textContent='Publication…';
    try{await api('/api/videos',{}, {headers:{'Content-Type':videoMime(chosen),'X-Video-Title':encodeURIComponent(vf.elements.title.value.trim())},body:chosen});
     if(previewURL)URL.revokeObjectURL(previewURL);toast('Vidéo publiée.');streamerFilter='';renderStreamer();
    }catch(err){b.disabled=false;b.textContent='Publier publiquement'}
   };
  }
  $('localClips').innerHTML=recordings.length?'<div class="panel"><h3>Mes enregistrements temporaires</h3><p class="muted">Télécharge-les avant de fermer cette page, ou publie-les sur ta chaîne.</p>'+recordings.map((v,i)=>'<div class="rankrow"><strong>'+esc(v.title)+'</strong><button class="secondary" data-choose="'+i+'">Préparer</button><a class="play" href="'+v.url+'" download="partie-'+(i+1)+(videoMime(v.blob)==='video/mp4'?'.mp4':'.webm')+'">Télécharger</a><button class="plain" data-discard="'+i+'">Retirer</button></div>').join('')+'</div>':'';
  $('localClips').onclick=e=>{let b=e.target.closest('button');if(!b)return;
   if(b.dataset.discard!==undefined){removeRecording(Number(b.dataset.discard));return}
   if(b.dataset.choose!==undefined){let v=recordings[Number(b.dataset.choose)];if(!vf){toast('Connecte-toi et crée une chaîne pour publier.');return}vf.elements.file.value='';choose(v.blob,v.url,v.title);vf.scrollIntoView({behavior:'smooth'})}
  };
  renderVideoGrid(j.videos);
 }catch(err){if(request===streamerRequest)root.innerHTML='<h2>Espace streamer</h2><p class="muted">'+esc(err.message)+'</p><button class="secondary" onclick="renderStreamer()">Réessayer</button>'}
}
function renderVideoGrid(videos){
 let list=streamerFilter?videos.filter(v=>v.channel===streamerFilter):videos;
 $('streamFilter').innerHTML=streamerFilter?'Chaîne : '+esc(streamerFilter)+' <button class="plain" id="allVideos">Toutes les vidéos</button>':'Les dernières publications.';
 if($('allVideos'))$('allVideos').onclick=()=>{streamerFilter='';renderStreamer()};
 $('videoGrid').innerHTML=list.length?list.map(v=>'<article class="video-card"><video controls playsinline preload="none" src="/api/videos/'+v.id+'"></video><div class="video-info"><h3>'+esc(v.title)+'</h3><button class="plain" data-channel="'+esc(v.channel)+'">'+esc(v.channel)+'</button><p class="muted">'+new Date(v.created*1000).toLocaleDateString('fr-FR')+'</p>'+(v.mine||state.admin?'<button class="plain" data-remove="'+v.id+'">Supprimer</button>':'')+'</div></article>').join(''):'<p class="muted">Aucune vidéo publiée pour le moment.</p>';
 $('videoGrid').onclick=async e=>{let b=e.target.closest('button');if(!b)return;
  if(b.dataset.channel!==undefined){streamerFilter=b.dataset.channel;renderStreamer()}
  if(b.dataset.remove&&confirm('Supprimer définitivement cette vidéo publiée ?')){try{state=await api('/api/videos/remove',{id:b.dataset.remove});toast('Vidéo supprimée.');renderStreamer()}catch(err){}}
 };
}
