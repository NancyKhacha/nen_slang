export const isHistorical=c=>c.categories.includes('past');
export const isCurrent=c=>!isHistorical(c)&&!c.categories.includes('cringe');
export function relevanceDate(c,now=new Date()){
 if(!isCurrent(c))return 0;
 if(c.currentUsageDates)return Math.max(0,...c.currentUsageDates.map(Date.parse).filter(t=>Number.isFinite(t)&&t<=+now));
 return Math.max(0,...(c.relevanceEvidence||[]).filter(e=>e.kind==='current-usage'&&e.url&&e.date).map(e=>Date.parse(e.date)).filter(t=>Number.isFinite(t)&&t<=+now));
}
export function freshConcepts(cards,now=new Date()){
 return cards.filter(c=>relevanceDate(c,now)>=+now-548*86400000).sort((a,b)=>relevanceDate(b,now)-relevanceDate(a,now)||a.title.localeCompare(b.title,'ru'));
}
export function currentPool(cards,now=new Date()){
 const fresh=freshConcepts(cards,now);return fresh.length?fresh:cards.filter(isCurrent);
}
export function sortCatalog(cards,sort='current',now=new Date()){
 return [...cards].sort((a,b)=>sort==='alphabet'?a.title.localeCompare(b.title,'ru'):sort==='added'?(b.addedAt||'').localeCompare(a.addedAt||'')||a.title.localeCompare(b.title,'ru'):relevanceDate(b,now)-relevanceDate(a,now)||Number(a.categories.includes('gestures'))-Number(b.categories.includes('gestures'))||a.title.localeCompare(b.title,'ru'));
}
export function publicSource(s){try{const u=new URL(s?.url);return u.protocol==='https:'&&['n-e-n.ru','www.n-e-n.ru'].includes(u.hostname)&&!u.username&&!u.password&&!u.port;}catch{return false;}}

// Editorial evidence and readers’ reactions answer different questions.
// A missing or stale reference is not evidence that a word has faded.
export function usageSignal(card, now=new Date()){
 if(isHistorical(card))return {level:1,label:'Из прошлого',note:'Выражение из словаря прошлых поколений. Его могут использовать и сегодня.'};
 if(card.categories.includes('cringe'))return {level:2,label:'Встречается реже',note:'В общем сленге встречается реже, но может оставаться привычным в отдельных сообществах.'};
 const date=relevanceDate(card,now);
 const expires=date+180*86400000;
 if(!date || +now>expires)return null;
 const month=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',timeZone:'UTC'}).format(date).replace(/\s*г\.$/,'');
 return {level:3,expires,label:'В ходу',note:'Последний источник с примерами употребления — '+month+'. В разных компаниях так могут говорить чаще или реже.'};
}
