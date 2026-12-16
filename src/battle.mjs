import {shuffle, startGame, soloSlugs} from './game.mjs';
import {coverImage, credit, esc, icons, pageHref} from './views.mjs';
import {themeCollage, wordCollage} from './collages.mjs';
import {termShareCopy, typeset} from './editorial.mjs';

// Each row has a prompt, the answer, then two alternatives. Explanations use the card copy.
const modern = [
 ['aura-farming','Фармить ауру','Набирать очки крутости','Считывать настроение людей','Копить игровые предметы'],
 ['gosting','Гостинг','Исчезнуть из переписки','Читать чат без подписки','Писать с чужого аккаунта'],
 ['shipperit','Шипперить','Представлять двоих парой','Делиться сплетнями','Ссорить друзей'],
 ['backburner','Бэкбернер','Запасной вариант в отношениях','Тот, кто первым зовёт на свидание','Друг, который всех мирит'],
 ['tilt','Уйти в тильт','Потерять самообладание','Перейти на другой уровень','Выйти из чата'],
 ['rizz','Ризз','Умение очаровывать','Нелепая оговорка','Рискованная затея'],
 ['crush','Краш','Тот, кто очень нравится','Друг детства','Соперник в игре'],
 ['baza','База!','Полностью согласен','Давай начнём сначала','Встречаемся дома'],
 ['fomo','FOMO','Страх пропустить интересное','Усталость от соцсетей','Радость от отмены планов'],
 ['ragebait','Рейджбейт','Провокация ради злых реакций','Песня, которая надоела','Обидный проигрыш'],
 ['catfishing','Кэтфишинг','Выдавать себя за другого в сети','Заманивать скидками','Подшучивать над друзьями'],
 ['mid','Фильм — мид','Ничего особенного','Шедевр','Полный провал'],
 ['proof','Где пруфы?','Где доказательства?','Где остальные?','Где подарки?'],
 ['glow-up','Глоу-ап','Заметное преображение','Резкий рост подписчиков','Яркий фильтр для фото'],
 ['dropnut-lor','Дропнуть лор','Рассказать предысторию','Забыть сюжет','Удалить переписку']
];
const retro = [
 ['dialup','Я на диалапе','В интернете через телефонную линию','В междугороднем звонке','В групповом чате'],
 ['shestiznak','У меня шестизнак','Короткий номер в ICQ','Пароль из шести букв','Телефон с шестью кнопками'],
 ['kamchatka','Сядем на Камчатке','На задних партах','Рядом с учителем','У окна'],
 ['lytdybr','Лытдыбр','Запись о своей жизни','Сбой кодировки сайта','Спор на форуме'],
 ['bamp','Бампнуть тему','Поднять её в списке обсуждений','Закрыть обсуждение','Сменить заголовок'],
 ['sabzh','Вернёмся к сабжу','К теме разговора','К автору письма','К списку контактов'],
 ['vpisat','Впишешь на ночь?','Пустишь переночевать?','Добавишь в список гостей?','Подменишь на работе?'],
 ['imho','Имхо','По моему мнению','Между прочим','Если не ошибаюсь'],
 ['kapusta','Есть капуста?','Есть деньги?','Есть новости?','Есть свободное время?'],
 ['cherepa','Черепа дома','Родители дома','Друзья дома','Старшие братья дома'],
 ['olbanskiy','Писать на олбанском','Намеренно искажать слова','Писать только латиницей','Шифровать сообщения'],
 ['topikstarter','Топикстартер','Тот, кто начал обсуждение','Модератор форума','Самый активный комментатор'],
 [null,'Запиши на болванку','Скопируй на чистый диск','Оставь голосовое сообщение','Сохрани на дискету','Болванкой называли пустой CD или DVD для записи.'],
 [null,'Кинь на мыло','Отправь по электронной почте','Оставь на автоответчике','Перешли в общий чат','Мыло — шутливое название электронной почты, от английского e-mail.'],
 [null,'Зайди в аську','Открой ICQ','Включи автоответчик','Загляни на форум','Аська — разговорное название программы для переписки ICQ.']
];
// Keep the game independent of the catalog request, including solo mode.
export function gameSnapshot(data) {
 const slugs = new Set([...soloSlugs, ...modern.map(r=>r[0]), ...retro.map(r=>r[0])]);
 return {
  concepts:data.concepts.filter(c=>!c.hidden && slugs.has(c.slug))
   .map(({slug,title,categories,definition,teaser})=>({slug,title,categories,definition,teaser})),
  curatedGenerationPairs:data.curatedGenerationPairs.filter(p=>soloSlugs.has(p.now))
   .map(({now,then})=>({now,then}))
 };
}

