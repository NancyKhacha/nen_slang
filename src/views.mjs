import {illustrations} from './illustrations.mjs';
import {projectCollage, themeCollage, wordCollage} from './collages.mjs';
import {telegram, vk} from './share-icons.mjs';
import {isHistorical, isCurrent, currentPool, freshConcepts, sortCatalog, publicSource} from './relevance.mjs';
import {categories, collections} from './taxonomy.mjs';
import {allConcepts, search, wordOfDay} from './catalog-data.mjs';
import {nameScore, normalize, keyboardLayout, isLiteralName, lookupQuery} from './search.mjs';
import {topicLinks} from './phrasebook.mjs';

const env = typeof process === 'undefined' ? {} : process.env;
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const base = (env.BASE_PATH || '').replace(/\/$/, '');
export const href = path => base + path;
const origin = () => (env.PUBLIC_ORIGIN || (typeof location !== 'undefined' ? location.origin : 'https://nen-slang.vercel.app')).replace(/\/$/, '');
const link = (path, text, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href(path))}">${text}</a>`;
const project = 'Мам, ты не выкупаешь!';
const shortCategory = {slang:'Сленг', people:'Типажи', trends:'Тренды', memes:'Мемы', aesthetics:'Эстетики', gestures:'Эмодзи и жесты', past:'В наше время…', cringe:'Уже кринж'};
const browseOrder = ['slang', 'memes', 'trends', 'gestures', 'aesthetics', 'people', 'cringe', 'past'];
const sectionName = c => shortCategory[c.categories[0]] || 'Словарь';
const termPath = c => '/term/' + c.slug;
const lineIcon = body => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const icons = {
 home: lineIcon('<path d="m3 10 9-7 9 7m-2-1v11H5V9m5 11v-6h4v6"/>'),
 search: lineIcon('<circle cx="10.8" cy="10.8" r="6.4"/><path d="m16 16 4 4"/>'),
 collections: lineIcon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
 shuffle: lineIcon('<path d="M3 6h2c5 0 6 12 11 12h5m-4-4 4 4-4 4M3 18h2c1.7 0 3-1.6 4.1-3.6m5-7.5C14.7 6.3 15.3 6 16 6h5m-4-4 4 4-4 4"/>'),
 arrow: lineIcon('<path d="M4 12h15m-6-6 6 6-6 6"/>'),
 upRight: lineIcon('<path d="M6 18 18 6M8 6h10v10"/>'),
 back: lineIcon('<path d="M20 12H5m6-6-6 6 6 6"/>'),
 clear: lineIcon('<path d="m6 6 12 12M18 6 6 18"/>'),
 copy: lineIcon('<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>'),
 share: lineIcon('<path d="M12 16V3m-4 4 4-4 4 4M5 12v8h14v-8"/>'),
 download: lineIcon('<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>'),
 whatsapp: lineIcon('<path d="M20.5 11.6a8.6 8.6 0 0 1-12.8 7.5L3 20.5l1.4-4.7A8.6 8.6 0 1 1 20.5 11.6Z"/><path d="m8 7 2 3-1 1c1 2 2 3 4 3l1-1 3 2c-1 3-5 2-8-1S5 8 8 7Z"/>'),
};

export const teaser = c => c.teaser || '';
export const termImage = c => `/assets/og/${c.slug}.png`;
const projectImage = '/assets/images/cover-horizontal.png';
const image = (path, {className = '', alt = '', width, height, priority = false} = {}) => path
 ? `<img${className ? ` class="${className}"` : ''} src="${esc(href('/assets/' + path))}" alt="${esc(alt)}" width="${width}" height="${height}"${priority ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`
 : '';
