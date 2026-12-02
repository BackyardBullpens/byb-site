[index.html](https://github.com/user-attachments/files/35725930/index.html)
# byb-site
Backyard Bullpens Athlete Hub 
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Backyard Bullpens</title>
<meta name="robots" content="noindex">
<style>
:root{--bg:#f2f2f4;--panel:#fff;--ink:#14151a;--mut:#5d6270;--line:#dcdde3;--acc:#d3142a;--accInk:#fff;--bad:#b3261e;--ok:#17803d}
@media (prefers-color-scheme:dark){:root{--bg:#0c0d10;--panel:#16181d;--ink:#f1f2f5;--mut:#9aa0ad;--line:#2a2d35;--acc:#ff3347;--accInk:#fff;--bad:#ff7b72;--ok:#4cd07d;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))}
[hidden]{display:none!important}
.wrap{max-width:760px;margin:0 auto}
header.top{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:calc(14px + env(safe-area-inset-top,0px)) 0 12px;border-bottom:3px solid var(--acc);margin-bottom:16px}
header.top h1{margin:0;font-size:15px;letter-spacing:.16em;text-transform:uppercase}
header.top small{display:block;color:var(--mut);letter-spacing:.1em;text-transform:uppercase;font-size:11px}
h2{font-size:22px;margin:0 0 8px;text-wrap:balance} h3{font-size:16px;margin:0 0 8px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px;margin:0 0 14px}
label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--mut);margin:0 0 12px}
input,select{font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:11px 12px;min-height:46px;width:100%}
input:focus,select:focus,button:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
button{font:inherit;cursor:pointer;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);min-height:44px;padding:0 16px;font-weight:600}
button.pri{background:var(--acc);color:var(--accInk);border-color:var(--acc)}
button.lnk{border:0;background:none;color:var(--mut);text-decoration:underline;min-height:36px;padding:0 4px;font-weight:500}
button.sm{min-height:34px;padding:0 10px;font-size:13px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.row>*{min-width:0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.msg{min-height:22px;margin:6px 0 0;font-size:14px}.msg.bad{color:var(--bad)}.msg.ok{color:var(--ok)}
.hint{color:var(--mut);font-size:13px;margin:0}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:16px;overflow-x:auto}
.tabs button{border:0;border-bottom:3px solid transparent;border-radius:0;background:none;color:var(--mut);min-height:46px;letter-spacing:.08em;text-transform:uppercase;font-size:14px;white-space:nowrap}
.tabs button[aria-selected=true]{color:var(--ink);border-bottom-color:var(--acc)}
.ath{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;margin:0 0 8px;min-height:56px}
.ath small{color:var(--mut);font-weight:500}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:0 0 14px}
.tile{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px}
.tile b{display:block;font-size:26px;line-height:1.1}.tile span{color:var(--mut);font-size:12px;letter-spacing:.06em;text-transform:uppercase}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line)}th{color:var(--mut);font-weight:600;font-size:12px;letter-spacing:.06em;text-transform:uppercase}
.scroll{overflow-x:auto}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.chips button{min-height:38px}.chips button[aria-pressed=true]{background:var(--acc);color:var(--accInk);border-color:var(--acc)}
.badge{display:inline-block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;border:1px solid var(--line);border-radius:6px;padding:1px 6px;color:var(--mut)}
</style>
</head>
<body>
<div class="wrap">
  <header class="top"><div><h1>Backyard Bullpens</h1><small>Athlete progress</small></div><div class="row"><span id="who" class="hint"></span><button id="out" class="sm" hidden>Sign out</button></div></header>

  <main id="cfgErr" class="card" hidden><h2>Almost ready</h2><p>Open <b>config.js</b> and paste your Supabase project URL and anon key. Steps are in SETUP.md.</p></main>

  <section id="auth" hidden>
    <div class="card">
      <h2 id="authT">Sign in</h2>
      <p class="hint" id="authH" style="margin-bottom:14px">Use the email your coach invited.</p>
      <form id="authF" autocomplete="on">
        <label>Email<input id="em" type="email" autocomplete="email" required></label>
        <label id="pwL">Password<input id="pw" type="password" autocomplete="current-password" minlength="8" required></label>
        <div class="row"><button class="pri" id="authGo" type="submit">Sign in</button></div>
      </form>
      <p class="msg" id="authM" role="status"></p>
      <div class="row"><button class="lnk" id="goUp" type="button">First time? Create your account</button><button class="lnk" id="goReset" type="button">Forgot password</button></div>
    </div>
  </section>

  <section id="setpw" hidden>
    <div class="card"><h2>Choose a new password</h2>
      <form id="pwF"><label>New password<input id="np" type="password" autocomplete="new-password" minlength="8" required></label><button class="pri" type="submit">Save password</button></form>
      <p class="msg" id="pwM" role="status"></p></div>
  </section>

  <section id="pending" hidden>
    <div class="card"><h2>Waiting on your coach</h2><p>You are signed in, but this email has not been added to the team yet. Ask your coach to invite <b id="pendEm"></b>, then reload this page.</p></div>
  </section>

  <section id="app" hidden>
    <div class="tabs" role="tablist"><button id="tAth" role="tab" aria-selected="true">Athletes</button><button id="tMine" role="tab" aria-selected="false">My numbers</button></div>
    <div id="vList"><input id="q" type="search" placeholder="Search athletes" aria-label="Search athletes" style="margin-bottom:12px"><div id="list"></div></div>
    <div id="vProf" hidden></div>
    <div id="vMine" hidden></div>
  </section>
