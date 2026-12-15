import {setupMeter} from './modules/cringe-meter.mjs';
import {wordCollage} from './modules/collages.mjs';
import {base, catalogResults, coverImage, dailyWord, esc, href, pageHref, plural, topicSuggestions} from './modules/views.mjs';
import {allConcepts, search} from './modules/catalog-data.mjs';
import {currentPool} from './modules/relevance.mjs';
import {typeset, termShareCopy} from './modules/editorial.mjs';

const path = location.pathname.slice(base.length).replace(/\/$/, '') || '/';
const readQuery = () => (new URL(location.href).searchParams.get('q') || '').trim().slice(0, 160);
let pending;
export function loadCatalog() {
 return pending ||= fetch(href('/assets/catalog.json')).then(response => {
  if (!response.ok) throw new Error('Не удалось загрузить список понятий. Попробуйте обновить страницу.');
  return response.json();
 }).catch(error => {
  pending = undefined;
  throw error;
 });
}

function showError(message) {
 let notice = document.querySelector('.runtime-notice');
 if (!notice) {
  notice = document.createElement('p');
  notice.className = 'wrap runtime-notice';
  notice.setAttribute('role', 'alert');
  document.querySelector('main').prepend(notice);
 }
 notice.textContent = message;
}

function handleInput(form, changed) {
 const input = form.elements.q;
 const clear = form.querySelector('.clear-query');
 let timer;
 function queue() {
  clear.hidden = !input.value;
  clearTimeout(timer);
  timer = setTimeout(() => changed(input.value.trim()), 100);
 }
 input.addEventListener('input', event => { if (!event.isComposing) queue(); });
 input.addEventListener('compositionend', queue);
 clear.addEventListener('click', () => {
  input.value = '';
  input.focus();
  queue();
 });
 return {
  reset(value) {
   clearTimeout(timer);
   input.value = value;
   clear.hidden = !value;
  },
 };
}

function setupSuggestions(area) {
 const form = area.querySelector('form');
 const input = form.elements.q;
 const box = area.querySelector('#search-suggestions');
 const status = area.querySelector('[data-search-status]');
 let revision = 0;
 let dismissed = false;

 function close() {
  revision++;
  box.hidden = true;
  box.replaceChildren();
  status.textContent = '';
 }
 async function show(query) {
  close();
  if (!query || dismissed || document.activeElement !== input) return;
  const request = revision;
  try {
   const data = await loadCatalog();
   if (request !== revision || query !== input.value.trim() || document.activeElement !== input) return;
   const found = search(data, {q:query});
   box.innerHTML = found.length ? `<ul>${found.slice(0, 5).map(c => `<li><a href="${pageHref('/term/' + c.slug)}">${coverImage({...wordCollage(c), alt:''})}<strong>${esc(typeset(c.title))}</strong><small>${esc(typeset(termShareCopy(c).lead))}</small></a></li>`).join('')}</ul><a class="all-results" href="${pageHref('/catalog')}?q=${encodeURIComponent(query)}">Все результаты (${found.length}) <span aria-hidden="true">→</span></a>` : `<p>Ничего не нашли. Попробуйте другое написание.</p>${topicSuggestions(data, query)}`;
   status.textContent = found.length ? `Найдено ${found.length} ${plural(found.length)}. Используйте стрелки для перехода к подсказкам.` : 'Ничего не нашли.';
   box.hidden = false;
  } catch {
   if (request !== revision) return;
   status.textContent = 'Подсказки не загрузились. Попробуйте ещё раз.';
   box.innerHTML = '<p>Подсказки не загрузились. Попробуйте ещё раз.</p>';
   box.hidden = false;
  }
 }
 handleInput(form, show).reset(input.value);
 input.addEventListener('input', () => { dismissed = false; close(); });
 input.addEventListener('focus', () => {
  if (input.value.trim()) show(input.value.trim());
  else loadCatalog().catch(() => {});
 });
 box.addEventListener('mousedown', event => { if (event.target.closest('a')) event.preventDefault(); });
 area.addEventListener('focusout', event => {
  if (!area.contains(event.relatedTarget)) close();
 });
 document.addEventListener('pointerdown', event => { if (!area.contains(event.target)) close(); });
 area.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Escape' && (!box.hidden || input.value.trim())) {
   event.preventDefault();
   dismissed = true;
   close();
   input.focus();
   return;
  }
  if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  if (box.hidden) {
   if (event.key === 'ArrowDown' && document.activeElement === input && input.value.trim()) {
    event.preventDefault();
    dismissed = false;
    show(input.value.trim()).then(() => box.querySelector('a')?.focus());
   }
   return;
  }
  const links = [...box.querySelectorAll('a')];
  if (!links.length) return;
  event.preventDefault();
  const index = links.indexOf(document.activeElement);
  if (event.key === 'ArrowDown') (links[index + 1] || input).focus();
  else if (index < 0) links.at(-1).focus();
  else (links[index - 1] || input).focus();
 });
}

