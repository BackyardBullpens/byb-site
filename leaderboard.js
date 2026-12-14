/* Backyard Bullpens: leaderboard logic (no page code, so it can be tested on its own).
   Only recent tests count: a result older than the chosen window (never more than 90 days) is ignored.
   An athlete with no recent result is not ranked. Missing is never treated as zero. */
(function(root){
  'use strict';
  const MAXDAYS=90;
  const NR=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const BOARDS=[
    {id:'arm',t:'Arm Care Score',u:'',low:false,subs:[{id:'score',t:'Arm Care score'}]},
    {id:'cmj',t:'CMJ',u:'in',low:false,subs:[{id:'h',t:'Jump height'}]},
    {id:'finger',t:'Finger strength',u:'',low:false,subs:[{id:'tip',t:'Fingertip flexion'},{id:'mid',t:'Mid-finger flexion'},{id:'all',t:'Overall (average of fingertip and mid-finger)'}]},
    {id:'dash',t:'10-yard dash',u:'s',low:true,subs:[{id:'d10',t:'10-yard dash'}]},
    {id:'velo',t:'Pitching velocity',u:'mph',low:false,subs:[{id:'bp',t:'Bullpen max'}]}
  ];
  const RULES={
    'arm.score':[{k:/^armcare$/,n:['armscore'],l:''}],
    'cmj.h':[{k:/^cmj$/,n:['jumpheight'],l:''}],
    'finger.tip':[{k:/^flexpro$/,n:['fingertip'],l:'Actual'},{k:/^flexpro/,n:['fingertipflexionactualstrength'],l:''}],
    'finger.mid':[{k:/^flexpro$/,n:['midfinger'],l:'Actual'},{k:/^flexpro/,n:['midfingerflexionactualstrength'],l:''}],
    'dash.d10':[{k:/./,n:['10yarddash','10yddash'],l:''}],
    'velo.bp':[{k:/^bullpen-velocity$/,n:['velocity'],l:'Max'}]
  };
  const DOCS={'arm.score':['arm','score'],'cmj.h':['cmj','height'],'dash.d10':['speed','d10'],'velo.bp':['velo','max']};
  const LOW={'dash.d10':true};
  const day=s=>{ const [y,m,d]=String(s).slice(0,10).split('-').map(Number); return Date.UTC(y,m-1,d)/864e5; };
  const ageOf=(a,b)=>Math.round(day(b)-day(a));            // days from a to b
  const shift=(s,n)=>{ const t=new Date(day(s)*864e5+n*864e5); return t.getUTCFullYear()+'-'+String(t.getUTCMonth()+1).padStart(2,'0')+'-'+String(t.getUTCDate()).padStart(2,'0'); };

  /* snaps: [{slug,date,ex}]   nums: {slug:{velo:[{date,max}],speed:[{date,d10}],cmj:[{date,height}],arm:[{date,score}]}}
     returns {slug:{'arm.score':[{d,v}],...}} with one best value per date */
  function extract(snaps,nums){
    const out={}; const put=(sl,key,d,v)=>{ if(!(v>0)||!/^\d{4}-\d{2}-\d{2}/.test(String(d))) return; const o=(out[sl]=out[sl]||{}), a=(o[key]=o[key]||new Map()); d=String(d).slice(0,10);
      const cur=a.get(d); if(cur==null||(LOW[key]?v<cur:v>cur)) a.set(d,v); };
    (snaps||[]).forEach(sn=>{ let ex=[]; try{ ex=JSON.parse(sn.ex||'[]'); }catch(e){}
      ex.forEach(e=>{ const when=e.dt||sn.date; (e.m||[]).forEach(m=>{ const nr=NR(m.n);
        (m.l||[]).forEach(([lab,v])=>{ Object.keys(RULES).forEach(key=>RULES[key].forEach(r=>{ if(r.l===lab&&r.n.includes(nr)&&r.k.test(e.k)) put(sn.slug,key,when,+v); })); }); }); }); });
    Object.keys(nums||{}).forEach(sl=>Object.keys(DOCS).forEach(key=>{ const [kind,f]=DOCS[key]; ((nums[sl]||{})[kind]||[]).forEach(r=>put(sl,key,r.date,+r[f])); }));
    Object.keys(out).forEach(sl=>{ const o=out[sl];
      if(o['finger.tip']&&o['finger.mid']){ o['finger.all']=new Map(); o['finger.tip'].forEach((v,d)=>{ if(o['finger.mid'].has(d)) o['finger.all'].set(d,Math.round((v+o['finger.mid'].get(d))/2*100)/100); }); if(!o['finger.all'].size) delete o['finger.all']; }
      Object.keys(o).forEach(k=>{ o[k]=[...o[k].entries()].map(([d,v])=>({d,v})).sort((a,b)=>a.d<b.d?-1:1); }); });
    return out;
  }

  /* improvement in percent; positive always means better (faster for the dash) */
  const gain=(from,to,low)=>from>0?Math.round((low?(from-to):(to-from))/from*1000)/10:null;

  function build(pts,asOf,days,mode,low){
    days=Math.min(days||MAXDAYS,MAXDAYS);
    const f=(pts||[]).filter(p=>p.d<=asOf&&ageOf(p.d,asOf)<=days); if(!f.length) return null;
    const L=f[f.length-1], best=f.reduce((a,b)=>(low?b.v<a.v:b.v>a.v)?b:a), prev=f.length>1?f[f.length-2]:null, first=f[0];
    const r={latest:L,best,prev,n:f.length,pctPrev:prev?gain(prev.v,L.v,low):null};
    if(mode==='current') r.key=L.v;
    else if(mode==='best') r.key=best.v;
    else if(mode==='improved'){ if(f.length<2) return null; r.pct=gain(first.v,L.v,low); r.base=first; if(!(r.pct>0)) return null; r.key=r.pct; }
    else { const n=mode==='week'?7:30; if(ageOf(L.d,asOf)>n||!prev) return null; r.pct=gain(prev.v,L.v,low); r.base=prev; if(!(r.pct>0)) return null; r.key=r.pct; }
    return r;
  }
  function order(rows,mode,low){
    const asc=low&&(mode==='current'||mode==='best');
    rows.sort((a,b)=>(asc?a.key-b.key:b.key-a.key)||a.name.localeCompare(b.name));
    let rk=0,prev=null; rows.forEach((r,i)=>{ if(r.key!==prev){ rk=i+1; prev=r.key; } r.rank=rk; });
    return rows;
  }
  /* athletes: [{slug,name}]  data: result of extract()  opts: {board,sub,mode,days,today} */
  function rank(athletes,data,opts){
    const B=BOARDS.find(b=>b.id===opts.board), key=opts.board+'.'+opts.sub, low=!!B.low, today=opts.today, days=Math.min(opts.days||MAXDAYS,MAXDAYS), mode=opts.mode;
    const run=asOf=>order(athletes.map(a=>{ const r=build(((data[a.slug]||{})[key]),asOf,days,mode,low); return r?Object.assign(r,{slug:a.slug,name:a.name}):null; }).filter(Boolean),mode,low);
    const rows=run(today), before=run(shift(today,-7)), pm=new Map(before.map(r=>[r.slug,r.rank]));
    rows.forEach(r=>{ r.change=pm.has(r.slug)?pm.get(r.slug)-r.rank:null; r.isNew=!pm.has(r.slug); });
    const ranked=new Set(rows.map(r=>r.slug));
    const noRecent=athletes.filter(a=>!ranked.has(a.slug)).map(a=>{ const p=(data[a.slug]||{})[key]; return {slug:a.slug,name:a.name,last:p&&p.length?p[p.length-1].d:null}; });
    return {rows,noRecent,low,board:B};
  }
  const api={BOARDS,extract,rank,build,gain,NR,MAXDAYS,shift,ageOf};
  if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.BYBLB=api;
})(typeof window!=='undefined'?window:globalThis);
