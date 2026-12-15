import {cpSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hash} from './editor.mjs';

export const root=fileURLToPath(new URL('../../../',import.meta.url));
export const read=file=>JSON.parse(readFileSync(file,'utf8'));
export function save(file,obj){
 writeFileSync(file+'.tmp',JSON.stringify(obj,null,2)+'\n',{mode:0o600});
 renameSync(file+'.tmp',file);
}
export function merge(d,p){
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)||p.status!=='ready')throw Error('Invalid package');
 const card=d.concepts.find(c=>c.slug===p.slug);
 if(p.card && card){
  if(card.id===p.card.id && JSON.stringify(card)===JSON.stringify(p.card))return false;
  throw Error('Editorial conflict '+p.slug);
 }
 if(!p.card && (!card || hash(card.definition)!==p.original))throw Error('Definition changed '+p.slug);
 for(const source of p.sources){
  const found=d.sources.find(s=>s.id===source.id||s.url===source.url);
  if(!found)d.sources.push(source);
  else if(found.id!==source.id||found.url!==source.url)throw Error('Source conflict');
 }
 if(p.card){
  if(p.slug!==p.card.slug||p.pair.now!==p.slug||d.redirects.some(r=>r.slug===p.slug))throw Error('Invalid slug');
  d.concepts.push(p.card);
  d.generationPairs.push(p.pair);
  return true;
 }
 for(const e of p.proof){
  if(!card.sources.includes(e.source))card.sources.push(e.source);
  if(!(card.evidence??=[]).some(x=>x.source===e.source))card.evidence.push(e);
 }
 for(const u of p.usage)if(!(card.relevanceEvidence??=[]).some(x=>x.date===u.date&&x.url===u.url))
  card.relevanceEvidence.push(u);
 return false;
}
export function stage(dir,packages){
 const d=read(join(dir,'data/catalog.json'));
 const insert=(file,marker,slug,value)=>{
  const path=join(dir,'src',file),source=readFileSync(path,'utf8');
  if(!source.includes(marker))throw Error('Missing dictionary '+file);
  writeFileSync(path,source.replace(marker,()=>marker+'\n '+JSON.stringify(slug)+': '+JSON.stringify(value)+','));
 };
 for(const p of packages){
  if(!merge(d,p))continue;
  const path=join(dir,'public/images/collages/words',p.slug+'.webp');
  writeFileSync(path,Buffer.from(p.image,'base64'),{flag:'wx'});
  insert('word-collages.mjs','export const wordArt = {',p.slug,p.alt);
  insert('word-previews.mjs','export const wordPreviewExplanations = {',p.slug,p.preview);
 }
 writeFileSync(join(dir,'data/catalog.json'),JSON.stringify(d,null,2)+'\n');
}
export function build(state,packages,env,live=false,source=root){
 const origin=env.PUBLIC_ORIGIN,base=env.BASE_PATH;
 if(!origin||base===undefined)throw Error('Set PUBLIC_ORIGIN and BASE_PATH');
 const scratch=mkdtempSync(join(state,'build-'));
 const run=(cmd,args,opts={})=>execFileSync(cmd,args,{cwd:scratch,env:{
  PATH:process.env.PATH,HOME:scratch,PUBLIC_ORIGIN:origin,BASE_PATH:base,
  INDEXING_ENABLED:live?(env.INDEXING_ENABLED||'false'):'false',GIT_CONFIG_NOSYSTEM:'1'
 },timeout:600000,stdio:'inherit',...opts});
 try{
  for(const entry of ['data','public','src','docs','test','scripts','ops','package.json','package-lock.json','NEN_catalog_editorial_v12.json','NEN_CODEX_PACKAGE_v5'])
   cpSync(join(source,entry),join(scratch,entry),{recursive:true});
  symlinkSync(join(root,'node_modules'),join(scratch,'node_modules'),'dir');
  const files=['data/catalog.json','src/word-collages.mjs','src/word-previews.mjs','public/images/collages/words'];
  run('git',['init','-q']);
  run('git',['add','--',...files]);
  stage(scratch,packages);
  run('git',['add','-N','--',...files]);
  const patch=run('git',['diff','--binary','--',...files],{stdio:'pipe',maxBuffer:64*1024*1024});
  run('npm',['run','release:nen']);
  for(const p of packages){
   const html=readFileSync(join(scratch,'dist/term',p.slug,'index.html'),'utf8');
   if(!html.includes('property="og:image" content="'+origin+base+'/assets/og/'+p.slug+'.png?v='))
    throw Error('Broken preview '+p.slug);
  }
  writeFileSync(join(state,'release.patch.tmp'),patch);
  renameSync(join(state,'release.patch.tmp'),join(state,'release.patch'));
  if(!live){
   rmSync(join(state,'preview'),{recursive:true,force:true});
   renameSync(join(scratch,'dist'),join(state,'preview'));
   return;
  }
  if(!env.NEN_RELEASE_DIR||!env.NEN_RELEASE_DIR.startsWith('/')||resolve(env.NEN_RELEASE_DIR)==='/')
   throw Error('Set NEN_RELEASE_DIR to a dedicated absolute path');
  const target=resolve(env.NEN_RELEASE_DIR);
  const version='release-'+Date.now();
  mkdirSync(target,{recursive:true});
  cpSync(join(scratch,'dist'),join(target,version),{recursive:true,errorOnExist:true,force:false});
  const link=join(target,'.next-'+process.pid);
  symlinkSync(version,link,'dir');
  renameSync(link,join(target,'current'));
  return version;
 }finally{rmSync(scratch,{recursive:true,force:true});}
}
