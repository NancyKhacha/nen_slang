import {battleRounds,verdict} from '../src/battle.mjs';
import {questions} from '../src/game.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {search,allConcepts,wordOfDay} from '../src/catalog-data.mjs';
import {usageSignal,currentPool,isCurrent,publicSource} from '../src/relevance.mjs';
import {phraseMatches} from '../src/phrasebook.mjs';
import {catalog, esc} from '../src/views.mjs';
import {termShareCopy, typeset} from '../src/editorial.mjs';
const root=resolve(import.meta.dirname,'..');
const data=JSON.parse(readFileSync(resolve(root,'data/catalog.json'),'utf8'));
test('all catalog cards, source links, categories and collections are published',()=>{
 assert.ok(data.concepts.length>=235);assert.equal(allConcepts(data).length,data.concepts.length);
 for(const c of data.concepts){const html=readFileSync(resolve(root,'dist/term/'+c.slug+'.html'),'utf8');assert.ok(html.includes('<h1>'));for(const id of c.sources){const source=data.sources.find(s=>s.id===id);assert.ok(source);if(c.publicSourceIds.includes(id)&&publicSource(source))assert.ok(html.includes(source.url.replaceAll('&','&amp;')));}}
 for(const c of data.taxonomy.categories)assert.ok(existsSync(resolve(root,'dist/category/'+c.id+'.html')));
 for(const c of data.taxonomy.collections)assert.ok(existsSync(resolve(root,'dist/collections/'+c.id+'.html')));
});
test('search, aliases, category filters and pagination work with JSON',()=>{
 assert.equal(search(data,{q:'лор'})[0].slug,'lor');assert.equal(search(data,{q:'crush'})[0].slug,'crush');
 assert.ok(search(data,{category:'past'}).every(c=>c.categories.includes('past')));
 assert.equal(search(data,{q:'  КРАШ  ',category:'past'})[0].slug,'crush');assert.equal(search(data,{q:'krash'})[0].slug,'crush');assert.ok(search(data,{q:'лор'}).length>=4);assert.ok(search(data,{q:'kapus'}).some(c=>c.slug==='kapusta'));assert.ok(search(data,{q:'деньги'}).some(c=>c.slug==='kapusta'));
 assert.equal(data.curatedGenerationPairs.length,68);assert.equal(data.generationPairs.length,data.concepts.length);const past=catalog(data,new URL('https://example.test/category/past'),'','past');assert.ok(past.includes('pair-card'));assert.ok(!past.includes('<form'));
 const cringe=catalog(data,new URL('https://example.test/category/cringe'),'','cringe');assert.ok(!cringe.includes('<select'));assert.ok(!cringe.includes('Применить'));
 const html=catalog(data,new URL('https://example.test/catalog?q=лор'));assert.ok(html.includes('/term/lor'));
 assert.ok(catalog(data,new URL('https://example.test/catalog?page=2')).includes('aria-current="page"'));
});
test('daily word and random pool stay current; phrasebook works without API',()=>{
 const pool=currentPool(allConcepts(data));assert.ok(pool.length>1);assert.ok(pool.every(isCurrent));
 const a=wordOfDay(pool,new Date('2026-12-13T00:00:00Z')),b=wordOfDay(pool,new Date('2026-12-13T23:59:59Z')),c=wordOfDay(pool,new Date('2026-12-14T00:00:00Z'));
 assert.equal(a.id,b.id);assert.notEqual(a.id,c.id);
 assert.equal(phraseMatches(data,'мне всё равно').items.length,0);assert.ok(phraseMatches(data,'классно').items.some(x=>x.card.slug==='imba'));assert.ok(phraseMatches(data,'krash').items.some(x=>x.card.slug==='crush'));assert.equal(phraseMatches(data,'квантовый огурец').items.length,0);
});
test('published output contains no disabled routes or runtime database code',()=>{
 const files=readdirSync(resolve(root,'dist'),{recursive:true}).filter(p=>/\.(html|mjs|js)$/.test(p));
 for(const file of files){const text=readFileSync(resolve(root,'dist',file),'utf8');assert.doesNotMatch(text,/href="\/(?:quiz|battle|admin)(?:["/])|\/api\/|node:sqlite|data-vote|data-suggestion|interactive\.js/);}
 for(const path of ['admin.html','quiz.html','battle.html','assets/interactive.js'])assert.ok(!existsSync(resolve(root,'dist',path)));
});


