// Replay one real editorial package in an isolated directory. No API or site writes.
import {mkdtempSync,readFileSync,writeFileSync,existsSync,rmSync,cpSync,readlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {build,read,root} from './release.mjs';
import {wordArt} from '../../../src/word-collages.mjs';
import {wordPreviewExplanations} from '../../../src/word-previews.mjs';

const tmp=mkdtempSync(join(tmpdir(),'nen-replay-')),fixture=join(tmp,'source');
try{
 for(const entry of ['data','public','src'])cpSync(join(root,entry),join(fixture,entry),{recursive:true});
 for(const entry of ['docs','test','scripts','ops','package.json','package-lock.json','NEN_catalog_editorial_v12.json','NEN_CODEX_PACKAGE_v5'])
  cpSync(join(root,entry),join(fixture,entry),{recursive:true});
 const file=join(fixture,'data/catalog.json'),d=read(file);
 const card=d.concepts.find(c=>c.slug==='gaz');
 const imagePath=join(fixture,'public/images/collages/words/gaz.webp');
 const pkg={status:'ready',card,slug:card.slug,alt:wordArt.gaz,preview:wordPreviewExplanations.gaz,
  image:readFileSync(imagePath).toString('base64'),pair:d.generationPairs.find(p=>p.now===card.slug),
  sources:d.sources.filter(s=>card.sources.includes(s.id))};
 d.concepts=d.concepts.filter(c=>c!==card);
 d.generationPairs=d.generationPairs.filter(p=>p!==pkg.pair);
 writeFileSync(file,JSON.stringify(d,null,2)+'\n');
 rmSync(imagePath);
 for(const name of ['word-collages','word-previews']){
  const path=join(fixture,'src',name+'.mjs');
  writeFileSync(path,readFileSync(path,'utf8').replace(/^ +'?gaz'?: .*\n/m,''));
 }
 const target=join(tmp,'published');
 const version=build(tmp,[pkg],{NEN_RELEASE_DIR:target,PUBLIC_ORIGIN:'https://test.example.org',BASE_PATH:'/slang'},true,fixture);
 assert.equal(readlinkSync(join(target,'current')),version);
 assert.ok(existsSync(join(target,'current/term/gaz/index.html')));
 assert.ok(readFileSync(join(tmp,'release.patch'),'utf8').includes('GIT binary patch'));
 assert.equal(read(file).concepts.some(c=>c.slug==='gaz'),false);
 console.log('Offline replay OK: Газ restored, binary patch and atomic release verified');
}finally{rmSync(tmp,{recursive:true,force:true});}
