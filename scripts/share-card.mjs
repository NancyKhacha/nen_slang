import {resolve} from 'node:path';
import {createCanvas, GlobalFonts, loadImage} from '@napi-rs/canvas';
import {projectCollage, wordCollage} from '../src/collages.mjs';
import {encyclopedia, project, typeset} from '../src/editorial.mjs';

const palette = {ink:'#2a2141', paper:'#f9f7f1', purple:'#8052cd', lavender:'#cdb7eb', soft:'#423c50'};
const display = '"Share Fira Latin", "Share Fira Cyrillic", sans-serif';
const body = '"Share Onest Latin", "Share Onest Cyrillic", sans-serif';
const font = (ctx, size, isBody = false) => { ctx.font = `${isBody ? 400 : 700} ${size}px ${isBody ? body : display}`; };

function wrapText(ctx, text, maxWidth) {
 if (!text) return [];
 const lines = [];
 let line = '';
 for (const word of typeset(text).split(/[ \t]+/)) {
  const next = line ? `${line} ${word}` : word;
  if (line && ctx.measureText(next).width > maxWidth) {
   lines.push(line);
   line = word;
  } else {
   line = next;
  }
 }
 return [...lines, line];
}

function drawWord(ctx, word, width) {
 // The picture represents the glyph. The caption carries the written name of the emoji.
 const label = word.title.replace(/^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\ufe0e\ufe0f\u200d]\s*)+/u, '') || word.title;
 const lead = (word.teaser || '').trim();
 font(ctx, 25, true);
 const notes = lead === word.definition.trim() ? [] : wrapText(ctx, lead, width - 32);
 let size = 96;
 let lines;
 for (; size > 36; size -= 4) {
  font(ctx, size);
  lines = wrapText(ctx, label, width);
  if (lines.length <= 2 && lines.every(line => ctx.measureText(line).width <= width)) break;
 }
 font(ctx, size);
 lines = wrapText(ctx, label, width);
 ctx.textBaseline = 'middle';
 ctx.fillStyle = palette.ink;
 const step = size * 1.05;
 const noteHeight = notes.length ? 18 + notes.length * 33 : 0;
 const top = 338 - (lines.length * step + noteHeight) / 2;
 lines.forEach((line, i) => ctx.fillText(line, 64, top + (i + .5) * step, width));
 font(ctx, 25, true);
 ctx.fillStyle = palette.soft;
 notes.forEach((line, i) => ctx.fillText(line, 64, top + lines.length * step + 18 + (i + .5) * 33, width - 32));
}

function paper(ctx, points) {
 ctx.beginPath();
 ctx.moveTo(...points[0]);
 for (const point of points.slice(1)) ctx.lineTo(...point);
 ctx.closePath();
}

function drawCollage(ctx, picture, {x, y, w, h}) {
 const left = -w / 2, right = w / 2, top = -h / 2, bottom = h / 2;
 ctx.save();
 ctx.translate(x + 5, y + 8);
 ctx.rotate(.075);
 paper(ctx, [[left-5,top],[0,top-6],[right+8,top],[right+4,0],[right+2,bottom],[0,bottom+9],[left-7,bottom],[left-2,0]]);
 ctx.fillStyle = palette.lavender;
 ctx.fill();
 ctx.restore();

 ctx.save();
 ctx.translate(x, y);
 ctx.rotate(-.048);
 paper(ctx, [[left,top+5],[-w*.33,top],[0,top+4],[w*.32,top],[right,top+3],[right-3,-h*.23],[right,0],[right-4,bottom-5],[w*.31,bottom],[-w*.13,bottom-4],[left+4,bottom],[left+2,0]]);
 ctx.clip();
 const ratio = Math.max(w / picture.width, h / picture.height);
 const imgW = picture.width * ratio, imgH = picture.height * ratio;
 ctx.drawImage(picture, -imgW / 2, -imgH / 2, imgW, imgH);
 ctx.restore();
}

