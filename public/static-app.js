import {catalogResults, dailyWord, esc, href, plural, topicSuggestions} from './modules/views.mjs';
import {allConcepts, search} from './modules/catalog-data.mjs';
import {currentPool} from './modules/relevance.mjs';

const path = location.pathname.replace(/\/$/, '') || '/';
const readQuery = () => (new URL(location.href).searchParams.get('q') || '').trim().slice(0, 160);
let pending;
export function loadCatalog() {
 return pending ||= fetch(href('/assets/catalog.json')).then(response => {
  if (!response.ok) throw new Error('Словарь не загрузился. Попробуйте обновить страницу.');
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
   box.innerHTML = found.length ? `<ul>${found.slice(0, 5).map(c => `<li><a href="${href('/term/' + c.slug)}">${esc(c.title)}</a></li>`).join('')}</ul><a class="all-results" href="${href('/catalog')}?q=${encodeURIComponent(query)}">Все результаты (${found.length}) <span aria-hidden="true">→</span></a>` : `<p>Ничего не нашли. Попробуйте другое написание.</p>${topicSuggestions(data, query)}`;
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
  location.replace(`${href('/catalog')}?q=${encodeURIComponent(q)}`);
  return;
 }
 if (!results) return;
 let revision = 0;

 async function render(url, initial = false) {
  const request = ++revision;
  if (tools) tools.hidden = !!url.searchParams.get('q')?.trim();
  if (initial) results.hidden = true;
  results.setAttribute('aria-busy', 'true');
  status.textContent = 'Загружаем словарь…';
  try {
   const data = await loadCatalog();
   if (request !== revision) return;
   const oldCategory = url.searchParams.get('category');
   if (!url.searchParams.get('q') && data.taxonomy.categories.some(c => c.id === oldCategory)) {
    url.pathname = href('/category/' + oldCategory);
    url.searchParams.delete('category');
    location.replace(url);
    return;
   }
   results.innerHTML = catalogResults(data, url, collection, section);
   const sort = url.searchParams.get('sort') || 'current';
   for (const link of tools?.querySelectorAll('[data-sort-nav] a') || []) {
    const linkSort = new URL(link.href).searchParams.get('sort') || 'current';
    if (linkSort === sort) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
   }
   status.textContent = results.querySelector('.results-head').textContent.trim();
   document.querySelector('.runtime-notice')?.remove();
  } catch {
   if (request === revision) showError('Словарь не загрузился. Попробуйте обновить страницу.');
  } finally {
   if (request === revision) {
    results.hidden = false;
    results.removeAttribute('aria-busy');
   }
  }
 }

 const url = new URL(location.href);
 if (form) {
  function update(query) {
   const next = new URL(location.href);
   if (query) next.searchParams.set('q', query);
   else next.searchParams.delete('q');
   next.searchParams.delete('page');
   history.replaceState(null, '', next);
   render(next);
  }
  const input = handleInput(form, update);
  input.reset(q);
  form.addEventListener('submit', event => {
   event.preventDefault();
   const value = form.elements.q.value.trim();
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
 const url = href('/term/' + choices[Math.floor(Math.random() * choices.length)].slug);
 if (path === '/random') location.replace(url);
 else location.assign(url);
}

document.addEventListener('click', async event => {
 const random = event.target.closest(`a[href="${href('/random')}"]`);
 if (random && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
  event.preventDefault();
  try { await randomWord(); }
  catch { showError('Случайное слово не загрузилось. Попробуйте ещё раз.'); }
  return;
 }
 const share = event.target.closest('[data-share], [data-copy]');
 if (!share) return;
 const status = document.getElementById('copy-status');
 const url = document.querySelector('link[rel=canonical]').href;
 try {
  if (share.hasAttribute('data-share')) {
   await navigator.share({title:document.querySelector('.detail h1').textContent, url});
  } else {
   await navigator.clipboard.writeText(url);
   status.textContent = 'Ссылка скопирована';
  }
 } catch (error) {
  if (error.name !== 'AbortError') status.textContent = 'Скопируйте ссылку из адресной строки.';
 }
});

const searchArea = document.querySelector('[data-suggest]');
if (searchArea) setupSuggestions(searchArea);
if (path === '/catalog' || path.startsWith('/category/') || path.startsWith('/collections/')) setupCatalog();
if (path === '/random') randomWord().catch(() => showError('Случайное слово не загрузилось. Откройте словарь.'));
if (path === '/translate') loadCatalog().then(async data => {
 const {setupPhrasebook} = await import('./static-phrasebook.js');
 setupPhrasebook(data);
}).catch(() => showError('Не удалось загрузить словарь.'));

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

document.querySelectorAll('[data-copy]').forEach(button => { button.hidden = false; });
if (navigator.share) document.querySelectorAll('[data-share]').forEach(button => { button.hidden = false; });
