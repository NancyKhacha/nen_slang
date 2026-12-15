import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {join} from 'node:path';
import {daily,moscow,release} from './run.mjs';
import {merge,read,root} from './release.mjs';
import {prepare,validate,compareArt} from './editor.mjs';
import {approved,checkReferences,originals} from './sources.mjs';
import {client} from './models.mjs';

const day='2026-12-15';
const d=read(join(root,'data/catalog.json'));
const c=d.concepts.find(c=>c.slug==='gaz');
const docs=['Газ — согласие на предложение встретиться.','В переписке газ означает предложение действовать вместе.']
 .map((text,index)=>({text,url:c.relevanceEvidence[index].url,date:c.relevanceEvidence[index].date,title:'Материал '+index}));
const refs=docs.map((o,index)=>({index,fragment:o.text,locator:'Строка 1',note:'Пример употребления',usage:true}));
const copy={...c,publishable:true,category:'slang',example:c.examples[0],queries:c.searchPhrases,equivalent:'Погнали!',
 preview:'Предложение действовать вместе или согласие с собеседником.',scene:'Кроссовок на старте',alt:'Кроссовок на цветном фоне',refs};
const review={independent:true,meaningVerified:true,usageVerified:true,appropriate:true,clear:true,artMatches:true,original:true,noText:true};
const reduced={...d,concepts:d.concepts.filter(i=>i!==c),generationPairs:d.generationPairs.filter(p=>p.now!=='gaz')};
const mock={search:async()=>({links:[]}),structured:async name=>name==='article'?copy:review,
 art:async()=>createCanvas(1024,1024).toBuffer('image/png')};
const fixture={read:async()=>({docs}),library:[]};

test('Only selected HTTPS hosts. Unavailable and disallowed pages never become facts',async()=>{
 for(const url of ['http://t-j.ru/article','https://t-j.ru.example.org/a','https://n-e-n.ru@other.ru/a','https://news.google.com/a','https://t-j.ru:4443/a'])assert.equal(approved(url),undefined);
 assert.equal(approved('https://t-j.ru/article?utm_medium=ads#anchor'),'https://t-j.ru/article');
 const {docs:articles,errors}=await originals(docs.map(x=>x.url),day,async (url,robots)=>{
  if(robots)return url.includes('mlg')?'User-agent: *\nDisallow: /':'';
  return '<h1>Значение</h1><meta property="article:published_time" content="2026-09-10"><article>'+docs[0].text.repeat(5)+'</article>';
 });
 assert.equal(articles.length,1);assert.equal(errors.length,1);
});
test('Reject fabricated passages, syndication and stale usage',()=>{
 assert.equal(checkReferences(refs,docs,'Газ',day).length,2);
 assert.throws(()=>checkReferences([refs[0],{...refs[1],fragment:'Посторонняя фраза про газ'}],docs,'Газ',day));
 assert.throws(()=>checkReferences(refs,docs.map(x=>({...x,url:docs[0].url})),'Газ',day));
 assert.throws(()=>checkReferences(refs,docs,'Газ','2028-01-01'));
});
test('No code injection, path traversal, duplicate aliases or unrelated topics',()=>{
 for(const change of [{slug:'../x'},{aliases:['кринж']},{topics:['none']},{definition:'<script>'.repeat(20)}])
  assert.throws(()=>validate({...copy,...change},'Газ',reduced));
});
test('Draft passes checks, enters catalog once, duplicate art is rejected',async()=>{
 const p=await prepare('Газ',structuredClone(reduced),day,mock,fixture);
 assert.equal(p.status,'ready');
 const data=structuredClone(reduced);
 assert.equal(merge(data,p),true);
 assert.equal(merge(data,p),false);
 assert.equal(data.concepts.length,d.concepts.length);
 const webp=Buffer.from(p.image,'base64');
 await assert.rejects(compareArt(webp,[webp]),/duplicate/);
 const problem=await prepare('Газ',reduced,day,{...mock,structured:async name=>name==='article'?copy:{...review,noText:false}},fixture);
 assert.equal(problem.status,'review');assert.equal(problem.card,undefined);
});
test('Usage update preserves local copy and stops on a conflicting edit',async()=>{
 const db=structuredClone(d),word=db.concepts.find(x=>x.slug==='gaz');
 word.relevanceEvidence=[];
 const ai={...mock,art:async()=>assert.fail('never generate a second collage')};
 const p=await prepare('Газ',db,day,ai,fixture);
 assert.equal(p.original.length,64);
 merge(db,p);assert.equal(word.definition,c.definition);assert.equal(word.relevanceEvidence.length,2);
 word.definition+=' Редактор внёс уточнение.';
 assert.throws(()=>merge(db,p),/changed/);
});
test('Moscow clock, limit, deferred candidates, repeat runs and failed deployment',async()=>{
 assert.equal(moscow(new Date('2026-12-14T21:02:00Z')),day);
 const db={jobs:{},inbox:{},releases:[]};let calls=0;
 const ai={search:mock.search,structured:async()=>({words:['Газ','газ','Тест']})};
 const go=date=>daily(db,date,ai,d,()=>{},1,async()=>{calls++;return {status:'wait'}});
 await go(day);await go(day);assert.equal(calls,1);
 await go('2026-12-16');assert.equal(calls,2);
 await go('2026-12-17');assert.equal(calls,2);
 db.jobs.next={status:'ready',payload:{slug:'gaz'}};
 assert.throws(()=>release(db,()=>{},'',{},true,'gaz',()=>{throw Error('test failure')}));
 assert.equal(db.jobs.next.status,'ready');assert.equal(db.releases.length,0);
 release(db,()=>{},'',{},true,false,(_dir,packages)=>{assert.equal(packages.length,0);return 'test'});
 assert.equal(db.jobs.next.status,'ready');
});
test('API adapter uses actual tool citations, structured replies and separate image API without live requests',async()=>{
 assert.throws(()=>client({}),/KEY/);
 const ai=client({OPENAI_API_KEY:'test-only'},async (url,params)=>{
  const body=JSON.parse(params.body);
  if(url.endsWith('/images/generations'))return Response.json({data:[{b64_json:'YQ=='}]});
  assert.equal(body.store,false);
  if(body.tools)return Response.json({status:'completed',output:[{type:'web_search_call',action:{sources:[docs[0]]}}]});
  assert.equal(body.text.format.strict,true);
  return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'{"words":["Газ"]}'}]}]});
 });
 assert.deepEqual((await ai.search('test')).links,[docs[0].url]);
 assert.deepEqual((await ai.structured('leads',{})).words,['Газ']);
 assert.equal((await ai.art('test')).toString(),'a');
});

test('Switching to auto does not release previous private drafts',()=>{
 const db={jobs:{draft:{status:'ready',mode:'draft',payload:{slug:'old'}},
  approved:{status:'ready',mode:'auto',payload:{slug:'new'}}},releases:[]};
 release(db,()=>{},'',{},true,undefined,(_dir,packages)=>{
  assert.deepEqual(packages.map(p=>p.slug),['new']);return 'test';
 });
 assert.equal(db.jobs.draft.status,'ready');assert.equal(db.jobs.approved.status,'published');
});
