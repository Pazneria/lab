"use strict";
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), assert = require("node:assert/strict");
const root = path.resolve(__dirname,"..");
const read = p => fs.readFileSync(path.join(root,p),"utf8");
const context = vm.createContext({window:{},URL});
const run = n => vm.runInContext(read("assets/"+n+".js"),context);
for (const n of ["gallery-data","gallery-december-07","gallery-december-14","coverage-graphs"]) run(n);
const g = context.window.LAB_GALLERY, prior = JSON.stringify(g.coverage.cards);
assert.equal(context.window.LAB_COVERAGE.valid(g.coverage),true);
run("gallery-december-21"); run("gallery-december-21");
assert.equal(context.window.LAB_COVERAGE.valid(g.coverage),true);
assert.equal(JSON.stringify(g.coverage.cards.slice(0,-4)),prior);
const packet = JSON.parse(read("data/benchmark-refresh-2026-12-21/source-packet.json"));
for (const [i,s] of packet.cards.entries()) {
  const got = g.coverage.cards.slice(-4)[i], v = got.variants[0];
  assert.equal(got.id,s.id); assert.equal(v.source_url,s.url);
  assert.equal(JSON.stringify(v.rows.map(r=>[r.label,r.value,r.effort,...(r.reported_median_usd_per_task===undefined ? [] : [r.reported_median_usd_per_task])])),JSON.stringify(s.rows));
  if (s.family) {
    const family = g.coverage.familyGroups[s.family];
    assert.equal(family[0],s.id);
    assert.equal(g.cardMetadata.cards[family[1]].cohort,"historical");
  }
}
const meta=Object.values(g.cardMetadata.cards);
assert.equal(meta.length,g.cardMetadata.counts.all);
assert.equal(meta.filter(m=>m.cohort==="latest_collected"&&m.evidence==="plotted").length,g.cardMetadata.counts.current);
assert.equal(g.coverage.cards.at(-1).variants[0].metrics[0].x_field,"reported_median_usd_per_task");
for (const page of ["index.html","benchmarks.html","results.html"]) {
  const html = read(page);
  assert.match(html,/gallery-december-14\.js[^\n]*\n[^\n]*gallery-december-21\.js/);
  assert.ok(html.indexOf("gallery.js")>html.indexOf("gallery-december-21.js"));
}
console.log("December 21: four packets match their charts, previous results preserved, validators and entry points pass");