export function battleRounds(data) {
 const cards = new Map(data.concepts.filter(c=>!c.hidden).map(c=>[c.slug,c]));
 return [modern,retro].map(rows=>shuffle(rows.filter(([slug])=>!slug || cards.has(slug))).slice(0,5).map(([slug,prompt,answer,b,c,detail])=>{
  const card=cards.get(slug);
  return {prompt,answer,options:shuffle([answer,b,c]),card,detail:detail||termShareCopy(card).lead};
 }));
}

const text = s=>esc(typeset(s));
const art = () => `<div class="duel-art" aria-hidden="true">${coverImage(themeCollage('retro-internet'))}<b>VS</b>${coverImage(themeCollage('aura'))}</div>`;
const players=['Родители','Подростки'];
export function verdict(a,b) {
 if(a===b)return a===5?'Два ходячих словаря!':a===0?'Пора менять словари!':'Ничья! Вы на одной волне';
 return a>b?'Родители в прайме!':'Подростки затащили!';
}

export function startBattle(root,data){
 const title=root.closest('.game').querySelector('h1');
 function screen(html, focus=true) {
  root.innerHTML=html;
  if(focus){
   const heading=root.querySelector('h2')||title;
   heading.tabIndex=-1;
   heading.focus({preventScroll:true});
   if (window.scrollY > 0 || window.innerHeight <= 700) title.scrollIntoView({block:'start'});
  }
 }
 function lobby(focus) {
  title.textContent='Семейный батл';
  screen(`<div class="battle-lobby"><p>Два поколения, один телефон</p>${art()}
   <p>Родители угадывают сленг подростков, затем подростки — слова родителей. У каждого по пять вопросов.</p>
   <button class="button" data-start>Начать батл</button>
   <button class="plain" data-solo>Сыграть в одиночку</button></div>`,focus);
  root.querySelector('[data-start]').onclick=run;
  root.querySelector('[data-solo]').onclick=()=>{
   title.textContent='Угадай слово';
   screen('<div data-solo-round></div><button class="plain" data-home>К семейному батлу</button>');
   root.querySelector('[data-home]').onclick=()=>lobby(true);
   startGame(root.querySelector('[data-solo-round]'),data,true);
  };
 }
 function run(){
  const rounds=battleRounds(data);
  if(rounds.some(round=>round.length!==5)){
   screen('<p role="status">Не хватило слов для двух раундов. Обновите страницу, чтобы попробовать ещё раз.</p><button class="button" data-reload>Обновить</button>');
   root.querySelector('[data-reload]').onclick=()=>location.reload();
   return;
  }
  const guesses=[[],[]];
  const scores=()=>guesses.map((list,r)=>list.filter((guess,i)=>guess===rounds[r][i].answer).length);
  function ask(r) {
   const i=guesses[r].length;
   const q=rounds[r][i];
   const cover=q.card?wordCollage(q.card):themeCollage('retro-internet');
   screen(`<div class="battle-progress"><span>${players[r]} · Раунд ${r+1} из 2</span><span>${i+1} из 5</span></div>
    <div class="game-clue"><div><p>Что значит</p><h2>«${text(q.prompt)}»?</h2></div>
    <figure>${coverImage({...cover,alt:''})}${credit(cover)}</figure></div>
    <div class="game-choices battle-choices">${q.options.map(option=>`<button>${text(option)}</button>`).join('')}</div>
    <div class="game-feedback" role="status"></div>`);
   const buttons=root.querySelectorAll('.battle-choices button');
   buttons.forEach((button,n)=>button.onclick=()=>{
    if(guesses[r].length!==i)return;
    const guess=q.options[n];
    guesses[r].push(guess);
    buttons.forEach((el,k)=>{
     el.disabled=true;
     if(q.options[k]===q.answer)el.classList.add('correct');
     else if(n===k)el.classList.add('wrong');
    });
    root.querySelector('.game-feedback').innerHTML=`<strong>${guess===q.answer?'Верно!':'Мимо! Правильный ответ — «'+text(q.answer)+'».'}</strong><p>${text(q.detail)}</p>`;
    const next=document.createElement('button');
    next.className='button';
    next.innerHTML=i<4?`Дальше ${icons.arrow}`:r?'Узнать результат':'Передать телефон';
    next.onclick=()=>i<4?ask(r):r?finish():handoff();
    root.append(next);
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'nearest'});
   });
  }
  function handoff(){
   screen(`<div class="battle-lobby"><p class="eyebrow">Родители · ${scores()[0]} из 5</p>
    ${art()}<h2>Ход подростков</h2><p>Передайте телефон второму игроку. Впереди пять выражений из прошлого.</p>
    <button class="button" data-round>Начать второй раунд</button></div>`);
   root.querySelector('[data-round]').onclick=()=>ask(1);
  }
  function finish(){
   const [a,b]=scores();
   const headline=verdict(a,b);
   screen(`<div class="battle-lobby"><h2>${text(headline)}</h2>
    ${art()}<div class="battle-score">Родители <strong>${a} : ${b}</strong> Подростки</div>
    <div class="battle-actions"><button class="button" data-share>${icons.share} Поделиться</button>
     <button class="button outline" data-save aria-label="Скачать карточку результата" disabled>${icons.download}</button></div>
    <p role="status"></p><button class="plain" data-replay>Сыграть ещё раз</button></div>
    <details class="battle-review"><summary>Разобрать ответы</summary>
     ${rounds.map((questions,r)=>`<h3>${players[r]}</h3><ol>${questions.map((q,i)=>{
      const correct=guesses[r][i]===q.answer;
      const label=q.card?`<a href="${pageHref('/term/'+q.card.slug)}">${text(q.prompt)}</a>`:text(q.prompt);
      return `<li><strong>${correct?'✓':'×'} ${label}</strong> — ${text(q.answer)}${correct?'':`<p>Ваш ответ — ${text(guesses[r][i])}</p>`}</li>`;
     }).join('')}</ol>`).join('')}</details>`);
   root.querySelector('[data-replay]').onclick=run;
   shareResult(root,a,b,headline);
  }
  ask(0);
 }
 lobby(false);
}

