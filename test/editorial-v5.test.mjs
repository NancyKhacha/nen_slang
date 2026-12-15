import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dailyWord, esc} from '../src/views.mjs';
import {search} from '../src/catalog-data.mjs';
import {typeset} from '../src/editorial.mjs';
import {phraseMatches} from '../src/phrasebook.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const d=JSON.parse(read('data/catalog.json')),pub=JSON.parse(read('dist/assets/catalog.json'));
const canonicalOrigin=new URL(read('dist/index.html').match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
test('editorial v12 applied without loss of existing fields; all IDs and relations remain valid',()=>{
 const input=JSON.parse(read('NEN_catalog_editorial_v12.json'));for(const c of d.concepts){const n=input.concepts.find(n=>n.id===c.id&&n.slug===c.slug);assert.ok(n);for(const field of ['definition','teaser','examples'])assert.deepEqual(c[field],n[field]);}assert.deepEqual(d.generationPairs,JSON.parse(read('data/generation-pairs-v15.json')));
 assert.equal(d.concepts.length,235);assert.equal(d.phraseHints.length,135);assert.equal(d.generationPairs.length,235);assert.equal(d.taxonomy.collections.length,17);
 const ids=new Set(d.concepts.map(c=>c.id)),slugs=new Set(d.concepts.map(c=>c.slug));assert.equal(ids.size,235);assert.equal(slugs.size,235);
 for(const c of d.concepts){for(const id of c.related||[])assert.ok(slugs.has(id),c.slug+' related '+id);for(const id of c.topics)assert.ok(d.taxonomy.collections.some(t=>t.id===id));for(const id of c.sources)assert.ok(d.sources.some(s=>s.id===id));}
 for(const h of d.phraseHints)for(const id of h.slugs)assert.ok(slugs.has(id),id);
 for(const p of d.generationPairs){assert.ok(slugs.has(p.now));if(p.past)assert.ok(slugs.has(p.past));}
});
test('public export contains only explicitly permitted NEN sources',()=>{
 assert.equal(pub.concepts.length,235);
 for(const c of pub.concepts){assert.ok(!('evidence'in c));assert.ok(!('epochEvidence'in c));assert.ok(!('relevanceEvidence'in c));const original=d.concepts.find(x=>x.id===c.id);assert.equal(c.definition,original.definition);for(const id of c.sources)assert.ok(original.publicSourceIds.includes(id));const html=read('dist/term/'+c.slug+'.html');assert.ok(!html.includes('Примеры составлены'));if(!c.examples?.length)assert.ok(!html.includes('Как это звучит'));assert.ok(!html.includes('Важен контекст'));
 for(const href of [...html.matchAll(/href="(https?:[^\"]+)"/g)].map(m=>m[1]))assert.ok((new URL(href).origin===canonicalOrigin||['n-e-n.ru','www.n-e-n.ru','t.me','vk.com'].includes(new URL(href).hostname)),href);
 }
 for(const s of pub.sources)assert.ok(['n-e-n.ru','www.n-e-n.ru'].includes(new URL(s.url).hostname));
});
test('new collections, home order, pairs and public phrasebook',()=>{
 const home=read('dist/index.html');const order=['nisheviy','cringe','aura','brainrot','crush','sigma','skuf','lor','looksmaxxing','gosting','pickme','six-seven','emoji-skull','emoji-cry'];const section=read('dist/collections/start-here.html');let prev=-1;for(const slug of order){const pos=section.indexOf('/term/'+slug+'"');assert.ok(pos>prev,slug);prev=pos;}
 for(const t of d.taxonomy.collections)assert.ok(read('dist/collections/'+t.id+'.html').includes(typeset(t.title)));
 const pairs=read('dist/category/past.html');assert.equal((pairs.match(/class="pair-card"/g)||[]).length,68);assert.ok(pairs.includes(typeset('на душе пусто')));
 assert.ok(!home.includes('nav-brand'));
 const positions=['aria-label="Разделы энциклопедии"','Слово дня',typeset('<h2 class="eyebrow">Для олдов</h2>'),'Что новенького?','href="/catalog#query"',typeset('<h3 class="tile-title">С чего начать?</h3>'),'<h3 class="tile-title">Слова года: самое актуальное</h3>','class="text-link" href="/collections"'].map(s=>home.indexOf(s));
 assert.ok(positions.every((p,i)=>p>=0&&(!i||p>positions[i-1])));
 for(const id of ['slang','memes','trends','gestures','aesthetics','people','cringe','past']) assert.match(home,new RegExp('href="/category/'+id+'"><img [^>]+><span>[^<]+</span></a>'));
 assert.doesNotMatch(home,/поводы поговорить|Все понятия/);
 assert.match(home,/href="\/translate"/);
 assert.ok(read('dist/translate.html').includes('id="phrasebook"'));
 assert.equal(search(pub,{q:'  НИШЕВЫЙ  '})[0].slug,'nisheviy');assert.equal(search(pub,{q:'brainrot'})[0].slug,'brainrot');assert.equal(search(pub,{q:'krash'})[0].slug,'crush');assert.ok(search(pub,{q:'капуст'}).some(c=>c.slug==='kapusta'));
});
test('fallback topics are links, not translations; negation preserved',()=>{
 for(const [q,id]of [['Мне хочется побыть одной','offline'],['Поссорилась с подругой','relationships']]){const r=phraseMatches(pub,q);assert.equal(r.items.length,0);assert.ok(r.links.some(l=>l.url==='/collections/'+id));}
 for(const q of ['Мне не нравится этот парень','Я не влюблена','Мне нужен перерыв от людей','мне всё равно'])assert.equal(phraseMatches(pub,q).items.length,0);
});

test('v8 images, exact credits, sharing, nosnippet and sitemap',()=>{
 const manifest=JSON.parse(read('docs/illustration-manifest-v8.json'));assert.equal(manifest.downloaded,10);
 for(const c of pub.concepts){const html=read('dist/term/'+c.slug+'.html');assert.match(html,/class="definition" data-nosnippet/);assert.ok(html.includes('https://t.me/share/url?url='));assert.ok(html.includes('https://vk.com/share.php?url='));assert.ok(!html.includes('https://wa.me/'));assert.ok(html.includes('noindex,follow'));assert.ok(!html.includes('content="'+c.definition.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"'));if(d.generationPairs.some(p=>p.now===c.slug))assert.ok(html.includes('А мы говорили…'));for(const m of html.matchAll(/<img[^>]+src="([^"?]+)/g))assert.ok(fs.existsSync(new URL('../dist/'+m[1],import.meta.url)));}
 assert.ok(read('dist/sitemap.xml').includes(`${canonicalOrigin}/term/lor`));assert.ok(!read('dist/index.html').includes('Тематическая подборка'));
});

test('one search action, compact navigation and matching editorial phrases', () => {
 for (const file of ['index', 'catalog']) {
  const page = read('dist/' + file + '.html');
  const form = page.match(/<form class="search global-search"[\s\S]*?<\/form>/)[0];
  assert.match(form, /placeholder="Например, кринж, аура, скуф"/);
  assert.match(form, /type="submit" aria-label="Искать"><svg/);
  assert.equal((form.match(/type="submit"/g) || []).length, 1);
  assert.doesNotMatch(page, /search-examples|>Найти<|В[\s\u00a0]наше время…/);
 }
 const home = read('dist/index.html');
 const nav = home.match(/<nav class="wrap topic-index"[\s\S]*?<\/nav>/)[0];
 assert.equal((nav.match(/<a /g) || []).length, 8);
 assert.doesNotMatch(nav, /<small>/);
 const pairs = new Map([...pub.generationPairs, ...pub.curatedGenerationPairs].map(p=>[p.now, p.then]));
 for (let i=0; i<90; i++) {
  const pair = dailyWord(pub, new Date(Date.UTC(2026,11,15+i)));
  const slug = pair.match(/href="\/term\/([^"]+)"/)[1];
  assert.ok(pairs.get(slug).split(';').some(a=>pair.includes('>' + esc(typeset(a.trim())) + '</p>')));
  assert.equal((pair.match(/class="daily-side"/g) || []).length, 2);
  assert.match(pair, /Слово дня[\s\S]*class="daily-art"><img [\s\S]*Для\sолдов/);
 }
});

test('the home search follows the parent guide in the same column, ahead of discovery', () => {
 const home = read('dist/index.html');
 const hero = home.match(/<section class="home-intro">[\s\S]*?<\/section>/)[0];
 assert.match(hero, /<h1>Мам, ты /);
 assert.match(hero, /Помогаем родителям лучше понимать своих детей/);
 assert.match(hero, /подростковый сленг, мемы\sи\sтренды на\sпримерах/);
 assert.match(hero, /class="hero-photo"[^>]*fetchpriority="high"/);
 assert.doesNotMatch(hero, /<nav|data-daily-word|Что новенького/);
 assert.equal((home.match(/id="query"/g) || []).length, 1);
 assert.match(hero, /class="hero-lead">[^<]+<\/p>\s*<div class="search-area" data-suggest>\s*<form class="search global-search"[\s\S]*<figure class="hero-art">/);
 const order = [hero, 'class="search global-search"', 'class="wrap topic-index"', 'data-daily-word', 'Что новенького'];
 const positions = order.map(part=>home.indexOf(part));
 assert.ok(positions.every((p,i)=>p>=0 && (!i || p>positions[i-1])));
});
