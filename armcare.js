/* Backyard Bullpens: Arm Care logic (no page code in here, so it can be tested on its own).
   Entries live at athletes/<slug>/arm/<YYYY-MM-DD>. One entry per athlete per date, so a
   second import for the same date can never create a duplicate.
   Strength is stored exactly as tested, in pounds (lb). Range of motion is in degrees. */
(function(root){
  'use strict';
  const LIM={er:[1,500],ir:[1,500],scaption:[1,500],grip:[1,500],er2:[1,500],ir2:[1,500],scaption2:[1,500],
             bodyweight:[60,400],irRom:[0,200],erRom:[0,200],acScore:[0,100]};
  const DEFAULT_CFG={dropPct:10,pbDropPct:15,staleDays:60,ratioMin:0.66,asymMax:10,targets:{}};
  const norm=s=>String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]/g,'');

  /* "42.1", "42,1", "42 lb", "" -> number or null. Anything else -> NaN (so a bad value is reported, not dropped). */
  function num(x){
    if(x==null) return null; let s=String(x).trim(); if(s==='') return null;
    if(/^[-–—]+$/.test(s)||/^(n\/?a|na|none)$/i.test(s)) return null;
    s=s.replace(/lbs?\.?|pounds?|°|deg(rees)?/ig,'').replace(/[`'"\s]/g,'');
    if(/^\d+,\d{1,2}$/.test(s)) s=s.replace(',','.'); else s=s.replace(/,/g,'');
    if(!/^-?\d*\.?\d+$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function isoDate(x){
    const s=String(x==null?'':x).trim(); let m;
    if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
    if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))){ const y=m[3].length===2?'20'+m[3]:m[3]; return y+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0'); }
    return '';
  }
  const r1=x=>Math.round(x*10)/10, r2=x=>Math.round(x*100)/100;

  /* everything that can be worked out from one entry */
  function derive(v){
    const g=k=>(v&&isFinite(v[k])&&v[k]>0)?+v[k]:null, o={};
    const er=g('er'),ir=g('ir'),sc=g('scaption'),gr=g('grip'),bw=g('bodyweight');
    o.er=er;o.ir=ir;o.scaption=sc;o.grip=gr;o.bodyweight=bw;
    o.acScore=(v&&isFinite(v.acScore)&&v.acScore>0)?+v.acScore:null;
    o.total=(er!=null&&ir!=null&&sc!=null)?r1(er+ir+sc):null;               // ER + IR + scaption
    o.ratio=(er!=null&&ir!=null)?r2(er/ir):null;                              // ER:IR
    o.score=(er!=null&&ir!=null&&sc!=null&&gr!=null&&bw!=null)?Math.round((er+ir+sc+gr)/bw*100):null; // existing BYB score
    o.irRom=g('irRom');o.erRom=g('erRom');
    o.rom=(o.irRom!=null&&o.erRom!=null)?r1(o.irRom+o.erRom):null;
    ['er','ir','scaption','total'].forEach(k=>{ o['rel_'+k]=(o[k]!=null&&bw!=null)?r2(o[k]/bw):null; });
    o.asym={};
    [['er','er2'],['ir','ir2'],['scaption','scaption2']].forEach(([a,b])=>{ const x=g(a),y=g(b); if(x!=null&&y!=null) o.asym[a]=r1((x-y)/Math.max(x,y)*100); });
    return o;
  }

  /* what is tracked, in display order. dir: 1 = higher is better, 0 = no better direction */
  const METRICS=[
    {k:'acScore',t:'Arm Care score (source)',u:'',dir:1},
    {k:'score',t:'BYB arm score',u:'',dir:1},
    {k:'er',t:'External rotation',u:'lb',dir:1},
    {k:'ir',t:'Internal rotation',u:'lb',dir:1},
    {k:'scaption',t:'Scaption',u:'lb',dir:1},
    {k:'grip',t:'Grip',u:'lb',dir:1},
    {k:'total',t:'Total arm strength (ER + IR + scaption)',u:'lb',dir:1},
    {k:'ratio',t:'ER:IR ratio',u:'',dir:0},
    {k:'rel_total',t:'Total strength ÷ body weight',u:'x',dir:1},
    {k:'irRom',t:'Shoulder IR range',u:'°',dir:1},
    {k:'erRom',t:'Shoulder ER range',u:'°',dir:1},
    {k:'rom',t:'Total rotational range',u:'°',dir:1}
  ];

  /* history + alerts. entries: [{date,...}] in any order. A metric an athlete was never tested on is "missing", never zero. */
  function analyze(entries,cfg,today){
    cfg=Object.assign({},DEFAULT_CFG,cfg||{}); const T=Object.assign({},cfg.targets||{});
    const es=(entries||[]).filter(e=>e&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)).slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
    const D=es.map(e=>({date:e.date,d:derive(e),e}));
    const out={n:es.length,metrics:{},alerts:[],last:es.length?es[es.length-1].date:null,series:{}};
    METRICS.forEach(m=>{
      const s=D.filter(x=>x.d[m.k]!=null).map(x=>({date:x.date,v:x.d[m.k]}));
      out.series[m.k]=s;
      if(!s.length){ out.metrics[m.k]={missing:true}; return; }
      const latest=s[s.length-1], prev=s.length>1?s[s.length-2]:null, base=s[0];
      const pb=m.dir?s.reduce((a,b)=>b.v>a.v?b:a):null;
      const pct=(a,b)=>(b>0&&a!=null)?r1((a-b)/b*100):null, tg=T[m.k]>0?+T[m.k]:null;
      out.metrics[m.k]={missing:false,latest,prev,baseline:base,pb,pctPrev:prev?pct(latest.v,prev.v):null,pctBase:s.length>1?pct(latest.v,base.v):null,
        target:tg,pctTarget:tg?r1(latest.v/tg*100):null,count:s.length};
    });
    const L=D.length?D[D.length-1]:null;
    if(L){
      const M=out.metrics;
      ['acScore','score','er','ir','scaption','grip','total'].forEach(k=>{
        const m=M[k]; if(!m||m.missing) return; const nm=METRICS.find(x=>x.k===k).t;
        if(m.pctPrev!=null&&m.pctPrev<=-cfg.dropPct) out.alerts.push({sev:'review',k,msg:nm+' dropped '+Math.abs(m.pctPrev)+'% since the last test ('+m.prev.v+' to '+m.latest.v+').'});
        else if(m.pb&&m.latest.date!==m.pb.date&&m.latest.v<m.pb.v*(1-cfg.pbDropPct/100)) out.alerts.push({sev:'watch',k,msg:nm+' is '+r1((1-m.latest.v/m.pb.v)*100)+'% below the personal best ('+m.pb.v+' on '+m.pb.date+').'});
      });
      const r=L.d.ratio; if(r!=null&&r<cfg.ratioMin) out.alerts.push({sev:'review',k:'ratio',msg:'ER:IR ratio is '+r+', under the provisional minimum of '+cfg.ratioMin+'.'});
      Object.keys(L.d.asym).forEach(k=>{ const a=L.d.asym[k]; if(Math.abs(a)>cfg.asymMax) out.alerts.push({sev:'review',k,msg:METRICS.find(x=>x.k===k).t+' differs '+Math.abs(a)+'% between arms (provisional limit '+cfg.asymMax+'%).'}); });
      if(today){ const days=Math.round((Date.parse(today)-Date.parse(L.date))/864e5); if(days>cfg.staleDays) out.alerts.push({sev:'info',k:'stale',msg:'Last arm test was '+days+' days ago.'}); }
    }
    out.flag=out.alerts.some(a=>a.sev==='review');
    out.cfg=cfg; out.asym=L?L.d.asym:{};
    return out;
  }

  /* ---------- import ---------- */
  const ALIAS={
    name:['name','athlete','athletename','player'],
    date:['date','testdate','dateoftest'],
    er:['er','erlb','erlbs','erstrength','erstrengthlb','erstrengthlbs','externalrotation','externalrotationlb','externalrotationlbs','externalrotationstrength'],
    ir:['ir','irlb','irlbs','irstrength','irstrengthlb','irstrengthlbs','internalrotation','internalrotationlb','internalrotationlbs','internalrotationstrength'],
    scaption:['scaption','scaptionstrength','scaptionstrengthlb','scaptionstrengthlbs','scaptionlb','scaptionlbs'],
    grip:['grip','gripstrength','gripstrengthlb','gripstrengthlbs','griplb','griplbs'],
    bodyweight:['bodyweight','bodyweightlb','bodyweightlbs','bw','weight','weightlb','weightlbs'],
    irRom:['irrom','irromdeg','internalrotationrom','shoulderirrom','irrange'],
    erRom:['errom','erromdeg','externalrotationrom','shouldererrom','errange'].map(norm),
    acScore:['armcarescore','overallarmcarescore','overallscore','score','arm score'].map(norm),
    er2:['nonthrowinger','nonthrowingererlbs','nonthrowingexternalrotation','erother','ernonthrowing'],
    ir2:['nonthrowingir','nonthrowingirlbs','nonthrowinginternalrotation','irother','irnonthrowing'],
    scaption2:['nonthrowingscaption','nonthrowingscaptionlbs','scaptionother','scaptionnonthrowing'],
    note:['note','notes','comment','comments','coachnotes'],
    unit:['unit','units']
  };
  function colMap(headers){
    const H=headers.map(norm), map={};
    Object.keys(ALIAS).forEach(k=>{ const al=ALIAS[k].map(norm); const i=H.findIndex(h=>al.includes(h)); if(i>=0) map[k]=i; });
    return map;
  }

  /* rows: array of arrays, first row = headers. opts: {date, retestDate} (only needed for the onboarding sheet layout)
     returns {format, records:[{name,date,v,row}], skipped:[{row,name,reason}], notes:[...]} */
  function parseImport(rows,opts){
    opts=opts||{}; const res={format:'',records:[],skipped:[],notes:[]};
    rows=(rows||[]).filter(r=>r&&r.some(c=>String(c==null?'':c).trim()!==''));
    if(rows.length<2){ res.skipped.push({row:0,name:'',reason:'The file has no data rows.'}); return res; }
    const hdr=rows[0], H=hdr.map(norm), body=rows.slice(1);
    const hasRetest=H.some(h=>/retest$/.test(h));
    const onboard=H.includes('scaptionstrengthlbs')&&H.includes('erstrengthlbs')&&hasRetest;
    const take=(r,idx,k,out,errs)=>{ if(idx==null) return; const n=num(r[idx]); if(n===null) return;
      if(isNaN(n)){ errs.push(k+': "'+r[idx]+'" is not a number'); return; }
      const lim=LIM[k]; if(lim&&(n<lim[0]||n>lim[1])){ errs.push(k+': '+n+' is outside '+lim[0]+' to '+lim[1]); return; }
      out[k]=n; };
    const seen=new Map();
    const push=(name,date,v,rowNo)=>{
      if(!Object.keys(v).some(k=>['er','ir','scaption','grip','acScore','irRom','erRom'].includes(k))) return false;
      const key=norm(name)+'|'+date; const dup=seen.has(key); if(dup) res.notes.push('Row '+rowNo+': '+name+' appears twice for '+date+'. The later row is used.');
      v.unit='lb'; v.src='import'; const rec={name,date,v,row:rowNo}; if(dup) res.records[seen.get(key)]=rec; else { res.records.push(rec); seen.set(key,res.records.length-1); } return true; };

    if(onboard){
      res.format='Onboarding sheet';
      const ni=H.indexOf('name'); if(ni<0){ res.skipped.push({row:1,name:'',reason:'No Name column.'}); return res; }
      const d1=isoDate(opts.date), d2=isoDate(opts.retestDate);
      if(!d1) res.notes.push('Add the onboarding test date to import the first results.');
      const col=(base,retest)=>H.indexOf(norm(base)+(retest?'retest':''));
      const keys=[['er','ERStrength(lbs)'],['ir','IRStrength(lbs)'],['scaption','ScaptionStrength(lbs)'],['grip','GripStrength(lbs)']];
      body.forEach((r,i)=>{
        const name=String(r[ni]||'').trim(), rowNo=i+2; if(!name||norm(name)==='name') return;
        [[false,d1],[true,d2]].forEach(([rt,dt])=>{
          const v={},errs=[]; keys.forEach(([k,h])=>take(r,col(h,rt),k,v,errs));
          if(errs.length){ res.skipped.push({row:rowNo,name,reason:(rt?'Retest: ':'')+errs.join('; ')}); return; }
          if(!Object.keys(v).length) return;
          if(!dt){ res.skipped.push({row:rowNo,name,reason:(rt?'Retest':'Onboarding')+' results found but no date was entered for them.'}); return; }
          v.note=rt?'Imported from the onboarding sheet (retest)':'Imported from the onboarding sheet'; push(name,dt,v,rowNo);
        });
      });
      return res;
    }

    res.format='Standard columns';
    const cm=colMap(hdr);
    if(cm.name==null){ res.skipped.push({row:1,name:'',reason:'No Name or Athlete column.'}); return res; }
    if(cm.date==null){ res.skipped.push({row:1,name:'',reason:'No Date column. Every result needs the date it was tested.'}); return res; }
    if(!['er','ir','scaption','grip','acScore','irRom','erRom'].some(k=>cm[k]!=null)){ res.skipped.push({row:1,name:'',reason:'No arm care columns found (looked for ER, IR, Scaption, Grip, ROM and score).'}); return res; }
    body.forEach((r,i)=>{
      const rowNo=i+2, name=String(r[cm.name]||'').trim(); if(!name) return;
      const date=isoDate(r[cm.date]); if(!date){ res.skipped.push({row:rowNo,name,reason:'Date "'+r[cm.date]+'" is not a date.'}); return; }
      if(cm.unit!=null&&/kg|kilo/i.test(String(r[cm.unit]||''))){ res.skipped.push({row:rowNo,name,reason:'Kilograms are not supported yet. Convert to pounds and import again.'}); return; }
      const v={},errs=[]; Object.keys(LIM).forEach(k=>take(r,cm[k],k,v,errs));
      if(errs.length){ res.skipped.push({row:rowNo,name,reason:errs.join('; ')}); return; }
      if(cm.note!=null&&String(r[cm.note]||'').trim()) v.note=String(r[cm.note]).trim().slice(0,300);
      if(!push(name,date,v,rowNo)) res.skipped.push({row:rowNo,name,reason:'No arm care numbers in this row.'});
    });
    return res;
  }

  /* final record that gets saved: adds the derived BYB score only when all five inputs exist */
  function toRecord(v,by){
    const o=Object.assign({},v), d=derive(o); if(d.score!=null) o.score=d.score; else delete o.score;
    o.by=by||'Coach'; o.ts=new Date().toISOString(); return o;
  }

  const api={num,isoDate,derive,analyze,parseImport,toRecord,METRICS,DEFAULT_CFG,LIM,norm};
  if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.BYBARM=api;
})(typeof window!=='undefined'?window:globalThis);
