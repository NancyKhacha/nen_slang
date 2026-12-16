import {readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, mkdtempSync, renameSync, existsSync} from 'node:fs';
import {resolve, dirname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build as bundle} from 'esbuild';
import {createHash} from 'node:crypto';
import {shareCardRenderer} from './share-card.mjs';
import {publicCatalog} from '../src/public-catalog.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist');
const editorial = JSON.parse(readFileSync(resolve(root, 'data/catalog.json'), 'utf8'));
const data = publicCatalog(editorial);
const ids = new Set(), slugs = new Set(), sourceIds = new Set(data.sources.map(s => s.id));
for (const c of data.concepts) {
 if (!c.id || ids.has(c.id) || slugs.has(c.slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug) || !c.definition) throw Error('Invalid card ' + c.id);
 if (c.sources.some(id => !sourceIds.has(id))) throw Error('Missing source: ' + c.id);
 ids.add(c.id);
 slugs.add(c.slug);
}
const pages = process.env.PAGES_BUILD === 'true';
if (pages && !process.env.PUBLIC_ORIGIN) throw Error('Set PUBLIC_ORIGIN for GitHub Pages.');
process.env.PUBLIC_ORIGIN ||= process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://127.0.0.1:4317';
if (!pages) process.env.BASE_PATH = '';
const indexing = process.env.INDEXING_ENABLED === 'true';
const origin = process.env.PUBLIC_ORIGIN.replace(/\/$/, '');
if (indexing && new URL(origin).hostname.endsWith('.vercel.app')) throw Error('Indexing requires the approved production PUBLIC_ORIGIN, not the demo.');
const {home, catalog, catalogPageCount, detail, collectionsPage, about, layout, pageHref, downloadImage, termImage, termMetadata} = await import('../src/views.mjs');
const {translatePage, privacyPage, playPage} = await import('../src/static-pages.mjs');

// Render the complete snapshot before switching the directory served by the live preview.
const build = mkdtempSync(resolve(root, '.slang-build-'));
const next = resolve(build, 'next'), previous = resolve(build, 'previous');
const urls = [];

function write(name, body) {
 const file = resolve(next, name);
 if (!file.startsWith(next + sep)) throw Error('Invalid output path');
 mkdirSync(dirname(file), {recursive:true});
 writeFileSync(file, body);
}

function page(path, body, indexable = true) {
 const file = path === '/' ? 'index.html' : path.slice(1) + (pages ? '/index.html' : '.html');
 write(file, body);
 if (indexable) urls.push(pageHref(path));
}

function listing(path, collection = '', category = '') {
 const url = new URL(path, origin);
 page(path, catalog(data, url, collection, category));
 if (category === 'past') return;
 const pages = catalogPageCount(data, url, collection, category);
 for (let n = 2; n <= pages; n++) {
  const part = path + '/page/' + n;
  page(part, catalog(data, new URL(part, origin), collection, category));
 }
}

try {
 mkdirSync(resolve(next, 'assets/modules'), {recursive:true});
 for (const file of ['views.mjs', 'cringe-meter.mjs', 'game.mjs', 'battle.mjs', 'collages.mjs', 'word-collages.mjs', 'editorial.mjs', 'word-previews.mjs', 'catalog-data.mjs', 'search.mjs', 'taxonomy.mjs', 'relevance.mjs', 'phrasebook.mjs', 'illustrations.mjs', 'share-icons.mjs']) {
  cpSync(resolve(root, 'src', file), resolve(next, 'assets/modules', file));
 }
 // Keep the old module URLs available to already open tabs. New pages load one
 // browser bundle, so a cached module can never mix with a different release.
 for (const file of ['static-app.js','static-phrasebook.js']) {
  cpSync(resolve(root,'public',file),resolve(next,'assets',file));
 }
 const {outputFiles} = await bundle({
  entryPoints:[resolve(next,'assets/static-app.js')], bundle:true, write:false,
  format:'esm', target:'es2020', charset:'utf8', minify:true
 });
 const app = outputFiles[0].text;
 write('assets/static-app.js', app);
 process.env.ASSET_VERSION = createHash('sha256').update(app)
  .update(readFileSync(resolve(root,'public/slang.css'))).digest('hex').slice(0,12);

 page('/', home(data));
 listing('/catalog');
 page('/collections', collectionsPage(data));
 page('/play', playPage(data, app), false);
 page('/about', about());
 page('/translate', translatePage(data, app), false);
 page('/privacy', privacyPage(), false);
 page('/random', layout('Случайное слово',
  `<section class="wrap section"><h1>Выбираем слово…</h1><p role="status" id="random-status">Сейчас откроется случайная карточка.</p><noscript>Включите JavaScript или <a href="${pageHref('/catalog')}">откройте поиск</a>.</noscript></section>`,
  {path:'/random', noindex:true}), false);
 for (const t of data.taxonomy.categories) listing('/category/' + t.id, '', t.id);
 for (const t of data.taxonomy.collections) listing('/collections/' + t.id, t.id);

 const shareCards = shareCardRenderer(resolve(root, 'public'));
 const imageVersions = new Map();
 for (const c of data.concepts.filter(c => !c.hidden)) {
  const png = await shareCards.preview(c);
  write(downloadImage(c).slice(1), await shareCards.download(c));
  const version = createHash('sha256').update(png).digest('hex').slice(0, 12);
  imageVersions.set(c.slug, version);
  write(termImage(c).slice(1), png);
  page('/term/' + c.slug, detail(data, c, version));
 }
 for (const r of data.redirects || []) {
  const target = data.concepts.find(c => c.slug === r.target && !c.hidden);
  if (!target || !/^[a-z0-9-]+$/.test(r.slug)) throw Error('Invalid redirect');
  const meta = termMetadata(target, imageVersions.get(target.slug));
  page('/term/' + r.slug, layout(meta.title,
   `<section class="wrap section"><h1>Карточка переехала</h1><a class="button" href="${pageHref('/term/' + r.target)}">Открыть карточку</a></section>`,
   {...meta, noindex:true}), false);
 }
 write('404.html', layout('Страница не найдена',
  `<section class="wrap section"><h1>Кажется, мы потеряли лор</h1><p>Такой страницы нет.</p><a class="button" href="${pageHref('/catalog')}">К поиску</a></section>`, {noindex:true}));
 for (const file of ['fonts.css', 'slang.css', 'logo.svg', 'fonts', 'dividers', 'solar']) {
  cpSync(resolve(root, 'public', file), resolve(next, 'assets', file), {recursive:true});
 }
 for (const folder of ['collages', 'editorial', 'memes']) {
  cpSync(resolve(root, 'public/images', folder), resolve(next, 'assets/images', folder), {recursive:true});
 }
 write('assets/images/cover-horizontal.png', await shareCards.project());
 write('assets/images/cover-vertical.png', await shareCards.project(true));
 write('assets/catalog.json', JSON.stringify(data));
 write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  + urls.map(path => '<url><loc>' + origin + path + '</loc></url>').join('') + '</urlset>');
 write('robots.txt', 'User-agent: *\nAllow: /\n' + (indexing ? 'Sitemap: ' + new URL('sitemap.xml', origin + pageHref('/')) + '\n' : ''));

 if (existsSync(out)) renameSync(out, previous);
 try {
  renameSync(next, out);
 } catch (error) {
  if (existsSync(previous)) renameSync(previous, out);
  throw error;
 }
} finally {
 if (existsSync(out) || !existsSync(previous)) rmSync(build, {recursive:true, force:true});
}
console.log('Built ' + data.concepts.length + ' cards, ' + data.sources.length + ' sources. Output: dist (static files only).');
