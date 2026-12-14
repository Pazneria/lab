"use strict";
const { readFileSync } = require("node:fs");
const path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const root = path.resolve(__dirname,"..");
const read = file => readFileSync(path.join(root,file),"utf8");
const update = require("../scripts/build-gallery-refresh-2026-12-14.cjs")();
const previous = require("../scripts/build-gallery-refresh-2026-12-07.cjs")();
assert.deepEqual(update.coverage.cards.slice(0,-5),previous.coverage.cards);
const [ arena, design, vals, health, driving ] = update.patch.cards.map(c=>c.variants[0]);
assert.equal(arena.rows[0].value,1993);
assert.equal(arena.rows[0].reported_median_usd_per_task,9.37);
assert.equal(design.rows.length,12);
assert.ok(!design.rows.some(r=>r.label.includes("6.3")));
assert.equal(vals.rows[0].value,85.22);
assert.equal(vals.rows[0].reported_duration_seconds_per_test,3780);
assert.equal(vals.rows[0].effort,null);
assert.deepEqual(health.rows.slice(-2).map(r=>[r.value,r.unadjusted_value]),[[66.7,66],[65.3,68.2]]);
assert.deepEqual([driving.rows[0].value,driving.rows[0].bodily_injury_reduction],[93.7,95.2]);
assert.equal(driving.settings.waymo_miles,220700000);
const ctx=vm.createContext({window:{},URL});
for(const file of ["gallery-data","gallery-december-07","gallery-december-14","gallery-december-14","coverage-graphs"])
  vm.runInContext(read("assets/"+file+".js"),ctx);
const g=ctx.window.LAB_GALLERY;
assert.equal(ctx.window.LAB_COVERAGE.valid(g.coverage),true);
assert.equal(g.coverage.cards.length,97);
assert.equal(g.cardMetadata.counts.all,131);
for(const page of ["index.html","benchmarks.html","results.html"]){
  const s=read(page);
  assert.ok(s.indexOf("gallery-december-07.js")>0);
  assert.ok(s.indexOf("gallery-december-14.js")>s.indexOf("gallery-december-07.js"));
  assert.ok(s.indexOf("gallery.js")>s.indexOf("gallery-december-14.js"));
}
console.log("December 14 packet integrity, preserved data, units, renderer and script order passed");