const analogs = p => [...new Set(p.then.split(';').map(s => s.trim()).filter(Boolean))];
const sourceLink = s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`;
const logo = (width = 76) => `<img src="${href('/assets/logo.svg')}" width="${width}" height="${Math.round(width * 40 / 89)}" alt="НЭН">`;

function siteNav(path) {
 const section = path.startsWith('/collections') ? '/collections' : path === '/category/past' ? '/category/past'
  : /^\/(?:catalog|term|category)(?:\/|$)/.test(path) ? '/catalog' : path;
 const item = (url, label, icon) => `<a href="${href(url)}"${section === url || (icon && url === '/catalog' && section === '/category/past') ? ` aria-current="${path === url ? 'page' : 'location'}"` : ''}>${icon || ''}<span>${label}</span></a>`;
 return `<header class="header"><div class="wrap masthead">
 <a class="brand" href="${href('/')}" aria-label="НЭН. Словарь молодёжной культуры. На главную">${logo()}<span>Словарь молодёжной<br>культуры</span></a>
 <nav class="nav" aria-label="Основная навигация">${item('/catalog', 'Словарь')}${item('/collections', 'Подборки')}${item('/category/past', 'В наше время…')}</nav>
 ${link('/random', `${icons.shuffle}<span>Случайное слово</span>`, 'button outline random-top')}
 ${link('/about', 'О проекте', 'about-mobile')}
 </div></header>
 <nav class="mobile-nav" aria-label="Основная навигация">${item('/', 'Главная', icons.home)}${item('/catalog', 'Словарь', icons.search)}${item('/collections', 'Подборки', icons.collections)}${item('/random', 'Случайное', icons.shuffle)}</nav>`;
}

export function layout(title, content, {
 description = `${title.replace(/[!?.…]$/, '')}. Слова, мемы и тренды в словаре молодёжной культуры НЭН.`,
 path = '/', noindex = false, ogImage = projectImage, ogAlt = `${project} Словарь НЭН`, type = 'website',
} = {}) {
 const canonical = origin() + href(path);
 const fullTitle = `${title} · НЭН`;
 const shareImage = origin() + href(ogImage);
 return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}"><meta name="robots" content="${noindex || env.INDEXING_ENABLED !== 'true' ? 'noindex,follow' : 'index,follow'}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="${esc(project)} · НЭН"><meta property="og:locale" content="ru_RU"><meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(shareImage)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(fullTitle)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(shareImage)}"><meta name="twitter:image:alt" content="${esc(ogAlt)}">
<link rel="icon" href="${href('/assets/logo.svg')}" type="image/svg+xml"><link rel="stylesheet" href="${href('/assets/fonts.css')}">
<link rel="stylesheet" href="${href('/assets/slang.css')}"><script type="module" src="${href('/assets/static-app.js')}"></script>
</head><body><a class="skip" href="#main">К содержанию</a>
${siteNav(path)}
<main id="main">${content}</main>
<footer class="footer"><div class="wrap footer-inner">
 <div><a class="footer-brand" href="${href('/')}" aria-label="На главную словаря">${logo(89)}</a><p>${project}</p></div>
 <nav aria-label="Словарь">${link('/catalog', 'Все понятия')}${link('/collections', 'Подборки')}${link('/category/past', 'В наше время…')}</nav>
 <nav aria-label="О проекте">${link('/about', 'О проекте')}${link('/privacy', 'Приватность')}<a href="https://n-e-n.ru/">Журнал НЭН ${icons.upRight}</a></nav>
</div></footer></body></html>`;
}

function searchForm(q = '', suggestions = false) {
 return `<div class="search-area"${suggestions ? ' data-suggest' : ''}>
 <form class="search global-search" action="${href('/catalog')}" role="search">
  <label class="sr" for="query">Поиск по словарю</label>
  <div class="search-field">${icons.search}<input id="query" type="search" name="q" value="${esc(q)}" maxlength="160" placeholder="Слово или выражение" autocomplete="off" enterkeyhint="search"${suggestions ? ' aria-controls="search-suggestions"' : ''}>
   <button class="clear-query" type="button" aria-label="Очистить запрос" hidden>${icons.clear}</button></div>
  <button class="button search-submit" type="submit">Найти</button>
 </form>
 ${suggestions ? '<div id="search-suggestions" class="search-suggestions" hidden></div><p class="sr" role="status" data-search-status></p>' : ''}
 </div>`;
}

