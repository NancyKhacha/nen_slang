import {robotsAllows} from '../../../src/importer.mjs';
import {normalize} from '../../../src/search.mjs';

export const domains=['n-e-n.ru','t-j.ru','mel.fm','gramota.ru','mlg.ru','sbersova.ru'];
export const publisher=url=>new URL(url).hostname.replace(/^www\./,'');
export function approved(link) {
 try {
  const u=new URL(link);
  if(u.protocol!=='https:' || !domains.includes(publisher(link)) || u.port ||
     u.username || u.password || u.pathname==='/' || /[\\\s]/.test(link))return;
  u.hash='';
  for(const key of [...u.searchParams.keys()])if(/^utm_|^gclid$/i.test(key))u.searchParams.delete(key);
  return u.href;
 }catch{return;}
}
const plain=raw=>raw.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|thinsp|ensp|emsp);/gi,' ')
 .replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&laquo;/g,'«').replace(/&raquo;/g,'»')
 .replace(/\s+/g,' ').trim();
export function parse(url,html,today) {
 const clean=html.replace(/<(script|style|noscript|nav|footer|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ');
 const title=plain(clean.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ||
                   clean.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
 const ru=plain(clean).match(/Опубликовано\s*:?\s*(\d\d)\.(\d\d)\.(\d{4})/i);
 const date=clean.match(/<meta[^>]*article:published_time[^>]*content=["'](\d{4}-\d\d-\d\d)/i)?.[1] ||
   clean.match(/<time(?=[^>]*datePublished)[^>]*datetime=["'](\d{4}-\d\d-\d\d)/i)?.[1] ||
   (ru && ru[3]+'-'+ru[2]+'-'+ru[1]);
 const text=plain(clean.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || clean);
 if(!title || !date || date>today || !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0,10)!==date || text.length<120)return;
 return {url,title:title.slice(0,200),date,text:text.slice(0,35000)};
}

async function body(url,robots=false) {
 const r=await fetch(url,{headers:{'user-agent':'NEN-Encyclopedia/1.0'},redirect:'error',signal:AbortSignal.timeout(12000)});
 if(robots && r.status===404)return '';
 if(!r.ok || (!robots && !r.headers.get('content-type')?.includes('text/html')))throw Error('HTTP '+r.status);
 let total=0;const chunks=[];
 for await(const chunk of r.body){
  total+=chunk.length;
  if(total>4_000_000)throw Error('Too large');
  chunks.push(chunk);
 }
 return Buffer.concat(chunks).toString('utf8');
}
export async function originals(links,today,read=body) {
 const docs=[],rules=new Map(),errors=[];
 for(const url of [...new Set(links.map(approved).filter(Boolean))].slice(0,10)){
  const u=new URL(url);
  if(docs.filter(d=>publisher(d.url)===publisher(url)).length>=2)continue;
  try {
   if(!rules.has(u.origin))rules.set(u.origin,await read(u.origin+'/robots.txt',true));
   if(!robotsAllows(rules.get(u.origin),u.pathname+u.search))throw Error('robots.txt');
   const doc=parse(url,await read(url),today);
   if(!doc)throw Error('Missing publication date or text');
   docs.push(doc);
   if(docs.length>=5)break;
  }catch(e){errors.push({url,reason:e.message});}
 }
 return {docs,errors};
}
export function checkReferences(refs,docs,term,today){
 if(!Array.isArray(refs)||refs.length!==2)throw Error('Need two references');
 const confirmed=refs.map(ref=>{
  const doc=docs[ref.index];
  const quote=normalize(ref.fragment);
  if(!Number.isInteger(ref.index)||!doc||!quote||quote.length<16||quote.length>250||
     !normalize(doc.text).includes(quote)||!(' '+quote+' ').includes(' '+normalize(term)+' '))
   throw Error('Unconfirmed passage');
  return {...ref,url:doc.url,date:doc.date,title:doc.title};
 });
 if(new Set(confirmed.map(r=>publisher(r.url))).size<2 ||
    normalize(refs[0].fragment)===normalize(refs[1].fragment))throw Error('Repeated source');
 if(!confirmed.some(r=>r.usage===true && Date.parse(today)-Date.parse(r.date)<=180*86400000))
  throw Error('No recent usage');
 return confirmed;
}
