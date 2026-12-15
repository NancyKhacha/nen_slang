// A private comparison on one device. Only the owner's choice is persisted.
export const ratings = {normal:'Норм', ironic:'В шутку', cringe:'Уже кринж'};

export function meterView(id){
 return `<section class="cringe-meter" data-meter="${id}" data-nosnippet hidden aria-labelledby="meter-title">
  <div class="meter-heading">
   <svg viewBox="0 0 42 27" aria-hidden="true" fill="none" stroke-width="6">
    <path d="M4 23A17 17 0 0 1 11.5 8.9" stroke="#38a47d"/>
    <path d="M13.5 7.7A17 17 0 0 1 28.5 7.7" stroke="#f4b73e"/>
    <path d="M30.5 8.9A17 17 0 0 1 38 23" stroke="#ed5488"/>
    <path class="meter-needle" d="M18 22L21 8L24 22A3 3 0 1 1 18 22" fill="currentColor"/>
   </svg>
   <h2 id="meter-title">Кринжометр</h2>
  </div>
  <div class="meter-options" role="group" aria-labelledby="meter-title">
   ${Object.entries(ratings).map(([id,label])=>`<button type="button" data-rating="${id}" aria-pressed="false">${label}</button>`).join('')}
  </div>
  <div role="status" aria-atomic="true" class="meter-message"></div>
  <div class="meter-actions" hidden>
   <button type="button" data-compare>Сравнить вдвоём</button>
   <button type="button" data-clear>Сбросить</button>
  </div>
 </section>`;
}

export function setupMeter(root){
 const key='nen:meter:v1:'+root.dataset.meter;
 const options=root.querySelector('.meter-options');
 const choices=[...options.querySelectorAll('button')];
 const status=root.querySelector('.meter-message');
 const actions=root.querySelector('.meter-actions');
 const compare=root.querySelector('[data-compare]');
 const clear=root.querySelector('[data-clear]');
 let first=null, second=null, passing=false, saved=false;
 try {
  const prior=localStorage.getItem(key);
  if(Object.hasOwn(ratings,prior)){first=prior;saved=true;}
 }catch{ /* Private browsing can disable storage. */ }

 function draw(){
  const show=passing || (second && first!==second) ? null : first;
  root.querySelector('h2').textContent=passing?'Ход второго игрока':'Кринжометр';
  root.dataset.rating=show || '';
  choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rating===show)));
  actions.hidden=!first;
  options.hidden=!!second;
  compare.hidden=passing;
  compare.textContent=second?'Сравнить ещё раз':'Сравнить вдвоём';
  clear.textContent=passing?'Отмена':second?'К моей оценке':'Сбросить';
  if(second){
   const same=first===second;
   status.textContent=same ? `Совпали! Оба выбрали «${ratings[first]}».` :
    `Мнения разошлись. Первый ответ — «${ratings[first]}», второй — «${ratings[second]}».`;
  }else if(passing){
   status.textContent='Выберите ответ, чтобы сравнить оценки.';
  }else{
   status.textContent=first?(saved?'Ваша оценка сохранена в этом браузере.':'Ваша оценка действует до перезагрузки.'):'';
  }
 }
 function select(value){
  first=value;
  try {
   if(value)localStorage.setItem(key,value);
   else localStorage.removeItem(key);
   saved=!!value;
  }catch{saved=false;}
  draw();
  if(value)root.scrollIntoView({block:'nearest'});
 }
 for(const button of choices)button.onclick=()=>{
  if(second)return;
  if(passing){
   second=button.dataset.rating;
   passing=false;
   draw();
   clear.focus({preventScroll:true});
  }else select(button.dataset.rating);
 };
 compare.onclick=()=>{
  second=null;
  passing=true;
  draw();
  choices[0].focus({preventScroll:true});
 };
 clear.onclick=()=>{
  if(passing || second){
   passing=false;
   second=null;
   draw();
   compare.focus({preventScroll:true});
  }else{
   select(null);
   choices[0].focus({preventScroll:true});
  }
 };
 draw();
 root.hidden=false;
}
