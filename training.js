/* Backyard Bullpens: training helpers (no page code, so they can be tested on their own).
   A workout (the plan) has items. A log (what the athlete did) has results keyed by item id:
     results[itemId] = { sets:[{w,r,v}|{ball,n,avg,peak}], done:true|false, note:'' }
   Lifts log weight (lb), reps and optional bar speed (m/s). Throws log ball weight (oz), throws, average and peak velocity (mph). */
(function(root){
  'use strict';
  const CATS=[['lift','Lift'],['throw','Throwing'],['plyo','Plyo / jumps'],['conditioning','Conditioning'],['armcare','Arm care'],['recovery','Recovery'],['warmup','Warm-up']];
  const KINDS=[['lift','Lifting'],['throw','Throwing'],['conditioning','Conditioning'],['armcare','Arm care'],['recovery','Recovery'],['mixed','Mixed']];
  const logsSets=cat=>cat==='lift'||cat==='throw';
  const pad=n=>String(n).padStart(2,'0');
  const dkey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const parse=s=>{ const [y,m,d]=String(s).slice(0,10).split('-').map(Number); return new Date(y,m-1,d); };
  const addDays=(s,n)=>{ const d=parse(s); d.setDate(d.getDate()+n); return dkey(d); };
  const diff=(a,b)=>Math.round((Date.UTC(...(String(b).slice(0,10).split('-').map((x,i)=>i===1?x-1:+x)))-Date.UTC(...(String(a).slice(0,10).split('-').map((x,i)=>i===1?x-1:+x))))/864e5);
  const uid=()=>'i'+Math.random().toString(36).slice(2,9);

  function item(cat){ return {id:uid(),name:'',cat:cat||'lift',sets:3,reps:'',load:'',target:'',rest:'',notes:'',video:''}; }
  /* clean one item from the builder; returns null when it has no name */
  function cleanItem(x){
    const t=v=>String(v==null?'':v).trim(), name=t(x.name).slice(0,80); if(!name) return null;
    const sets=Math.max(0,Math.min(20,parseInt(x.sets,10)||0)), cat=CATS.some(c=>c[0]===x.cat)?x.cat:'lift';
    let video=t(x.video).slice(0,300); if(video&&!/^https?:\/\//i.test(video)) video='';
    return {id:t(x.id)||uid(),name,cat,sets,reps:t(x.reps).slice(0,30),load:t(x.load).slice(0,40),target:t(x.target).slice(0,60),rest:t(x.rest).slice(0,30),notes:t(x.notes).slice(0,400),video};
  }
  const statusOf=(w,l)=>!l?'todo':l.status==='done'?'done':'progress';
  const e1rm=(w,r)=>{ w=+w; r=+r; if(!(w>0)||!(r>=1)||r>12) return 0; return Math.round((r===1?w:w*(1+r/30))*10)/10; };
  const volume=sets=>(sets||[]).reduce((a,s)=>a+((+s.w>0&&+s.r>0)?s.w*s.r:0),0);
  const key=n=>String(n||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

  /* short text of what was done, e.g. "185 x 5, 185 x 5, 175 x 6" or "3 throws, avg 82, peak 85 (5 oz)" */
  function sumSets(cat,sets){
    const s=(sets||[]).filter(x=>x&&Object.keys(x).some(k=>x[k]!==''&&x[k]!=null)); if(!s.length) return '';
    if(cat==='throw') return s.map(x=>[x.ball?x.ball+' oz':'',x.n?x.n+' throws':'',x.avg?'avg '+x.avg:'',x.peak?'peak '+x.peak:''].filter(Boolean).join(' ')).filter(Boolean).join(' | ');
    return s.map(x=>(x.w!==''&&x.w!=null?x.w:'-')+' x '+(x.r!==''&&x.r!=null?x.r:'-')).join(', ');
  }
  /* history: [{date, workout:{items}, log:{results}}] newest first or any order. Finds the last time this exercise was logged before beforeDate. */
  function lastTime(name,history,beforeDate){
    const k=key(name); let best=null;
    (history||[]).forEach(h=>{ if(beforeDate&&h.date>=beforeDate) return; (h.workout.items||[]).forEach(it=>{ if(key(it.name)!==k) return; const r=((h.log||{}).results||{})[it.id]; if(!r||!r.sets||!sumSets(it.cat,r.sets)) return; if(!best||h.date>best.date) best={date:h.date,text:sumSets(it.cat,r.sets),cat:it.cat,sets:r.sets}; }); });
    return best;
  }
  /* personal records from history. lifts: best estimated 1RM and heaviest set. throws: peak velocity per exercise and ball weight. */
  function records(history){
    const lift=new Map(), thr=new Map();
    (history||[]).forEach(h=>(h.workout.items||[]).forEach(it=>{ const r=((h.log||{}).results||{})[it.id]; if(!r||!r.sets) return; const k=key(it.name);
      r.sets.forEach(s=>{
        if(it.cat==='lift'){ const e=e1rm(s.w,s.r); if(e>0){ const c=lift.get(k)||{name:it.name,e1rm:0,top:0}; if(e>c.e1rm){ c.e1rm=e; c.date=h.date; c.set=s.w+' x '+s.r; } if(+s.w>c.top) c.top=+s.w; lift.set(k,c); } }
        else if(it.cat==='throw'&&+s.peak>0){ const kk=k+'|'+(s.ball||''); const c=thr.get(kk)||{name:it.name,ball:s.ball||'',peak:0}; if(+s.peak>c.peak){ c.peak=+s.peak; c.date=h.date; } thr.set(kk,c); }
      }); }));
    return {lift:[...lift.values()].sort((a,b)=>b.e1rm-a.e1rm),throw:[...thr.values()].sort((a,b)=>b.peak-a.peak)};
  }
  /* which items in this log beat everything logged earlier (earlier = history without this workout) */
  function newRecords(items,results,priorHistory){
    const prior=records(priorHistory), out=[];
    (items||[]).forEach(it=>{ const r=(results||{})[it.id]; if(!r||!r.sets) return; const k=key(it.name);
      if(it.cat==='lift'){ const best=Math.max(0,...r.sets.map(s=>e1rm(s.w,s.r))); const p=prior.lift.find(x=>key(x.name)===k); if(best>0&&p&&best>p.e1rm) out.push({name:it.name,text:'Estimated 1RM '+best+' lb (was '+p.e1rm+')'}); }
      else if(it.cat==='throw'){ r.sets.forEach(s=>{ if(!(+s.peak>0)) return; const p=prior.throw.find(x=>key(x.name)===k&&x.ball===(s.ball||'')); if(p&&+s.peak>p.peak&&!out.some(o=>o.name===it.name&&o.ball===(s.ball||''))) out.push({name:it.name,ball:s.ball||'',text:'Peak '+s.peak+' mph'+(s.ball?' with the '+s.ball+' oz ball':'')+' (was '+p.peak+')'}); }); }
    });
    return out;
  }
  /* turn what the athlete typed into clean results; empty rows are dropped, numbers are checked */
  function cleanResults(items,raw){
    const out={}, errs=[], num=(v,lo,hi)=>{ if(v===''||v==null) return ''; const n=parseFloat(v); return isFinite(n)&&n>=lo&&n<=hi?n:NaN; };
    (items||[]).forEach(it=>{ const r=(raw||{})[it.id]; if(!r) return; const o={done:!!r.done}; if(r.note) o.note=String(r.note).slice(0,300);
      if(logsSets(it.cat)){ o.sets=[]; (r.sets||[]).forEach((s,i)=>{ let c;
        if(it.cat==='lift') c={w:num(s.w,0,2000),r:num(s.r,0,200),v:num(s.v,0,5)}; else c={ball:num(s.ball,1,100),n:num(s.n,0,200),avg:num(s.avg,30,120),peak:num(s.peak,30,120)};
        const bad=Object.keys(c).filter(k=>Number.isNaN(c[k])); if(bad.length){ errs.push(it.name+' set '+(i+1)+': check '+bad.join(', ')); return; }
        const row={}; Object.keys(c).forEach(k=>{ if(c[k]!=='') row[k]=c[k]; }); if(Object.keys(row).length) o.sets.push(row); }); }
      if(o.done||o.note||(o.sets&&o.sets.length)) out[it.id]=o; });
    return {results:out,errors:errs};
  }
  const api={CATS,KINDS,logsSets,dkey,parse,addDays,diff,uid,item,cleanItem,statusOf,e1rm,volume,sumSets,lastTime,records,newRecords,cleanResults,key};
  if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.BYBTR=api;
})(typeof window!=='undefined'?window:globalThis);