export function card(c, heading = 'h3') {
 return `<article class="card"><a class="word-link" href="${href(termPath(c))}">
  <div class="word-text"><p class="tag">${esc(sectionName(c))}</p><${heading}>${esc(c.title)}</${heading}>${teaser(c) ? `<p class="card-teaser" data-nosnippet>${esc(teaser(c))}</p>` : ''}</div>
  <span class="word-arrow">${icons.upRight}</span></a></article>`;
}
const grid = (cards, heading = 'h3') => `<div class="word-grid">${cards.map(c => card(c, heading)).join('')}</div>`;
const sectionNav = () => `<nav class="section-links" aria-label="Разделы словаря">${browseOrder.map(id => link('/category/' + id, esc(shortCategory[id]))).join('')}</nav>`;

function coverImage(cover) {
 return image(cover.path, {width:cover.width, height:cover.height});
}
function credit(cover) {
 return cover.credit ? `<figcaption>${esc(cover.credit)}</figcaption>` : '';
}
function sectionCover(id) {
 const cover = themeCollage(id);
 return `<figure class="section-cover">${coverImage(cover)}${credit(cover)}</figure>`;
}
function collectionTiles(db, ids, heading = 'h3') {
 const cs = allConcepts(db).filter(c => !isHistorical(c));
 return `<div class="collection-grid">${ids.map(id => collections.find(t => t.id === id)).filter(Boolean).map(t => {
  const count = cs.filter(c => c.topics.includes(t.id)).length;
  if (!count) return '';
  return `<article class="collection"><a href="${href('/collections/' + t.id)}">
  ${coverImage(themeCollage(t.id))}<div class="collection-heading"><${heading}>${esc(t.title)}</${heading}>${icons.upRight}</div>
  <p>${esc(t.description)}</p><span class="caption">${count} ${plural(count)}</span></a></article>`;
 }).join('')}</div>`;
}
export function plural(n) {
 return n % 10 === 1 && n % 100 !== 11 ? 'понятие' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'понятия' : 'понятий';
}

const startOrder = ['nisheviy', 'cringe', 'aura', 'brainrot', 'crush', 'sigma', 'skuf', 'lor', 'looksmaxxing', 'gosting', 'pickme', 'six-seven', 'emoji-skull', 'emoji-cry'];
const startCards = db => startOrder.map(slug => db.concepts.find(c => !c.hidden && c.slug === slug && c.topics.includes('start-here'))).filter(Boolean);
const sectionLink = (path, label) => link(path, `${label} ${icons.arrow}`, 'text-link');

