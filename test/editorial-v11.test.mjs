import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {card, teaser} from '../src/views.mjs';
import {themeCollage, wordCollage} from '../src/collages.mjs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root));
const d = JSON.parse(read('data/catalog.json'));
const m = JSON.parse(read('data/image-map.json'));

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

test('term collage sources, credits and sharing controls stay available', () => {
 for (const c of d.concepts) {
  const html = read(`dist/term/${c.slug}.html`).toString();
  const art = wordCollage(c);
  assert.ok(read(`dist/assets/${art.path}`).length > 1024, c.slug);
  assert.ok(html.includes(art.path), c.slug);
  assert.ok(html.includes('aria-label="Скопировать ссылку"'));
  assert.ok(html.includes('aria-label="Системное меню: поделиться"'));
  const sources = html.indexOf('class="source-panel"'), related = html.indexOf('class="related"');
  if (sources >= 0 && related >= 0) assert.ok(sources > related);
  if (m.editorial[c.slug]) assert.ok(html.includes(m.editorial[c.slug].credit), c.slug);
 }
 const skull = read('dist/term/emoji-skull.html').toString();
 assert.ok(skull.includes('/assets/images/collages/emoji-skull.webp'));
 assert.ok(!skull.includes('/images/concepts/emoji-skull.svg'));
});
