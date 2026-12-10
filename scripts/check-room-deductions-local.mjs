import assert from 'node:assert/strict';
import {DEDUCTIONS,isDeductionCorrect} from '../src/scripts/room-deduction-model.mjs';
function permutations(xs){if(!xs.length)return [[]];return xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>j!==i)).map(rest=>[x,...rest]));}
for(const act of ['II','III']){const p=DEDUCTIONS[act];const all=permutations(p.items);const good=all.filter(order=>isDeductionCorrect(act,order));assert.equal(good.length,1);assert.equal(isDeductionCorrect(act,Array(p.items.length).fill(p.items[0])),false);assert.equal(isDeductionCorrect(act,[]),false);console.log(JSON.stringify({act,arrangements:all.length,uniqueSolutions:good.length}));}
assert.equal(isDeductionCorrect('unknown',[]),false);
console.log('PASS optional room deductions: exhaustive uniqueness, duplicate/empty/unknown rejected; no network.');
