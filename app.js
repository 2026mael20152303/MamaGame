function renderAccount(){
 const el=$('accountView');
 if(state.user){
  el.innerHTML='<h2>Mon compte</h2><p class="sub">Bienvenue, '+esc(state.user)+' !</p><div class="panel"><h3>Mes meilleurs scores</h3>'+(Object.entries(state.scores).map(([id,n])=>'<div class="rankrow"><strong>'+esc(getGame(id)?.title||id)+'</strong><span>'+n+' pts</span></div>').join('')||'<p class="muted">Joue à un jeu pour enregistrer ton premier score.</p>')+'</div><div class="panel"><div class="row"><button class="secondary" onclick="go(\'library\')">Mes jeux et favoris</button><button class="plain" id="adminAccess">Accès administrateur</button><button class="plain" id="logout">Se déconnecter</button></div><div id="adminLogin"></div></div>';
  $('logout').onclick=async()=>{try{state=await api('/api/logout');go('home');toast('Déconnexion réussie.')}catch(e){}};
  $('adminAccess').onclick=()=>{if(state.admin){go('admin');return} $('adminLogin').innerHTML='<form class="form" id="adminForm"><label class="field">Code administrateur<input name="code" type="password" required autocomplete="off"></label><button class="primary">Ouvrir l’espace admin</button></form>';
   $('adminForm').onsubmit=async e=>{e.preventDefault();try{state=await api('/api/admin/login',Object.fromEntries(new FormData(e.target)));go('admin')}catch(err){}}};
 }else{
  el.innerHTML='<h2>Mon compte</h2><p class="sub">Connecte-toi pour retrouver tes scores et tes jeux.</p><div class="panel"><div class="chips"><button id="loginTab" class="chip active">Connexion</button><button id="registerTab" class="chip">Créer un compte</button></div><div id="authForm"></div></div>';
  $('loginTab').onclick=()=>authForm(false);$('registerTab').onclick=()=>authForm(true);authForm(false);
 }
 if(!state.admin){
  el.insertAdjacentHTML('beforeend','<div class="panel"><h3>Compte administrateur MamaPro</h3><button class="secondary" id="openPro">Connexion administrateur</button><div id="proForm"></div></div>');
  $('openPro').onclick=()=>{
   $('proForm').innerHTML='<form class="form" id="proLogin" style="margin-top:12px"><label class="field">Code administrateur<input name="code" type="password" required autocomplete="off"></label><button class="primary">Se connecter à MamaPro</button></form>';
   $('proLogin').onsubmit=async e=>{e.preventDefault();try{state=await api('/api/admin/access',Object.fromEntries(new FormData(e.target)));go('admin');toast('Connexion MamaPro réussie.')}catch(err){}};
  };
 }
 renderFamilyAccount();
}
function authForm(register){
 $('loginTab').classList.toggle('active',!register);$('registerTab').classList.toggle('active',register);
 $('authForm').innerHTML='<form class="form" id="auth"><label class="field">Pseudo<input name="name" required minlength="3" maxlength="24" autocomplete="username"></label><label class="field">Mot de passe<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="'+(register?'new-password':'current-password')+'"></label><button class="primary">'+(register?'Créer mon compte':'Se connecter')+'</button></form>';
 if(register){$('auth').querySelector('button').insertAdjacentHTML('beforebegin',familyFields());bindFamilyFields($('auth'))}
 $('auth').onsubmit=async e=>{e.preventDefault();try{state=await api(register?'/api/register':'/api/login',Object.fromEntries(new FormData(e.target)));go('account');toast(register?'Compte créé !':'Connexion réussie !')}catch(err){}};
}
function renderLibrary(){
 const mine=state.games.filter(g=>g.mine), fav=allGames().filter(g=>state.stats[g.id]?.liked);
 $('library').innerHTML='<h2>Mes jeux</h2><p class="sub">Tes favoris et tes jeux importés.</p><div class="panel"><h3>Importer un jeu PC</h3><p class="muted">Ajoute un jeu web au format HTML ou ZIP. Une archive ZIP doit contenir une page HTML et ses fichiers. Les jeux exécutables .exe ne sont pas pris en charge.</p>'+(state.user?'<form class="form" id="upload"><label class="field">Nom du jeu<input name="title" maxlength="60" required></label><label class="field">Fichier HTML ou ZIP<input name="file" type="file" accept=".html,.htm,.zip" required></label><button class="primary">Importer le jeu</button></form>':'<button class="primary" onclick="go(\'account\')">Se connecter</button>')+'</div><div class="section-head"><h2>Mes imports</h2></div><div class="grid">'+(mine.map(g=>card(getGame(g.id))).join('')||'<p class="muted">Aucun jeu importé.</p>')+'</div><div class="section-head"><h2>Mes favoris</h2></div><div class="grid">'+(fav.map(card).join('')||'<p class="muted">Ajoute un cœur à un jeu pour le retrouver ici.</p>')+'</div>';
 if($('upload')) $('upload').onsubmit=async e=>{e.preventDefault();let f=e.target.file.files[0],title=e.target.title.value;if(!f)return;if(f.size>32*1024*1024){toast('Maximum 32 Mo.');return}try{state=await api('/api/import',{}, {headers:{'Content-Type':'application/octet-stream','X-Game-Title':encodeURIComponent(title),'X-File-Name':encodeURIComponent(f.name)},body:f});draw();renderLibrary();toast('Jeu importé !')}catch(err){}};
}
function renderChat(){
 $('chat').innerHTML='<h2>Discussion</h2><p class="sub">Le salon de la communauté MamaGame.</p><div class="panel"><div class="notice"><b>👋 Bienvenue sur MamaGame !</b><br>Échange avec les autres joueurs. Respecte chacun. Les insultes peuvent entraîner une exclusion temporaire du salon.</div><div id="chatlog" class="chatlog" aria-live="polite"></div><div id="banStatus" class="muted"></div>'+(state.user?'<form id="chatForm" class="form" style="margin-top:12px;max-width:none"><label class="field">Ton message<input name="text" maxlength="400" required placeholder="Écris ton message…"></label><button class="primary">Envoyer</button></form>':'<p><button class="primary" onclick="go(\'account\')">Connecte-toi pour discuter</button></p>')+'</div>';
 if($('chatForm')) $('chatForm').onsubmit=async e=>{e.preventDefault();try{await api('/api/chat',{text:e.target.text.value});e.target.reset();loadChat()}catch(err){loadChat()}};
 loadChat();
}
let lastChat='';
async function loadChat(){
 if(page!=='chat')return;
 try{let r=await fetch('/api/chat'),j=await r.json();let stamp=JSON.stringify(j.messages);if(stamp!==lastChat||!$('chatlog').children.length){let log=$('chatlog'),near=log.scrollHeight-log.scrollTop-log.clientHeight<45;log.innerHTML=j.messages.map(m=>'<div class="bubble"><b>'+esc(m.name)+'</b>'+esc(m.text)+'</div>').join('')||'<p class="muted">Aucun message pour le moment.</p>';if(near||!lastChat)log.scrollTop=log.scrollHeight;lastChat=stamp}
 $('banStatus').textContent=j.banned_until>Date.now()/1000?'Discussion suspendue jusqu’à '+new Date(j.banned_until*1000).toLocaleString('fr-FR'):'';
 }catch(e){}
}
async function renderAdmin(){
 if(!state.admin){
  $('admin').innerHTML='<h2>Espace administrateur</h2><p class="sub">Entre le code administrateur pour accéder à la gestion de MamaGame.</p><div class="panel"><form class="form" id="adminUnlock"><label class="field">Code administrateur<input name="code" type="password" required autocomplete="current-password"></label><button class="primary">Déverrouiller</button></form></div>';
  $('adminUnlock').onsubmit=async e=>{e.preventDefault();try{state=await api('/api/admin/access',Object.fromEntries(new FormData(e.target)));go('admin');toast('Espace admin déverrouillé.')}catch(err){}};
  return;
 }
 const el=$('admin');el.innerHTML='<h2>Espace administrateur</h2><p class="sub">Annonces et modération.</p><div id="adminContent" class="panel">Chargement…</div>';
 try{
  let r=await fetch('/api/admin'),j=await r.json();if(!r.ok)throw Error(j.error);
  $('adminContent').innerHTML='<div class="row"><button class="secondary" id="openDeveloper">Espace développeur</button><button class="plain" id="lockAdmin">Verrouiller</button></div><hr><h3>Préparer une mise à jour</h3><p class="muted">Ouvre ChatGPT pour préparer les changements de MamaGame. Tu pourras ensuite revenir publier ton annonce ici.</p><div class="row"><a class="play" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Ouvrir ChatGPT ↗</a><button class="secondary" id="copyPrompt">Copier la demande</button></div><hr><form class="form" id="publishForm"><label class="field">Annonce à publier<textarea name="text" id="draft" rows="5" maxlength="1000" required></textarea></label><button class="primary">Publier l’annonce</button></form><hr><h3>Modération du salon</h3><div id="users"></div>';
  renderAdminFamily();
  renderDmReports();
  $('openDeveloper').onclick=()=>go('developer');
  $('lockAdmin').onclick=async()=>{try{state=await api('/api/logout');go('admin');toast('Espace admin verrouillé.')}catch(err){}};
  $('copyPrompt').onclick=async()=>{
   let prompt='Aide-moi à préparer une mise à jour de MamaGame, mon site de jeux gratuits : https://mamagame-communaute.onrender.com/ . Je souhaite modifier les jeux ou les fonctionnalités. Demande-moi les changements voulus et aide-moi à préparer une annonce après vérification.';
   try{await navigator.clipboard.writeText(prompt);toast('Demande copiée. Colle-la dans ChatGPT.')}catch(e){let t=document.createElement('textarea');t.value=prompt;$('adminContent').append(t);t.select();toast('Copie le texte sélectionné.')}
  };
  $('publishForm').onsubmit=async e=>{e.preventDefault();try{state=await api('/api/admin/publish',Object.fromEntries(new FormData(e.target)));e.target.reset();toast('Annonce publiée.')}catch(err){}};
  $('users').innerHTML=j.users.map(u=>'<div class="rankrow"><strong>'+esc(u.name)+'</strong><span class="muted">'+(u.banned_until>Date.now()/1000?'Suspendu':'Actif')+'</span><button class="secondary" data-name="'+esc(u.name)+'" data-unban="'+(u.banned_until>Date.now()/1000)+'">'+(u.banned_until>Date.now()/1000?'Réintégrer':'Suspendre 24 h')+'</button></div>').join('');
  $('users').onclick=async e=>{let b=e.target.closest('button[data-name]');if(!b)return;try{await api('/api/admin/ban',{name:b.dataset.name,unban:b.dataset.unban==='true'});renderAdmin()}catch(err){}};
 }catch(e){$('adminContent').textContent=e.message}
}
refresh();
function renderAssistantAI(){
 const el=$('assistantAI');
 el.innerHTML='<h2>Assistant IA</h2><p class="sub">Prépare tes idées de jeux et de mises à jour.</p><div class="ai-intro"><h3>ChatGPT</h3><p>Écris ta demande, copie-la puis colle-la dans ChatGPT. Tu peux aussi discuter librement avec ChatGPT.</p><a class="play" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Ouvrir ChatGPT ↗</a></div><div class="panel"><form class="form" id="aiRequest"><label class="field">Ta demande<textarea name="request" rows="5" maxlength="4000" placeholder="Par exemple, imagine un nouveau jeu de labyrinthe…"></textarea></label><button class="primary">Copier ma demande</button></form></div>';
 $('aiRequest').onsubmit=async e=>{e.preventDefault();let request=e.target.elements.request.value.trim();if(!request){toast('Écris une demande d’abord.');return}
  let prompt='Aide-moi avec MamaGame : https://mamagame-communaute.onrender.com/\n'+request;
  try{await navigator.clipboard.writeText(prompt);toast('Demande copiée. Colle-la dans ChatGPT.')}catch(err){let t=document.createElement('textarea');t.value=prompt;el.append(t);t.select();toast('Copie le texte sélectionné.')}
 };
}
async function renderDeveloper(){
 const root=$('developer');
 root.innerHTML='<h2>Espace développeur</h2><p class="sub">Prépare les évolutions de MamaGame.</p><div class="panel" id="devContent">Chargement…</div>';
 try{
  let r=await fetch('/api/developer'),j=await r.json();if(!r.ok)throw Error(j.error);
  $('devContent').innerHTML='<h3>État de MamaGame</h3><div class="row"><span class="mini">'+j.counts.games+' jeux</span><span class="mini">'+j.counts.users+' comptes</span><span class="mini">'+j.counts.plays+' parties</span></div><hr><h3>Préparer une modification</h3><p class="muted">Enregistre tes idées puis copie la demande dans ChatGPT.</p><form class="form" id="devDraft"><label class="field">Titre<input name="title" maxlength="100" required></label><label class="field">Modifications souhaitées<textarea name="details" maxlength="5000" rows="6"></textarea></label><button class="primary">Enregistrer le brouillon</button></form><div class="row" style="margin-top:12px"><button class="secondary" id="devCopy">Copier la demande</button><a class="play" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Ouvrir ChatGPT ↗</a><a class="secondary" href="https://github.com/2026mael20152303/MamaGame" target="_blank" rel="noopener noreferrer">Ouvrir le projet ↗</a></div><hr><h3>Catalogue des jeux</h3><div id="devCatalog"></div>';
  let form=$('devDraft');form.elements.title.value=j.draft?.title||'';form.elements.details.value=j.draft?.details||'';
  form.onsubmit=async e=>{e.preventDefault();try{await api('/api/developer/draft',Object.fromEntries(new FormData(form)));toast('Brouillon enregistré.')}catch(err){}};
  $('devCopy').onclick=async()=>{
   let prompt='Aide-moi à préparer une mise à jour de MamaGame. Site : https://mamagame-communaute.onrender.com/\nTitre : '+form.elements.title.value+'\nModifications : '+form.elements.details.value;
   try{await navigator.clipboard.writeText(prompt);toast('Demande copiée. Colle-la dans ChatGPT.')}catch(e){let t=document.createElement('textarea');t.value=prompt;$('devContent').append(t);t.select();toast('Copie le texte sélectionné.')}
  };
  $('devCatalog').innerHTML=allGames().map(g=>'<div class="rankrow"><strong>'+esc(g.title)+'</strong><span class="muted">'+esc(g.cat)+'</span></div>').join('');
 }catch(e){$('devContent').textContent=e.message}
}
