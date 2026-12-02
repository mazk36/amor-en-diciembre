// Isolated PostgreSQL container. Does not connect to your Supabase project.
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
const name=`advent-test-${process.pid}`;
function run(args,input){const r=spawnSync('docker',args,{input,encoding:'utf8'});if(r.status!==0)throw new Error(r.stderr||r.stdout);return r.stdout;}
function sql(text){return run(['exec','-i',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-q'],text);}
try{
 run(['run','--rm','-d','--name',name,'-e','POSTGRES_HOST_AUTH_METHOD=trust','postgres:16-alpine']);
 for(let i=0;i<30;i++){const r=spawnSync('docker',['exec',name,'pg_isready','-U','postgres'],{stdio:'ignore'});if(r.status===0)break;await delay(300);}
 sql(`create role anon; create role authenticated; create schema auth; create schema storage;
 create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth,storage to authenticated,anon;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid,name text,bucket_id text); alter table storage.objects enable row level security; grant select,insert on storage.objects to authenticated;
 create function public.test_clock() returns timestamptz language sql stable as $$ select current_setting('test.now')::timestamptz $$;
 set test.now='2026-11-30T23:59:59-05:00';`);
 // Only this disposable test database has a clock seam. Production SQL has none.
 sql(`set test.now='2026-11-30T23:59:59-05:00';\n`+readFileSync(new URL('../supabase/migrations/001_advent.sql',import.meta.url),'utf8').replaceAll('clock_timestamp()','public.test_clock()'));
 const admin='00000000-0000-4000-8000-000000000001',partner='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003';
 sql(`insert into auth.users values('${admin}'),('${partner}'),('${outsider}');insert into public.members values('${admin}','admin'),('${partner}','partner');
 update public.surprises set published=jsonb_build_object('title','Secret '||day,'color','#c7a66b','blocks',jsonb_build_array(jsonb_build_object('type','image','path',day||'/private.jpg')));
 insert into storage.objects(name,bucket_id) select day||'/private.jpg','surprises' from public.surprises;`);
 let checks=0;
 function query(user,now,body,role='authenticated'){return sql(`set role ${role};set request.jwt.claim.sub='${user}';set test.now='${now}';${body}`);}
 function assertQuery(user,now,expression,label){const out=query(user,now,`select case when (${expression}) then 'PASS' else 'FAIL' end;`);if(!out.includes('PASS')||out.includes('FAIL'))throw new Error(`${label}: ${out}`);checks++;console.log(`✓ ${label}`);}
 assertQuery(partner,'2026-12-01T04:59:59Z',`public.open_gift(1)->>'error'='future'`,'Before December: locked');
 assertQuery(partner,'2026-12-01T05:00:00Z',`(public.calendar_status()->'days'->0->>'state')='today'`,'Midnight Lima releases day 1');
 assertQuery(partner,'2026-12-01T17:00:00Z',`public.open_gift(2)->>'error'='future'`,'Direct future RPC rejected');
 assertQuery(partner,'2026-12-01T17:00:00Z',`public.read_gift(2)->>'error'='locked'`,'GET future content rejected');
 assertQuery(partner,'2026-12-01T17:00:00Z',`(select count(*) from public.surprises)=0`,'RLS hides all surprise rows');
 assertQuery(partner,'2026-12-01T17:00:00Z',`(select count(*) from storage.objects)=0`,'RLS hides future media');
 assertQuery(partner,'2026-12-01T17:00:00Z',`(public.open_gift(1)->'gift'->>'title')='Secret 1'`,'Today opens successfully');
 assertQuery(partner,'2026-12-01T17:00:00Z',`(public.open_gift(1)->'gift'->>'title')='Secret 1'`,'Repeated open is idempotent');
 assertQuery(partner,'2026-12-01T17:00:00Z',`(select count(*) from public.openings)=1`,'Exactly one persisted opening');
 assertQuery(partner,'2026-12-01T17:00:00Z',`(select count(*) from storage.objects)=1`,'Only media attached to an opened gift is readable');
 assertQuery(partner,'2026-12-02T04:59:59Z',`public.open_gift(2)->>'error'='future'`,'UTC midnight does not unlock tomorrow');
 sql(`update public.surprises set published=null where day=2;`);
 assertQuery(partner,'2026-12-02T05:00:00Z',`public.open_gift(2)->>'error'='preparing'`,'Unpublished gift returns preparing');
 assertQuery(partner,'2026-12-02T05:00:00Z',`(select count(*) from public.openings)=1`,'Preparing does not record opening');
 assertQuery(partner,'2026-12-03T05:00:00Z',`public.open_gift(2)->>'error'='missed'`,'A missed day remains locked');
 assertQuery(partner,'2027-01-01T00:00:00Z',`public.read_gift(1)->'gift'->>'title'='Secret 1'`,'Memories persist in a later DB connection/year');
 assertQuery(partner,'2026-12-25T05:00:00Z',`public.open_gift(25)->'gift'->>'title'='Secret 25'`,'Christmas release');
 assertQuery(admin,'2026-12-01T17:00:00Z',`(select count(*) from public.surprises)=25`,'Admin can edit all days');
 assertQuery(outsider,'2026-12-01T17:00:00Z',`(select count(*) from public.surprises)=0`,'Uninvited account sees no rows');
 const updateResult=query(partner,'2026-12-01T17:00:00Z',`with changed as (update public.surprises set published='{}' returning day) select case when count(*)=0 then 'PASS' else 'FAIL' end from changed;`);if(!updateResult.includes('PASS'))throw new Error('Partner updated a gift');checks++;console.log('✓ Partner update affects zero rows');
 for(const [user,body,label,role] of [[partner,`insert into public.openings(user_id,day) values('${partner}',2)`,'Cannot forge opening','authenticated'],[partner,`update public.members set role='admin'`,'Cannot promote self','authenticated'],[outsider,'select public.calendar_status()','Uninvited calendar RPC blocked','authenticated'],['','select public.open_gift(1)','Anonymous RPC blocked','anon']]){
  let denied=false;try{query(user,'2026-12-01T17:00:00Z',body,role);}catch{denied=true;}if(!denied)throw new Error(label);checks++;console.log(`✓ ${label}`);
 }
 console.log(`Database: ${checks} checks passed.`);
}finally{spawnSync('docker',['rm','-f',name],{stdio:'ignore'});}