export function dailyWord(db, date = new Date()) {
 const c = wordOfDay(currentPool(allConcepts(db), date), date);
 if (!c) return '';
 return `<a class="daily-word" href="${href(termPath(c))}"><div><h3>${esc(c.title)}</h3><p data-nosnippet>${esc(teaser(c))}</p><span class="text-link">Что это значит ${icons.arrow}</span></div>${coverImage(wordCollage(c, {editorial:false}))}</a>`;
}
function homeComparison(db) {
 const c = db.concepts.find(item => !item.hidden && item.slug === 'crush');
 const pair = (db.generationPairs || []).find(p => p.now === c?.slug);
 return `<section class="comparison"><h2 class="eyebrow">В наше время…</h2>
 ${pair ? `<div class="word-pair"><div><span>Сейчас</span>${link(termPath(c), esc(c.title))}</div>${icons.arrow}<div><span>А мы говорили</span><strong data-nosnippet>${esc(analogs(pair)[0])}</strong></div></div>` : ''}
 ${sectionLink('/category/past', 'Сравнить выражения')}</section>`;
}
export function home(db) {
 applyTaxonomy(db);
 const current = allConcepts(db).filter(isCurrent);
 const date = new Date();
 const fresh = freshConcepts(current, date).slice(0, 6);
 const portrait = projectCollage;
 const quick = ['cringe', 'aura', 'skuf'].map(slug => current.find(c => c.slug === slug)).filter(Boolean);
 return layout(project, `
 <section class="wrap home-intro"><div class="hero-copy">
  <h1>Мам, ты не <span>выкупаешь!</span></h1>
  <p class="hero-lead">Кринж, краш, лор и другие поводы поговорить. Разбираемся в словах, мемах и привычках подростков.</p>
  ${searchForm('', true)}
  ${quick.length ? `<div class="search-examples"><span>Например</span>${quick.map(c => link(termPath(c), esc(c.title.toLocaleLowerCase('ru')))).join('')}</div>` : ''}
 </div><figure class="hero-art">
  ${image(portrait.path, {className:'hero-photo', alt:'Девушка в пиксельных очках', width:1460, height:1095, priority:true})}
  ${credit(portrait)}
 </figure></section>
 <div class="wrap home-topics">${sectionNav()}</div>
 <div class="wrap home-features"><section class="day"><h2 class="eyebrow">Слово дня</h2><div data-daily-word="${date.toISOString().slice(0, 10)}">${dailyWord(db, date)}</div></section>${homeComparison(db)}</div>
 ${fresh.length ? `<section class="wrap home-section"><div class="section-head"><h2>Что новенького?</h2>${sectionLink('/catalog', 'Весь словарь')}</div>${grid(fresh)}</section>` : ''}
 <section class="wrap home-section"><div class="section-head"><h2>Подборки</h2>${sectionLink('/collections', 'Все подборки')}</div>${collectionTiles(db, ['start-here', 'relationships', 'words-of-year'])}</section>`,
 {description:'Молодёжный сленг, мемы и тренды с примерами. Найдите слово, откройте случайную карточку или сравните, как говорили раньше и как говорят сейчас.'});
}

const queryFrom = url => (url.searchParams.get('q') || '').trim().slice(0, 160);
const sortOptions = {current:'Актуальное', added:'Недавно добавленные', alphabet:'По алфавиту'};
const sortFrom = url => Object.keys(sortOptions).find(key => key === url.searchParams.get('sort')) || 'current';
const priority = (a,b) => Number(b.slug === 'nisheviy') - Number(a.slug === 'nisheviy') || a.title.localeCompare(b.title, 'ru');
const pageSize = 24;

function resultPages(results, url, action) {
 const pages = Math.ceil(results.length / pageSize);
 const page = Math.max(1, Math.min(pages || 1, Math.floor(Number(url.searchParams.get('page')) || 1)));
 const pagination = pages > 1 ? `<nav class="pagination" aria-label="Страницы каталога">${Array.from({length: pages}, (_, i) => {
  const params = new URLSearchParams(url.search);
  params.set('page', i + 1);
  return `<a ${i + 1 === page ? 'aria-current="page"' : ''} aria-label="Страница ${i + 1}" href="${href(action)}?${esc(params.toString())}">${i + 1}</a>`;
 }).join('')}</nav>` : '';
 return grid(results.slice((page - 1) * pageSize, page * pageSize), 'h2') + pagination;
}

