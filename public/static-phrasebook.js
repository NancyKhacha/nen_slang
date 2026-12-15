import {phraseMatches} from './modules/phrasebook.mjs';
import {coverImage, credit, esc, pageHref, icons} from './modules/views.mjs';
import {termShareCopy, typeset} from './modules/editorial.mjs';
import {wordCollage,themeCollage} from './modules/collages.mjs';

const lines = {
 crush: [['Ты мой краш.', 'Прямо'], ['Кажется, у меня на тебя краш.', 'Осторожнее'], ['Я на тебя запала.', 'Привычный вариант']],
 cringe: [['Мне за него кринжово.', 'Неловко за другого'], ['Вот это кринж.', 'Реакция на ситуацию']],
 'minus-vibe': [['Ну всё, минус вайб.', 'С досадой'], ['Ты весь вайб испортил.', 'Личный упрёк']],
 chill: [['Го чилить?', 'Позвать отдохнуть'], ['Хочу просто почилить.', 'О своих планах']],
 gosting: [['Похоже, он меня гостит.', 'Перестал отвечать без объяснений']],
 orbiting: [['Сам не пишет, но все сторис смотрит. Опять орбитинг.', 'О бывшем партнёре']],
 'roman-empire': [['Та поездка — моя Римская империя.', 'С улыбкой о том, к чему возвращаешься мыслями']],
 imba: [['Это просто имба!', 'Восторженно']],
 go: [['Го гулять?', 'Приглашение'], ['Го!', 'Если уже позвали']],
 besti: [['Это моя бести.', 'О близкой подруге']],
 oru: [['Я ору!', 'В ответ на шутку']],
 baza: [['Вот это база.', 'В знак согласия']],
 proof: [['А пруфы будут?', 'С недоверием']],
 check: [['Чекни личку.', 'Просьба проверить сообщения']],
 'digital-detox': [['Ухожу на выходные в цифровой детокс.', 'Предупредить друзей']],
 shipperit: [['Я их шипперю.', 'Хочется, чтобы они были вместе']],
 'glow-up': [['Вот это глоу-ап за лето!', 'Комплимент']],
 tilt: [['Я в тильте, давайте перерыв.', 'Во время игры']],
 ragebait: [['Не ведись, это рейджбейт.', 'О провокации в ленте']],
 pickme: [['Опять эти шутки про других девчонок. Прямо пикми.', 'Обидный ярлык']],
 au: [['В этом AU они вместе учатся в школе.', 'О сюжете фанфика']],
 ooc: [['С чего бы ему извиняться? Это же полный OOC.', 'Герой ведёт себя непривычно']],
 anemoia: [['Смотрю на плёночные снимки восьмидесятых, и накрывает анемойя.', 'Ностальгия по чужой эпохе']],
 auramaxxing: [['Репетирую эффектный выход. У меня аурамаксинг.', 'С самоиронией']],
 batthert: [['У меня до сих пор баттхерт из-за того финала.', 'Грубовато']],
 gatsbing: [['Выкладываю сторис ради одного зрителя. Классический гэтсбинг.', 'О флирте']],
 looksmaxxing: [['У него вся лента про луксмаксинг.', 'О видео про внешность']],
 maknae: [['А кто у них в группе макнэ?', 'В разговоре о кей-попе']],
 sigma: [['Настоящий сигма, даже на выпускном сидит один.', 'С иронией']],
 skuf: [['Опять шутишь, что я скуф?', 'Обидное прозвище']],
 smellmaxxing: [['Третий час выбираю духи. Смеллмаксинг в деле.', 'Шутливо']],
 softmaxxing: [['Новая стрижка и нормальный сон — весь мой софтмаксинг.', 'О смене привычек']],
 hardmaxxing: [['Он перешёл от разговоров о стрижке к хардмаксингу.', 'О радикальных переменах внешности']],
 'dead-inside': [['Сегодня я дед инсайд.', 'Мрачно и с самоиронией']],
 'emoji-flag': [['Он читает твою переписку? 🚩', 'Тревожный сигнал']],
 'emoji-pleading': [['Можно с вами? 🥺', 'Просьба']],
 'emoji-melting': [['Я отправила это в общий чат 🫠', 'От неловкости']],
 'emoji-rose': [['Опять перенесли концерт 🥀', 'С театральной грустью']]
};