</div>

<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>
<script src="config.js"></script>
<script>
(()=>{
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CFG=window.BYB_CONFIG||{}; 
if(!CFG.url||/PASTE_/.test(CFG.url)||!CFG.anonKey||/PASTE_/.test(CFG.anonKey)||!window.supabase){ $('#cfgErr').hidden=false; return; }
const sb=window.supabase.createClient(CFG.url,CFG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const fmtD=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});};
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:null;};

/* what each kind of number looks like (same shapes as the existing BYB data) */
const KINDS={
 velo:{label:'Velocity',unit:'mph',fields:[['max','Max velocity (mph)',40,120,true],['avg','Average velocity (mph)',40,120,false]],pick:[['kind','Type',['','Bullpen','Live','Long toss','Pulldown']]],head:d=>d.max?d.max+' mph':'',cols:d=>[d.max,d.avg,d.kind]},
 speed:{label:'Speed',fields:[['d10','10-yard dash (sec)',1.2,3.5,false],['d40','40-yard dash (sec)',3.8,8,false],['a5105','5-10-5 (sec)',3.5,8,false]],head:d=>[d.d10&&'10y '+d.d10,d.d40&&'40y '+d.d40,d.a5105&&'5-10-5 '+d.a5105].filter(Boolean).join(' · '),cols:d=>[d.d10,d.d40,d.a5105]},
 power:{label:'Power',fields:[['mbo','Overhead med ball toss (ft)',5,80,false],['mbc','Chest pass (ft)',5,70,false],['imtp','Belt squat pull (x bodyweight)',1,8,false]],head:d=>[d.mbo&&'OH '+d.mbo,d.mbc&&'Chest '+d.mbc,d.imtp&&'Belt '+d.imtp+'x'].filter(Boolean).join(' · '),cols:d=>[d.mbo,d.mbc,d.imtp]},
 cmj:{label:'Jump',fields:[['height','CMJ height (in)',5,50,true],['power','Peak power (W)',500,10000,false],['relPower','Relative power (W/kg)',10,100,false],['force','Peak force (N)',500,6000,false],['mrsi','mRSI',0.05,2,false]],head:d=>d.height?d.height+' in':'',cols:d=>[d.height,d.power,d.relPower,d.force,d.mrsi]},
 arm:{label:'Arm care',fields:[['ir','Internal rotation (lb)',1,500,true],['er','External rotation (lb)',1,500,true],['scaption','Scaption (lb)',1,500,true],['grip','Grip (lb)',1,500,true],['bodyweight','Body weight (lb)',60,400,true]],head:d=>d.score?'Score '+d.score:'',cols:d=>[d.ir,d.er,d.scaption,d.grip,d.score]}
};
const COLS={velo:['Max','Avg','Type'],speed:['10y','40y','5-10-5'],power:['OH toss','Chest','Belt squat'],cmj:['Height','Power','W/kg','Force','mRSI'],arm:['IR','ER','Scaption','Grip','Score']};
const ST={user:null,me:null,athletes:[],cur:null,kind:'velo'};

