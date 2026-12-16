import {coverImage, credit, esc, icons, pageHref} from './views.mjs';
import {wordCollage} from './collages.mjs';
import {termShareCopy, typeset} from './editorial.mjs';

// Each group has three distinct meanings and comparable parts of speech.
const groups = [
 ['crush', 'besti', 'noob'], ['prank', 'cringe', 'vibe'],
 ['skill', 'aura', 'pal'], ['redflag', 'grinflag', 'backburner'],
 ['chill', 'agritsya', 'check'], ['sigma', 'geek', 'vozdukhan'],
 ['mid', 'izi', 'no-cap'], ['larpit', 'baitit', 'zalutat'],
 ['baza', 'oru', 'go'], ['npc', 'unc', 'bro'],
];
export const soloSlugs = new Set(groups.flat());

export function shuffle(items) {
 const copy = items.slice();
 for (let i = copy.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [copy[i], copy[j]] = [copy[j], copy[i]];
 }
 return copy;
}

export function questions(data) {
 const words = new Map(data.concepts.filter(c => !c.hidden).map(c => [c.slug, c]));
 const clues = new Map(data.curatedGenerationPairs.map(p => [p.now, p.then.split(';')[0].trim()]));
 return shuffle(groups.filter(group => group.every(id => words.has(id) && clues.has(id)))).slice(0, 5).map(group => {
  const options = shuffle(group).map(id => words.get(id));
  const answer = options[Math.floor(Math.random() * options.length)];
  return {options, answer, clue:clues.get(answer.slug)};
 });
}

const text = value => esc(typeset(value));
const wordLink = c => `<a href="${pageHref('/term/' + c.slug)}">${text(c.title)}</a>`;

export function startGame(root, data, replay = false) {
 const round = questions(data);
 if (round.length !== 5) {
  root.innerHTML='<p role="status">Не хватило слов для пяти вопросов. Обновите страницу или вернитесь к батлу.</p>';
  return;
 }
 const answers = [];
 function render(moveFocus) {
  const i = answers.length;
  const question = round[i];
  if (!question) {
   const score = answers.filter(Boolean).length;
   root.innerHTML = `<h2 tabindex="-1">${score} из ${round.length} верно</h2>
    <ul class="game-summary">${round.map(({answer, clue}, n) =>
     `<li><span aria-label="${answers[n] ? 'Верно' : 'Ошибка'}">${answers[n] ? '✓' : '×'}</span>${text(clue)} — ${wordLink(answer)}</li>`).join('')}</ul>
    <button class="button" type="button">Сыграть ещё раз</button>`;
   root.querySelector('button').onclick = () => startGame(root, data, true);
  } else {
   const {options, clue, answer} = question;
   const cover = wordCollage(answer);
   root.innerHTML = `<div class="game-clue"><div><p class="eyebrow">Вопрос ${i+1} из ${round.length}</p>
    <h2 tabindex="-1">«${text(clue)}»</h2><p>Как скажут сейчас?</p></div>
    <figure>${coverImage({...cover, alt:''})}${credit(cover)}</figure></div>
    <div class="game-choices">${options.map(c => `<button type="button">${text(c.title)}</button>`).join('')}</div>
    <div class="game-feedback" role="status"></div>`;
   const buttons = root.querySelectorAll('button');
   buttons.forEach((button, index) => {
    button.onclick = () => {
     if (answers.length !== i) return;
     const correct = options[index] === answer;
     answers.push(correct);
     buttons.forEach((b, n) => {
      b.disabled = true;
      if (options[n] === answer) b.classList.add('correct');
      else if (index === n) b.classList.add('wrong');
     });
     const feedback = root.querySelector('.game-feedback');
     feedback.innerHTML = `<h3>${correct ? 'Верно!' : 'Правильный ответ — ' + text(answer.title)}</h3>
      <p>${text(termShareCopy(answer).lead)}</p>
      <a href="${pageHref('/term/' + answer.slug)}">Как это звучит ${icons.arrow}</a>`;
     const next = document.createElement('button');
     next.type = 'button';
     next.className = 'button';
     next.innerHTML = i === round.length-1 ? 'Узнать результат' : `Дальше ${icons.arrow}`;
     next.onclick = () => render(true);
     root.append(next);
     next.focus({preventScroll:true});
     next.scrollIntoView({block:'nearest'});
    };
   });
  }
  if (moveFocus) {
   root.querySelector('h2').focus({preventScroll:true});
   root.closest('.game').scrollIntoView({block:'start'});
  }
 }
 render(replay);
}
