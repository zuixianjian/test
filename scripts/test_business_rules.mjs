import assert from 'node:assert/strict';
import { build } from 'esbuild';
import vm from 'node:vm';
import { scopeCss } from './scope_css.mjs';

const result = await build({entryPoints:['src/core/GrowthMetrics.ts'], bundle:true, write:false, platform:'node', format:'cjs'});
const module = {exports:{}};
vm.runInNewContext(result.outputFiles[0].text, {module, exports:module.exports, Date});
const {computeStreak, fulfillmentRate, localDateKey, validateVaultRoot, safeFileStem} = module.exports;
assert.equal(localDateKey(new Date(2026, 10, 13, 0, 1)), '2026-11-13');
assert.equal(computeStreak(['2026-11-11','2026-11-12'], [], [], '2026-11-13'), 2);
assert.equal(computeStreak(['2026-11-10','2026-11-12','2026-11-13'], [], [], '2026-11-13'), 2);
assert.equal(computeStreak(['2026-11-10','2026-11-12','2026-11-13'], [], ['2026-11-11'], '2026-11-13'), 3);
assert.equal(computeStreak(['2026-11-12','2026-11-13'], ['2026-11-13'], [], '2026-11-13'), 2);
assert.equal(computeStreak(['2026-11-10'], [], [], '2026-11-13'), 0);
assert.equal(fulfillmentRate(1,2,0,1,1),30);
assert.equal(fulfillmentRate(1,1,1,1,20),100); // Repairs never create a permanent moral penalty.
assert.equal(fulfillmentRate(0,5,0,0,0),0); // An absent contract category cannot grant 40% completion.
assert.equal(fulfillmentRate(1,2,0,0,0),50);
assert.equal(fulfillmentRate(0,0,0,0,0),100);
assert.equal(fulfillmentRate(0,1,0,1,30),0);
for (const path of ['../outside','a/../../b','C:\\vault','/root','.obsidian/data','.git/data']) assert.throws(() => validateVaultRoot(path));
assert.equal(validateVaultRoot('growth\\data/'),'growth/data');
assert.ok(!safeFileStem('../../a:b').includes('/'));
const css = scopeCss('body {margin:0} * {color:red} @media (max-width:600px) {.x{color:blue}} @keyframes spin {from{opacity:0}to{opacity:1}}');
assert.ok(css.includes('.youth-island-plugin-root *'));
assert.ok(css.includes('.youth-island-plugin-root .x'));
assert.ok(css.includes('@keyframes spin {from{opacity:0}to{opacity:1}}'));
const functionalCss=scopeCss(':is(.save,.cancel):not([data-label="a,b"]),[data-label="x,y"] {color:red} @media (min-width:1px){:where(.one,.two){color:blue}}');
assert.ok(functionalCss.includes('.youth-island-plugin-root :is(.save,.cancel):not([data-label="a,b"]),\n.youth-island-plugin-root [data-label="x,y"]'));
assert.ok(functionalCss.includes('.youth-island-plugin-root :where(.one,.two){color:blue}'));
const rootModifierCss=scopeCss('.child-simple-mode #home-island-launcher{display:none} .youth-island-plugin-root{color:brown}');
assert.ok(rootModifierCss.includes('.youth-island-plugin-root.child-simple-mode #home-island-launcher{display:none}'));
assert.ok(!rootModifierCss.includes('.youth-island-plugin-root .child-simple-mode'));
assert.ok(!rootModifierCss.includes('.youth-island-plugin-root .youth-island-plugin-root'));
console.log('PASS: local dates, streak gaps/freeze/violations, weighted fulfillment, safe paths and CSS isolation');