/* ---------- sign in ---------- */
let mode='in';
function authMode(m){ mode=m; const up=m==='up',rs=m==='reset';
  $('#authT').textContent=up?'Create your account':rs?'Reset your password':'Sign in';
  $('#authH').textContent=up?'Use the exact email your coach invited. You will get a message to confirm it.':rs?'We will email you a link to choose a new password.':'Use the email your coach invited.';
  $('#pwL').hidden=rs; $('#pw').required=!rs; $('#pw').autocomplete=up?'new-password':'current-password';
  $('#authGo').textContent=up?'Create account':rs?'Send link':'Sign in';
  $('#goUp').textContent=m==='in'?'First time? Create your account':'Back to sign in'; $('#goUp').dataset.m=m==='in'?'up':'in';
  $('#goReset').hidden=m!=='in'; setMsg('#authM',''); }
function setMsg(sel,t,k){ const e=$(sel); e.textContent=t||''; e.className='msg'+(k?' '+k:''); }
$('#goUp').onclick=()=>authMode($('#goUp').dataset.m||'up'); $('#goReset').onclick=()=>authMode('reset');
$('#authF').onsubmit=async ev=>{ ev.preventDefault(); const email=$('#em').value.trim(), password=$('#pw').value; setMsg('#authM','Working…'); $('#authGo').disabled=true;
  try{
    if(mode==='in'){ const {error}=await sb.auth.signInWithPassword({email,password}); if(error) throw error; }
    else if(mode==='up'){ const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}); if(error) throw error; setMsg('#authM',data.session?'Account created.':'Check your email and tap the confirmation link, then sign in.','ok'); }
    else { const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname}); if(error) throw error; setMsg('#authM','If that email has an account, a reset link is on its way.','ok'); }
  }catch(e){ setMsg('#authM',/invalid login/i.test(e.message)?'That email and password do not match.':e.message||'Something went wrong.','bad'); }
  $('#authGo').disabled=false; };
$('#pwF').onsubmit=async ev=>{ ev.preventDefault(); const {error}=await sb.auth.updateUser({password:$('#np').value}); if(error){ setMsg('#pwM',error.message,'bad'); return; } setMsg('#pwM','Password saved.','ok'); setTimeout(()=>{ $('#setpw').hidden=true; boot(); },700); };
$('#out').onclick=async()=>{ await sb.auth.signOut(); };

/* ---------- boot ---------- */
async function boot(){
  const {data:{session}}=await sb.auth.getSession(); ST.user=session&&session.user||null;
  for(const s of ['#auth','#pending','#app','#setpw']) $(s).hidden=true; $('#out').hidden=!ST.user; $('#who').textContent=ST.user?ST.user.email:'';
  if(!ST.user){ $('#auth').hidden=false; authMode('in'); return; }
  const {data:m,error}=await sb.from('members').select('role,slug').eq('user_id',ST.user.id).maybeSingle();
  if(error||!m){ $('#pendEm').textContent=ST.user.email; $('#pending').hidden=false; return; }
  ST.me=m; $('#app').hidden=false; $('#tMine').hidden=m.role!=='athlete';
  const r=await sb.from('athletes').select('slug,name').order('name'); ST.athletes=r.data||[];
  drawList(); route();
}
sb.auth.onAuthStateChange((ev,session)=>{ if(ev==='PASSWORD_RECOVERY'){ for(const s of ['#auth','#pending','#app']) $(s).hidden=true; $('#setpw').hidden=false; } else if(ev==='SIGNED_OUT') boot(); else if(ev==='SIGNED_IN'){ const id=session&&session.user&&session.user.id; if(!ST.user||ST.user.id!==id) boot(); } });