export function catalogResults(db, url, collectionId = '', categoryId = '') {
 const q = queryFrom(url);
 const category = categoryId || url.searchParams.get('category') || '';
 const found = search(db, {q, category, collection:collectionId}).filter(c => q || !isHistorical(c));
 const sort = sortFrom(url);
 const results = q ? found : sort !== 'current' ? sortCatalog(found, sort) : collectionId === 'start-here' ? startCards(db)
  : collectionId === 'words-of-year' ? [...found].sort(priority) : sortCatalog(found);
 const count = `${results.length} ${plural(results.length)}`;
 const lookup = lookupQuery(q);
 const exact = lookup && results.some(c => isLiteralName(c, lookup));
 const edited = lookup && !exact && results.some(c => nameScore(c, lookup) >= 150);
 const layoutMatch = lookup && !exact && !edited && results.some(c => isLiteralName(c, keyboardLayout(lookup)));
 const label = q ? `${edited || layoutMatch ? 'Похожие слова' : 'По запросу «' + q + '»'} · ${count}` : count;
 const action = q ? '/catalog' : collectionId ? '/collections/' + collectionId : categoryId ? '/category/' + categoryId : '/catalog';
 return `<div class="results-head"><p>${esc(label)}</p></div>${results.length ? resultPages(results, url, action)
  : `<section class="empty"><h2>Ничего не нашли</h2><p>${normalize(q) ? 'Попробуйте другое написание или более короткую фразу.' : 'Введите слово, выражение или эмодзи.'}</p>${topicSuggestions(db, q) || sectionLink('/collections/start-here', 'Посмотреть базовые слова')}</section>`}`;
}

export function topicSuggestions(db, q) {
 const topics = topicLinks(db, q);
 return topics.length ? `<div class="topic-suggestions"><p>Подборки по теме</p><ul>${topics.map(t => `<li>${link(t.url, esc(t.title))}</li>`).join('')}</ul></div>` : '';
}

function pastPage(db) {
 const pairs = db.curatedGenerationPairs || db.generationPairs || [];
 const bySlug = new Map(allConcepts(db).map(c => [c.slug, c]));
 return layout('В наше время…', `<section class="wrap section catalog">
 <div class="breadcrumb">${link('/catalog', `${icons.back} Весь словарь`)}</div>
 <div class="listing-intro"><div><h1>В наше время…</h1><p class="intro">${esc(db.taxonomy.categories.find(x => x.id === 'past').description)}</p></div>${sectionCover('past')}</div>
 ${db.pastIntro ? `<p class="past-intro">${esc(db.pastIntro)}</p>` : ''}
 <div class="pair-grid">${pairs.filter(p => bySlug.has(p.now)).map(p => {
  const c = bySlug.get(p.now);
  return `<article class="pair-card"><div class="pair-words"><div><p class="eyebrow">Сейчас</p><h2>${link(termPath(c), esc(c.title))}</h2><p data-nosnippet>${esc(teaser(c))}</p></div>
  <span class="pair-arrow">${icons.arrow}</span><div><p class="eyebrow">В наше время</p><div class="pair-analogs" data-nosnippet>${analogs(p).map(t => `<strong>${esc(t)}</strong>`).join('')}</div></div></div>${p.note ? `<p class="caption pair-note" data-nosnippet>${esc(p.note)}</p>` : ''}</article>`;
 }).join('')}</div><p class="history-note">Исторические карточки можно найти через ${link('/catalog#query', 'поиск по словарю')}.</p></section>`,
 {path:'/category/past', description:'Как говорили раньше и как говорят сегодня. Сравниваем знакомые выражения с подростковым сленгом.'});
}

