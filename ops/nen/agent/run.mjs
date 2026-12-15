import {existsSync,mkdirSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {normalize} from '../../../src/search.mjs';
import {client} from './models.mjs';
import {prepare,hash} from './editor.mjs';
import {build,merge,read,root,save} from './release.mjs';

export const moscow=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(now);
const days=(a,b)=>Math.floor((Date.parse(a)-Date.parse(b))/86400000);
export function ingest(dir,db){
 for(const file of readdirSync(dir).filter(name=>/^report-\d{8}-\d{6}\.json$/.test(name)).sort()){
  if(db.reports.includes(file))continue;
  const report=read(join(dir,file));
  for(const candidate of report.candidates){
   const key=hash(candidate.url+' '+normalize(candidate.title));
   db.inbox[key]??={title:candidate.title,published:candidate.published,url:candidate.url};
  }
  db.reports.push(file);
 }
}
export async function daily(db,today,ai,d,store,limit,worker=prepare,mode="draft"){
 if(db.lastRun===today)return;
 db.lastRun=today;
 store();
 const batch=Object.entries(db.inbox).filter(([,v])=>!v.processed).slice(0,120);
 const news=await ai.search('Сегодня '+today+'. Ищи за последнюю неделю свежие разборы сленга на сайте n-e-n.ru и новые русскоязычные подростковые выражения.'+
  (['11','12','01'].includes(today.slice(5,7))?' Проверь также официальные списки слов года Грамоты.':''));
 const leads=await ai.structured('leads',{today,news:news.summary,headlines:batch.map(([,v])=>v.title)});
 for(const term of leads.words.slice(0,12)){
  if(typeof term!=='string'||term.length>55||!normalize(term)||/[<>\n]/.test(term))continue;
  const id=hash(normalize(term));
  const old=db.jobs[id];
  if(!old||(['duplicate','deferred','published'].includes(old.status)&&days(today,old.updated)>=30))
   db.jobs[id]={term,created:today,updated:today,status:'new',attempts:0};
 }
 for(const [,row] of batch)row.processed=today;
 store();
 const additions=new Map();
 for(const {payload} of db.releases){
  if(merge(d,payload))additions.set(payload.slug,Buffer.from(payload.image,'base64'));
 }
 for(const job of Object.values(db.jobs)){
  if(job.status!=='ready'||(mode==='auto'&&job.mode==='draft'))continue;
  const p=job.payload;
  if(merge(d,p))additions.set(p.slug,Buffer.from(p.image,'base64'));
 }
 const jobs=Object.values(db.jobs).filter(j=>j.status==='new'||j.status==='error'||
  (j.status==='wait'&&days(today,j.updated)>=7)).sort((a,b)=>a.updated.localeCompare(b.updated));
 let failed=false;
 for(const j of jobs.slice(0,limit)){
  j.updated=today;
  j.attempts++;
  try{
   const p=await worker(j.term,d,today,ai,{additions});
   j.status=p.status;
   j.reason=p.reason;
   j.errors=p.errors;
   if(p.status==='ready'){
    if(merge(d,p))additions.set(p.slug,Buffer.from(p.image,'base64'));
    j.payload=p;
    j.mode=mode;
    console.log('Prepared',p.slug);
   }else if(j.status==='wait'&&days(today,j.created)>=30)j.status='deferred';
  }catch(e){
   j.status=j.attempts>=3?'review':'error';
   j.reason=e.message.slice(0,300);
   failed=true;
  }
  store();
 }
 if(failed)throw Error('Some candidates failed. Inspect agent/queue.json');
}
export function mainPaths(env){
 const dir=resolve(env.WATCH_DIR||join(root,'var/watch')),state=join(dir,'agent');
 mkdirSync(state,{recursive:true,mode:0o700});
 return {dir,state,file:join(state,'queue.json')};
}
export function release(db,store,state,env,live,selected,assemble=build){
 const all=Object.values(db.jobs);
 const chosen=selected===false?[]:all.filter(j=>j.status==='ready'&&
  (selected?j.payload.slug===selected:!live||j.mode==='auto'));
 if(selected&&!chosen.length)throw Error('No ready package for this slug');
 const packages=[...db.releases.map(r=>r.payload),...chosen.map(j=>j.payload)];
 const version=assemble(state,packages,env,live);
 if(live){
  for(const job of chosen){
   db.releases.push({version,payload:job.payload});
   job.status='published';job.version=version;
   job.updated=moscow(new Date());
   delete job.payload;
  }
  store();
 }
 console.log(live?'Activated '+version:'Checked private preview',packages.length,'packages');
}
async function main(){
 const env=process.env,action=process.argv[2]||'daily',slug=process.argv[3];
 const {dir,state,file}=mainPaths(env);
 const db=existsSync(file)?read(file):{inbox:{},reports:[],jobs:{},releases:[]};
 const store=()=>save(file,db);
 const mode=env.NEN_AGENT_MODE||'off';
 if(action==='status'){
  console.table(Object.values(db.jobs).map(j=>({term:j.term,status:j.status,slug:j.payload?.slug,reason:j.reason,date:j.updated})));
  return;
 }
 if(['reject','retry'].includes(action)){
  const job=Object.values(db.jobs).find(j=>j.term===slug);
  if(!job||job.status==='published')throw Error('Choose an unpublished term');
  delete job.payload;
  job.status=action==='retry'?'new':'rejected';job.attempts=0;
  job.updated=moscow(new Date());store();return;
 }
 if(action==='preview'||action==='publish'||action==='rebuild'){
  if(action==='publish'&&!slug)throw Error('Choose a slug to publish');
  return release(db,store,state,env,action!=='preview',action==='rebuild'?false:slug);
 }
 if(action!=='daily'||!['off','draft','auto'].includes(mode))throw Error('Unknown action or mode');
 if(mode==='off')return;
 const limit=Number(env.NEN_DAILY_LIMIT||1);
 if(!Number.isInteger(limit)||limit<1||limit>5)throw Error('NEN_DAILY_LIMIT must be 1..5');
 const d=read(join(root,'data/catalog.json'));

 ingest(dir,db);store();
 const today=moscow(new Date());
 if(db.lastRun===today){console.log('Already processed '+today);return;}
 const ai=client(env);
 await daily(db,today,ai,d,store,limit,prepare,mode);
 if(Object.values(db.jobs).some(j=>j.status==='ready'&&(mode==='draft'||j.mode==='auto'))){
  release(db,store,state,env,mode==='auto');
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
 main().catch(e=>{console.error(e.message.slice(0,350));process.exitCode=1;});
