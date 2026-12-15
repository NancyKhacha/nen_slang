import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';

const dist = new URL('../dist/', import.meta.url);
const path = (process.env.BASE_PATH || '').replace(/\/$/, '');
const pagesOnly = {skip: process.env.PAGES_BUILD !== 'true'};
const read = file => readFileSync(new URL(file, dist), 'utf8');

test('GitHub Pages exposes directory URLs and keeps navigation, search and assets under the project path', pagesOnly, () => {
 const home = read('index.html');
 assert.ok(home.includes(`data-pages-base="${path}"`));
 assert.ok(home.includes(`action="${path}/catalog/"`));
 assert.ok(home.includes(`href="${path}/catalog/#query"`));
 const app = home.match(/<script type="module" src="([^"]+)"/)[1];
 assert.equal(app.split('?')[0],path+'/assets/static-app.js');
 assert.match(app,/\?v=[0-9a-f]{12}$/);
 const translator=read('translate/index.html');
 assert.match(translator,/id="phrase-data"/);
 assert.doesNotMatch(translator,/<script[^>]+src=/);
 assert.ok(read('404.html').includes(`href="${path}/catalog/"`));
 assert.ok(read('category/slang/index.html').includes(`href="${path}/category/slang/page/2/"`));
 assert.ok(existsSync(new URL('category/slang/page/2/index.html', dist)));
});

test('GitHub Pages word URLs, share images and sitemap resolve on the published host', pagesOnly, () => {
 const published = new URL(`${path}/`, process.env.PUBLIC_ORIGIN);
 const html = read('term/shipperit/index.html');
 const cardUrl = new URL('term/shipperit/', published).href;
 assert.ok(html.includes(`<link rel="canonical" href="${cardUrl}">`));
 assert.ok(html.includes(`property="og:url" content="${cardUrl}"`));
 assert.ok(html.includes(`href="${path}/assets/cards/shipperit.png" download`));
 const expected = new URL('assets/og/shipperit.png', published);
 const actual = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
 assert.equal(actual.origin + actual.pathname, expected.href);
 assert.match(actual.searchParams.get('v'), /^[\da-f]{12}$/);
 const shared = new URL(cardUrl);
 shared.search = actual.search;
 assert.ok(html.includes(`id="share-address" type="url" readonly value="${shared.href}"`));
 assert.ok(html.includes(`https://t.me/share/url?url=${encodeURIComponent(shared.href)}"`));
 assert.ok(existsSync(new URL('assets/og/shipperit.png', dist)));
 assert.ok(read('sitemap.xml').includes(`<loc>${cardUrl}</loc>`));
 const robots=process.env.INDEXING_ENABLED==='true'?'index,follow':'noindex,follow';
 assert.ok(html.includes('name="robots" content="'+robots+'"'));
 const cards=JSON.parse(read('assets/catalog.json')).concepts;
 for (const {slug} of cards) {
  const page=read('term/'+slug+'/index.html');
  assert.ok(page.includes('rel="canonical" href="'+new URL('term/'+slug+'/', published).href+'"'),slug);
  assert.ok(page.includes('property="og:image" content="'+new URL('assets/og/'+slug+'.png',published).href+'?v='),slug);
  assert.ok(existsSync(new URL('assets/og/'+slug+'.png',dist)),slug);
 }
});