function result({card, kind, reply}, query) {
 const cover=reply?themeCollage(reply.art):wordCollage(card);
 const url=card && pageHref('/term/'+card.slug);
 const heading=reply?esc(reply.title):`<a href="${url}">${esc(typeset(card.title))}</a>`;
 const lead=reply?.lead ?? termShareCopy(card).lead;
 let variants=reply?.variants || lines[card.slug] || (card.examples || []).slice(0,2).map(example=>[example,'Пример']);
 if(card?.slug==='crush' && !/(тебя|ты|нравиш)/i.test(query)){
  variants=[['У меня появился краш.', 'О своей симпатии'],['Кажется, это мой новый краш.', 'В разговоре с друзьями']];
 }
 return `<article class="phrase-answer" ${card?`data-result-slug="${esc(card.slug)}"`:'data-reply'}>
  <header><div><p class="eyebrow">${kind==='direct'?'Можно сказать':'Близко по смыслу'}</p>
   <h2>${heading}</h2></div>
   <figure>${coverImage({...cover,alt:''})}${credit(cover)}</figure></header>
  <p>${esc(typeset(lead))}</p>
  ${card?.warning?`<p>${esc(card.warning)}</p>`:''}
  ${variants.map(([line,tone])=>`<div class="sample-line"><div><small>${esc(tone)}</small><p>${esc(line)}</p></div>
   <button type="button" aria-label="Скопировать фразу «${esc(line)}»" data-copy="${esc(line)}">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1"/></svg>
   </button></div>`).join('')}
  ${url?`<a class="text-link" href="${url}">Подробнее о выражении →</a>`:''}</article>`;
}

export function setupPhrasebook(data){
 const form=document.querySelector('#phrasebook');
 const input=form.querySelector('input'), out=document.querySelector('#translation');
 const clear=form.querySelector('.clear-query'), samples=document.querySelector('.phrase-samples');
 const topics=document.querySelector('.phrase-topics');
 if(topics) {
  const groups=new Map();
  for(const {topic,queries} of data.dialogues||[]){
   if(!groups.has(topic))groups.set(topic,[]);
   groups.get(topic).push(queries[0]);
  }
  topics.insertAdjacentHTML('beforeend',[...groups].map(([label,phrases])=>`<details name="phrase-topic"><summary>${esc(label)}</summary>
   ${phrases.map(q=>`<button type="button" data-phrase="${esc(q)}"><span>${esc(q)}</span>${icons.arrow}</button>`).join('')}</details>`).join(''));
 }
 let timer;
 function show() {
  clearTimeout(timer);
  const query=input.value.trim();
  clear.hidden=!input.value;
  samples.hidden=!!query;
  if(topics)topics.hidden=false;
  if(!query){out.replaceChildren(); return;}
  const {items,message,links,reply}=phraseMatches(data,query);
  if(topics)topics.hidden=!!(reply||items.length);
  out.innerHTML=reply?result({reply,kind:'direct'},query):items.length?items.map(item=>result(item,query)).join(''):
   `<div class="phrase-empty"><p>${esc(message)}</p>
    ${links.map(link=>`<a href="${pageHref(link.url)}">${esc(link.title)}</a>`).join('')}</div>`;
  out.insertAdjacentHTML('beforeend','<button type="button" class="button outline" data-again>Другая фраза</button>');
 }
 function reset() {input.value='';show();input.focus();}
 form.addEventListener('submit',e=>{e.preventDefault();input.blur();show();form.scrollIntoView({block:'start'});});
 clear.onclick=reset;
 input.addEventListener('input',()=>{
  clear.hidden=!input.value;
  clearTimeout(timer);
  timer=setTimeout(show,170);
 });
 function selectExample(event){
  const button=event.target.closest('[data-phrase]');
  if(!button)return;
  input.value=button.dataset.phrase;
  show();
  form.scrollIntoView({block:'start'});
  const heading=out.querySelector('h2');
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 }
 samples.addEventListener('click',selectExample);
 topics?.addEventListener('click',selectExample);
 out.addEventListener('click',async event=>{
  if(event.target.closest('[data-again]'))return reset();
  const button=event.target.closest('[data-copy]');
  if(!button)return;
  const line=button.closest('.sample-line');
  try {
   await navigator.clipboard.writeText(button.dataset.copy);
   const icon=button.querySelector('svg');
   if(!icon)return;
   button.textContent='Готово';
   setTimeout(()=>button.replaceChildren(icon),1500);
  } catch {
   const range=document.createRange();
   range.selectNodeContents(line.querySelector('p'));
   const selection=getSelection();
   selection.removeAllRanges();
   selection.addRange(range);
   button.textContent='Выделено';
  }
 });
 input.value=input.value || (new URL(location.href).searchParams.get('q')||'').slice(0,160);
 show();
 // Chromium can restore form values just after pageshow without firing input.
 window.addEventListener('pageshow',()=>setTimeout(show,0));
 form.querySelector('button[type="submit"]').disabled=false;
 samples.querySelectorAll('button').forEach(button=>button.disabled=false);
}
