import {normalize,lookupQuery,nameScore,hintScore,tokens} from './search.mjs';
import {isHistorical} from './relevance.mjs';
const noMatch='Не нашли точного выражения. Попробуйте сказать короче или загляните сюда.';
const situations = {
 crush: ['ты мне понравился','ты мне понравилась','влюбилась в него','влюбился в нее','ты мне нравишься','ты мне нравишся','мне нравишься ты','я в тебя влюбилась','я в тебя влюбился','я в тебя влюблен','я в тебя влюблена','я запала на тебя','мне симпатичен парень','ты мне симпатична','ты мне симпатичен'],
 cringe: ['я сгораю от стыда','мне неловко за него','мне за тебя стыдно','стыдно за него','испанский стыд'],
 'minus-vibe': ['испортил настроение','испортила настроение','ты все испортил','обломал кайф'],
 chill: ['давай отдохнем','давай расслабимся','хочу просто отдохнуть','ничего не делать','давай поваляемся'],
 gosting: ['исчез и не отвечает','пропал и не отвечает','перестал писать','вдруг замолчал','пропала и не пишет','пропал из переписки'],
 orbiting: ['молчит и смотрит истории','продолжает смотреть сторис','не общаемся но лайкает фото'],
 vozdukhan: ['обещает горы','только обещает','ничего не делает только обещает'],
 tilt: ['после поражения психую','играю хуже из за нервов','проиграл и психую','после проигрыша играю хуже','злюсь после проигрыша'],
 'roman-empire': ['прокручиваю в голове','снова думаю об этой истории','все время думаю об этом','не выходит из головы'],
 'glow-up': ['стал красивее','стала красивее','похорошела за лето','сильно изменилась внешне'],
 ragebait: ['ролик специально бесит','злит зрителей нарочно','специально бесит людей','видео для провокации','специально вызывает злость'],
 backburner: ['держит как запасной вариант','держит меня про запас','я запасной вариант'],
 pickme: ['притворяется ради внимания парней','добивается внимания парней унижая других девушек'],
 'digital-detox': ['отказаться от соцсетей','хочу отдохнуть от социальных сетей','отдохнуть от интернета','перерыв от телефона','неделя без соцсетей'],
 imba: ['это так круто','просто супер','очень круто','как же это круто','ты лучший','это восхитительно'],
 go: ['давай пойдем','пошли гулять','давай гулять','пойдем гулять','пошли играть'],
 besti: ['лучшая подруга','мой лучший друг','мы лучшие друзья'],
 oru: ['мне смешно','очень смешно','не могу перестать смеяться','смеюсь до слез'],
 vibe: ['какая атмосфера','атмосфера в компании','приятная атмосфера'],
 proof: ['докажи','есть доказательства','покажи доказательства'],
 baza: ['я с тобой согласен','я с тобой согласна','все верно','полностью поддерживаю'],
 check: ['посмотри','проверь сообщения','взгляни на это'],
 slay: ['ты молодец','отлично выглядишь','классно выглядишь','ты великолепна','ты отлично справилась','ты отлично справился'],
 ohaeshechki: ['привет','привет всем','доброе утро','всем привет','как поздороваться'],
 redflag: ['тревожный сигнал','это меня настораживает'],
 'dropnut-lor': ['расскажи о себе','поделись историей','расскажи предысторию']
};

function cleanQuery(query) {
 return lookupQuery(normalize(String(query).slice(0,160)))
  .replace(/^как (?:это )?(?:сказать|будет|назвать|говорят|написать|спросить)(?: подростку| на (?:подростковом|молодежном)(?: сленге)?| на сленге| по молодежному| по подростковому)? /,'')
  .replace(/ (?:на (?:подростковом|молодежном) сленге|по подростковому|по молодежному)$/,'')
  .replace(/(^| )сторис(?= |$)/g,'$1истории').trim();
}

// Ready-to-use replies can stand on their own without a dictionary entry.
function conversationalReply(q) {
 const phrase=q.replace(/^(?:я )?(?:вообще |совсем |просто |что то )?/,'');
 if (/^(?:тебя |вас |это |ничего |нифига |так и )?не (?:понимаю|понимаем|понял[аи]?|понятно|выкупаю|выкупил[аи]?|врубаюсь)(?: тебя| вас| это| прикола| прикол| шутки| шутку| о чем ты| что ты имеешь в виду| что ты сказал[а]?| что происходит)?$/.test(phrase)
     || /^(?:мне )?непонятно(?: о чем ты| что ты имеешь в виду)?$/.test(phrase)) {
  const joke=/(?:прикол|шутк)/.test(phrase);
  const title=joke?'Не выкупаю прикола':'Не выкупаю';
  return {title,art:'slang',lead:'«Не выкупаю» говорят, когда не понимают смысл шутки или слов собеседника.',
   variants:[[joke?'Я не выкупаю прикола.':'Я тебя не выкупаю.', 'Прямо'],
    ['Не выкупаю. Объяснишь?', 'Попросить пояснить'],
    [joke?'А в чём прикол?':'Я что-то не врубаюсь. Ты о чём?', 'В разговоре с друзьями']]};
 }
}