test('word search handles misspellings, keyboard layout, full questions and useful empty states', () => {
 for (const [q, slug] of [['crush','crush'], ['крша','crush'], ['rhby;','cringe'], ['что значит кринж','cringe'], ['💀','emoji-skull'], ['имхо','imho']]) {
  assert.equal(search(data,{q})[0]?.slug,slug,q);
 }
 assert.deepEqual(search(data,{q:'???'}),[]);
 assert.deepEqual(search(data,{q:'квантовый огурец'}),[]);
 const empty=catalog(data,new URL('https://example.test/catalog?q='+encodeURIComponent('ссора с подругой')));
 assert.ok(empty.includes('Ничего не нашли'));
 assert.ok(empty.includes('Подборки по теме'));
 assert.ok(empty.includes('/collections/relationships'));
});

test('every term has a square collage, a title and short explanation, plus a separate downloadable card', () => {
 const titles=new Set(),descriptions=new Set(),shareTitles=new Set(),shareDescriptions=new Set(),images=new Set(),hashes=new Set();
 for (const c of allConcepts(data)) {
  const html=readFileSync(resolve(root,'dist/term/'+c.slug+'.html'),'utf8');
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
  const desc=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  const imageURL=html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(title&&desc&&canonical&&imageURL,c.slug);
  const share=termShareCopy(c);
  assert.equal(share.title,c.title);
  assert.equal(share.description,share.lead);
  assert.ok(share.lead.length > 10 && share.lead.length <= 110,c.slug);
  assert.notEqual(share.lead,c.teaser?.trim(),c.slug);
  assert.notEqual(share.lead,c.definition.trim(),c.slug);
  assert.doesNotMatch(share.lead,/\?|^(?:Как|Кого|Кто|Когда|Почему|Зачем|Где|Что)(?:\s|,)/u,c.slug);
  assert.ok(html.includes(`property="og:title" content="${esc(share.title)}"`),c.slug);
  assert.ok(html.includes(`property="og:description" content="${esc(share.description)}"`),c.slug);
  assert.ok(html.includes(`name="twitter:title" content="${esc(share.title)}"`),c.slug);
  assert.ok(html.includes(`name="twitter:description" content="${esc(share.description)}"`),c.slug);
  assert.ok(html.includes(`property="og:url" content="${canonical}"`),c.slug);
  assert.ok(html.includes(`name="twitter:image" content="${imageURL}"`),c.slug);
  const url=new URL(imageURL);
  assert.equal(url.origin,new URL(canonical).origin,c.slug);
  assert.equal(url.pathname,`/assets/og/${c.slug}.png`);
  const download = `/assets/cards/${c.slug}.png`;
  assert.ok(html.includes(`href="${download}" download="nen-${c.slug}.png"`));
  const card=readFileSync(resolve(root,'dist',download.slice(1)));
  assert.equal(card.readUInt32BE(16),1200);
  assert.equal(card.readUInt32BE(20),630);
  const file=readFileSync(resolve(root,'dist',url.pathname.slice(1)));
  assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const size=file.readUInt32BE(16);
  assert.ok(size >= 320);
  assert.equal(file.readUInt32BE(20),size);
  for(const dimension of ['width','height']) assert.ok(html.includes(`property="og:image:${dimension}" content="${size}"`),c.slug);
  const hash=createHash('sha256').update(file).digest('hex');
  assert.equal(url.searchParams.get('v'),hash.slice(0,12));
  const shared=new URL(canonical);
  shared.search=url.search;
  assert.ok(html.includes(`id="share-address" type="url" readonly value="${shared.href}"`),c.slug);
  assert.ok(html.includes(`https://t.me/share/url?url=${encodeURIComponent(shared.href)}"`),c.slug);
  hashes.add(hash);
  titles.add(title);descriptions.add(desc);images.add(imageURL);
  shareTitles.add(share.title);shareDescriptions.add(share.description);
 }
 for (const values of [titles,descriptions,shareTitles,shareDescriptions,images,hashes]) assert.equal(values.size,allConcepts(data).length);
 const example=readFileSync(resolve(root,'dist/term/shipperit.html'),'utf8');
 assert.match(example, /property="og:title" content="Шипперить"/);
 assert.match(example, /property="og:description" content="Представлять двух героев или знакомых романтической парой\."/);
 const randomExample=readFileSync(resolve(root,'dist/term/choppelganger.html'),'utf8');
 assert.match(randomExample,/property="og:description" content="Обидное прозвище для человека, которого считают менее привлекательным двойником\./);
});


test('sections and collections have distinct search metadata and static pagination', () => {
 const read = path => readFileSync(resolve(root, 'dist', path), 'utf8');
 const titles = new Set(), descriptions = new Set();
 const pages = ['index.html', 'catalog.html', 'collections.html',
  ...data.taxonomy.categories.map(c => 'category/' + c.id + '.html'),
  ...data.taxonomy.collections.map(c => 'collections/' + c.id + '.html')];
 for (const file of pages) {
  const html = read(file);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title && description, file);
  titles.add(title);
  descriptions.add(description);
 }
 assert.equal(titles.size, pages.length);
 assert.equal(descriptions.size, pages.length);
 const slang = read('category/slang.html');
 assert.match(slang, /href="\/category\/slang\/page\/2"/);
 assert.doesNotMatch(slang, /href="\/term\/side-quest"/);
 assert.match(read('category/trends.html'), /href="\/term\/side-quest"/);
 const second = read('category/slang/page/2.html');
 assert.match(second, /rel="canonical" href="[^"]+\/category\/slang\/page\/2"/);
 assert.match(second, /aria-current="page" aria-label="Страница 2"/);
 const links = html => [...html.matchAll(/class="word-link" href="\/term\/([^"]+)"/g)].map(match => match[1]);
 assert.ok(links(second).length);
 assert.ok(links(slang).every(slug => !links(second).includes(slug)));
 assert.match(read('sitemap.xml'), /\/category\/slang\/page\/2<\/loc>/);
 assert.equal(typeset('Мы и в школе, и на улице'), 'Мы и\u00a0в\u00a0школе, и\u00a0на\u00a0улице');
});