function setupCatalog() {
 const results = document.querySelector('#catalog-results');
 const form = document.querySelector('.global-search');
 const tools = document.querySelector('[data-browse-tools]');
 const status = document.querySelector('[data-catalog-status]');
 const section = path.startsWith('/category/') ? path.split('/')[2] : '';
 const collection = path.startsWith('/collections/') ? path.split('/')[2] : '';
 const q = readQuery();
 if (q && (section || collection)) {
  location.replace(`${pageHref('/catalog')}?q=${encodeURIComponent(q)}`);
  return;
 }
 if (!results) return;
 let revision = 0;

 async function render(url, initial = false) {
  const request = ++revision;
  if (tools) tools.hidden = !!url.searchParams.get('q')?.trim();
  if (initial) results.hidden = true;
  results.setAttribute('aria-busy', 'true');
  status.textContent = 'Загружаем понятия…';
  try {
   const data = await loadCatalog();
   if (request !== revision) return;
   const oldCategory = url.searchParams.get('category');
   if (!url.searchParams.get('q') && data.taxonomy.categories.some(c => c.id === oldCategory)) {
    url.pathname = pageHref('/category/' + oldCategory);
    url.searchParams.delete('category');
    location.replace(url);
    return;
   }
   results.innerHTML = catalogResults(data, url, collection, section);
   if (!initial && matchMedia('(max-width: 767px)').matches) {
    const target = tools && !tools.hidden ? tools : results;
    if (target.getBoundingClientRect().top < 0) target.scrollIntoView({block:'start'});
   }
   if (initial) results.hidden = false;
   if (initial && url.hash.startsWith('#word-')) document.getElementById(url.hash.slice(1))?.scrollIntoView();
   const sort = url.searchParams.get('sort') || 'current';
   for (const link of tools?.querySelectorAll('[data-sort-nav] a') || []) {
    const linkSort = new URL(link.href).searchParams.get('sort') || 'current';
    if (linkSort === sort) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
   }
   status.textContent = results.querySelector('.results-head').textContent.trim();
   document.querySelector('.runtime-notice')?.remove();
  } catch {
   if (request === revision) showError('Не удалось загрузить список понятий. Попробуйте обновить страницу.');
  } finally {
   if (request === revision) {
    results.hidden = false;
    results.inert = false;
    results.removeAttribute('aria-busy');
   }
  }
 }

 const url = new URL(location.href);
 if (form) {
  function update(query) {
   results.inert = true;
   const next = new URL(location.href);
   next.pathname = pageHref('/catalog');
   next.hash = '';
   if (query) next.searchParams.set('q', query);
   else next.searchParams.delete('q');
   next.searchParams.delete('page');
   history.replaceState(null, '', next);
   render(next);
  }
  form.elements.q.addEventListener('input', event => {
   if (!event.isComposing) {
    revision++;
    results.inert = true;
   }
  });
  const input = handleInput(form, update);
  input.reset(q);
  form.addEventListener('submit', event => {
   event.preventDefault();
   const value = form.elements.q.value.trim();
   form.elements.q.blur();
   input.reset(value);
   update(value);
  });
  window.addEventListener('popstate', () => {
   input.reset(readQuery());
   render(new URL(location.href));
  });
 }
 if (url.searchParams.size) render(url, true);
}

async function randomWord() {
 const data = await loadCatalog();
 const current = path.startsWith('/term/') ? path.split('/')[2] : '';
 const pool = currentPool(allConcepts(data));
 const choices = pool.length > 1 ? pool.filter(c => c.slug !== current) : pool;
 if (!choices.length) throw new Error('Случайное слово пока недоступно.');
 const url = pageHref('/term/' + choices[Math.floor(Math.random() * choices.length)].slug);
 if (path === '/random') location.replace(url);
 else location.assign(url);
}

document.addEventListener('click', async event => {
 const random = event.target.closest(`a[href="${pageHref('/random')}"]`);
 if (random && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
  event.preventDefault();
  try { await randomWord(); }
  catch { showError('Случайное слово не загрузилось. Попробуйте ещё раз.'); }
 }
});

function setupSharing(section) {
 const menu = section.querySelector('.share-more');
 const trigger = menu.querySelector('summary');
 const feedback = section.querySelector('[data-share-feedback]');
 const fallback = section.querySelector('[data-share-fallback]');
 const address = fallback.querySelector('input');
 for (const button of section.querySelectorAll('[data-copy-share]')) button.hidden = false;

 if (navigator.share) {
  const native = menu.querySelector('[data-native-share]');
  native.hidden = false;
  native.onclick = async () => {
   try { await navigator.share({title:document.querySelector('h1').textContent, url:address.value}); }
   catch (error) {
    if (error.name !== 'AbortError') feedback.textContent = 'Не удалось поделиться. Попробуйте скопировать ссылку.';
   }
  };
 }

 section.addEventListener('click', async event => {
  const copy = event.target.closest('[data-copy-share]');
  if (menu.open && event.target.closest('.share-menu a, .share-menu button')) {
   menu.open = false;
   trigger.focus();
  }
  if (!copy) return;
  try {
   await navigator.clipboard.writeText(address.value);
   fallback.hidden = true;
   feedback.textContent = 'Ссылка скопирована.';
  } catch {
   fallback.hidden = false;
   feedback.textContent = 'Ссылка выделена. Её можно скопировать.';
   address.focus();
   address.select();
  }
 });
 document.addEventListener('pointerdown', event => {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
 });
 menu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
   menu.open = false;
   trigger.focus();
   event.preventDefault();
  }
 });
}