export function topicLinks(data,query){
 const q=tokens(query);
 return data.taxonomy.collections.map(t=>({t,score:Math.max(hintScore(t.searchPhrases||[],query),...(t.searchPhrases||[]).map(p=>{const words=tokens(p);return words.some(w=>q.some(x=>x===w||(x.length>=4&&w.length>=4&&(x.includes(w)||w.includes(x)))))?30:0;}))})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,2).map(({t})=>({title:t.title,url:'/collections/'+t.id}));
}
// Index complete phrases rather than stems, so changing a pronoun or negation
// cannot silently switch the direction or sentiment of a personal message.
const indexes=new WeakMap();
function dialogueFor(data,q){
 if(!data.dialogues)return;
 if(!indexes.has(data)){
  const index=new Map();
  for(const entry of data.dialogues){
   for(const phrase of entry.queries)index.set(cleanQuery(phrase),entry);
  }
  indexes.set(data,index);
 }
 const index=indexes.get(data);
 const plain=q.replace(/^(?:мам[а]?|пап[а]?|слушай|ребят|ну) /,'')
  .replace(/ (?:пожалуйста|пж|плиз|мама?|папа?)$/,'');
 return index.get(q) || index.get(plain) || index.get(plain.split(' ')
  .filter(word=>!['очень','так','сильно','прям'].includes(word)).join(' '));
}

export function phraseMatches(data,query){
 const q=cleanQuery(query);if(!q)return {items:[],links:[],message:'Введите слово или короткую фразу.'};
 const reply=dialogueFor(data,q) || conversationalReply(q);
 if(reply)return {reply,items:[],links:[]};
 const fallback=()=>{const links=topicLinks(data,q);return {items:[],message:noMatch,links:links.length?links:[{title:'Поиск по энциклопедии',url:'/catalog'}]};};
 if((data.phraseNoMatch||[]).some(h=>h.queries.some(p=>normalize(p)===q)))return fallback();
 // The stemmer conflates «прости» with «просто» and «что делаешь» with «делает вид, что…».
 if (/^(?:прости(?:те)?(?: меня)?|(?:а )?что (?:ты |вы )?делае(?:шь|те)(?: сейчас)?)$/.test(q))return fallback();
 if (/(?:^| )не (?:очень |так уж |сильно )?(?:нрав|понрав|влюб|люблю|симпатич|запал)/.test(q))return fallback();
 const candidates=new Map();
 const cards=new Map(data.concepts.map(c=>[c.slug,c]));
 const put=(card,score,note='',kind='close')=>{if(!card||card.hidden||isHistorical(card))return;const old=candidates.get(card.slug);if(!old||score>old.score)candidates.set(card.slug,{card,score,note,kind});};
 // Keep editorial equivalents intact, including "весь кайф обломал".
 for(const pair of data.curatedGenerationPairs||[]){
  if(pair.then.split(';').some(value=>normalize(value)===q))put(cards.get(pair.now),155,pair.note,'direct');
 }
 for(const [slug,phrases] of Object.entries(situations)){
  const score=hintScore(phrases,q);
  if(score)put(cards.get(slug),score===140?180:score+10,'',score>=130?'direct':'close');
 }
 // Union first: a hint may reference a card with no textual overlap in its definition.
 for(const c of data.concepts){const n=nameScore(c,q);if(n>=150)put(c,n>=190?n:110,'',n>=190?'direct':'close');
 const s=hintScore(c.searchPhrases||[],q);
 if(c.categories.includes('gestures')&&s===140)put(c,165,'','direct');
 if(s&&!c.categories.includes('gestures'))put(c,Math.min(s,95),'Близкий вариант: проверьте, подходит ли описанная ситуация.');}
 for(const h of data.phraseHints||[]){const s=hintScore(h.queries,q);if(!s)continue;for(const slug of h.slugs){const c=cards.get(slug);
 // Literal emoji names are useful in search, but not a translation of a situation.
 if(c?.categories.includes('gestures')&&/^(тающее лицо|увядшая роза|красный флаг|щенячьи глаза)$/.test(q))continue;
 put(c,s===140?175:s,h.note||(s<130?'Близкий вариант: значение зависит от ситуации.':''),s>=130?'direct':'close');}}
 const items=[...candidates.values()].sort((a,b)=>b.score-a.score||a.card.title.localeCompare(b.card.title,'ru')).slice(0,6);
 // Don't add speculative associations when we have an exact editorial match.
 const best=items.filter(item=>items[0].kind==='direct' && items[0].score>=155
  ? item.score>=155 && item.kind==='direct'
  : item.kind==='direct'||items[0].kind!=='direct').slice(0,3);
 return items.length?{items:best,links:[],message:'Выражения для этой ситуации'}:fallback();
}
