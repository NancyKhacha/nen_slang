import {layout, pageHref} from './views.mjs';
export function translatePage(){return layout('Найти слово',`<section class="wrap section prose"><h1>Найти слово</h1><p>Значения слов и выражений доступны в энциклопедии НЭН.</p><a class="button" href="${pageHref('/catalog#query')}">Поиск по энциклопедии</a></section>`,{path:'/translate',noindex:true});}
export function privacyPage(){return layout('Приватность',`<section class="wrap section prose"><h1>Ваши данные</h1><p>Для чтения энциклопедии регистрация не нужна. Каталог работает на статических данных. Поиск и выбор случайного слова выполняются в вашем браузере.</p><p>Приложение не устанавливает cookie, не собирает голоса и не сохраняет поисковые запросы. Провайдер размещения может обрабатывать технические журналы запросов для доставки и защиты сайта.</p></section>`,{path:'/privacy',noindex:true});}

export function playPage() {
 return layout('Угадай слово — игра про подростковый сленг', `<section class="wrap section game">
  <h1>Угадай слово</h1>
  <div data-game><p role="status">Готовим пять вопросов…</p>
  <noscript>Для игры включите JavaScript.</noscript></div>
  <a class="text-link" href="${pageHref('/category/past')}">Все сравнения поколений →</a>
 </section>`, {path:'/play', noindex:true, description:'Как сейчас говорят «предмет воздыхания»? Пять вопросов о языке двух поколений от НЭН.'});
}