const sharing = document.querySelector('[data-sharing]');
if (sharing) setupSharing(sharing);

const searchArea = document.querySelector('[data-suggest]');
if (searchArea) setupSuggestions(searchArea);
if (path === '/catalog' || path.startsWith('/catalog/page/') || path.startsWith('/category/') || path.startsWith('/collections/')) setupCatalog();
if (path === '/random') randomWord().catch(() => showError('Случайное слово не загрузилось. Откройте каталог.'));
async function startPhrasebook() {
 const snapshot=document.getElementById('phrase-data');
 const {setupPhrasebook}=await import('./static-phrasebook.js');
 // Older open copies of the page may not include the data yet.
 const data=snapshot ? JSON.parse(snapshot.textContent) : await loadCatalog();
 setupPhrasebook(data);
}
if (path === '/translate') startPhrasebook().catch(error=>{
 console.error('Ошибка запуска разговорника',error);
 const form=document.querySelector('#phrasebook');
 if(!form)return;
 const notice=document.createElement('p');
 notice.setAttribute('role','alert');
 notice.textContent='Не удалось открыть разговорник. ';
 const retry=document.createElement('button');
 retry.type='button';
 retry.className='button outline';
 retry.textContent='Загрузить заново';
 retry.onclick=()=>location.reload();
 notice.append(retry);
 form.replaceWith(notice);
 document.querySelector('.phrase-samples').hidden=true;
});

const daySlot = document.querySelector('[data-daily-word]');
if (daySlot) {
 const refreshDay = async () => {
  try { daySlot.innerHTML = dailyWord(await loadCatalog()); }
  catch { /* The built page contains a daily word, including when offline. */ }
 };
 let day = new Date().toISOString().slice(0, 10);
 const builtDay = daySlot.dataset.dailyWord;
 if (builtDay && builtDay !== day) refreshDay();
 document.addEventListener('visibilitychange', () => {
  const today = new Date().toISOString().slice(0, 10);
  if (!document.hidden && day !== today) { day = today; refreshDay(); }
 });
}

if (path === '/play') {
 const root = document.querySelector('[data-game]');
 import('./modules/battle.mjs').then(async ({startBattle})=>{
  const snapshot=document.getElementById('game-data');
  startBattle(root,snapshot ? JSON.parse(snapshot.textContent) : await loadCatalog());
 })
  .catch(() => { root.textContent = 'Игра не загрузилась. Обновите страницу или откройте сравнения ниже.'; });
}

const queryField = document.querySelector('#query');
if (queryField) {
 const bringIntoView = () => {
  const viewport = window.visualViewport;
  const keyboard = viewport && window.innerHeight - viewport.height > 100 && viewport.scale === 1;
  document.body.classList.toggle('keyboard-visible', !!keyboard && document.activeElement === queryField);
  if (queryField.closest('.catalog-controls') && matchMedia('(max-width: 767px)').matches) {
   const offset = keyboard ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
   queryField.closest('.search-area').style.setProperty('--keyboard-offset', offset + 'px');
   return;
  }
  if (matchMedia('(max-width: 900px)').matches && document.activeElement === queryField) {
   queryField.scrollIntoView({block:'start'});
  }
 };
 queryField.addEventListener('focus', bringIntoView);
 queryField.addEventListener('blur', () => document.body.classList.remove('keyboard-visible'));
 window.visualViewport?.addEventListener('resize', bringIntoView);
 if (queryField.closest('.catalog-controls')) window.visualViewport?.addEventListener('scroll', bringIntoView);
 if (path === '/catalog' || path === '/translate') {
  document.querySelector('.mobile-nav a[aria-current]')?.addEventListener('click', event => {
   event.preventDefault();
   queryField.focus();
   bringIntoView();
  });
 }
}

// A cached static page can outlive the evidence window between publications.
const usage=document.querySelector('[data-usage-until]');
if(usage && Date.now()>Number(usage.dataset.usageUntil))usage.hidden=true;

const meter=document.querySelector('[data-meter]');
if(meter)setupMeter(meter);

if (path.startsWith('/term/') && document.referrer) {
 const from = new URL(document.referrer);
 const route = from.pathname.slice(base.length);
 if (from.origin === location.origin && from.pathname.startsWith(base + '/') && /^\/(catalog|category|collections)(\/|$)/.test(route)) {
  const back = document.querySelector('.detail .breadcrumb a');
  if (back) {
   const label = route.startsWith('/collections') ? 'К подборке' : route.startsWith('/category') ? 'К разделу' : 'К результатам';
   back.lastChild.textContent = ' ' + label;
   back.href = from.pathname + from.search + '#word-' + path.split('/')[2];
  }
 }
}
