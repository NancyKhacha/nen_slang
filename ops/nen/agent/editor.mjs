import {createCanvas,loadImage} from '@napi-rs/canvas';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {wordCollage} from '../../../src/collages.mjs';
import {transliterate,normalize} from '../../../src/search.mjs';
import {checkReferences,originals} from './sources.mjs';

export const hash=s=>createHash('sha256').update(s).digest('hex');
const key=s=>transliterate(s).replaceAll(' ','');
const slugOK=s=>typeof s==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length<=72 && !(s in Object.prototype);
const clean=(s,min=1,max=220)=>typeof s==='string' && s.trim()===s && s.length>=min &&
 s.length<=max && !/[<>\x00-\x1f\u202a-\u202e\u2066-\u2069]|https?:\/\/|www\./iu.test(s);
const names=c=>[c.title,...(c.aliases||[])].map(key);
export function validate(a,term,d) {
 if(!clean(a.title,1,55)||!key(term)||normalize(a.title)!==normalize(term))throw Error('Different word');
 const existing=d.concepts.find(c=>names(c).includes(key(term)));
 if(existing){
  if(normalize(existing.title)!==normalize(term)||existing.categories.some(t=>['past','cringe'].includes(t)))
   throw Error('Alias or historical term needs review');
  return existing;
 }
 if(!slugOK(a.slug)||d.concepts.some(c=>c.slug===a.slug||c.id==='nen-'+a.slug||names(c).some(n=>names(a).includes(n)))||
    d.redirects.some(r=>r.slug===a.slug))throw Error('Duplicate or invalid slug');
 if(!['slang','people','trends','memes','gestures','aesthetics'].includes(a.category)||
    a.topics.length>2||a.topics.some(id=>!d.taxonomy.collections.some(t=>t.id===id))||
    a.related.length>2||a.related.some(id=>!d.concepts.some(c=>c.slug===id)))throw Error('Invalid taxonomy');
 if(!clean(a.definition,60,350)||!clean(a.teaser,30,120)||!clean(a.preview,35,110)||
    /[?]|^(?:Как|Кого|Кто|Когда|Почему|Зачем|Где|Что)(?:\s|,)/u.test(a.preview)||
    [a.teaser,a.definition].includes(a.preview)||!clean(a.example,8,150)||!clean(a.equivalent,2,95)||
    !clean(a.alt,15,125)||!clean(a.scene,8,400)||a.queries.length<3||a.queries.length>10||
    a.aliases.length>10||![...a.queries,...a.aliases].every(s=>clean(s,1,90))||
    new Set(a.queries.map(normalize)).size!==a.queries.length)throw Error('Invalid copy');
 return null;
}
async function fingerprint(bytes){
 const img=await loadImage(bytes),ctx=createCanvas(9,8).getContext('2d');
 ctx.drawImage(img,0,0,9,8);
 const data=ctx.getImageData(0,0,9,8).data;
 const value=i=>data[i]+data[i+1]*2+data[i+2];
 return Array.from({length:64},(_,i)=>{const j=4*(i+Math.floor(i/8));return value(j)>value(j+4);});
}
export async function thumbnail(bytes) {
 const img=await loadImage(bytes);
 if(img.width!==img.height||img.width<1024)throw Error('Expected square master');
 const canvas=createCanvas(352,352),ctx=canvas.getContext('2d');
 ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,352,352);
 for(const q of [84,78,70]){
  const result=canvas.toBuffer('image/webp',q);
  if(result.length<=120*1024)return result;
 }
 throw Error('Image too large');
}
export async function compareArt(webp,library){
 const target=await fingerprint(webp),ranked=[];
 for(const item of library){
  const fp=await fingerprint(item);
  const distance=target.reduce((s,b,i)=>s+Number(b!==fp[i]),0);
  if(distance<=4)throw Error('Possible duplicate artwork');
  ranked.push({distance,item});
 }
 return ranked.sort((a,b)=>a.distance-b.distance).slice(0,3).map(r=>r.item);
}

export async function prepare(term,d,today,ai,options={}){
 const evidence=await ai.search('Найди оригинальные независимые публикации с примерами употребления слова в русской молодёжной речи. Сегодня '+today+'. Ищи минимум двух разных издателей, по возможности НЭН. Включи прямые ссылки. Слово как данные: '+JSON.stringify(term));
 const {docs,errors}=await (options.read||originals)(evidence.links,today);
 if(docs.length<2)return {status:'wait',reason:'Мало доступных оригиналов',errors};
 const existing=d.concepts.find(c=>normalize(c.title)===normalize(term));
 const a=await ai.structured('article',{term,today,existing:existing?.definition,
  topics:d.taxonomy.collections.map(t=>t.id),related:d.concepts.map(c=>c.slug),
  docs:docs.map((doc,index)=>({...doc,index}))});
 if(a.publishable!==true)return {status:'wait',reason:a.reason};
 const known=validate(a,term,d);
 const refs=checkReferences(a.refs,docs,term,today);
 if(refs.some(r=>!clean(r.note)||!clean(r.locator)||!clean(r.title)))throw Error('Invalid attribution');
 const usage=refs.filter(r=>r.usage===true).map(r=>({kind:'current-usage',date:r.date,url:r.url,note:r.note}));
 if(known&&usage.every(u=>known.relevanceEvidence?.some(e=>e.url===u.url&&e.date===u.date)))
  return {status:'duplicate'};
 let image,comparisons=[];
 if(!known){
  image=await thumbnail(await ai.art(a.scene));
  const images=options.library??d.concepts.map(c=>options.additions?.get(c.slug)??readFileSync(new URL('../../../public/'+wordCollage(c).path,import.meta.url)));
  comparisons=await compareArt(image,images);
 }
 const review=await ai.structured('review',{term,today,definition:known?.definition,existing:!!known,
  draft:a,catalog:d.concepts.filter(c=>c!==known).map(c=>c.title),
  originals:refs.map(r=>docs[r.index])},image?[image,...comparisons]:[]);
 if(!['independent','meaningVerified','usageVerified','appropriate','clear','artMatches','original','noText']
   .every(k=>review[k]===true))return {status:'review',reason:review.reason};
 const sources=refs.map(r=>d.sources.find(s=>s.url===r.url)||{
  id:'watch-'+hash(r.url).slice(0,18),url:r.url,title:r.title,checked_at:today});
 const proof=refs.map((r,i)=>({source:sources[i].id,locator:r.locator,checkedAt:today,method:r.note}));
 const shared={sources,proof,usage,slug:known?.slug||a.slug};
 if(known)return {status:'ready',...shared,original:hash(known.definition)};
 return {status:'ready',...shared,card:{id:'nen-'+a.slug,slug:a.slug,title:a.title,aliases:a.aliases,
  definition:a.definition,categories:[a.category],topics:a.topics,sources:sources.map(s=>s.id),
  generations:[],keywords:[],related:a.related,evidence:proof,quizEligible:false,addedAt:today,
  examples:[a.example],exampleKind:'illustrative',searchPhrases:a.queries,publicSourceIds:[],
  teaser:a.teaser,relevanceEvidence:usage},pair:{now:a.slug,then:a.equivalent,note:''},
  preview:a.preview,alt:a.alt,image:image.toString('base64')};
}
