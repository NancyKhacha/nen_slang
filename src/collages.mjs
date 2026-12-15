import {illustrations} from './illustrations.mjs';
import {categories} from './taxonomy.mjs';
import {collageGroups} from './word-collages.mjs';

const wordCollages = new Set([
 'emoji-eyes', 'emoji-cry', 'emoji-moai', 'emoji-rose', 'emoji-cap',
 'emoji-moon', 'emoji-nails', 'emoji-shy', 'emoji-melting', 'emoji-chair', 'emoji-flag',
 'emoji-surprise', 'emoji-clown', 'emoji-sparkles', 'emoji-upside', 'emoji-pleading', 'emoji-standing',
 'emoji-thumb', 'keyboard-smash', 'minus-vibe', 'crush', 'fomo', 'brainrot',
]);
const coverBySlug = new Map(Object.entries(collageGroups).flatMap(([cover, slugs]) => slugs.map(slug => [slug, cover])));
const relatedArticles = {trevozhnik:'anxiety-bag', zumer:'micro-retirement'};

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

const motif = {
 'emoji-skull': {id:'emoji-skull', width:840, height:630},
 shipperit: {id:'shipperit', width:840, height:630, alt:'Две фотографии персонажей соединены бумажным сердцем'},
 'emoji-heart': {id:'relationships'},
 facepalm: {id:'cringe'},
 cringe: {id:'cringe'},
 redflag: {id:'emoji-flag'},
 aura: {id:'aura'},
};

export const projectCollage = {...illustrations.editorial.lor, width:1460, height:1095};

export function themeCollage(id) {
 return {path:'images/collages/' + id + '.webp', width:540, height:540};
}

export function wordCollage(word) {
 const slug = word.slug;
 if (!slug) return;
 if (hasMemeExample(word)) return namedMemes[slug];
 if (motif[slug]) return {...themeCollage(motif[slug].id), ...motif[slug]};
 if (wordCollages.has(slug)) return themeCollage(slug);
 const cover = coverBySlug.get(slug);
 if (cover) return themeCollage(cover);
 const original = illustrations.editorial[relatedArticles[slug] || slug];
 if (original) return {...original, width:1460, height:1095};
 const category = word.categories?.[0];
 return themeCollage(categories.some(({id}) => id === category) ? category : 'slang');
}