test('mobile navigation and five unique playable editorial questions', () => {
 const html = readFileSync(resolve(root,'dist/play.html'),'utf8');
 assert.match(html, /data-game/);
 const nav = html.match(/<nav class="mobile-nav".*?<\/nav>/)[0];
 assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]), ['/', '/catalog', '/random', '/translate', '/play']);
 assert.match(nav, /href="\/play" aria-current="page"/);
 for (let i = 0; i < 50; i++) {
  const round = questions(data);
  assert.equal(round.length, 5);
  assert.equal(new Set(round.flatMap(q=>q.options.map(c=>c.slug))).size, 15);
  for (const {options, answer, clue} of round) {
   assert.equal(options.length, 3);
   assert.ok(options.includes(answer));
   assert.ok(data.curatedGenerationPairs.some(p=>p.now===answer.slug && p.then.split(';')[0]===clue));
   assert.ok(termShareCopy(answer).lead);
  }
 }
});

test('every result has a short explanation and its own illustration', () => {
 const html = catalog(data, new URL('https://example.test/catalog?q=лор')).split('id="catalog-results"')[1].split('</main>')[0];
 const covers = [...html.matchAll(/<img src="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(covers.length, search(data, {q:'лор'}).length);
 assert.equal(new Set(covers).size, covers.length);
 for (const c of search(data, {q:'лор'})) {
  assert.ok(html.includes('id="word-' + c.slug + '"'));
  assert.ok(html.includes(esc(typeset(termShareCopy(c).lead))));
 }
});

test('two balanced rounds with distinct answers, verdict and playable solo mode',()=>{
 for(let n=0;n<40;n++){
  const rounds=battleRounds(data);
  assert.deepEqual(rounds.map(x=>x.length),[5,5]);
  assert.equal(new Set(rounds.flat().map(q=>q.prompt)).size,10);
  for(const q of rounds.flat()){
   assert.equal(new Set(q.options).size,3);
   assert.ok(q.options.includes(q.answer));
   assert.ok(q.detail);
  }
  for(const q of rounds[0])assert.ok(q.card&&!q.card.categories.includes('past'));
  for(const q of rounds[1])if(q.card)assert.ok(q.card.categories.includes('past'));
 }
 assert.match(verdict(1,1),/Ничья/);
 assert.match(verdict(5,2),/Родители/);
 assert.match(verdict(1,3),/Подростки/);
});
test('phrasebook acceptance, personal phrasing, old expressions and negation',()=>{
 const sample=JSON.parse(readFileSync(resolve(root,'NEN_CODEX_PACKAGE_v5/NEN_phrasebook_acceptance.json'),'utf8'));
 const actual=query=>phraseMatches(data,query).items.map(x=>x.card.slug);
 for(const {query,expectedSlugs} of sample){
  const found=actual(query);
  if(expectedSlugs.length)assert.ok(expectedSlugs.includes(found[0]),query);
  else assert.deepEqual(found,[],query);
 }
 for(const q of ['ты мне нравишься','ты мне очень нравишься','я в тебя влюбилась','Как сказать по-подростковому «ты мне нравишься»?'])assert.equal(actual(q)[0],'crush');
 for(const q of ['ты мне не нравишься','мне нравится пицца','я в тебя не влюблена'])assert.deepEqual(actual(q),[]);
 assert.equal(actual('весь кайф обломал')[0],'minus-vibe');
});

test('translator boots with its own code and public data and covers misunderstandings',()=>{
 const html=readFileSync(resolve(root,'dist/translate.html'),'utf8');
 assert.doesNotMatch(html,/<script[^>]+src=/);
 const js=html.match(/<script type="module">([\s\S]+?)<\/script>/)[1];
 assert.doesNotMatch(js,/\bimport\s*\(/);
 const snapshot=JSON.parse(html.match(/<script type="application\/json" id="phrase-data">([\s\S]+?)<\/script>/)[1]);
 assert.equal(snapshot.concepts.length,data.concepts.length);
 for (const q of ['я тебя не понимаю','Я не понимаю тебя!','вообще не понял','Не выкупаю','Как сказать по-подростковому «я тебя не понимаю»?']){
  const result=phraseMatches(snapshot,q);
  assert.equal(result.reply.title,'Не выкупаю',q);
  assert.equal(result.reply.variants[0][0],'Я тебя не выкупаю.');
 }
 assert.equal(phraseMatches(snapshot,'не понял шутки').reply.title,'Не выкупаю прикола');
 assert.equal(phraseMatches(snapshot,'я тебя понимаю').reply.title,'Жиза');
 for(const q of ['прости','прости меня','что ты делаешь'])assert.equal(phraseMatches(snapshot,q).items.length,0);
 assert.equal(phraseMatches(snapshot,'бесит').items[0].card.slug,'agritsya');
 assert.equal(phraseMatches(snapshot,'очень просто').items[0].card.slug,'izi');
 assert.equal(phraseMatches(snapshot,'ты мне нравишься').items[0].card.slug,'crush');
 assert.equal(phraseMatches(snapshot,'ты мне не нравишься').items.length,0);
});

test('all topic phrases resolve with the published data, including chat abbreviations',()=>{
 const html=readFileSync(resolve(root,'dist/translate.html'),'utf8');
 const snapshot=JSON.parse(html.match(/id="phrase-data">([\s\S]+?)<\/script>/)[1]);
 const lookup=q=>phraseMatches(snapshot,q).reply;
 assert.ok(snapshot.dialogues.length>=75);
 for(const entry of snapshot.dialogues){
  assert.ok(entry.lead && entry.topic && entry.variants.length>=2,entry.title);
  assert.ok(existsSync(resolve(root,'dist/assets/images/collages',entry.art+'.webp')),entry.art);
  for(const [text,context] of entry.variants)assert.ok(text && context,entry.title);
  for(const q of entry.queries)assert.equal(lookup(q),entry,q);
 }
 for(const [a,b] of [['я тебя понимаю','я тебя не понимаю'],['я скучаю','мне скучно'],['давай встречаться','давай встретимся'],['проверь личку','напиши в личку'],['уже иду','я дома']]){
  assert.ok(lookup(a)&&lookup(b));
  assert.notEqual(lookup(a),lookup(b));
 }
 for(const [query,target] of [['мам, я люблю тебя!','Лю тебя ❤️'],['как сказать по-молодёжному я скучаю','Скучаю по тебе'],['что значит чд','Чд?'],['что значит АФК?','Я АФК'],['прости меня','Сорян'],['ты мне не нравишься','Я не хочу встречаться']]){
  assert.equal(lookup(query)?.title,target,query);
 }
 for(const q of ['не люблю тебя','я не скучаю','я не устал','я не горжусь тобой','я не хочу спать','я не хочу с тобой играть']){
  assert.equal(lookup(q),undefined,q);
  assert.deepEqual(phraseMatches(snapshot,q).items,[],q);
 }
 for(const [q,slug] of [['крик роналду','siuuu'],['шесть семь','six-seven'],['сердечко','emoji-heart'],['не верю','emoji-cap']]){
  const item=phraseMatches(snapshot,q).items[0];
  assert.equal(item?.card.slug,slug,q);
  assert.ok(item.card.examples.length);
 }
});

test('play works with its own snapshot and skips missing cards before sampling',()=>{
 const html=readFileSync(resolve(root,'dist/play.html'),'utf8');
 assert.doesNotMatch(html,/<script[^>]+src=/);
 const snapshot=JSON.parse(html.match(/id="game-data">([\s\S]+?)<\/script>/)[1]);
 for(const pool of [snapshot,{...snapshot,concepts:snapshot.concepts.filter(c=>c.slug!=='crush')}]) {
  for(let n=0;n<20;n++){
   const rounds=battleRounds(pool);
   assert.deepEqual(rounds.map(x=>x.length),[5,5]);
   assert.ok(rounds.flat().every(q=>q.detail));
   assert.equal(questions(pool).length,5);
  }
 }
 for(const concepts of [[],snapshot.concepts.slice(0,1)]){
  assert.ok(battleRounds({...snapshot,concepts}).every(r=>r.length<5));
  assert.equal(questions({...snapshot,concepts}).length,0);
 }
});

test('each definition has one private meter keyed by stable concept ID',()=>{
 const ids=new Set();
 for(const card of allConcepts(data)){
  const html=readFileSync(resolve(root,'dist/term/'+card.slug+'.html'),'utf8');
  assert.match(html,/class="definition"[^>]*>[^<]+<\/p>\s*<section class="cringe-meter"/);
  assert.equal(html.split('data-meter="').length,2);
  assert.ok(html.includes('data-meter="'+esc(card.id)+'"'));
  assert.equal(ids.has(card.id),false);
  ids.add(card.id);
  assert.deepEqual([...html.matchAll(/data-rating="([^"]+)"/g)].map(m=>m[1]),['normal','ironic','cringe']);
 }
});

test('usage signals require explicit evidence and keep archived terms separate',()=>{
 const now=new Date('2026-12-15T12:00:00Z');
 const signal=slug=>usageSignal(data.concepts.find(c=>c.slug===slug),now)?.label;
 assert.equal(signal('gaz'),'В ходу');
 assert.equal(signal('tyan'),'Встречается реже');
 assert.equal(signal('dialup'),'Из прошлого');
 for(const currentUsageDates of [[],['2026-12-16'],['2024-01-02'],['bad']]){
  assert.equal(usageSignal({categories:['slang'],currentUsageDates,addedAt:'2026-12-15'},now),null);
 }
 const pub=JSON.parse(readFileSync(resolve(root,'dist/assets/catalog.json'),'utf8'));
 assert.equal(search(pub,{q:'газ'})[0]?.slug,'gaz');
 assert.equal(phraseMatches(pub,'газ').items[0]?.card.slug,'gaz');
 for(const c of pub.concepts)assert.deepEqual(usageSignal(c,now),usageSignal(data.concepts.find(x=>x.id===c.id),now));
});

test('Solar assets ship with the stylesheet and all five mobile actions',()=>{
 const css=readFileSync(resolve(root,'dist/assets/slang.css'),'utf8');
 const files=new Set([...css.matchAll(/url\('\.\/solar\/([\w-]+\.svg)'\)/g)].map(match=>match[1]));
 assert.ok(files.size>=17);
 assert.deepEqual(files,new Set(readdirSync(resolve(root,'public/solar')).filter(file=>file.endsWith('.svg'))));
 for(const file of files){
  const asset=readFileSync(resolve(root,'dist/assets/solar',file));
  assert.ok(asset.length>0,file);
  assert.deepEqual(asset,readFileSync(resolve(root,'public/solar',file)));
 }
 for(const page of ['index','catalog','translate','play']){
  const html=readFileSync(resolve(root,'dist',page+'.html'),'utf8');
  const nav=html.match(/<nav class="mobile-nav"[^>]*>(.*?)<\/nav>/s)?.[1];
  assert.ok(nav,page);
  const icons=[...nav.matchAll(/class="solar solar-([\w-]+)" aria-hidden="true"/g)].map(match=>match[1]);
  assert.deepEqual(icons,['home','search','magic','translate','game'],page);
 }
 assert.match(readFileSync(resolve(root,'dist/about.html'),'utf8'),/Solar.*480 Design.*CC BY 4\.0/);
});
