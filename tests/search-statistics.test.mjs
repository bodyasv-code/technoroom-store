import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {analyticsChoice,CONSENT_KEY} from '../public/analytics-choice.js';
import {reportableTerm} from '../public/search-term.js';
import {rememberSearch,takeSearchSubmission,selectedSuggestion} from '../public/search-statistics.js';
import {collectSearch} from '../server/search-statistics.js';

function fixture(){
  const storage=()=>{
    const map=new Map();
    return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  };
  const calls=[];
  const win={location:{hostname:'www.technoroom.com.ua'},localStorage:storage(),sessionStorage:storage(),
    fetch:async (url,init)=>calls.push({url,...init,body:JSON.parse(init.body)})};
  const choose=(choice,key=CONSENT_KEY)=>win.localStorage.setItem(key,JSON.stringify({choice,at:Date.now()}));
  return {win,calls,choose};
}

test('reportable terms reject contacts and preserve model distinctions',()=>{
  for(const raw of ['+38 050 123 45 67','050-123-45-67','тел 067 123 4567','www.x.ua','white@example.net',
    'https://test.ua','test.com','123456789','<svg>','a','..','123@','a'.repeat(65),{}])assert.equal(reportableTerm(raw),'');
  for(const raw of ['006R01739','MR.JQU11.001','  Проєктор   Epson  ','6928C008','MF667Cdw'])
    assert.equal(reportableTerm(raw),raw.toLowerCase().trim().replace(/\s+/g,' '));
});

test('ignore consent from an earlier notice, old refusals remain effective, recheck on delivery',()=>{
  const {win,calls,choose}=fixture();
  for(const choice of ['denied','granted']){
    choose(choice,'technoroom-analytics-consent-v3');
    assert.equal(analyticsChoice(win),choice==='denied'?'denied':null);
    rememberSearch('epson',win);
    selectedSuggestion('epson',false,win);
    assert.equal(takeSearchSubmission('epson',win),undefined);
  }
  choose('granted');
  rememberSearch('epson',win);
  const finish=takeSearchSubmission('epson',win);
  choose('denied');
  finish('epson',{scores:new Map()});
  assert.equal(calls.length,0);
});

test('one event per submission or suggestion, none for direct links, redraws and mismatches',()=>{
  const {win,calls,choose}=fixture();
  choose('granted');
  assert.equal(takeSearchSubmission('epson',win),undefined);
  rememberSearch('epson',win);
  assert.equal(takeSearchSubmission('canon',win),undefined);
  rememberSearch('epson',win);
  win.performance={getEntriesByType:()=>[{type:'reload'}]};
  assert.equal(takeSearchSubmission('epson',win),undefined);
  delete win.performance;
  rememberSearch('epson',win);
  const failed=takeSearchSubmission('epson',win);
  failed('epson',null);
  failed('epson',{scores:{size:0}});
  for(const [size,approximate] of [[0,false],[1,false],[2,true]]){
    rememberSearch('Epson',win);
    const complete=takeSearchSubmission('epson',win);
    complete('epson',{scores:{size},approximate});
    complete('epson',{scores:{size:0}});
    assert.equal(takeSearchSubmission('epson',win),undefined);
  }
  selectedSuggestion('Canon',false,win);
  selectedSuggestion('0501234567',true,win);
  assert.deepEqual(calls.map(c=>c.body.outcome),['empty','match','similar','match']);
  assert.ok(calls.every(c=>c.credentials==='omit'&&c.referrerPolicy==='origin'&&c.keepalive));
});

test('server accepts only validated outcomes from the store and sends only aggregates to storage',async()=>{
  const headers={origin:'https://www.technoroom.com.ua','content-type':'application/json'};
  const calls=[];
  const db={rpc:async(...args)=>{calls.push(args);return {error:null};}};
  const response={status(n){return {end:()=>n};},setHeader(){}};
  const record=(term,outcome,h=headers)=>collectSearch({headers:h,body:{term,outcome,user:'ignore'}},response,db);
  assert.equal(await record('Epson','match',{...headers,origin:'https://example.org'}),403);
  assert.equal(await record('foo@example.org','empty'),400);
  assert.equal(await record('Epson','weird'),400);
  assert.equal(await record('Epson','similar'),204);
  assert.deepEqual(calls,[['record_store_search',{p_term:'epson',p_outcome:'similar'}]]);
});

const pg=await import('@electric-sql/pglite').catch(err=>{if(err.code!=='ERR_MODULE_NOT_FOUND')throw err;});
test('SQL enforces owner-only reports and server-only writes, totals, date windows and retention',{skip:!pg},async()=>{
  const db=new pg.PGlite();
  try{
    await db.exec("create role anon; create role authenticated; create role service_role; create schema auth; create function auth.uid() returns int language sql as 'select 1';create table public.profiles(id integer,role text);insert into public.profiles values(1,'manager');");
    const sql=await readFile(new URL('../supabase/store-search-report.sql',import.meta.url),'utf8');
    await db.exec(sql);
    await db.exec(sql);
    const report=async days=>(await db.query('select public.store_search_report($1) as data',[days])).rows[0].data;
    const add=outcome=>db.query("select public.record_store_search('проєктор epson',$1)",[outcome]);
    await db.exec("insert into store_reporting.search_daily(day,term) select (now() at time zone 'Europe/Kyiv')::date-i,'old' from unnest(array[6,7,29,30]) i;set role anon");
    await assert.rejects(report(7),{code:'42501'});
    await assert.rejects(add('match'),{code:'42501'});
    await db.exec('set role authenticated');
    await assert.rejects(add('match'),{code:'42501'});
    await assert.rejects(db.query("select store_reporting.record_store_search('test','empty')"),{code:'42501'});
    assert.equal((await db.query("select count(*) as n from pg_proc where pronamespace='public'::regnamespace and prosecdef and proname in ('record_store_search','store_search_report')")).rows[0].n,0);
    await assert.rejects(report(7),{code:'42501'});
    await db.exec("reset role;update public.profiles set role='owner';set role authenticated");
    await assert.rejects(db.query('select * from store_reporting.search_daily'),{code:'42501'});
    assert.deepEqual(await report(1),{total:0,empty:0,similar:0,popular:[],misses:[],alternatives:[]});
    await db.exec('set role service_role');
    for(const outcome of ['match','similar','empty','empty'])await add(outcome);
    await db.exec('set role authenticated');
    assert.deepEqual(await report(1),{total:4,empty:2,similar:1,popular:[['проєктор epson',4]],misses:[['проєктор epson',2]],alternatives:[['проєктор epson',1]]});
    assert.equal((await report(7)).total,5);
    assert.equal((await report(30)).total,7);
    await assert.rejects(report(31),{code:'22023'});
    await db.exec('reset role');
    assert.equal((await db.query('select count(*) as n from store_reporting.search_daily')).rows[0].n,4);
  }finally{await db.close();}
});
