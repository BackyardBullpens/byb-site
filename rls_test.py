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
su("truncate public.members, public.invites, public.athletes, public.entries, public.boosts, public.private_info, public.eye_drills, public.eye_progress, public.protocols, auth.users cascade")
C,A1,A2,X=[str(uuid.uuid4()) for _ in range(4)]
su("insert into public.athletes values ('a1','Ath One',now()),('a2','Ath Two',now())")
su("insert into public.invites(email,role,slug) values ('coach@x.com','coach',null),('a1@x.com','athlete','a1'),('a2@x.com','athlete','a2')")
for u,e in [(C,'coach@x.com'),(A1,'A1@X.com'),(A2,'a2@x.com'),(X,'stranger@x.com')]: su(f"insert into auth.users(id,email) values ('{u}','{e}')")
ok,out=su("select role||':'||coalesce(slug,'-') from public.members order by 1"); check('invite links logins (case-insensitive)',out.split('\n')==['athlete:a1','athlete:a2','coach:-'],out)
su("insert into public.entries(slug,kind,date,data) values ('a2','velo','2026-11-01','{\"mph\":80}'),('a1','snap','2026-11-01','{\"onb\":true}')")
su("insert into public.private_info values ('a1','{\"injury\":\"a1 secret\"}',now()),('a2','{\"injury\":\"a2 secret\"}',now())")
# stranger (no invite) sees nothing
for t in ['athletes','entries','members','boosts','eye_drills','protocols','private_info']:
    ok,out=run(f"select count(*) from public.{t}",X); check(f'stranger reads no {t}',ok and out=='0',out)
ok,out=run("select count(*) from public.athletes",None,'anon'); check('anon blocked',not ok,out)
ok,out=run("insert into public.entries(slug,kind,date,data) values ('a1','velo','2026-11-02','{}')",X); check('stranger cannot write',not ok)
# athlete reads everyone
ok,out=run("select count(*) from public.athletes",A1); check('athlete sees all athletes',out=='2',out)
ok,out=run("select count(*) from public.entries",A1); check('athlete sees everyone entries',out=='2',out)
# athlete writes own
ok,out=run("insert into public.entries(slug,kind,date,data) values ('a1','velo','2026-11-02','{\"mph\":79}')",A1); check('athlete adds own velo',ok,out)
for k in ['speed','power','cmj','arm']:
    ok,out=run(f"insert into public.entries(slug,kind,date,data) values ('a1','{k}','2026-11-03','{{}}')",A1); check(f'athlete adds own {k}',ok,out)