function catalogSort(url) {
 const selected = sortFrom(url);
 return `<nav class="sort-nav" aria-label="Сортировка словаря" data-sort-nav>${Object.entries(sortOptions).map(([key, title]) => {
  const params = new URLSearchParams(url.search);
  params.delete('page');
  params.delete('q');
  if (key === 'current') params.delete('sort');
  else params.set('sort', key);
  return `<a${key === selected ? ' aria-current="true"' : ''} href="${href('/catalog')}${params.size ? '?' + esc(params.toString()) : ''}">${title}</a>`;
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
 const title = section?.title || 'Словарь';
 const action = collection ? '/collections/' + collection.id : category ? '/category/' + category.id : '/catalog';
 const parent = collection ? link('/collections', `${icons.back} Все подборки`) : category ? link('/catalog', `${icons.back} Весь словарь`) : '';
 const filters = !section ? `<div class="catalog-controls">${searchForm(q)}<div data-browse-tools${q ? ' hidden' : ''}>${sectionNav()}${catalogSort(url)}</div></div>` : '';
 const heading = `<h1>${esc(title)}</h1>${section ? `<p class="intro">${esc(section.description)}</p>` : ''}`;
 return layout(title, `<section class="wrap section catalog">${parent ? `<div class="breadcrumb">${parent}</div>` : ''}
 ${section ? `<div class="listing-intro"><div>${heading}</div>${sectionCover(section.id)}</div>` : heading}
 ${filters}<p class="sr" role="status" data-catalog-status></p><div id="catalog-results">${catalogResults(db, url, collectionId, categoryId)}</div></section>`,
 {path:action, noindex:!!q, description:section?.description || 'Значения слов, мемов, эмодзи и выражений из молодёжного сленга. Поиск по словарю НЭН.'});
}

function creditedFigure(source, featured) {
 const entry = Object.values(illustrations.editorial).find(a => a.articleUrl === source.url);
 return entry && entry.path !== featured.path ? `<figure class="editorial-art">${image(entry.path, {width:1460, height:1095})}${credit(entry)}</figure>` : '';
}

export function termMetadata(c) {
 const lead = teaser(c).trim();
 const question = `Что значит «${c.title}»?`;
 return {
  title:`${c.title} — значение и контекст`,
  description:`${question} ${lead && lead !== c.definition.trim() ? lead : `Примеры и контекст в словаре НЭН «${project}».`}`,
  path:termPath(c), ogImage:termImage(c), ogAlt:`${c.title} · ${project} · НЭН`, type:'article',
 };
}

function sharing(c) {
 const url = encodeURIComponent(origin() + href(termPath(c)));
 const title = encodeURIComponent(c.title + ' · ' + project);
 const socials = [
  ['Telegram', `https://t.me/share/url?url=${url}&text=${title}`, telegram],
  ['VK', `https://vk.com/share.php?url=${url}&title=${title}`, vk],
  ['WhatsApp', `https://wa.me/?text=${title}%20${url}`, icons.whatsapp],
 ];
 return `<section class="sharing" aria-labelledby="share-heading"><h2 id="share-heading">Поделиться словом</h2><div class="share-links">
 <button class="button outline copy-link" type="button" aria-label="Скопировать ссылку" data-copy hidden>${icons.copy}<span>Скопировать ссылку</span></button>
 ${socials.map(([label, target, icon]) => `<a class="share-link" href="${esc(target)}" target="_blank" rel="noopener noreferrer" aria-label="Поделиться в ${label}" title="${label}">${icon}</a>`).join('')}
 <button class="share-link" type="button" aria-label="Системное меню: поделиться" title="Поделиться" data-share hidden>${icons.share}</button>
 </div><p class="copy-status" role="status" id="copy-status"></p>
 <a class="text-link download-link" href="${href(termImage(c))}" download="nen-${esc(c.slug)}.png">${icons.download} Скачать карточку</a></section>`;
}

function comparison(db, c) {
 const pairs = (db.generationPairs || []).filter(p => p.now === c.slug);
 const single = db.noAnalogueExamples?.[c.slug];
 if (!pairs.length && !single) return '';
 return `<section class="generation-answers"><h2>А мы говорили…</h2>${pairs.length ? pairs.map(p => `<div data-nosnippet>
 ${p.then.length > 80 ? `<p class="analogue">${esc(p.then)}</p>` : `<ul>${analogs(p).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`}
 ${p.note ? `<p class="caption">${esc(p.note)}</p>` : ''}</div>`).join('') : `<p data-nosnippet>${esc(single)}</p>`}
 ${sectionLink('/category/past', 'Ещё сравнения')}</section>`;
}

