const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const errs=[]; const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/supabase.min.js',r=>r.fulfill({contentType:'application/javascript',body:`
 (function(){ const T={members:[{user_id:'u1',role:'athlete',slug:'ann-lee'},{user_id:'u9',role:'coach',slug:null}],athletes:[{slug:'ann-lee',name:'Ann Lee'},{slug:'bo-chen',name:'Bo Chen'}],entries:[
  {slug:'bo-chen',kind:'velo',date:'2026-11-01',data:{max:85,avg:82,kind:'Bullpen'}},{slug:'bo-chen',kind:'cmj',date:'2026-11-02',data:{height:24}},{slug:'ann-lee',kind:'speed',date:'2026-11-03',data:{d40:5.1}},{slug:'ann-lee',kind:'snap',date:'2026-11-03',data:{}}]};
  window.__T=T; let sess=null, L=[];
  const q=(t)=>{ let rows=T[t].slice(), f=[], ord=null, single=false, op=null, payload=null;
    const api={select(){ if(!op) op='select'; return api; }, eq(k,v){ f.push(r=>r[k]===v); return api; }, neq(k,v){ f.push(r=>r[k]!==v); return api; }, order(k,o){ ord=[k,o&&o.ascending===false]; return api; }, maybeSingle(){ single=true; return api; },
      upsert(v){ op='up'; payload=v; return api; }, delete(){ op='del'; return api; },
      then(res,rej){ return Promise.resolve().then(()=>{ if(op==='up'){ const i=T[t].findIndex(r=>r.slug===payload.slug&&r.kind===payload.kind&&r.date===payload.date); if(i>=0) T[t][i]=payload; else T[t].push(payload); return {data:null,error:null}; }
        if(op==='del'){ T[t]=T[t].filter(r=>!f.every(x=>x(r))); return {data:null,error:null}; }
        let out=rows.filter(r=>f.every(x=>x(r))); if(ord) out.sort((a,b)=>(a[ord[0]]<b[ord[0]]?-1:1)*(ord[1]?-1:1)); return {data:single?(out[0]||null):out,error:null}; }).then(res,rej); } }; return api; };
  window.supabase={createClient(){ return { from:q, auth:{
    getSession:async()=>({data:{session:sess}}), onAuthStateChange(fn){ L.push(fn); return {data:{subscription:{}}}; },
    signInWithPassword:async({email,password})=>{ if(password!=='goodpass1') return {error:{message:'Invalid login credentials'}}; sess={user:{id:email.startsWith('ann')?'u1':'u7',email}}; L.forEach(f=>f('SIGNED_IN',sess)); return {error:null}; },
    signUp:async()=>({data:{session:null},error:null}), resetPasswordForEmail:async()=>({error:null}), updateUser:async()=>({error:null}),
    signOut:async()=>{ sess=null; L.forEach(f=>f('SIGNED_OUT',null)); } } }; } };
 })();`}));
 await p.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:"window.BYB_CONFIG={url:'https://x.supabase.co',anonKey:'k'}"}));
 await p.goto('file:///mnt/user-data/outputs/byb-site/index.html'); await p.waitForTimeout(400);
 console.log('login shown',await p.locator('#auth').isVisible());
 await p.fill('#em','ann@x.com'); await p.fill('#pw','wrongwrong'); await p.click('#authGo'); await p.waitForTimeout(200); console.log('bad pw msg:',await p.innerText('#authM'));
 await p.fill('#pw','goodpass1'); await p.click('#authGo'); await p.waitForTimeout(500);
 console.log('app visible',await p.locator('#app').isVisible(),'athletes listed',await p.locator('.ath').count(),'my tab',await p.locator('#tMine').isVisible());
 await p.click('[data-s=bo-chen]'); await p.waitForTimeout(400);
 console.log('bo profile tiles:',(await p.locator('.tile b').allInnerTexts()).join(' | '));
 console.log('bo has form?',await p.locator('#nf').count(),'delete btns',await p.locator('#vMine [data-del]').count(),'note:',(await p.locator('#vProf p.hint').first().innerText()).slice(0,90));
 await p.screenshot({path:'ui1.png'});
 await p.click('#tMine'); await p.waitForTimeout(400);
 console.log('mine has form',await p.locator('#nf').count());
 await p.click('#vMine [data-k=velo]'); await p.fill('[data-f=max]','130'); await p.click('#nf .pri'); console.log('range msg:',await p.innerText('#nm'));
 await p.fill('[data-f=max]','84.5'); await p.fill('[data-f=avg]','80'); await p.selectOption('[data-f=kind]','Live'); await p.click('#nf .pri'); await p.waitForTimeout(500);
 console.log('saved msg:',await p.innerText('#nm'),'| rows now:',await p.locator('#vMine tbody tr').count(),'| stored:',JSON.stringify(await p.evaluate(()=>__T.entries.filter(e=>e.slug==='ann-lee'&&e.kind==='velo'))));
 await p.click('#vMine [data-k=arm]'); for(const [f,v] of [['ir',30],['er',25],['scaption',20],['grip',90],['bodyweight',180]]) await p.fill('[data-f='+f+']',String(v)); await p.click('#nf .pri'); await p.waitForTimeout(400);
 console.log('arm stored',JSON.stringify(await p.evaluate(()=>__T.entries.find(e=>e.kind==='arm'))));
 await p.click('#vMine [data-k=velo]'); await p.click('#vMine [data-del]'); await p.click('#vMine [data-del]'); await p.waitForTimeout(400); console.log('after delete velo rows',await p.evaluate(()=>__T.entries.filter(e=>e.kind==='velo'&&e.slug==='ann-lee').length));
 await p.screenshot({path:'ui2.png',fullPage:true});
 await p.click('#out'); await p.waitForTimeout(300); console.log('signed out ->login',await p.locator('#auth').isVisible());
 await p.fill('#em','newkid@x.com'); await p.fill('#pw','goodpass1'); await p.click('#authGo'); await p.waitForTimeout(400); console.log('uninvited:',await p.locator('#pending').isVisible(),await p.innerText('#pendEm'));
 console.log('errs',errs); await b.close();})();
