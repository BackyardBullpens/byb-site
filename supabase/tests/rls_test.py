import subprocess, uuid, sys
DB=['psql','-h','/tmp','-p','5544','-U','postgres','-d','t','-v','ON_ERROR_STOP=1','-q','-t','-A']
def run(sql, uid=None, role='authenticated'):
    pre='begin;'
    if uid: pre+=f"set local role {role}; select set_config('request.jwt.claim.sub','{uid}',true);"
    elif role!='postgres': pre+=f"set local role {role};"
    r=subprocess.run(DB+['-c',pre+sql+';commit;'],capture_output=True,text=True)
    out=(r.stdout+r.stderr).strip()
    if uid and r.returncode==0 and out.startswith(uid): out=out[len(uid):].strip()
    return r.returncode==0, out
fails=0
def check(name,cond,detail=''):
    global fails; print(('PASS ' if cond else 'FAIL ')+name+(' | '+detail if (not cond and detail) else '')); fails+= (not cond)
su=lambda sql: run(sql,role='postgres')
su("truncate public.members, public.invites, public.docs, auth.users cascade")
C,A1,A2,X=[str(uuid.uuid4()) for _ in range(4)]
su("insert into public.invites(email,role,slug) values ('coach@x.com','coach',null),('a1@x.com','athlete','a1'),('a2@x.com','athlete','a2')")
for u,e in [(C,'coach@x.com'),(A1,'A1@X.com'),(A2,'a2@x.com'),(X,'stranger@x.com')]: su(f"insert into auth.users(id,email) values ('{u}','{e}')")
ok,out=su("select role||':'||coalesce(slug,'-') from public.members order by 1"); check('invite links logins (case-insensitive)',out.split('\n')==['athlete:a1','athlete:a2','coach:-'],out)
su("""insert into public.docs(path,data) values
 ('athletes/a1','{"name":"Ath One"}'),('athletes/a2','{"name":"Ath Two"}'),
 ('athletes/a1/velo/2026-11-01','{"max":80}'),('athletes/a2/velo/2026-11-01','{"max":70}'),
 ('athletes/a1/snaps/2026-11-01','{"onb":1}'),('protocols/p1','{"title":"P"}'),
 ('reports/r1','{"secret":1}'),('onboarding/a1','{"injury":"secret"}'),('probe/x','{}')""")
ok,out=su("select parent||'|'||id from public.docs where path='athletes/a1/velo/2026-11-01'"); check('parent/id derived',out=='athletes/a1/velo|2026-11-01',out)
ok,out=su("select parent||'|'||id from public.docs where path='athletes/a1'"); check('top-level parent',out=='athletes|a1',out)
ok,out=su("insert into public.docs(path,data) values ('bad path','{}')"); check('bad path rejected',not ok)
ok,out=su("insert into public.docs(path,data) values ('a//b','{}')"); check('empty segment rejected',not ok)
# stranger and anon
ok,out=run("select count(*) from public.docs",X); check('stranger reads nothing',ok and out=='0',out)
ok,out=run("select count(*) from public.docs",None,'anon'); check('anon blocked',not ok,out)
ok,out=run("insert into public.docs(path,data) values ('athletes/a1/velo/2026-11-09','{}')",X); check('stranger cannot write',not ok)
# athlete reads
ok,out=run("select count(*) from public.docs",A1); check('athlete sees all but private (6)',out=='6',out)
ok,out=run("select count(*) from public.docs where path like 'reports/%' or path like 'onboarding/%' or path like 'probe/%'",A1); check('athlete cannot read reports/onboarding/probe',out=='0',out)
ok,out=run("select count(*) from public.docs where path like 'athletes/a2/%'",A1); check('athlete reads another athlete card data',out=='1',out)
# athlete cannot write coach areas
for p in ['athletes/a1','athletes/a1/snaps/2026-11-09','athletes/a1/accolades/x','athletes/a1/photo/main','protocols/p2','reports/r2','onboarding/a1x','links/'+A1,'clips/c1','athletes/a2/velo/2026-11-09','athletes/a2/arm/2026-11-09','athletes/a1/velo','athletes/a1/velo/x/y','athletes/a1/bogus/2026-11-09','selfnums/'+A1+'/velo/2026-11-05']:
    ok,out=run(f"insert into public.docs(path,data) values ('{p}','{{}}')",A1); check('athlete cannot insert '+p,not ok)