async function shareResult(root,a,b,headline) {
 const save=root.querySelector('[data-save]'), share=root.querySelector('[data-share]');
 const status=root.querySelector('[role=status]');
 const message=`Семейный батл НЭН. Родители ${a} : ${b} Подростки. ${headline}`;
 const url=new URL(pageHref('/play'),location.origin).href;
 let file;
 share.onclick=async()=>{
  try{
   if(navigator.share){
    const files=file && navigator.canShare?.({files:[file]})?[file]:[];
    await navigator.share(files.length?{files,text:message+' '+url}:{text:message,url});
   }else{
    await navigator.clipboard.writeText(message+' '+url);
    status.textContent='Счёт и ссылка скопированы';
   }
  }catch(e){if(e.name!=='AbortError')status.textContent=message+' '+url;}
 };
 try{
  const images=[...root.querySelectorAll('.duel-art img')];
  images.forEach(img=>img.loading='eager');
  await Promise.all([...images.map(img=>img.decode()),document.fonts.load('800 64px "Fira Sans"','Батл')]);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1080;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f9f7f1';ctx.fillRect(0,0,1080,1080);
  ctx.textAlign='center';
  function label(str,x,y,size,color='#2a2141'){
   ctx.fillStyle=color;ctx.font=`800 ${size}px "Fira Sans", sans-serif`;
   ctx.fillText(str,x,y,990);
  }
  label('НЭН   /   Семейный батл',540,105,66);
  images.forEach((image,i)=>{
   ctx.save();ctx.translate(i?782:298,385);ctx.rotate(i ? .07 : -.07);
   ctx.drawImage(image,-210,-210,420,420);ctx.restore();
   label(players[i],i?782:298,700,52);
  });
  label(`${a}   :   ${b}`,540,875,182,'#8052cd');
  label(headline,540,997,66);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG');
  file=new File([blob],'nen-battle.png',{type:'image/png'});
  save.onclick=()=>{
   const link=document.createElement('a');
   link.href=URL.createObjectURL(file);link.download=file.name;link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  save.disabled=false;
 }catch{save.hidden=true;status.textContent='Картинка не загрузилась. Счётом можно поделиться текстом.';}
}
