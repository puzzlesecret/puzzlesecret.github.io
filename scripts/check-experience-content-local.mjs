import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let checks = 0;
function check(value, message) { assert.ok(value, message); checks++; }
const hints = read('src/pages/hints.astro');
const expected = [6,17,28,39,50,61,76,87,98,109,120,131,142,154,161,168,175,182,189,196];
assert.deepEqual([...hints.matchAll(/<li>Key \d+: Puzzle (\d+)<\/li>/g)].map(m => Number(m[1])), expected); checks++;
for (const reference of ['page 252 in the back', 'Keyplate II (page 214)', 'The Second Letter</strong> (page 80)', 'Keyplate III (page 215)']) check(hints.includes(reference), 'Original printed reference: ' + reference);
check(hints.includes('Original 200-puzzle book') && hints.includes('/start?book=v1-gift-01#book-help'), 'Hint page scopes original and offers Gift path');
for (let i=1;i<=3;i++) check(hints.includes(`aria-controls="act${i}"`) && hints.includes(`role="tabpanel" aria-labelledby="tab-act${i}"`), 'Hint tab relationships');
check(hints.includes("e.key === 'Home'") && hints.includes("e.key === 'End'"), 'Hint tabs support complete navigation');
const book = read('src/components/BookEntry.astro');
for (const phrase of ['Act I · B1–B6', 'Act II · C1–C6', 'Act III · D1–D6', 'page 32', 'page 36', 'page 62', 'page 92', 'row 2', 'words separated by spaces', 'back three', 'same 50 easy bonus puzzles']) check(book.toLowerCase().includes(phrase.toLowerCase()), 'Gift help content: ' + phrase);
check(!book.includes('Vault I is free.'), 'Entry reassurance covers all accepted destinations');
const passport = read('src/pages/passport.astro');
const helper = passport.match(/function firstMissingAct\(record\) \{([\s\S]*?)\n      \}/);
assert.ok(helper, 'Actual Passport selection helper exists');
const next = new Function('record', helper[1]);
const acts = ['I','II','III'];
for (let mask=0;mask<8;mask++) { const earned=Object.fromEntries(acts.filter((a,i)=>mask&(1<<i)).map(a=>[a,'2026-12-10'])); check(next(earned) === (acts.find(a=>!earned[a]) || null), 'Next act is first missing for mask ' + mask); }
check(!passport.includes('NEXT_ACT[earned]'), 'No count-derived act direction remains');
check(passport.includes("nx.textContent = missingAct ?") && passport.includes("resumeHref"), 'Rank and revisit use earned context');
check(passport.includes('Optional discoveries, original stamp dates and room-game progress remain with the old browser'), 'Recovery scope is explicit');
const galleryScript = passport.match(/<script is:inline>\s*(\/\/ A visitor[\s\S]*?)<\/script>/)[1];
function element() { return {children:[], appendChild(n){this.children.push(n);return n;}, textContent:'', className:''}; }
for (const act of [null,'I','II']) {
  const box = element(); let load;
  const rewards={G:'/api/reward?act=G&t='+'0'.repeat(40)}; if(act) rewards[act]='/api/reward?act='+act+'&t='+'0'.repeat(40);
  const store={ps_rewards_v1:rewards,ps_vaults_v1:act?{[act]:'2026-12-10'}:{}};
  vm.runInNewContext(galleryScript,{window:{addEventListener(name,fn){if(name==='load')load=fn;},psGuest:{fill(el){check(el!==box,'Guest helper receives a separate host, retaining Gallery reward');el.children=[];}}},localStorage:{getItem(k){return JSON.stringify(store[k]||{});}},document:{getElementById(){return box;},createElement:element,createTextNode(text){return {textContent:text};}}}); load();
  const nodes=box.children.flatMap(p=>p.children);
  check(nodes.some(n=>n.href===rewards.G), 'Gallery reward retained with '+(act||'cover only'));
  check(nodes.some(n=>n.href==='/vault?act=G&from=door'), 'Gallery return destination explicit');
}
const faq=read('src/pages/faq.astro');
check(faq.includes('75-puzzle Gift Edition') && faq.includes('200-puzzle original'), 'FAQ identifies both editions');
check(faq.includes('/start?book=v1-gift-01#book-help') && faq.includes('/hints'), 'FAQ offers both decoding-help paths');
const shop=read('src/pages/shop.astro');
const gift=JSON.parse(shop.match(/const GIFT_BOOK_LD = (\{[\s\S]*?\n\});/)[1]);
check(gift.isbn==='9798144025348' && gift.offers.price==='9.99' && gift.offers.url.endsWith('B0HSWKHV4Z'), 'Gift schema identifies correct edition and offer');
check(shop.includes('JSON.stringify(GIFT_BOOK_LD)') && shop.includes('id="gift-edition"'), 'Visible Gift and schema share target');
const search=read('src/pages/escape-room-sudoku-book.astro');
for(const removed of ['effectively the only','physically altering pages','long out of print','closest thing ever published']) check(!search.includes(removed), 'Unsupported comparison removed: '+removed);
check(search.includes('/shop#gift-edition') && search.includes('/start'), 'Search arrival offers Gift and word entry');
const keeper=read('src/pages/the-keeper.astro');
check(keeper.includes('a word from a book or a free guest puzzle opens the first room'), 'Story invitation explains access');
for(const removed of ['sea-shanty word grids','frequency-shift Sudokus','druidic runic wheel','Five unique secret mechanics']) check(!keeper.includes(removed), 'Future unapproved mechanics removed');
check((keeper.match(/<span class="t-tag">Planned<\/span>/g)||[]).length===4, 'Future books consistently planned');
const redirects=JSON.parse(read('vercel.json')).redirects;
check(redirects.find(r=>r.source==='/sudoku')?.destination==='/start?book=v1-original', 'Printed alias leads to word-first original help');
const summary=read('public/llms.txt');
check(summary.includes('9798188603960') && summary.includes('9798144025348') && summary.includes('optional'), 'Machine summary distinguishes both books and optional rooms');
console.log(JSON.stringify({ok:true,checks,scope:'content and out-of-order/retained-reward contracts',network:'none',privateValues:'not read'}));

const lore=read('src/lib/lore.js');check(lore.includes('Vault Door Tally (page 252)')&&!lore.includes('page 210'),'Shared notebook directs to actual original tally');check(lore.includes('These decoding notes follow the original 200-puzzle Volume 1'),'Shared notebook identifies its edition before instructions');check(read('src/pages/hints.astro').includes('Take the first letter of the word you reach. Read those letters in key order'),'Original ActII help explains final extraction operation');check(!search.includes('Eachthing'),'Search prose has no accidental partial replacement');console.log('PASS critic content closures: original notebook scope/page, complete ActII operation, public typo.');