ok,out=run("delete from public.docs where path='athletes/a1/snaps/2026-11-01' returning 1",A1); check('athlete cannot delete own snap',ok and out=='',out)
ok,out=run("update public.docs set data='{\"x\":1}' where path='protocols/p1' returning 1",A1); check('athlete cannot edit protocol',ok and out=='',out)
ok,out=run("update public.docs set data='{\"x\":1}' where path='athletes/a1' returning 1",A1); check('athlete cannot edit roster doc',ok and out=='',out)
# athlete edits own card
for k in ['velo','speed','power','cmj','arm']:
    ok,out=run(f"insert into public.docs(path,data) values ('athletes/a1/{k}/2026-11-09','{{\"v\":1}}')",A1); check(f'athlete adds own {k}',ok,out)
ok,out=run("update public.docs set data='{\"max\":81}' where path='athletes/a1/velo/2026-11-01' returning 1",A1); check('athlete edits a number on own card',ok and out=='1',out)
ok,out=run("select data->>'max' from public.docs where path='athletes/a1/velo/2026-11-01'",A1); check('edit stuck',out=='81',out)
ok,out=run("update public.docs set data='{\"max\":1}' where path='athletes/a2/velo/2026-11-01' returning 1",A1); check('athlete cannot edit another card',ok and out=='',out)
ok,out=run("delete from public.docs where path='athletes/a2/velo/2026-11-01' returning 1",A1); check('athlete cannot delete another card number',ok and out=='',out)
ok,out=run("update public.docs set path='athletes/a2/velo/2026-11-11' where path='athletes/a1/velo/2026-11-09'",A1); check('athlete cannot move own number to another card',not ok)
ok,out=run("update public.docs set path='athletes/a1/snaps/2026-11-11' where path='athletes/a1/velo/2026-11-09'",A1); check('athlete cannot move own number into snaps',not ok)
ok,out=run("delete from public.docs where path='athletes/a1/arm/2026-11-09' returning 1",A1); check('athlete deletes own arm number',ok and out=='1',out)
ok,out=run("update public.docs set data='{\"max\":2}' where path='athletes/a1/velo/2026-11-01' returning 1",A2); check('other athlete cannot edit it',ok and out=='',out)
# coach
ok,out=run("select count(*) from public.docs",C); check('coach sees everything',out=='13',out)
ok,out=run("select count(*) from public.docs where path like 'reports/%' or path like 'onboarding/%'",C); check('coach reads reports and onboarding',out=='2',out)
ok,out=run("insert into public.docs(path,data) values ('athletes/a1/accolades/pog1','{\"pts\":3}')",C); check('coach writes accolade',ok,out)
ok,out=run("update public.docs set data='{\"max\":81}' where path='athletes/a1/velo/2026-11-01' returning 1",C); check('coach edits velo',ok and out=='1',out)
ok,out=run("delete from public.docs where path='athletes/a1/accolades/pog1' returning 1",C); check('coach deletes',ok and out=='1',out)
# members/invites
ok,out=run("insert into public.invites(email,role) values ('z@x.com','coach')",A1); check('athlete cannot invite',not ok)
ok,out=run("select count(*) from public.invites",A1); check('athlete sees no invites',out=='0',out)
ok,out=run("update public.members set role='coach' where slug='a1' returning 1",A1); check('athlete cannot promote self',ok and out=='',out)
ok,out=run("select count(*) from public.members",A1); check('athlete sees members',out=='3',out)
ok,out=run("insert into public.invites(email,role) values ('new@x.com','athlete')",C); check('coach invites',ok,out)
print('\nFAILS:',fails); sys.exit(1 if fails else 0)