function drawCredit(ctx, text, x, y, maxWidth) {
 if (!text) return;
 ctx.textBaseline = 'alphabetic';
 ctx.fillStyle = palette.soft;
 font(ctx, 12, true);
 wrapText(ctx, text, maxWidth).forEach((line,i) => ctx.fillText(line, x, y + 15 * i, maxWidth));
}

function newCard(width, height) {
 const canvas = createCanvas(width, height);
 const ctx = canvas.getContext('2d');
 ctx.fillStyle = palette.paper;
 ctx.fillRect(0, 0, width, height);
 return {canvas, ctx};
}

export function shareCardRenderer(publicDir) {
 for (const [file, alias] of [
  ['fira-sans-700-latin.woff2','Share Fira Latin'], ['fira-sans-700-cyrillic.woff2','Share Fira Cyrillic'],
  ['onest-latin.woff2','Share Onest Latin'], ['onest-cyrillic.woff2','Share Onest Cyrillic'],
 ]) {
  const path = resolve(publicDir, 'fonts', file);
  if (!GlobalFonts.registerFromPath(path, alias)) throw new Error(`Could not load sharing font ${path}`);
 }
 const assets = new Map();
 function asset(path) {
  if (!assets.has(path)) {
   const loaded = loadImage(resolve(publicDir, path)).then(image => {
    if (!image.width || !image.height) throw new Error(`Empty sharing artwork: ${path}`);
    return image;
   });
   assets.set(path, loaded);
  }
  return assets.get(path);
 }
 return {
  async word(word, taxonomy) {
   const category = taxonomy.categories.find(c => c.id === word.categories[0]);
   const art = wordCollage(word);
   const [logo, divider, image] = await Promise.all([asset('logo.svg'), asset('dividers/divider.svg'), art && asset(art.path)]);
   const {canvas, ctx} = newCard(1200, 630);
   if (art) {
    drawCollage(ctx, image, {x:917, y:306, w:Math.min(479, 404 * art.width / art.height), h:404});
    drawCredit(ctx, art.credit, 692, 557, 457);
   }
   ctx.drawImage(logo, 64, 51, 108, 108 * logo.height / logo.width);
   font(ctx, 22);
   ctx.fillStyle = palette.purple;
   ctx.fillText((category?.title || encyclopedia).toLocaleUpperCase('ru'), 64, 186, 600);
   drawWord(ctx, word, art ? 600 : 1050);
   const ruleWidth = art ? 561 : divider.width;
   ctx.drawImage(divider, divider.width - ruleWidth, 0, ruleWidth, divider.height, 64, 500, ruleWidth, divider.height);
   font(ctx, 30);
   ctx.fillStyle = palette.ink;
   ctx.fillText(project, 64, 549);
   return canvas.encode('png');
  },
  async project(vertical = false) {
   const [logo, image] = await Promise.all([asset('logo.svg'), asset(projectCollage.path)]);
   const {canvas, ctx} = newCard(vertical ? 600 : 1200, vertical ? 900 : 630);
   if (vertical) {
    drawCollage(ctx, image, {x:300, y:601, w:500, h:394});
    drawCredit(ctx, projectCollage.credit, 56, 838, 500);
   } else {
    drawCollage(ctx, image, {x:913, y:303, w:477, h:400});
    drawCredit(ctx, projectCollage.credit, 683, 557, 465);
   }
   ctx.drawImage(logo, 57, 48, 108, 108 * logo.height / logo.width);
   font(ctx, vertical ? 68 : 82);
   ctx.fillStyle = palette.ink;
   ctx.fillText('Мам, ты', 54, vertical ? 201 : 275, vertical ? 493 : 590);
   ctx.fillStyle = palette.purple;
   ctx.fillText('не выкупаешь!', 54, vertical ? 272 : 366, vertical ? 493 : 590);
   font(ctx, 25, true);
   ctx.fillStyle = palette.soft;
   ctx.fillText(encyclopedia, 57, vertical ? 331 : 448);
   return canvas.encode('png');
  },
 };
}