/* ---------- views ---------- */
function tab(t){ $('#tAth').setAttribute('aria-selected',String(t==='ath')); $('#tMine').setAttribute('aria-selected',String(t==='mine')); $('#vList').hidden=t!=='ath'; $('#vProf').hidden=t!=='prof'; $('#vMine').hidden=t!=='mine'; }
$('#tAth').onclick=()=>{ location.hash=''; };
$('#tMine').onclick=()=>{ location.hash='me'; };
window.addEventListener('hashchange',()=>{ if(ST.me) route(); });
function route(){ const h=location.hash.replace(/^#/,''); if(h==='me'&&ST.me.role==='athlete'){ tab('mine'); openProfile(ST.me.slug,true); return; } const m=/^a=([a-z0-9-]+)$/.exec(h); if(m){ tab('prof'); openProfile(m[1],false); return; } tab('ath'); }
function drawList(){ const q=$('#q').value.trim().toLowerCase(); const L=ST.athletes.filter(a=>!q||a.name.toLowerCase().includes(q)||a.slug.includes(q));
  $('#list').innerHTML=L.map(a=>`<button class="ath" data-s="${esc(a.slug)}"><span>${esc(a.name)} ${a.slug===ST.me.slug?'<span class="badge">You</span>':''}</span><small>View ›</small></button>`).join('')||'<p class="hint">No athletes match.</p>'; }
$('#q').oninput=drawList; $('#list').onclick=e=>{ const b=e.target.closest('[data-s]'); if(b) location.hash='a='+b.dataset.s; };

async function openProfile(slug,mine){
  const box=mine?$('#vMine'):$('#vProf'); const a=ST.athletes.find(x=>x.slug===slug); ST.cur=slug;
  if(!a){ box.innerHTML='<p class="hint">Athlete not found.</p>'; return; }
  box.innerHTML='<p class="hint">Loading…</p>';
  const {data,error}=await sb.from('entries').select('kind,date,data').eq('slug',slug).neq('kind','snap').order('date',{ascending:false});
  if(error){ box.innerHTML='<p class="msg bad">Could not load numbers. Try reloading.</p>'; return; }
  ST.rows=data||[]; drawProfile(box,a,mine);
}
function latest(kind){ return ST.rows.find(r=>r.kind===kind); }
function drawProfile(box,a,mine){
  const can=mine&&ST.me.slug===a.slug;
  const tiles=Object.entries(KINDS).map(([k,K])=>{ const r=latest(k); return `<div class="tile"><span>${esc(K.label)}</span><b>${r?esc(K.head(r.data)||'–'):'–'}</b><span>${r?esc(fmtD(r.date)):'no numbers yet'}</span></div>`; }).join('');
  const K=KINDS[ST.kind], rows=ST.rows.filter(r=>r.kind===ST.kind);
  const chips=Object.entries(KINDS).map(([k,v])=>`<button data-k="${k}" aria-pressed="${k===ST.kind}">${esc(v.label)}</button>`).join('');
  box.innerHTML=`${mine?'':'<p><button class="lnk" data-back>‹ All athletes</button></p>'}<h2>${esc(a.name)}</h2><p class="hint" style="margin-bottom:12px">${can?'These are your numbers. You can add and edit them.':'You are viewing this profile. Only '+esc(a.name.split(' ')[0])+' and the coaches can change these numbers.'}</p>
  <div class="tiles">${tiles}</div>
  <div class="card"><div class="chips">${chips}</div>
    <div class="scroll"><table><thead><tr><th>Date</th>${COLS[ST.kind].map(c=>`<th>${esc(c)}</th>`).join('')}${can?'<th></th>':''}</tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(fmtD(r.date))}</td>${K.cols(r.data).map(v=>`<td>${v==null||v===''?'–':esc(v)}</td>`).join('')}${can?`<td><button class="sm" data-del="${esc(r.date)}">Delete</button></td>`:''}</tr>`).join('')||`<tr><td colspan="9" class="hint">No ${esc(K.label.toLowerCase())} numbers yet.</td></tr>`}</tbody></table></div></div>
  ${can?formHTML():''}`;
  const back=box.querySelector('[data-back]'); if(back) back.onclick=()=>{ location.hash=''; };
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ ST.kind=b.dataset.k; drawProfile(box,a,mine); });
  box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>delEntry(b,box,a,mine));
  const f=box.querySelector('#nf'); if(f) f.onsubmit=ev=>saveEntry(ev,box,a,mine);
}
function formHTML(){ const K=KINDS[ST.kind];
  return `<form class="card" id="nf"><h3>Add ${esc(K.label.toLowerCase())} numbers</h3><label>Date<input id="nd" type="date" value="${today()}" max="${today()}" required></label>
  <div class="grid">${K.fields.map(f=>`<label>${esc(f[1])}<input data-f="${f[0]}" type="number" step="any" inputmode="decimal"${f[4]?' required':''}></label>`).join('')}${(K.pick||[]).map(p=>`<label>${esc(p[1])}<select data-f="${p[0]}">${p[2].map(o=>`<option value="${esc(o)}">${esc(o||'Not specified')}</option>`).join('')}</select></label>`).join('')}</div>
  <div class="row"><button class="pri" type="submit">Save</button></div><p class="msg" id="nm" role="status"></p><p class="hint">Saving on a date that already has numbers replaces them.</p></form>`; }
async function saveEntry(ev,box,a,mine){
  ev.preventDefault(); const K=KINDS[ST.kind], date=$('#nd').value, d={}, m=$('#nm');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today()){ setMsg('#nm','Pick today or an earlier date.','bad'); return; }
  for(const f of K.fields){ const raw=box.querySelector('[data-f="'+f[0]+'"]').value.trim(); if(raw===''){ if(f[4]){ setMsg('#nm',f[1]+' is required.','bad'); return; } continue; } const n=num(raw); if(!(n>=f[2]&&n<=f[3])){ setMsg('#nm',f[1]+' should be between '+f[2]+' and '+f[3]+'.','bad'); return; } d[f[0]]=n; }
  if(!Object.keys(d).length){ setMsg('#nm','Enter at least one number.','bad'); return; }
  (K.pick||[]).forEach(p=>{ const v=box.querySelector('[data-f="'+p[0]+'"]').value; if(v) d[p[0]]=v; });
  if(ST.kind==='velo'&&d.avg!=null&&d.avg>d.max){ setMsg('#nm','Average cannot be higher than your max.','bad'); return; }
  if(ST.kind==='arm') d.score=Math.floor((d.ir+d.er+d.scaption+d.grip)/d.bodyweight*100+1e-9);
  setMsg('#nm','Saving…');
  const {error}=await sb.from('entries').upsert({slug:a.slug,kind:ST.kind,date,data:d},{onConflict:'slug,kind,date'});
  if(error){ setMsg('#nm','Could not save that. '+(error.message||''),'bad'); return; }
  await openProfile(a.slug,mine); setMsg('#nm','Saved.','ok');
}
async function delEntry(btn,box,a,mine){
  if(btn.dataset.arm){ btn.disabled=true; const {error}=await sb.from('entries').delete().eq('slug',a.slug).eq('kind',ST.kind).eq('date',btn.dataset.del); if(error){ btn.disabled=false; btn.textContent='Delete'; delete btn.dataset.arm; return; } await openProfile(a.slug,mine); return; }
  btn.dataset.arm='1'; btn.textContent='Sure?'; setTimeout(()=>{ if(btn.isConnected){ delete btn.dataset.arm; btn.textContent='Delete'; } },4000);
}
boot();
})();
</script>
</body>
</html>
