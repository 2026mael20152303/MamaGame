function familyFields(){
 return '<label class="field">Date de naissance<input type="date" name="birth" min="1900-01-01" max="'+new Date().toISOString().slice(0,10)+'" required></label><div id="parentFields" hidden><label class="field">Code choisi par un parent (4 à 8 chiffres)<input name="parentPin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" autocomplete="off"></label><label class="field">Temps de jeu par jour (minutes)<input name="minutes" type="number" min="0" max="180" value="60"></label><p class="muted">Un parent doit conserver ce code pour modifier la limite.</p></div>';
}
function bindFamilyFields(form){
 let birth=form.elements.birth,box=form.querySelector('#parentFields'),pin=form.elements.parentPin;
 if(!birth||!box)return;
 function update(){
  let b=birth.value,t=new Date(),age=Number(t.toISOString().slice(0,4))-Number(b.slice(0,4));
  if(t.toISOString().slice(5,10)<b.slice(5))age--;
  let child=!!b&&age<18;box.hidden=!child;pin.required=child;pin.disabled=!child;form.elements.minutes.disabled=!child;
 }
 birth.addEventListener('change',update);update();
}
function renderFamilyAccount(){
 let el=$('accountView'),f=state.family;if(!state.user||!f)return;
 if(f.needsProfile){
  el.insertAdjacentHTML('beforeend','<div class="panel"><h3>Contrôle parental</h3><p class="muted">Complète ton profil pour accéder aux jeux.</p><form class="form" id="familySetup">'+familyFields()+'<button class="primary">Enregistrer</button></form></div>');
  let form=$('familySetup');bindFamilyFields(form);
  form.onsubmit=async e=>{e.preventDefault();try{state=await api('/api/family/setup',Object.fromEntries(new FormData(form)));renderAccount();toast('Profil enregistré.')}catch(err){}};
 }else if(f.child&&!state.admin){
  el.insertAdjacentHTML('beforeend','<div class="panel"><h3>Contrôle parental</h3><p class="muted">Limite actuelle : '+f.minutes+' minutes par jour.</p><form class="form" id="familyLimit"><label class="field">Code parental<input name="parentPin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required></label><label class="field">Minutes par jour<input name="minutes" type="number" min="0" max="180" value="'+f.minutes+'" required></label><button class="secondary">Modifier la limite</button></form></div>');
  $('familyLimit').onsubmit=async e=>{e.preventDefault();try{state=await api('/api/family/limit',Object.fromEntries(new FormData(e.target)));renderAccount();toast('Limite modifiée.')}catch(err){}};
 }else if(f.unlimited)el.insertAdjacentHTML('beforeend','<p class="muted">Compte sans limite de temps de jeu.</p>');
}
async function renderAdminFamily(){
 try{
  let r=await fetch('/api/admin/family');if(!r.ok)return;let j=await r.json(),el=$('adminContent');if(!el)return;
  el.insertAdjacentHTML('beforeend','<hr><h3>Contrôle parental</h3><div id="adminFamily"></div>');
  let box=$('adminFamily');
  if(!j.children.length){box.textContent='Aucun compte enfant pour le moment.';return}
  box.innerHTML='<form class="form" id="adminFamilyForm"><label class="field">Compte enfant<select name="userId"></select></label><label class="field">Minutes par jour<input name="minutes" type="number" min="0" max="180" required></label><button class="secondary">Enregistrer la limite</button></form>';
  let form=$('adminFamilyForm');for(let c of j.children){let o=document.createElement('option');o.value=c.id;o.textContent=c.name;o.dataset.minutes=c.minutes;form.userId.append(o)}
  let update=()=>form.minutes.value=form.userId.selectedOptions[0].dataset.minutes;form.userId.onchange=update;update();
  form.onsubmit=async e=>{e.preventDefault();try{await api('/api/family/limit',{userId:Number(form.userId.value),minutes:Number(form.minutes.value)});form.userId.selectedOptions[0].dataset.minutes=form.minutes.value;toast('Limite modifiée.')}catch(err){}};
 }catch(err){}
}
let activePlay=null;
function beginPlayClock(info){
 endPlayClock();if(!info||info.unlimited)return;
 let clock={token:info.token,deadline:Date.now()+info.remaining*1000,last:Date.now(),timer:null,busy:false};activePlay=clock;
 function stop(){if(activePlay!==clock)return;closeGame();toast('Temps de jeu terminé ou connexion interrompue.')}
 function tick(){
  if(activePlay!==clock)return;
  let left=Math.max(0,Math.ceil((clock.deadline-Date.now())/1000)),label=$('playTime');
  if(label)label.textContent='Temps restant aujourd’hui : '+Math.floor(left/60)+' min '+String(left%60).padStart(2,'0')+' s';
  if(!left){stop();return}
  if(!clock.busy&&Date.now()-clock.last>=15000){
   clock.busy=true;clock.last=Date.now();
   fetch('/api/play/ping',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:clock.token})}).then(r=>r.json()).then(j=>{
    if(activePlay!==clock)return;if(!j.play?.allowed){stop();return}
    clock.deadline=Date.now()+j.play.remaining*1000;
   }).catch(stop).finally(()=>clock.busy=false);
  }
 }
 clock.timer=setInterval(tick,1000);tick();
}
function endPlayClock(){
 let clock=activePlay;if(!clock)return;activePlay=null;clearInterval(clock.timer);
 fetch('/api/play/end',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:clock.token}),keepalive:true}).catch(()=>{});
 if($('playTime'))$('playTime').textContent='';
}
window.addEventListener('pagehide',endPlayClock);
