import {meterView} from './cringe-meter.mjs';
import {hasMemeExample, memeExample, previewSize, projectCollage, themeCollage, wordCollage} from './collages.mjs';
import {categoriesCopy, collectionMetadata, encyclopedia, project, termSearchCopy, termShareCopy, typeset} from './editorial.mjs';
import {telegram, vk} from './share-icons.mjs';
import {usageSignal, isHistorical, isCurrent, currentPool, freshConcepts, sortCatalog, publicSource} from './relevance.mjs';
import {categories, collections} from './taxonomy.mjs';
import {allConcepts, search, wordOfDay} from './catalog-data.mjs';
import {nameScore, normalize, keyboardLayout, isLiteralName, lookupQuery} from './search.mjs';
import {topicLinks} from './phrasebook.mjs';

const env = typeof process === 'undefined' ? {} : process.env;
const pagesBase = typeof document === 'undefined' ? undefined : document.documentElement.dataset.pagesBase;
const directoryRoutes = env.PAGES_BUILD === 'true' || pagesBase !== undefined;
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const base = (env.BASE_PATH ?? pagesBase ?? '').replace(/\/$/, '');
export const href = path => base + path;
export function pageHref(path) {
 if (!directoryRoutes) return href(path);
 const [pathname] = path.split(/[?#]/, 1);
 return href(pathname.replace(/\/?$/, '/') + path.slice(pathname.length));
}
const origin = () => (env.PUBLIC_ORIGIN || (typeof location !== 'undefined' ? location.origin : 'https://nen-slang.vercel.app')).replace(/\/$/, '');
const link = (path, text, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(pageHref(path))}">${text}</a>`;
const shortCategory = {slang:'Сленг', people:'Типажи', trends:'Тренды', memes:'Мемы', aesthetics:'Эстетики', gestures:'Эмодзи и жесты', past:'Для олдов', cringe:'Уже кринж'};
const browseOrder = ['slang', 'memes', 'trends', 'gestures', 'aesthetics', 'people', 'cringe', 'past'];
const sectionName = c => shortCategory[c.categories[0]] || '';
const termPath = c => '/term/' + c.slug;
const text = value => esc(typeset(value));
const rule = (light = false) => `<span class="speech-rule${light ? ' speech-rule-light' : ''}" aria-hidden="true"></span>`;
const lineIcon = body => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const icons = {
 translate: lineIcon('<path d="M3 4h13v10H8l-5 4zM16 9h5v12l-4-3h-6v-4M7 9h.1m2.5 0h.1m2.5 0h.1"/>'),
 dice: lineIcon('<rect x="3" y="3" width="18" height="18" rx="4" transform="rotate(-10 12 12)"/><path stroke-width="3" d="M7.5 9h.01M12 12h.01M16.5 15h.01"/>'),
 game: lineIcon('<path d="M9 6h6c4 0 5 2 6 8s-2 7-6 2H9c-4 5-7 4-6-2s2-8 6-8Z"/><path d="M6 11h4m-2-2v4m7-1h.1m2-2h.1" />'),
 home: lineIcon('<path d="m3 10 9-7 9 7m-2-1v11H5V9m5 11v-6h4v6"/>'),
 search: lineIcon('<circle cx="10.8" cy="10.8" r="6.4"/><path d="m16 16 4 4"/>'),
 collections: lineIcon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
 shuffle: lineIcon('<path d="M3 6h2c5 0 6 12 11 12h5m-4-4 4 4-4 4M3 18h2c1.7 0 3-1.6 4.1-3.6m5-7.5C14.7 6.3 15.3 6 16 6h5m-4-4 4 4-4 4"/>'),
 arrow: lineIcon('<path d="M4 12h15m-6-6 6 6-6 6"/>'),
 upRight: lineIcon('<path d="M6 18 18 6M8 6h10v10"/>'),
 back: lineIcon('<path d="M20 12H5m6-6-6 6 6 6"/>'),
 clear: lineIcon('<path d="m6 6 12 12M18 6 6 18"/>'),
 download: lineIcon('<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>'),
 link: lineIcon('<path d="M10 13.5a4 4 0 0 0 5.7 0l3.8-3.8a4 4 0 0 0-5.7-5.7l-2.1 2.1m.3 4.4a4 4 0 0 0-5.7 0l-3.8 3.8a4 4 0 0 0 5.7 5.7l2.1-2.1"/>'),
 share: lineIcon('<path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/>'),
};

export const teaser = c => c.teaser || '';
export const downloadImage = c => `/assets/cards/${c.slug}.png`;
export const termImage = c => `/assets/og/${c.slug}.png`;
const projectImage = '/assets/images/cover-horizontal.png';
const image = (path, {className = '', alt = '', width, height, priority = false} = {}) => path
 ? `<img${className ? ` class="${className}"` : ''} src="${esc(href('/assets/' + path))}" alt="${esc(alt)}" width="${width}" height="${height}"${priority ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`
 : '';
const analogs = p => [...new Set(p.then.split(';').map(s => s.trim()).filter(Boolean))];
const sourceLink = s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${text(s.title)}</a>`;
const logo = (width = 76) => `<img src="${href('/assets/logo.svg')}" width="${width}" height="${Math.round(width * 40 / 89)}" alt="НЭН">`;

function siteNav(path) {
 const section = path.startsWith('/collections') ? '/collections' : path === '/category/past' ? '/category/past'
  : /^\/(?:catalog|term|category)(?:\/|$)/.test(path) ? '/catalog' : path;
 const item = (url, label, icon) => `<a href="${pageHref(url)}"${section === url || (icon && url === '/catalog' && section === '/category/past') ? ` aria-current="${path === url ? 'page' : 'location'}"` : ''}>${icon || ''}<span>${text(label)}</span></a>`;
 return `<header class="header"><div class="wrap masthead">
 <a class="brand" href="${href('/')}" aria-label="НЭН. ${encyclopedia}. На главную">${logo()}<span>Энциклопедия<br>молодёжной культуры</span></a>
 <nav class="nav" aria-label="Основная навигация">${item('/catalog', 'Поиск')}${item('/collections', 'Подборки')}${item('/category/past', 'Для олдов')}${item('/translate', 'Переводчик')}${item('/play', 'Батл')}</nav>
 ${link('/random', `${icons.shuffle}<span>Случайное слово</span>`, 'button outline random-top')}
 ${link('/about', 'О проекте', 'about-mobile')}
 </div></header>
 <nav class="mobile-nav" aria-label="Основная навигация">${item('/', 'Главная', icons.home)}${item('/catalog', 'Поиск', icons.search)}${item('/random', 'Наугад', icons.dice)}${item('/translate', 'Переводчик', icons.translate)}${item('/play', 'Батл', icons.game)}</nav>`;
}

export function layout(title, content, {
 description = `${title.replace(/[!?.…]$/, '')}. Слова, мемы и тренды в энциклопедии молодёжной культуры НЭН.`,
 path = '/', inlineApp, noindex = false, ogImage = projectImage, ogAlt = `${project} ${encyclopedia} НЭН`,
 ogWidth = 1200, ogHeight = 630, ogSite = `${project} · НЭН`,
 ogTitle = `${title} · НЭН`, ogDescription = description, type = 'website',
} = {}) {
 const canonical = origin() + pageHref(path);
 const version = env.ASSET_VERSION ? '?v=' + env.ASSET_VERSION : '';
 const appTag = inlineApp
  ? `<script type="module">${inlineApp.replace(/<\/script/gi,'<\\/script')}</script>`
  : `<script type="module" src="${href('/assets/static-app.js') + version}"></script>`;
 const fullTitle = `${title} · НЭН`;
 const shareImage = origin() + href(ogImage);
 return `<!doctype html>
<html lang="ru" prefix="og: https://ogp.me/ns#"${directoryRoutes ? ` data-pages-base="${esc(base)}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}"><meta name="robots" content="${noindex || env.INDEXING_ENABLED !== 'true' ? 'noindex,follow' : 'index,follow'}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="${esc(ogSite)}"><meta property="og:locale" content="ru_RU"><meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(ogTitle)}"><meta property="og:description" content="${esc(ogDescription)}"><meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(shareImage)}">${shareImage.startsWith('https:') ? `<meta property="og:image:secure_url" content="${esc(shareImage)}">` : ''}<meta property="og:image:type" content="image/png"><meta property="og:image:width" content="${ogWidth}"><meta property="og:image:height" content="${ogHeight}"><meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="${ogWidth === ogHeight ? 'summary' : 'summary_large_image'}"><meta name="twitter:title" content="${esc(ogTitle)}"><meta name="twitter:description" content="${esc(ogDescription)}"><meta name="twitter:image" content="${esc(shareImage)}"><meta name="twitter:image:alt" content="${esc(ogAlt)}">
<link rel="icon" href="${href('/assets/logo.svg')}" type="image/svg+xml"><link rel="stylesheet" href="${href('/assets/fonts.css')}">
<link rel="stylesheet" href="${href('/assets/slang.css') + version}">${appTag}
</head><body><a class="skip" href="#main">К содержанию</a>
${siteNav(path)}
<main id="main">${content}</main>
<footer class="footer"><div class="wrap footer-inner">
 <div><a class="footer-brand" href="${href('/')}" aria-label="НЭН, на главную энциклопедии">${logo(89)}</a><p>${project}</p>${path === '/' ? `<p class="photo-credit">${text(projectCollage.credit)}</p>` : ''}</div>
 <nav aria-label="Энциклопедия">${link('/catalog', text('Поиск по энциклопедии'))}${link('/collections', 'Подборки')}${link('/category/past', text('Для олдов'))}</nav>
 <nav aria-label="О проекте">${link('/about', 'О проекте')}${link('/privacy', 'Приватность')}<a href="https://n-e-n.ru/">Журнал НЭН ${icons.upRight}</a></nav>
</div></footer></body></html>`;
}

function searchForm(q = '', suggestions = false) {
 return `<div class="search-area"${suggestions ? ' data-suggest' : ''}>
 <form class="search global-search" action="${pageHref('/catalog')}" role="search">
  <label class="sr" for="query">Поиск по энциклопедии</label>
  <div class="search-field"><input id="query" type="search" name="q" value="${esc(q)}" maxlength="160" placeholder="Например, кринж, аура, скуф" autocomplete="off" enterkeyhint="search"${suggestions ? ' aria-controls="search-suggestions"' : ''}>
   <button class="clear-query" type="button" aria-label="Очистить запрос" hidden>${icons.clear}</button>
   <button class="search-submit" type="submit" aria-label="Искать">${icons.search}</button></div>
 </form>
 ${suggestions ? '<div id="search-suggestions" class="search-suggestions" hidden></div><p class="sr" role="status" data-search-status></p>' : ''}
 </div>`;
}

const addedDate = new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'});

export function card(c, heading = 'h3', category = '', searching = false) {
 const lead = searching ? termShareCopy(c).lead : teaser(c);
 const tag = !category && sectionName(c);
 const date = c.addedAt && new Date(c.addedAt);
 return `<article class="card" id="word-${c.slug}">${rule(true)}<a class="word-link" href="${pageHref(termPath(c))}">
  <div class="word-text">${tag ? `<p class="tag">#${text(tag.toLowerCase())}</p>` : ''}<${heading}>${text(c.title)}</${heading}>
  ${lead ? `<p class="card-teaser" data-nosnippet>${text(lead)}</p>` : ''}
  ${date && Number.isFinite(date.getTime()) ? `<time datetime="${esc(c.addedAt)}">${text(addedDate.format(date).replace(/ г\.$/, ''))}</time>` : ''}</div>
  ${coverImage({...wordCollage(c), alt:''})}</a></article>`;
}
function grid(cards, heading, category, searching) {
 return `<div class="word-grid">${cards.map(c => card(c, heading, category, searching)).join('')}</div>`;
}
function sectionNav(compact = false) {
 const entries = browseOrder.map(id => {
  const title = compact ? shortCategory[id] : categoriesCopy[id][0];
  const icon = compact ? coverImage({...themeCollage(id), alt:''}) : '';
  return link('/category/' + id, icon + `<span>${text(title)}</span>`);
 });
 return `<nav class="${compact ? 'wrap topic-index' : 'section-links'}" aria-label="Разделы энциклопедии">${entries.join('')}</nav>`;
}

export function coverImage(cover) {
 return image(cover.path, {width:cover.width, height:cover.height, alt:cover.alt || ''});
}
export function credit(cover) {
 return cover.credit ? `<figcaption>${text(cover.credit)}</figcaption>` : '';
}
function sectionCover(id) {
 const cover = themeCollage(id);
 return `<figure class="section-cover">${coverImage(cover)}${credit(cover)}</figure>`;
}

const collectionFormats = [
 ['wide', 'square', 'tall'],
 ['tall', 'wide', 'square'],
 ['square', 'wide', 'tall'],
];

function editorialTile({url, cover, title, lead, tag, count, collection}, heading, column, index, featured) {
 const ratio = cover.width / cover.height;
 const format = collection ? collectionFormats[column][index % 3] : ratio >= 1.3 ? 'wide' : ratio <= .85 ? 'tall' : 'square';
 return `<article ${collection ? '' : `id="word-${url.split('/').pop()}" `}class="editorial-tile tile-${format}${featured ? ' tile-feature' : ''}">${rule(true)}
 <a class="tile-link" href="${pageHref(url)}"><span class="tile-media">${coverImage({...cover, alt:''})}</span>
 <div class="tile-heading">${tag ? `<span class="tag tile-tag">${text(tag)}</span>` : ''}<${heading} class="tile-title">${text(title)}</${heading}></div>
 ${lead || count ? `<div class="tile-body">
  ${lead ? `<p class="tile-lead"${collection ? '' : ' data-nosnippet'}>${text(lead)}</p>` : ''}
  ${count ? `<span class="caption tile-count">${count} ${plural(count)}</span>` : ''}
 </div>` : ''}</a></article>`;
}

function editorialTiles(items, heading = 'h3') {
 const columns = Array.from({length:Math.min(items.length, 3)}, (_, column) => {
  const start = Math.ceil(column * items.length / 3);
  const end = Math.ceil((column + 1) * items.length / 3);
  const tiles = items.slice(start, end).map((item, index) => editorialTile(item, heading, column, index, (start + index) % 4 === 0));
  return `<div class="editorial-column">${tiles.join('')}</div>`;
 });
 return `<div class="editorial-tiles">${columns.join('')}</div>`;
}

function wordTiles(words, heading, category = '') {
 return editorialTiles(words.map(c => ({
  cover:wordCollage(c), title:c.title, lead:teaser(c), tag:category ? '' : sectionName(c), url:termPath(c),
 })), heading);
}

function collectionTiles(db, ids, heading = 'h3') {
 const cs = allConcepts(db).filter(c => !isHistorical(c));
 const tiles = ids.map(id => collections.find(t => t.id === id)).filter(Boolean).map(t => ({
  collection:true, url:'/collections/' + t.id, title:t.title, cover:themeCollage(t.id),
  lead:t.description, count:cs.filter(c => c.topics.includes(t.id)).length,
 })).filter(t => t.count);
 return editorialTiles(tiles, heading);
}
export function plural(n) {
 return n % 10 === 1 && n % 100 !== 11 ? 'понятие' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'понятия' : 'понятий';
}

const startOrder = ['nisheviy', 'cringe', 'aura', 'brainrot', 'crush', 'sigma', 'skuf', 'lor', 'looksmaxxing', 'gosting', 'pickme', 'six-seven', 'emoji-skull', 'emoji-cry'];
const startCards = db => startOrder.map(slug => db.concepts.find(c => !c.hidden && c.slug === slug && c.topics.includes('start-here'))).filter(Boolean);
const sectionLink = (path, label) => link(path, `${text(label)} ${icons.arrow}`, 'text-link');

function dayPair(db, date) {
 const pool = currentPool(allConcepts(db), date);
 const comparisons = new Map([...db.generationPairs, ...db.curatedGenerationPairs].map(p => [p.now, p]));
 const phrase = c => {
  const pair = comparisons.get(c.slug);
  return pair && analogs(pair).find(a => a.length <= 38);
 };
 // Keep the launch day's word when switching to a rotation of complete short pairs.
 const eligible = pool.filter(phrase).sort((a, b) => a.id.localeCompare(b.id));
 if (!eligible.length) return;
 const launch = Date.UTC(2026, 11, 15);
 const first = wordOfDay(pool, new Date(launch));
 const offset = Math.max(0, eligible.indexOf(first));
 const days = Math.floor((date.getTime() - launch) / 86400000);
 const word = eligible.at((offset + days) % eligible.length);
 return {word, then:phrase(word)};
}

export function dailyWord(db, date = new Date()) {
 const pair = dayPair(db, date);
 if (!pair) return '';
 const {word, then} = pair;
 const cover = wordCollage(word);
 const longest = Math.max(...[word.title, then].flatMap(value => typeset(value).split(/[ -]/).map(part => part.length)));
 const side = (label, value, target) => `<a class="daily-side" href="${pageHref(target)}">
  <h2 class="eyebrow">${text(label)}</h2><p data-nosnippet>${text(value)}</p></a>`;
 const past = db.curatedGenerationPairs.some(p => p.now === word.slug)
  ? '/category/past#word-' + word.slug : termPath(word) + '#then';
 return `<div class="daily-pair${longest > 9 || then.length > 28 ? ' daily-long' : ''}">
  ${side('Слово дня', word.title, termPath(word))}
  <div class="daily-art">${coverImage(cover)}</div>
  ${side('Для олдов', then, past)}
 </div>
 <p class="daily-meaning" data-nosnippet>${text(termShareCopy(word).lead)}</p>
 ${cover.credit ? `<p class="daily-credit">${text(cover.credit)}</p>` : ''}`;
}
export function home(db) {
 applyTaxonomy(db);
 const current = allConcepts(db).filter(isCurrent);
 const date = new Date();
 const pictures = new Set([wordCollage(dayPair(db, date)?.word || {})?.path]);
 const fresh = [];
 for (const word of freshConcepts(current, date)) {
  const art = wordCollage(word);
  if (!art || pictures.has(art.path)) continue;
  pictures.add(art.path);
  fresh.push(word);
  if (fresh.length === 6) break;
 }
 const portrait = projectCollage;
 return layout('Подростковый сленг, мемы и тренды — «' + project + '»', `
 <section class="home-intro"><div class="hero-copy">
  <h1>Мам, ты <span>не&nbsp;выкупаешь!</span></h1>
  <p class="hero-lead">${text('Помогаем родителям лучше понимать своих детей. Объясняем подростковый сленг, мемы и тренды на примерах.')}</p>
  ${searchForm('', true)}
 </div><figure class="hero-art">
  ${image(portrait.path, {className:'hero-photo', alt:'Девушка в пиксельных очках', width:1460, height:1095, priority:true})}
 </figure></section>
 ${sectionNav(true)}
 <div class="wrap home-features" data-daily-word="${date.toISOString().slice(0, 10)}">${dailyWord(db, date)}</div>
 ${fresh.length ? `<section class="wrap home-section">${rule()}<h2 class="section-head">Что новенького?</h2>${wordTiles(fresh, 'h3')}<p class="section-end">${sectionLink('/catalog#query', 'Поиск по энциклопедии')}</p></section>` : ''}
 <section id="collections" class="wrap home-section">${rule()}<h2 class="section-head">Подборки</h2>${collectionTiles(db, ['start-here', 'relationships', 'words-of-year'])}<p class="section-end">${sectionLink('/collections', 'Все подборки')}</p></section>`,
 {
  description:'Энциклопедия молодёжной культуры НЭН для родителей. Подростковый сленг с примерами, значения мемов и эмодзи, объяснения трендов.',
  ogTitle:project + ' Энциклопедия молодёжной культуры НЭН',
  ogDescription:'Что говорят подростки, над чем смеются и какие тренды обсуждают. НЭН объясняет, чтобы родителям было проще понимать своих детей.',
 });
}

const queryFrom = url => (url.searchParams.get('q') || '').trim().slice(0, 160);
const sortOptions = {current:'Актуальное', added:'Недавно добавленные', alphabet:'По алфавиту'};
const sortFrom = url => Object.keys(sortOptions).find(key => key === url.searchParams.get('sort')) || 'current';
const priority = (a,b) => Number(b.slug === 'nisheviy') - Number(a.slug === 'nisheviy') || a.title.localeCompare(b.title, 'ru');
const pageSize = 24;
const pageNumber = url => Math.max(1, Math.floor(Number(url.pathname.match(/\/page\/(\d+)\/?$/)?.[1] || url.searchParams.get('page')) || 1));
const pagePath = (section, page) => page === 1 ? section : `${section}/page/${page}`;
const filtered = url => !!(queryFrom(url) || url.searchParams.has('sort'));

function resultPages(results, url, action, category, gallery) {
 const pages = Math.ceil(results.length / pageSize);
 const page = Math.min(pages || 1, pageNumber(url));
 const pagination = pages > 1 ? `<nav class="pagination" aria-label="Страницы каталога">${Array.from({length: pages}, (_, i) => {
  let target = pagePath(action, i + 1);
  if (filtered(url)) {
   const params = new URLSearchParams(url.search);
   params.set('page', i + 1);
   target = `${action}?${params}`;
  }
  return `<a ${i + 1 === page ? 'aria-current="page"' : ''} aria-label="Страница ${i + 1}" href="${esc(pageHref(target))}">${i + 1}</a>`;
 }).join('')}</nav>` : '';
 const visible = results.slice((page - 1) * pageSize, page * pageSize);
 const cards = gallery ? wordTiles(visible, 'h2', category) : grid(visible, 'h2', category, !!queryFrom(url));
 return cards + pagination;
}

function catalogListing(db, url, collectionId, categoryId) {
 const q = queryFrom(url);
 const category = categoryId || url.searchParams.get('category') || '';
 const found = search(db, {q, category, collection:collectionId})
  .filter(c => q || (!isHistorical(c) && (category !== 'slang' || c.categories[0] === 'slang')));
 const sort = sortFrom(url);
 const results = q ? found : sort !== 'current' ? sortCatalog(found, sort) : collectionId === 'start-here' ? startCards(db)
  : collectionId === 'words-of-year' ? [...found].sort(priority) : sortCatalog(found);
 const gallery = !q && (category === 'memes' || ['brainrot-world', 'viral-memes'].includes(collectionId));
 if (gallery) results.sort((a,b) => Number(hasMemeExample(b)) - Number(hasMemeExample(a)));
 return {results, category, gallery};
}

export function catalogPageCount(db, url, collectionId = '', categoryId = '') {
 return Math.ceil(catalogListing(db, url, collectionId, categoryId).results.length / pageSize);
}

export function catalogResults(db, url, collectionId = '', categoryId = '') {
 const q = queryFrom(url);
 const {results, category, gallery} = catalogListing(db, url, collectionId, categoryId);
 const count = `${results.length} ${plural(results.length)}`;
 const lookup = lookupQuery(q);
 const exact = lookup && results.some(c => isLiteralName(c, lookup));
 const edited = lookup && !exact && results.some(c => nameScore(c, lookup) >= 150);
 const layoutMatch = lookup && !exact && !edited && results.some(c => isLiteralName(c, keyboardLayout(lookup)));
 const label = q ? `${edited || layoutMatch ? 'Похожие слова' : 'По запросу «' + q + '»'} · ${count}` : count;
 const action = q ? '/catalog' : collectionId ? '/collections/' + collectionId : categoryId ? '/category/' + categoryId : '/catalog';
 return `<div class="results-head"><p>${text(label)}</p></div>${results.length ? resultPages(results, url, action, category, gallery)
  : `<section class="empty"><h2>Ничего не нашли</h2><p>${text(normalize(q) ? 'Попробуйте другое написание или более короткую фразу.' : 'Введите слово, выражение или эмодзи.')}</p>${topicSuggestions(db, q) || sectionLink('/collections/start-here', 'Посмотреть базовые слова')}</section>`}`;
}

export function topicSuggestions(db, q) {
 const topics = topicLinks(db, q);
 return topics.length ? `<div class="topic-suggestions"><p>Подборки по теме</p><ul>${topics.map(t => `<li>${link(t.url, text(t.title))}</li>`).join('')}</ul></div>` : '';
}

function pastPage(db) {
 const pairs = db.curatedGenerationPairs || db.generationPairs || [];
 const bySlug = new Map(allConcepts(db).map(c => [c.slug, c]));
 const [heading, title, description] = categoriesCopy.past;
 return layout(title, `<section class="wrap section catalog">
 <div class="breadcrumb">${link('/catalog', `${icons.back} К поиску`)}</div>
 <div class="listing-intro"><div><h1>${text(heading)}</h1><p class="intro">${text(description)}</p></div>${sectionCover('past')}</div>
 ${db.pastIntro ? `<p class="past-intro">${text(db.pastIntro)}</p>` : ''}
 <div class="pair-grid">${pairs.filter(p => bySlug.has(p.now)).map(p => {
  const c = bySlug.get(p.now);
  return `<article class="pair-card" id="word-${c.slug}"><div class="pair-words"><div><p class="eyebrow">Сейчас</p><h2>${link(termPath(c), text(c.title))}</h2><p data-nosnippet>${text(teaser(c))}</p></div>
  <span class="pair-arrow">${icons.arrow}</span><div><p class="eyebrow">${text('Раньше')}</p><div class="pair-analogs" data-nosnippet>${analogs(p).map(t => `<strong>${text(t)}</strong>`).join('')}</div></div></div>${p.note ? `<p class="caption pair-note" data-nosnippet>${text(p.note)}</p>` : ''}</article>`;
 }).join('')}</div><p class="history-note">${text('Исторические карточки можно найти через')} ${link('/catalog#query', text('поиск по энциклопедии'))}.</p></section>`,
 {path:'/category/past', description});
}

function catalogSort(url) {
 const selected = sortFrom(url);
 return `<nav class="sort-nav" aria-label="Сортировка каталога" data-sort-nav>${Object.entries(sortOptions).map(([key, title]) => {
  const params = new URLSearchParams(url.search);
  params.delete('page');
  params.delete('q');
  if (key === 'current') params.delete('sort');
  else params.set('sort', key);
  return `<a${key === selected ? ' aria-current="true"' : ''} href="${pageHref('/catalog')}${params.size ? '?' + esc(params.toString()) : ''}">${text(title)}</a>`;
 }).join('')}</nav>`;
}

export function catalog(db, url, collectionId = '', categoryId = '') {
 applyTaxonomy(db);
 const q = queryFrom(url);
 const id = categoryId || url.searchParams.get('category');
 if (!q && id === 'past') return pastPage(db);
 const collection = !q && collections.find(c => c.id === collectionId);
 const category = !q && categories.find(c => c.id === id);
 const section = collection || category;
 const copy = category && categoriesCopy[category.id];
 const heading = copy?.[0] || section?.title || 'Поиск';
 const metadata = collection ? collectionMetadata(collection) : {
  title:copy?.[1] || category?.title || 'Подростковый сленг, мемы и тренды',
  description:copy?.[2] || category?.description || 'Значения подростковых слов, интернет-мемов, эмодзи и жестов. Актуальные тренды, молодёжные типажи и примеры употребления из энциклопедии НЭН.',
 };
 const action = collection ? '/collections/' + collection.id : category ? '/category/' + category.id : '/catalog';
 const number = filtered(url) ? 1 : pageNumber(url);
 const parent = collection ? link('/collections', `${icons.back} Все подборки`) : category ? link('/catalog', `${icons.back} К поиску`) : '';
 const filters = !section ? `<div class="catalog-controls">${searchForm(q)}<div data-browse-tools${q ? ' hidden' : ''}>${sectionNav()}${catalogSort(url)}</div></div>` : '';
 const introduction = `<h1>${text(heading)}</h1>${section ? `<p class="intro">${text(copy?.[2] || section.description)}</p>` : ''}`;
 return layout(metadata.title + (number > 1 ? ' · Страница ' + number : ''), `<section class="wrap section catalog">${parent ? `<div class="breadcrumb">${parent}</div>` : ''}
 ${section ? `<div class="listing-intro"><div>${introduction}</div>${sectionCover(section.id)}</div>` : introduction}
 ${filters}<p class="sr" role="status" data-catalog-status></p><div id="catalog-results">${catalogResults(db, url, collectionId, categoryId)}</div></section>`,
 {path:pagePath(action, number), noindex:filtered(url), description:metadata.description + (number > 1 ? ' Страница ' + number + '.' : '')});
}

export function termMetadata(c, imageVersion = '') {
 const share = termShareCopy(c);
 const art = wordCollage(c);
 const size = previewSize(art);
 return {
  ...termSearchCopy(c),
  path:termPath(c), ogImage:termImage(c) + (imageVersion ? '?v=' + imageVersion : ''),
  ogTitle:share.title, ogDescription:share.description,
  ogWidth:size, ogHeight:size, ogSite:'НЭН',
  ogAlt:art.alt || `Коллаж к слову «${share.title}»`, type:'article',
 };
}

function sharing(c, imageVersion) {
 const shareURL = new URL(origin() + pageHref(termPath(c)));
 if (imageVersion) shareURL.searchParams.set('v', imageVersion);
 const address = shareURL.href;
 const url = encodeURIComponent(address);
 const share = termShareCopy(c);
 const title = encodeURIComponent(share.title);
 const message = [share.title, share.description, project].join('\n');
 const telegramUrl = 'https://t.me/share/url?url=' + url;
 const vkUrl = 'https://vk.com/share.php?url=' + url + '&title=' + title;
 const emailUrl = 'mailto:?subject=' + title + '&body=' + encodeURIComponent(message + '\n\n' + address);
 const png = href(downloadImage(c));
 const local = ['127.0.0.1', 'localhost', '[::1]'].includes(shareURL.hostname);
 return `<section class="sharing" aria-labelledby="share-heading" data-sharing>
 <div class="sharing-bar"><h2 id="share-heading">Поделиться<span> словом</span></h2>
 <div class="share-actions">
  <a class="share-control" href="${esc(telegramUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Поделиться в Telegram" title="Telegram">${telegram}</a>
  <a class="share-control" href="${esc(vkUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Поделиться ВКонтакте" title="ВКонтакте">${vk}</a>
  <a class="share-control" href="${png}" download="nen-${esc(c.slug)}.png" aria-label="Скачать карточку PNG" title="Скачать PNG">${icons.download}</a>
  <button class="share-control" type="button" aria-label="Скопировать ссылку" title="Скопировать ссылку" data-copy-share hidden>${icons.link}</button>
  <details class="share-more">
   <summary class="share-control" aria-label="Ещё способы поделиться ссылкой" title="Ещё способы поделиться ссылкой">${icons.share}</summary>
   <div class="share-menu">
    <button type="button" data-native-share hidden>Другие приложения…</button>
    <a href="${esc(telegramUrl)}" target="_blank" rel="noopener noreferrer">Telegram</a>
    <a href="${esc(vkUrl)}" target="_blank" rel="noopener noreferrer">ВКонтакте</a>
    <a href="${esc(emailUrl)}">По почте</a>
    <button type="button" data-copy-share hidden>Скопировать ссылку</button>
    <a href="${png}" target="_blank" rel="noopener noreferrer">Посмотреть обложку</a>
    ${local ? `<p>${text('Для превью в мессенджерах нужен публичный адрес.')}</p>` : ''}
   </div>
  </details>
 </div></div>
 <p class="share-feedback" role="status" data-share-feedback></p>
 <div class="share-fallback" data-share-fallback hidden><label for="share-address">Ссылка на карточку</label>
  <input id="share-address" type="url" readonly value="${esc(address)}"></div>
 </section>`;
}

function comparison(db, c) {
 const pairs = (db.generationPairs || []).filter(p => p.now === c.slug);
 const single = db.noAnalogueExamples?.[c.slug];
 if (!pairs.length && !single) return '';
 return `<section class="generation-answers" id="then"><h2>А мы говорили…</h2>${pairs.length ? pairs.map(p => `<div data-nosnippet>
 ${p.then.length > 80 ? `<p class="analogue">${text(p.then)}</p>` : `<ul>${analogs(p).map(t => `<li>${text(t)}</li>`).join('')}</ul>`}
 ${p.note ? `<p class="caption">${text(p.note)}</p>` : ''}</div>`).join('') : `<p data-nosnippet>${text(single)}</p>`}
 ${sectionLink('/category/past', 'Ещё сравнения')}</section>`;
}

function usageIndicator(c){
 const signal=usageSignal(c);
 if(!signal)return '';
 return `<details class="usage-signal" data-nosnippet${signal.expires ? ` data-usage-until="${signal.expires}"` : ''}>
  <summary><span data-level="${signal.level}" aria-hidden="true"><i></i><i></i><i></i></span>${esc(signal.label)}</summary>
  <p>${text(signal.note)}</p>
 </details>`;
}

export function detail(db, c, imageVersion = '') {
 applyTaxonomy(db);
 const words = new Map(allConcepts(db).map(word => [word.slug, word]));
 const related = (c.related || []).map(slug => words.get(slug)).filter(Boolean).slice(0, 2);
 const sources = [...new Map((c.publicSourceIds || []).map(id => db.sources.find(s => s.id === id)).filter(publicSource).map(s => [s.url, s])).values()];
 const topic = c.topics.map(id => collections.find(item => item.id === id)).find(Boolean);
 const meta = termMetadata(c, imageVersion);
 const cover = wordCollage(c);
 const exampleArt = memeExample(c);
 const titleForms = [normalize(c.title), normalize(c.title.replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\ufe0e\ufe0f\u200d]+\s*/u, ''))];
 const aliases = [...new Set(c.aliases || [])].filter(alias => {
  const value = normalize(alias);
  return value && !titleForms.includes(value) && !/^\p{Extended_Pictographic}+$/u.test(value);
 });
 return layout(meta.title, `<article class="wrap section detail">
 <div class="detail-column">
 <div class="breadcrumb">${link('/catalog', `${icons.back} К поиску`)}</div>
 <header class="detail-heading" data-long="${c.title.split(/\s/).some(w => w.length > 12)}">
  <div class="detail-context">${sectionName(c) ? link('/category/' + c.categories[0], text(sectionName(c)), 'tag') : ''}
   ${usageIndicator(c)}</div>
  <h1>${text(c.title)}</h1>${aliases.length ? `<p class="aliases">${aliases.map(text).join(' · ')}</p>` : ''}
  <p class="definition" data-nosnippet>${text(c.definition)}</p>
  ${meterView(esc(c.id))}
 </header>
 ${c.examples?.length ? `<section class="example-section"><h2>Как это звучит</h2>${c.examples.map(x => `<blockquote class="example" data-nosnippet>${text(c.exampleKind === 'illustrative' ? x.replace(/^[«“"]|[»”"]$/g, '') : x)}</blockquote>`).join('')}</section>` : ''}
 <figure class="detail-art${cover.height > cover.width ? ' detail-art-tall' : ''}">${image(cover.path, {width:cover.width, height:cover.height, alt:cover.alt || '', priority:true})}${credit(cover)}</figure>
 ${exampleArt ? `<details class="meme-example"><summary>Как выглядит сам мем</summary><figure class="detail-art detail-art-tall">${coverImage(exampleArt)}${credit(exampleArt)}</figure></details>` : ''}
 ${comparison(db, c)}
 ${c.history ? `<section class="word-history"><h2>Откуда взялось</h2><p data-nosnippet>${text(c.history)}</p></section>` : ''}
 ${sharing(c, imageVersion)}
 ${related.length || topic || sources.length ? `<aside class="detail-reading">${rule()}
  ${related.length ? `<section class="related"><h2>По теме</h2><ul>${related.map(word => `<li>${link(termPath(word), text(word.title))}</li>`).join('')}</ul></section>` : ''}
  ${topic ? `<p class="detail-collection">${text("В подборке")} ${link('/collections/' + topic.id, '«' + text(topic.title) + '»')}</p>` : ''}
  ${sources.length ? `<section class="source-panel"><h2>В журнале НЭН</h2><ul>${sources.map(s => `<li>${sourceLink(s)}</li>`).join('')}</ul></section>` : ''}
 </aside>` : ''}
 </div>
 </article>`, meta);
}

export function collectionsPage(db) {
 applyTaxonomy(db);
 const first = ['start-here', 'words-of-year', 'relationships'];
 return layout('Подборки о подростковом сленге и культуре', `<section class="wrap section collections-page"><h1>Подборки</h1><p class="intro">${text('Слова из подростковой переписки, мемы из соцсетей и тренды по темам.')}</p>
 ${collectionTiles(db, [...first, ...collections.map(t => t.id).filter(id => !first.includes(id))], 'h2')}</section>`, {
  path:'/collections', description:'Подборки НЭН о подростковом сленге, мемах, эмодзи, фандомах и трендах. От первых слов для родителей до персонажей итальянского брейнрота.',
 });
}

export function about() {
 return layout('О проекте «Мам, ты не выкупаешь!»', `<section class="wrap section prose"><h1>О проекте</h1><p class="intro">${text('«Мам, ты не выкупаешь!» — энциклопедия молодёжной культуры от НЭН.')}</p><p>${text('Объясняем, о чём говорят подростки и над чем смеются, чтобы родителям было проще понимать своих детей.')}</p><p>${text('В карточках — значения слов, примеры из переписки и ссылки на статьи НЭН.')}</p>${sectionLink('/catalog#query', 'Поиск по энциклопедии')}</section>`, {
  path:'/about', description:'«Мам, ты не выкупаешь!» — редакционная энциклопедия НЭН для тех, кому интересно, о чём говорят подростки и над чем они смеются.',
 });
}

export function applyTaxonomy(db) {
 categories.splice(0, categories.length, ...db.taxonomy.categories);
 collections.splice(0, collections.length, ...db.taxonomy.collections);
}
