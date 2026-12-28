"use strict";
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const ctx=vm.createContext({window:{},URL});const run=n=>vm.runInContext(read('assets/'+n+'.js'),ctx);
for(const n of ['gallery-data','gallery-december-07','gallery-december-14','gallery-december-21','coverage-graphs'])run(n);
const g=ctx.window.LAB_GALLERY, before=JSON.stringify(g.coverage.cards), oldCount=g.coverage.cards.length;
assert.equal(ctx.window.LAB_COVERAGE.valid(g.coverage),true);
run('gallery-december-28');run('gallery-december-28');
assert.equal(ctx.window.LAB_COVERAGE.valid(g.coverage),true);
assert.equal(JSON.stringify(g.coverage.cards.slice(0,oldCount)),before);
const packet=JSON.parse(read('data/benchmark-refresh-2026-12-28/source-packet.json'));
assert.equal(packet.cards.length,12);assert.equal(g.coverage.cards.length,oldCount+packet.cards.length);
for(const [i,s] of packet.cards.entries()){
 const card=g.coverage.cards[oldCount+i],v=card.variants[0];
 assert.equal(card.id,s.id);assert.equal(v.source_url,s.url);
 assert.equal(JSON.stringify(v.rows.map(r=>r.raw)),JSON.stringify(s.rows));assert.equal(JSON.stringify(v.metrics),JSON.stringify(s.metrics));
 if(s.family){const family=g.coverage.familyGroups[s.family];assert.equal(family[0],s.id);assert.equal(g.cardMetadata.cards[family[1]].cohort,'historical')}
}
const meta=Object.values(g.cardMetadata.cards);
assert.equal(g.cardMetadata.counts.all,meta.length);
assert.equal(g.cardMetadata.counts.current,meta.filter(m=>m.cohort==='latest_collected'&&m.evidence==='plotted').length);
assert.equal(g.cardMetadata.counts.historical,meta.filter(m=>m.cohort==='historical').length);
assert.equal(g.cardMetadata.counts.plotted,meta.filter(m=>m.evidence==='plotted').length);
const get=id=>g.coverage.cards.find(c=>c.id===id).variants[0];
assert.equal(get('wedex-physical-2026-12-24').rows.reduce((a,r)=>a+r.trials,0),2310);
assert.equal(get('prodigi-physical-2026-12-24').rows.reduce((a,r)=>a+r.value,0),12);
assert.equal(get('prodigi-sim-2026-12-24').rows[0].value,113);
assert.equal(get('quickgamebench-realtime-2026-12-23').rows[1].cleared,31);
assert.equal(get('quickgamebench-realtime-2026-12-23').rows.at(-1).cleared,0);
for(const file of ['index.html','benchmarks.html','results.html']){
 const html=read(file);assert.match(html,/gallery-december-21\.js[^\n]*\n[^\n]*gallery-december-28\.js/);assert.ok(html.indexOf('gallery.js')>html.indexOf('gallery-december-28.js'));
}
// Execute the actual gallery's complete data-validation gate without a DOM renderer.
ctx.document={getElementById:()=>null};
for(const n of ['metric-order','catalog','results-data','frontend-graphs'])run(n);
const renderer=read('assets/gallery.js');
assert.ok(renderer.includes('  let accepted = false;'));
vm.runInContext(renderer.split('  let accepted = false;')[0]+'window.__galleryAccepted = valid();})();',ctx);
assert.equal(ctx.window.__galleryAccepted,true,'Full gallery validation must accept the refreshed data');
console.log('December 28: 12 source packets rendered as data, all historical card data preserved, validators and entry points pass');
