let dmPeer='',dmStamp='',dmVersion=0,dmBlocked=false;
function renderMessages(){
 let el=$('messages');dmVersion++;dmStamp='';
 if(!state.user){el.innerHTML='<h2>Messages privés</h2><p class="sub">Discute avec les membres de MamaGame.</p><div class="panel"><button class="primary" onclick="go(\'account\')">Se connecter</button></div>';return}
 el.innerHTML='<h2>Messages privés</h2><p class="sub">Les conversations sont visibles par leurs participants. Un message signalé peut être lu par un administrateur.</p><div class="panel"><form id="dmFind" class="form"><label class="field">Pseudo exact du membre<input name="name" required minlength="3" maxlength="24" autocomplete="off"></label><button class="secondary">Ouvrir une conversation</button></form></div><div class="dm-layout"><div class="panel"><h3>Conversations</h3><div id="dmThreads"></div></div><div class="panel"><div id="dmHead"></div><div id="dmLog" class="chatlog"></div><form id="dmSend" class="form"><label class="field">Ton message<input name="text" maxlength="400" required placeholder="Écris ton message…"></label><button class="primary">Envoyer</button></form></div></div>';
 $('dmFind').onsubmit=async e=>{e.preventDefault();await openDm(e.target.elements.name.value.trim())};
 $('dmSend').onsubmit=async e=>{e.preventDefault();if(!dmPeer)return;try{await api('/api/dm/send',{name:dmPeer,text:e.target.elements.text.value});e.target.reset();await loadDm()}catch(err){}};
 if(dmPeer)openDm(dmPeer);else loadDm();
}
async function openDm(name){
 if(!name)return;let v=++dmVersion;
 try{let r=await fetch('/api/dm?with='+encodeURIComponent(name)),j=await r.json();if(!r.ok)throw Error(j.error);if(v!==dmVersion||page!=='messages')return;
  dmPeer=j.other;dmStamp='';await api('/api/dm/read',{name:dmPeer});await loadDm();
 }catch(e){toast(e.message)}
}
async function loadDm(){
 if(page!=='messages'||!state.user||!$('dmThreads'))return;
 let peer=dmPeer,v=dmVersion;
 try{let r=await fetch('/api/dm'+(peer?'?with='+encodeURIComponent(peer):'')),j=await r.json();if(!r.ok||v!==dmVersion||page!=='messages')return;
  let threads=$('dmThreads');threads.innerHTML=j.threads.map(t=>'<button class="plain dm-thread" data-peer="'+esc(t.name)+'">'+esc(t.name)+(t.unread?' · '+t.unread+' nouveau(x)':'')+'</button>').join('')||'<p class="muted">Aucune conversation.</p>';
  threads.onclick=e=>{let b=e.target.closest('[data-peer]');if(b)openDm(b.dataset.peer)};
  if(!peer){$('dmHead').textContent='Choisis une conversation.';$('dmSend').hidden=true;$('dmLog').hidden=true;return}
  dmBlocked=j.blocked;
  let head=$('dmHead');head.innerHTML='<h3>'+esc(j.other)+'</h3><button class="plain" id="dmBlock">'+(dmBlocked?'Débloquer':'Bloquer')+'</button>';
  $('dmBlock').onclick=async()=>{try{await api('/api/dm/block',{name:peer,block:!dmBlocked});await loadDm()}catch(e){}};
  $('dmSend').hidden=dmBlocked;$('dmLog').hidden=false;
  let stamp=JSON.stringify(j.messages),log=$('dmLog');
  if(stamp!==dmStamp){let near=log.scrollHeight-log.scrollTop-log.clientHeight<50;log.innerHTML=j.messages.map(m=>'<div class="bubble"><b>'+(m.mine?'Moi':esc(j.other))+' · '+new Date(m.created*1000).toLocaleString('fr-FR')+'</b>'+esc(m.text)+(!m.mine?' <button class="plain dm-report" data-id="'+m.id+'">Signaler</button>':'')+'</div>').join('')||'<p class="muted">Écris le premier message.</p>';
   log.onclick=async e=>{let b=e.target.closest('[data-id]');if(b&&confirm('Signaler ce message à un administrateur ?')){try{await api('/api/dm/report',{id:Number(b.dataset.id)});toast('Message signalé.')}catch(err){}}};
   if(near||!dmStamp)log.scrollTop=log.scrollHeight;dmStamp=stamp;
  }
  if(j.messages.some(m=>!m.mine&&!m.read_at)){await api('/api/dm/read',{name:peer})}
 }catch(e){}
}
async function pollMessages(){
 if(!state.user)return;
 try{let r=await fetch('/api/dm/unread'),j=await r.json();state.unread=j.unread||0;
  let b=[...$('nav').querySelectorAll('button')].find(x=>x.textContent.startsWith('Messages'));if(b)b.textContent='Messages'+(state.unread?' ('+state.unread+')':'');
  if(page==='messages')await loadDm();
 }catch(e){}
}
setInterval(pollMessages,15000);
async function renderDmReports(){
 try{let r=await fetch('/api/admin/dm-reports');if(!r.ok)return;let j=await r.json(),el=$('adminContent');if(!el)return;
  el.insertAdjacentHTML('beforeend','<hr><h3>Messages signalés</h3><div>'+ (j.reports.map(x=>'<div class="bubble"><b>'+esc(x.sender)+' → '+esc(x.recipient)+'</b>'+esc(x.text)+'<p class="muted">Signalé par '+esc(x.reporter)+'</p></div>').join('')||'<p class="muted">Aucun signalement.</p>')+'</div>');
 }catch(e){}
}