ok,out=run("update public.entries set data='{\"mph\":81}' where slug='a1' and kind='velo'",A1); check('athlete edits own velo',ok)
ok,out=run("select data->>'mph' from public.entries where slug='a1' and kind='velo'",A1); check('edit stuck',out=='81',out)
# athlete cannot touch others
ok,out=run("insert into public.entries(slug,kind,date,data) values ('a2','velo','2026-11-05','{}')",A1); check('athlete cannot add to other athlete',not ok)
ok,out=run("update public.entries set data='{\"mph\":1}' where slug='a2' and kind='velo' returning 1",A1); check('athlete cannot edit other athlete (0 rows)',ok and out=='',out)
ok,out=run("delete from public.entries where slug='a2' and kind='velo' returning 1",A1); check('athlete cannot delete other athlete (0 rows)',ok and out=='',out)
ok,out=run("update public.entries set slug='a2' where slug='a1' and kind='velo'",A1); check('athlete cannot reassign own entry to someone else',not ok)
# locked data
ok,out=run("insert into public.entries(slug,kind,date,data) values ('a1','snap','2026-11-09','{}')",A1); check('athlete cannot add snap/onboarding',not ok)
ok,out=run("update public.entries set data='{\"hack\":1}' where slug='a1' and kind='snap' returning 1",A1); check('athlete cannot edit own onboarding snap',ok and out=='',out)
ok,out=run("delete from public.entries where slug='a1' and kind='snap' returning 1",A1); check('athlete cannot delete own snap',ok and out=='',out)
ok,out=run("delete from public.entries where slug='a1' and kind='velo' returning 1",A1); check('athlete can delete own velo',ok and out=='1',out)
# boosts
ok,out=run("insert into public.boosts(slug,data) values ('a1','{\"pts\":12}')",A1); check('athlete cannot give self a boost',not ok)
ok,out=run("insert into public.boosts(slug,data) values ('a1','{\"pts\":2}')",C); check('coach adds boost',ok,out)
ok,out=run("select count(*) from public.boosts",A2); check('athletes can see boosts',out=='1',out)
ok,out=run("delete from public.boosts returning 1",A1); check('athlete cannot delete boosts',ok and out=='',out)
# roles / members / invites
ok,out=run("update public.members set role='coach' where user_id='%s' returning 1"%A1,A1); check('athlete cannot promote self',ok and out=='',out)
ok,out=run("insert into public.members(user_id,role) values ('%s','coach')"%A1,A1); check('athlete cannot insert member row',not ok)
ok,out=run("select count(*) from public.invites",A1); check('athlete cannot see invites',ok and out=='0',out)
ok,out=run("insert into public.invites(email,role) values ('me@x.com','coach')",A1); check('athlete cannot invite a coach',not ok)
ok,out=run("insert into public.athletes values ('hack','Hack',now())",A1); check('athlete cannot add athletes',not ok)
ok,out=run("update public.athletes set name='Owned' where slug='a2' returning 1",A1); check('athlete cannot rename another athlete',ok and out=='',out)
ok,out=run("delete from public.athletes where slug='a2' returning 1",A1); check('athlete cannot delete athletes',ok and out=='',out)
# private info
ok,out=run("select data->>'injury' from public.private_info",A1); check('athlete sees only own private info',out=='a1 secret',out)
ok,out=run("update public.private_info set data='{\"injury\":\"edited\"}' where slug='a1' returning 1",A1); check('athlete edits own private info',ok and out=='1',out)
ok,out=run("update public.private_info set data='{}' where slug='a2' returning 1",A1); check('athlete cannot edit other private info',ok and out=='',out)
ok,out=run("select count(*) from public.private_info",C); check('coach sees all private info',out=='2',out)
# eye training
ok,out=run("insert into public.eye_drills values ('d1','{}',now())",A1); check('athlete cannot create drills',not ok)
ok,out=run("insert into public.eye_drills values ('d1','{\"name\":\"x\"}',now())",C); check('coach creates drill',ok,out)
ok,out=run("select count(*) from public.eye_drills",A1); check('athlete reads drills',out=='1',out)
ok,out=run("insert into public.eye_progress(drill_id,level,best) values ('d1',0,90)",A1); check('athlete saves own eye progress',ok,out)
ok,out=run("insert into public.eye_progress(user_id,drill_id,level) values ('%s','d1',0)"%A2,A1); check('athlete cannot save progress as someone else',not ok)
ok,out=run("update public.eye_progress set best=1 where user_id='%s' returning 1"%A1,A2); check('athlete cannot edit others progress',ok and out=='',out)
ok,out=run("select count(*) from public.eye_progress",A2); check('everyone sees eye progress',out=='1',out)
# protocols
ok,out=run("insert into public.protocols values ('p','{}',now())",A1); check('athlete cannot write protocols',not ok)
ok,out=run("insert into public.protocols values ('p','{}',now())",C); check('coach writes protocols',ok,out)
# coach power
ok,out=run("update public.entries set data='{\"mph\":70}' where slug='a2' and kind='velo' returning 1",C); check('coach edits any athlete numbers',ok and out=='1',out)
ok,out=run("insert into public.entries(slug,kind,date,data) values ('a2','snap','2026-11-09','{}')",C); check('coach adds snap',ok,out)
print('\nFAILS:',fails); sys.exit(1 if fails else 0)
