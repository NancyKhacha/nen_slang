import {layout, pageHref, icons, coverImage} from './views.mjs';
import {themeCollage} from './collages.mjs';

export function translatePage() {
 const examples = [
  ['Ты мне нравишься', 'crush'], ['Мне за него стыдно', 'cringe'],
  ['Весь кайф обломал', 'minus-vibe'], ['Он пропал и не отвечает', 'ghosting'],
  ['Давай отдохнём', 'offline'], ['Я всё время об этом думаю', 'roman-empire']
 ];
 return layout('Разговорник — как сказать на подростковом сленге', `<section class="wrap section phrases">
  <p class="eyebrow">Переводчик на подростковый</p>
  <h1>Как это сказать?</h1>
  <p>Напишите фразу своими словами. Подберём выражение и покажем, как оно звучит в разговоре.</p>
  <form class="search" id="phrasebook" role="search">
   <div class="search-field">
    <input id="query" type="search" maxlength="160" autocomplete="off" enterkeyhint="search" placeholder="Введите фразу" aria-label="Слово или фраза">
    <button class="clear-query" type="button" aria-label="Очистить" hidden>${icons.clear}</button>
    <button class="search-submit" type="submit" disabled aria-label="Подобрать выражение">${icons.search}</button>
   </div>
  </form>
  <noscript>Для подбора фраз включите JavaScript.</noscript>
  <div id="translation" aria-live="polite"></div>
  <div class="phrase-samples"><h2>Попробуйте фразу</h2>
   ${examples.map(([phrase, art]) => `<button type="button" disabled data-phrase="${phrase}">${coverImage(themeCollage(art))}<span>${phrase}</span>${icons.arrow}</button>`).join('')}
  </div>
 </section>`, {path:'/translate', noindex:true, description:'Разговорник НЭН для родителей. Подберите фразу на молодёжном сленге и посмотрите, как её употребляют.'});
}

export function privacyPage(){return layout('Приватность',`<section class="wrap section prose"><h1>Ваши данные</h1><p>Для чтения энциклопедии регистрация не нужна. Каталог работает на статических данных. Поиск, перевод фраз и подсчёт очков в игре выполняются в вашем браузере.</p><p>Приложение не устанавливает cookie, не собирает голоса и не сохраняет поисковые запросы. Провайдер размещения может обрабатывать технические журналы запросов для доставки и защиты сайта.</p></section>`,{path:'/privacy',noindex:true});}

export function playPage() {
 return layout('Семейный батл — игра для родителей и подростков', `<section class="wrap section game">
  <h1>Семейный батл</h1>
  <div data-game><p role="status">Готовим вопросы…</p>
  <noscript>Для игры включите JavaScript.</noscript></div>
  <a class="text-link" href="${pageHref('/category/past')}">Все сравнения поколений →</a>
 </section>`, {path:'/play', noindex:true, description:'Два поколения, один телефон и десять вопросов. Родители угадывают сленг подростков, а подростки — выражения родителей.'});
}
