import {illustrations} from './illustrations.mjs';

const wordCollages = new Set([
 'emoji-eyes', 'emoji-cry', 'emoji-moai', 'emoji-rose', 'emoji-cap',
 'emoji-moon', 'emoji-nails', 'emoji-shy', 'emoji-melting', 'emoji-chair', 'emoji-flag',
 'emoji-surprise', 'emoji-clown', 'emoji-sparkles', 'emoji-upside', 'emoji-pleading', 'emoji-standing',
 'emoji-thumb', 'keyboard-smash', 'minus-vibe', 'crush', 'fomo', 'brainrot',
]);
const termThemes = {
 'emoji-heart':'relationships', facepalm:'cringe', mewing:'viral-gestures',
 'plus-vibe':'aura', 'aura-farming':'aura', viper:'aesthetics', cringe:'cringe',
 'redflag':'relationships', 'grinflag':'relationships',
};
// A specific topic depicts the term more faithfully than a broad section or the introductory lists.
const detailedTopics = ['aura', 'brainrot-world', 'viral-gestures', 'kpop', 'fandom', 'gaming', 'offline', 'relationships', 'maxxing', 'school', 'style', 'money', 'emoji', 'social-types', 'viral-memes'];

export const projectCollage = {...illustrations.editorial.lor, width:1460, height:1095};

export function themeCollage(id) {
 return {path:`images/collages/${id}.webp`, width:540, height:540};
}

export function wordCollage(word, {editorial = true} = {}) {
 if (word.slug === 'emoji-skull') return {...themeCollage(word.slug), width:840, height:630};
 if (wordCollages.has(word.slug)) return themeCollage(word.slug);
 const original = illustrations.editorial[word.slug];
 if (editorial && original?.credit?.startsWith('Коллаж')) return {...original, width:1460, height:1095};
 const topic = detailedTopics.find(id => word.topics.includes(id));
 return themeCollage(termThemes[word.slug] || topic || word.categories[0] || 'slang');
}
