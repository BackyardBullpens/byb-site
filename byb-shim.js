/* Connects the Backyard Bullpens app to Supabase. The app was written against a small database API
   (collection / doc / get / set / update / delete / onSnapshot) plus user and downloads helpers.
   This file provides exactly those, backed by the "docs" table. Nothing in the app had to change. */
(function(){
  var CFG = window.BYB_CONFIG || {};
  if (!window.supabase || !CFG.url || !CFG.anonKey) { location.replace('index.html'); return; }
  var sb = window.supabase.createClient(String(CFG.url).trim(), String(CFG.anonKey).trim(), { auth: { persistSession: true, autoRefreshToken: true } });
  var ME = null, MEMBERS = null, NAMES = {};
  var never = function(){ return new Promise(function(){}); };

  var ready = (async function(){
    var s = (await sb.auth.getSession()).data.session;
    if (!s) { location.replace('index.html'); return never(); }
    var r = await sb.from('members').select('role,slug').eq('user_id', s.user.id).maybeSingle();
    if (r.error || !r.data) { location.replace('index.html'); return never(); }
    ME = { uid: s.user.id, role: r.data.role, slug: r.data.slug, email: s.user.email };
    window.BYB_ME = ME;
    if (ME.role === 'coach') { touchCoach({}); setInterval(function(){ if (!document.hidden) touchCoach({}); }, 5 * 60000); }
    sb.auth.onAuthStateChange(function(ev){ if (ev === 'SIGNED_OUT') location.replace('index.html'); });
    return ME;
  })();

  /* lets the coach dashboard show who is here and who is updating numbers */
  var lastStamp = 0, COACH_DOC = null;
  async function touchCoach(patch){
    try {
      if (!ME || ME.role !== 'coach') return;
      var path = 'coaches/' + ME.uid;
      if (!COACH_DOC) { var r = await sb.from('docs').select('data').eq('path', path).maybeSingle(); COACH_DOC = (r.data && r.data.data) || {}; }
      COACH_DOC = Object.assign(COACH_DOC, { email: ME.email, lastSeen: new Date().toISOString() }, patch || {});
      await sb.from('docs').upsert({ path: path, data: COACH_DOC }, { onConflict: 'path' });
    } catch (e) {}
  }
  function stampEdit(path){
    if (!ME || ME.role !== 'coach' || !/^athletes\//.test(path) || Date.now() - lastStamp < 60000) return;
    lastStamp = Date.now(); touchCoach({ lastEdit: new Date().toISOString() });
  }
  var norm = function(p){ return String(p).replace(/^\/+|\/+$/g, ''); };
  var clean = function(d){ return JSON.parse(JSON.stringify(d == null ? {} : d, function(k, v){ return v === undefined ? null : v; })); };
  var rid = function(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };

  async function members(){
    if (!MEMBERS) { var r = await sb.from('members').select('user_id,role,slug'); if (r.error) throw r.error; MEMBERS = r.data || []; }
    return MEMBERS;
  }
  async function nameOf(slug){
    if (NAMES[slug] == null) { var r = await sb.from('docs').select('data').eq('path', 'athletes/' + slug).maybeSingle(); NAMES[slug] = (r.data && r.data.data && r.data.data.name) || slug; }
    return NAMES[slug];
  }
  /* each athlete login is tied to its athlete by the coach's invite, so the "link" documents the app expects are made from that */
  async function linkFor(uid){
    var m = (await members()).find(function(x){ return x.user_id === uid && x.slug; });
    return m ? { slug: m.slug, name: await nameOf(m.slug) } : null;
  }
  async function linkDocs(){
    var ms = (await members()).filter(function(x){ return x.slug; });
    return Promise.all(ms.map(async function(m){ return { id: m.user_id, data: { slug: m.slug, name: await nameOf(m.slug) } }; }));
  }

  function snap(path, data){
    var id = path.split('/').pop();
    return { id: id, exists: data != null, data: function(){ return data == null ? undefined : JSON.parse(JSON.stringify(data)); } };
  }
  function qsnap(rows){
    var docs = rows.map(function(r){ return snap(r.id, r.data); });
    docs.forEach(function(d, i){ d.id = rows[i].id; });
    return { docs: docs, size: docs.length, empty: !docs.length, forEach: function(f){ docs.forEach(f); } };
  }
  async function listDocs(path){
    var out = [];
    for (var from = 0; ; from += 1000) {
      var r = await sb.from('docs').select('id,data').eq('parent', path).order('id').range(from, from + 999);
      if (r.error) throw r.error;
      out = out.concat(r.data);
      if (r.data.length < 1000) break;
    }
    return out;
  }

  function docRef(path){
    path = norm(path);
    var self = {
      id: path.split('/').pop(), path: path,
      get: async function(){
        await ready;
        var m = /^links\/([^/]+)$/.exec(path);
        if (m) { var l = await linkFor(m[1]); return snap(path, l); }
        var r = await sb.from('docs').select('data').eq('path', path).maybeSingle();
        if (r.error) throw r.error;
        return snap(path, r.data ? r.data.data : null);
      },
      set: async function(d){
        await ready;
        var r = await sb.from('docs').upsert({ path: path, data: clean(d) }, { onConflict: 'path' });
        if (r.error) throw r.error;
        stampEdit(path);
      },
      update: async function(d){
        var cur = (await self.get()).data() || {};
        Object.keys(d || {}).forEach(function(k){ if (d[k] && d[k].__delete__) delete cur[k]; else cur[k] = d[k]; });
        return self.set(cur);
      },
      delete: async function(){
        await ready;
        var r = await sb.from('docs').delete().eq('path', path);
        if (r.error) throw r.error;
        stampEdit(path);
      },
      collection: function(sub){ return colRef(path + '/' + sub); }
    };
    return self;
  }

  function colRef(path, o){
    path = norm(path); o = o || {};
    var self = {
      id: path.split('/').pop(), path: path,
      doc: function(id){ return docRef(path + '/' + id); },
      add: async function(d){ var ref = docRef(path + '/' + rid()); await ref.set(d); return ref; },
      orderBy: function(f, dir){ return colRef(path, Object.assign({}, o, { ob: [f, dir || 'asc'] })); },
      limit: function(n){ return colRef(path, Object.assign({}, o, { lim: n })); },
      where: function(f, op, v){ return colRef(path, Object.assign({}, o, { wh: (o.wh || []).concat([[f, op, v]]) })); },
      get: async function(){
        await ready;
        var rows = path === 'links' ? await linkDocs() : await listDocs(path);
        (o.wh || []).forEach(function(w){ rows = rows.filter(function(r){ var x = (r.data || {})[w[0]]; var op = w[1], v = w[2];
          return op === '==' || op === 'eq' ? x === v : op === '!=' || op === 'ne' ? x !== v : op === '<' || op === 'lt' ? x < v : op === '<=' || op === 'lte' ? x <= v : op === '>' || op === 'gt' ? x > v : op === '>=' || op === 'gte' ? x >= v : op === 'in' ? v.indexOf(x) >= 0 : true; }); });
        if (o.ob) { var f = o.ob[0], s = o.ob[1] === 'desc' ? -1 : 1; rows = rows.slice().sort(function(a, b){ var x = (a.data || {})[f], y = (b.data || {})[f]; return (x < y ? -1 : x > y ? 1 : 0) * s; }); }
        if (o.lim) rows = rows.slice(0, o.lim);
        return qsnap(rows);
      },
      onSnapshot: function(cb, err){
        var dead = false;
        var run = async function(){ try { var s = await self.get(); if (!dead) cb(s); } catch (e) { if (!dead && err) err(e); } };
        run(); var t = setInterval(run, 30000);
        return function(){ dead = true; clearInterval(t); };
      }
    };
    return self;
  }

  var dbApi = { collection: colRef, doc: docRef };
  var userApi = {
    isOwner: async function(){ await ready; return ME.role === 'coach'; },
    canEdit: async function(){ await ready; return ME.role === 'coach'; },
    can: async function(n){ await ready; return n === 'data.write' ? true : null; },
    id: async function(){ await ready; return ME.uid; },
    me: async function(){ await ready; return { id: ME.uid, name: ME.email }; },
    profiles: async function(ids){ var o = {}; (ids || []).forEach(function(i){ o[i] = { name: '', guest: false }; }); return o; }
  };
  var dlApi = {
    save: async function(a){
      var blob = a.data instanceof Blob ? a.data : new Blob([a.data], { type: a.type || 'text/plain' });
      var url = URL.createObjectURL(blob), el = document.createElement('a');
      el.href = url; el.download = a.filename || 'download'; document.body.appendChild(el); el.click(); el.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
    }
  };
  /* features that need Claude or file hosting are not part of the website: the app already handles "not available" */
  window.claude = { use: async function(name){
    if (name === 'db') { await ready; return dbApi; }
    if (name === 'user') { await ready; return userApi; }
    if (name === 'downloads') return dlApi;
    return null;
  } };
})();
