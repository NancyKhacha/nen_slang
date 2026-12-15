import {illustrations} from './illustrations.mjs';
import {wordArt, existingCovers, editorialSlugs} from './word-collages.mjs';

const meme = (file, width, height, alt, credit = 'Иллюстрация мема · Wikimedia Commons') =>
 ({path:'images/memes/' + file, width, height, alt, credit});
const namedMemes = {
 tralalero: meme('tralalero.webp', 576, 576, 'Трёхногая акула в синих кроссовках на пляже'),
 'ballerina-cappuccina': meme('ballerina-cappuccina.webp', 459, 668, 'Балерина с чашкой капучино вместо головы'),
 bombardiro: meme('bombardiro.jpg', 500, 500, 'Летящий самолёт с головой крокодила'),
 'lirili-larila': meme('lirili-larila.webp', 576, 576, 'Слон с туловищем кактуса в шлёпанцах'),
 'six-seven': meme('six-seven.webp', 360, 640, 'Демонстрация мема «6–7»: раскрытые ладони на разной высоте', 'Жест «6–7» · кадр из демонстрации Kpubkalanami, Wikimedia Commons, CC0'),
};
export const hasMemeExample = word => Object.hasOwn(namedMemes, word.slug);

export const memeExample = word => hasMemeExample(word) ? namedMemes[word.slug] : undefined;

export const projectCollage = {...illustrations.editorial.lor, width:1460, height:1095};

export function themeCollage(id) {
 return {path:'images/collages/' + id + '.webp', width:540, height:540};
}

export function wordCollage({slug}) {
 if (!slug) return;
 if (Object.hasOwn(wordArt, slug)) {
  return {path:'images/collages/words/' + slug + '.webp', width:352, height:352, alt:wordArt[slug]};
 }
 if (editorialSlugs.has(slug)) return {...illustrations.editorial[slug], width:1460, height:1095};
 if (Object.hasOwn(existingCovers, slug)) {
  const cover = themeCollage(existingCovers[slug]);
  if (slug === 'emoji-skull' || slug === 'shipperit') Object.assign(cover, {width:840, height:630});
  if (slug === 'shipperit') cover.alt = 'Две фотографии персонажей соединены бумажным сердцем';
  return cover;
 }
 throw new Error('Нет коллажа для ' + slug);
}

export const previewSize = art => Math.min(720, art.width, art.height);
