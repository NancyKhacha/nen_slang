import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {card, esc, teaser} from '../src/views.mjs';
import {typeset} from '../src/editorial.mjs';
import {themeCollage, wordCollage, memeExample} from '../src/collages.mjs';
import {wordArt, existingCovers, editorialSlugs} from '../src/word-collages.mjs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root));
const d = JSON.parse(read('data/catalog.json'));

test('each dictionary result has one link and an untruncated editorial teaser', () => {
 for (const c of d.concepts) {
  const html = card(c);
  assert.equal((html.match(/<a\b/g) || []).length, 1);
  assert.ok(html.includes(`href="/term/${c.slug}"`), c.slug);
  assert.ok(teaser(c).trim(), c.slug);
  assert.ok(html.includes('data-nosnippet'), c.slug);
 }
});

test('every section and collection uses a different editorial collage', () => {
 const pages = [
  ...d.taxonomy.collections.map(t => [t.id, 'collections']),
  ...d.taxonomy.categories.map(t => [t.id, 'category']),
 ];
 const hashes = new Set();
 for (const [id, folder] of pages) {
  const art = themeCollage(id);
  const cover = read(`dist/assets/${art.path}`);
  assert.ok(cover.length > 1024, id);
  hashes.add(createHash('sha256').update(cover).digest('hex'));
  const html = read(`dist/${folder}/${id}.html`).toString();
  assert.equal((html.match(/class="section-cover"/g) || []).length, 1, id);
  assert.ok(html.includes(art.path), id);
  assert.ok(!html.includes('/covers-v13/'), id);
 }
 assert.equal(hashes.size, pages.length);
});

test('featured collections occupy all three editorial columns in the intended order', () => {
 const home = read('dist/index.html').toString();
 const section = home.match(/<section id="collections"[^>]*>[\s\S]*?<\/section>/)[0];
 const tiles = [...section.matchAll(/<div class="editorial-column"><article class="editorial-tile tile-(\w+)[\s\S]*?<a class="tile-link" href="\/collections\/([^\"]+)"/g)];
 assert.deepEqual(tiles.map(([, format, slug]) => [format, slug]), [
  ['wide', 'start-here'], ['tall', 'relationships'], ['square', 'words-of-year'],
 ]);
 assert.ok(section.indexOf('class="section-end"') > section.lastIndexOf('class="tile-link"'));
});

test('every concept has an existing collage and offers matching icon controls and sharing menu', () => {
 const slugs = new Set(d.concepts.map(c => c.slug));
 const mapped = [...Object.keys(wordArt), ...Object.keys(existingCovers), ...editorialSlugs];
 const images = new Set(), previews = new Set();
 assert.deepEqual(new Set(mapped), slugs);
 assert.equal(new Set(mapped).size, mapped.length);
 assert.ok(mapped.every(slug => slugs.has(slug)));

 for (const c of d.concepts) {
  const html = read(`dist/term/${c.slug}.html`).toString();
  const art = wordCollage(c);
  assert.ok(art, c.slug);
  const bytes = read(`dist/assets/${art.path}`);
  assert.ok(bytes.length > 1024, c.slug);
  assert.ok(card(c).includes('/assets/' + art.path), c.slug);
  for (const [set, file] of [[images, bytes], [previews, read(`dist/assets/og/${c.slug}.png`)]]) {
   const hash = createHash('sha256').update(file).digest('hex');
   assert.ok(!set.has(hash), 'Duplicate artwork for ' + c.slug);
   set.add(hash);
  }
  const figure = html.match(/<figure class="detail-art[^\"]*">[\s\S]*?<\/figure>/);
  assert.ok(figure?.[0].includes(art.path), c.slug);
  if (art.credit) assert.ok(figure[0].includes(esc(typeset(art.credit))), c.slug);
  const example = html.indexOf('Как это звучит');
  if (example >= 0) assert.ok(example < figure.index, c.slug);
  assert.ok(figure.index < html.indexOf('А мы говорили…'), c.slug);
  const share = html.match(/<section class="sharing"[\s\S]*?<\/section>/)?.[0];
  assert.ok(share, c.slug);
  assert.equal((share.match(/class="share-control"/g) || []).length, 5, c.slug);
  assert.match(share, /aria-label="Поделиться в Telegram".*?aria-label="Поделиться ВКонтакте".*?aria-label="Скачать карточку PNG".*?aria-label="Скопировать ссылку".*?aria-label="Ещё способы поделиться ссылкой"/s);
  assert.match(share, /<details class="share-more">.*class="share-menu".*href="mailto:.*>По почте<.*>Посмотреть обложку</s);
  assert.doesNotMatch(html, /WhatsApp|wa\.me|share-jump/i);
  const related = html.match(/<section class="related"[\s\S]*?<\/section>/)?.[0] || '';
  assert.ok((related.match(/<li>/g) || []).length <= 2, c.slug);
 }
 const skull = read('dist/term/emoji-skull.html').toString();
 assert.ok(skull.includes('/assets/images/collages/emoji-skull.webp'));
 const shipperit = read('dist/term/shipperit.html').toString();
 assert.ok(shipperit.includes('/assets/images/collages/shipperit.webp'));
 const investment = read('dist/term/investitsiya-v-lor.html').toString();
 assert.ok(investment.includes('/assets/images/collages/words/investitsiya-v-lor.webp'));
});

test('the meme section links to illustrated cards without repeating its category tag', () => {
 const listing = read('dist/category/memes.html').toString();
 for (const slug of ['tralalero','ballerina-cappuccina','bombardiro','lirili-larila','six-seven']) {
  const word = d.concepts.find(c => c.slug === slug), art = wordCollage(word);
  assert.ok(art.path.startsWith('images/collages/'));
  const detail = read('dist/term/' + slug + '.html').toString();
  assert.ok(detail.includes(memeExample(word).path), slug);
  assert.ok(detail.includes(esc(typeset(memeExample(word).credit))), slug);
  assert.ok(listing.includes(art.path), slug);
  assert.ok(listing.includes('/term/' + slug), slug);
 }
 assert.doesNotMatch(listing, /class="tag tile-tag"/);
 for (const name of ['divider','divider-tile']) {
  assert.deepEqual(read(`dist/assets/dividers/${name}.svg`),read(`public/dividers/${name}.svg`));
 }
});
