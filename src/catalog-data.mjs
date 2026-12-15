import {score, hintScore, normalize, keyboardLayout, isLiteralName, lookupQuery} from './search.mjs';

export const allConcepts = data => data.concepts.filter(c => !c.hidden);

export function search(data, {q = '', category = '', collection = '', generation = ''} = {}) {
 const typed = String(q).slice(0, 160).trim();
 const lookup = lookupQuery(typed);
 q = normalize(lookup);
 if (typed && !q) return [];
 const hints = new Map();
 for (const hint of q ? data.phraseHints || [] : []) {
  const match = hintScore(hint.queries, q);
  if (match) {
   for (const slug of hint.slugs) hints.set(slug, Math.max(hints.get(slug) || 0, match));
  }
 }
 const layout = keyboardLayout(lookup);
 return allConcepts(data)
  .filter(c => q || ((!category || c.categories.includes(category)) && (!collection || c.topics.includes(collection)) && (!generation || c.generations.some(g => g.id === generation))))
  .map(c => ({c, score:Math.max(score(c, q), hints.get(c.slug) || 0, layout && isLiteralName(c, layout) ? 185 : 0)}))
  .filter(item => item.score > 0)
  .sort((a, b) => b.score - a.score || a.c.title.localeCompare(b.c.title, 'ru'))
  .map(item => item.c);
}

export function wordOfDay(cards, date = new Date()) {
 const sorted = [...cards].sort((a, b) => a.id.localeCompare(b.id));
 return sorted[Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000) % sorted.length];
}