export function detail(db, c) {
 applyTaxonomy(db);
 const related = allConcepts(db).filter(x => (c.related || []).includes(x.slug));
 const sources = [...new Map((c.publicSourceIds || []).map(id => db.sources.find(s => s.id === id)).filter(publicSource).map(s => [s.url, s])).values()];
 const topics = collections.filter(x => c.topics.includes(x.id));
 const meta = termMetadata(c);
 const cover = wordCollage(c);
 const titleForms = [normalize(c.title), normalize(c.title.replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\ufe0e\ufe0f\u200d]+\s*/u, ''))];
 const aliases = [...new Set(c.aliases || [])].filter(alias => {
  const value = normalize(alias);
  return value && !titleForms.includes(value) && !/^\p{Extended_Pictographic}+$/u.test(value);
 });
 return layout(meta.title, `<article class="wrap section detail">
 <div class="breadcrumb">${link('/catalog', `${icons.back} Весь словарь`)}</div>
 <div class="detail-grid">
  <header class="detail-heading"><div class="tags">${c.categories.map(id => link('/category/' + id, esc(shortCategory[id]), 'tag')).join('')}</div>
   <h1>${esc(c.title)}</h1>${aliases.length ? `<p class="aliases">${aliases.map(esc).join(' · ')}</p>` : ''}
   <p class="definition" data-nosnippet>${esc(c.definition)}</p><a class="text-link share-jump" href="#share-heading">${icons.share} Поделиться</a></header>
  <figure class="detail-art">${image(cover.path, {width:cover.width, height:cover.height, priority:true})}${credit(cover)}</figure>
  <div class="detail-main">
   ${c.examples?.length ? `<section class="example-section"><h2>Как это звучит</h2>${c.examples.map(x => `<blockquote class="example" data-nosnippet>${esc(c.exampleKind === 'illustrative' ? x.replace(/^[«“"]|[»”"]$/g, '') : x)}</blockquote>`).join('')}</section>` : ''}
   ${comparison(db, c)}
   ${c.history ? `<section><h2>Откуда взялось</h2><p data-nosnippet>${esc(c.history)}</p></section>` : ''}
   ${sharing(c)}${link('/random', `${icons.shuffle} Ещё одно слово`, 'button outline other-word')}
  </div>
  ${related.length ? `<aside class="related"><h2>По теме</h2>${grid(related)}</aside>` : ''}
 </div>
 ${topics.length ? `<section class="detail-topics"><h2>В подборках</h2><div>${topics.map(x => sectionLink('/collections/' + x.id, esc(x.title))).join('')}</div></section>` : ''}
 ${sources.length ? `<section class="source-panel"><h2>${sources.length > 1 ? 'Ещё по теме на НЭН' : 'Почитать подробнее на НЭН'}</h2><ul>${sources.map(s => `<li>${sourceLink(s)}${creditedFigure(s, cover)}</li>`).join('')}</ul></section>` : ''}
 </article>`, meta);
}

export function collectionsPage(db) {
 applyTaxonomy(db);
 const first = ['start-here', 'words-of-year', 'relationships'];
 return layout('Подборки', `<section class="wrap section collections-page"><h1>Подборки</h1><p class="intro">От первых слов до вселенной брейнрота. Выбирайте, в чём разобраться.</p>
 ${collectionTiles(db, [...first, ...collections.map(t => t.id).filter(id => !first.includes(id))], 'h2')}</section>`, {path:'/collections'});
}

export function about() {
 return layout('О проекте', `<section class="wrap section prose"><h1>О проекте</h1><p class="intro">«Мам, ты не выкупаешь!» — словарь молодёжной культуры от НЭН.</p><p>Разбираемся в словах, мемах и привычках, которые встречаются в разговорах, переписке и ленте.</p><p>В карточках — объяснения и примеры. Если об этом писал НЭН, там же найдётся ссылка на статью.</p>${sectionLink('/catalog', 'Открыть словарь')}</section>`, {path:'/about'});
}

export function applyTaxonomy(db) {
 categories.splice(0, categories.length, ...db.taxonomy.categories);
 collections.splice(0, collections.length, ...db.taxonomy.collections);
}
