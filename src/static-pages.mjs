import {layout, pageHref, icons, coverImage} from './views.mjs';
import {gameSnapshot} from './battle.mjs';
import {dialogues, usage} from './dialogues.mjs';
import {themeCollage} from './collages.mjs';

// The page can translate even when a separate catalog download fails.
export function translatePage(data, inlineApp) {
 const {phraseHints,phraseNoMatch,curatedGenerationPairs}=data;
 const phrases={
  phraseHints,phraseNoMatch,curatedGenerationPairs,dialogues,
  taxonomy:{collections:data.taxonomy.collections.map(({id,title,searchPhrases})=>({id,title,searchPhrases}))},
  concepts:data.concepts.map(({slug,title,aliases,categories,searchPhrases,examples,warning,definition,teaser})=>
   ({slug,title,aliases,categories,searchPhrases,warning,definition,teaser,
    examples:examples?.length ? examples : usage[slug] ? [usage[slug]] : []}))
 };
 const snapshot=JSON.stringify(phrases).replaceAll('<','\\u003c');
 const examples = [
  ['Ты мне нравишься', 'crush'], ['Мне за него стыдно', 'cringe'],
  ['Весь кайф обломал', 'minus-vibe'], ['Он пропал и не отвечает', 'ghosting'],
  ['Давай отдохнём', 'offline'], ['Я всё время об этом думаю', 'roman-empire']
 ];
 return layout('Разговорник — как сказать на подростковом сленге', `<section class="wrap section phrases">
  <p class="eyebrow">Переводчик на подростковый</p>
  <h1>Как это сказать?</h1>
  <p>Введите фразу или слово из чата. Покажем, что оно значит и как можно ответить.</p>
  <form class="search" id="phrasebook" role="search">
   <div class="search-field">
    <input id="query" type="search" maxlength="160" enterkeyhint="search" placeholder="Например, я скучаю" aria-label="Слово или фраза">
    <button class="clear-query" type="button" aria-label="Очистить" hidden>${icons.clear}</button>
    <button class="search-submit" type="submit" disabled aria-label="Подобрать выражение">${icons.search}</button>
   </div>
  </form>
  <noscript>Для подбора фраз включите JavaScript.</noscript>
  <script type="application/json" id="phrase-data">${snapshot}</script>
  <div id="translation" aria-live="polite"></div>
  <div class="phrase-samples"><h2>Попробуйте фразу</h2>
   ${examples.map(([phrase, art]) => `<button type="button" disabled data-phrase="${phrase}">${coverImage(themeCollage(art))}<span>${phrase}</span>${icons.arrow}</button>`).join('')}
  </div>
  <div class="phrase-topics"><h2>Фразы по темам</h2></div>
 </section>`, {path:'/translate', inlineApp, noindex:true, description:'Разговорник НЭН для родителей. Подберите фразу на молодёжном сленге и посмотрите, как её употребляют.'});
}

export function privacyPage(){return layout('Приватность',`<section class="wrap section prose"><h1>Ваши данные</h1><p>Для чтения энциклопедии регистрация не нужна. Каталог работает на статических данных. Поиск, перевод фраз и подсчёт очков в игре выполняются в вашем браузере.</p><p>Кринжометр хранит вашу оценку для каждого слова только в этом браузере. Нажмите «Сбросить» под оценкой, чтобы её удалить. В режиме «Сравнить вдвоём» второй ответ виден только на открытой странице. Мы не получаем ваши ответы и не собираем возраст.</p><p>Приложение не устанавливает cookie и не сохраняет поисковые запросы. Провайдер размещения может обрабатывать технические журналы запросов для доставки и защиты сайта.</p></section>`,{path:'/privacy',noindex:true});}

export function playPage(data, inlineApp) {
 const snapshot=JSON.stringify(gameSnapshot(data)).replaceAll('<','\\u003c');
 return layout('Семейный батл — игра для родителей и подростков', `<section class="wrap section game">
  <h1>Семейный батл</h1>
  <script type="application/json" id="game-data">${snapshot}</script>
  <div data-game><p role="status">Готовим вопросы…</p>
  <noscript>Для игры включите JavaScript.</noscript></div>
  <a class="text-link" href="${pageHref('/category/past')}">Все сравнения поколений ${icons.arrow}</a>
 </section>`, {path:'/play', inlineApp, noindex:true, description:'Два поколения, один телефон и десять вопросов. Родители угадывают сленг подростков, а подростки — выражения родителей.'});
}
