"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const dir = "data/benchmark-refresh-2026-12-14/", src = dir + "source-packet.json", proof = dir + "evidence-manifest.json";
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
const copy = value => JSON.parse(JSON.stringify(value));

function build() {
  const packet = read(src), manifest = read(proof), bytes = fs.readFileSync(path.join(root, src));
  assert.deepEqual(manifest.files, [{ path: src, bytes: bytes.length, sha256: crypto.createHash("sha256").update(bytes).digest("hex") }]);
  assert.deepEqual([packet.arena.length,packet.design.length,packet.vals.length,packet.health.length,packet.driving.length],[12,12,8,6,5]);
  assert.ok(packet.vals.every((row,i)=>row[0]===i+1));
  const previous = require("./build-gallery-refresh-2026-12-07.cjs")();
  const coverage = copy(previous.coverage), metadata = copy(previous.metadata);
  const notes = {}, cards = [];
  const pct = (label, field = "value", id = "score") => ({id, label, field, unit:"percent", domain:[0,100], direction:"higher_is_better"});
  const rating = (domain) => ({id:"rating",label:"Preference rating",field:"value",unit:"rating points",domain,direction:"higher_is_better"});
  const row = (label,value,extra={}) => ({label,model_variant:label,value,evaluation_date:null,model_release_date:null,effort:null,cost_usd_per_task:null,latency_seconds:null,...extra});
  const effort = label => /\((xhigh|max|high)\)/i.exec(label)?.[1].toLowerCase() ?? null;

  function add({id,name,category,question,tests,matters,read:description,url,label,rows,metrics,settings,snapshot=null,publication=null,complete=false,family=null,previousId=null,parallel=false}) {
    const link = new URL(url);
    assert.equal(link.protocol,"https:"); assert.ok(!link.username && !link.password);
    assert.equal(new Set(rows.map(r => r.label)).size,rows.length);
    for (const metric of metrics) for (const r of rows) {
      const x = r[metric.field]; assert.ok(Number.isFinite(x) && x >= metric.domain[0] && x <= metric.domain[1]);
    }
    const v={id,label,rows:rows.map((r,i)=>({...r,source_url:url,result_id:id+"-"+i,raw:copy(r)})),metrics,source_url:url,source_locator:label,source_input:src,snapshot_at:snapshot,publication_at:publication,evaluation_date:null,checked_at:packet.checked_at,complete,coverage:label,settings,limitations:["Exact evaluation dates are not reported."]};
    const c={id,name,category,question,tests,matters,read:description,historical:false,source_input:src,source_inputs:[src],source_packet_checked_at:packet.checked_at,variants:[v]};
    assert.ok(!metadata.cards[id]); cards.push(c);
    if (family) {
      const old=coverage.familyGroups[family] ?? (previousId ? [previousId] : []);
      coverage.familyGroups[family]=parallel ? [old[0],id,...old.slice(1)] : [id,...old];
      assert.ok(coverage.familyGroups[family].every(Boolean));
    }
    if (previousId) {
      assert.ok(metadata.cards[previousId]); metadata.cards[previousId].cohort="historical";
      metadata.cards[previousId].cohort_basis="Earlier source snapshot or benchmark version retained for reference.";
    }
    notes[id]={question,tests,matters,read:description,date:"Source reviewed December 14, 2026; exact evaluation dates unavailable"};
    metadata.cards[id]={evidence:"plotted",cohort:"latest_collected",cohort_basis:label,discovery_lifecycle:null,source_review:{date:packet.checked_at,mode:"primary_source_review",scope:"Public source review; no model evaluations run."},result_packet_checked_at:packet.checked_at,snapshot_at:snapshot,publication_at:publication,publication_label:null,evaluations:[{slice:label,earliest:null,latest:null,known:0,unknown:rows.length}],model_releases:{earliest:null,latest:null,known:0,unknown:rows.length}};
  }

  add({id:"webdev-arena-frontend-2026-12-14",name:"WebDev Arena / Frontend / December 14",category:"frontend",question:"Which frontend outputs do people prefer for the cost?",tests:"Arena voters compare generated web applications.",matters:"A preference rating is not a functional browser-test pass rate.",read:"Twelve configurations on Arena's displayed cost frontier, not the top twelve by rank. Cost is publisher-reported median USD per task. Per-configuration vote counts, uncertainty and run times are not published in this slice. The publisher added GPT-6.3 Astra (Max) to WebDev on December 11.",url:"https://arena.ai/leaderboard/code/webdev/frontend",label:"December 14 / 12 cost-frontier configurations",rows:packet.arena.map(([l,y,c])=>row(l,y,{effort:effort(l),reported_median_usd_per_task:c,model_release_date:l.startsWith("GPT-6.3")?"2026-12-11":null})),metrics:[rating([1000,2100])],settings:{selection:"displayed cost frontier",admission_log:"https://arena.ai/company/leaderboard-changelog"},snapshot:"2026-12-14",family:"webdev-arena-frontend",previousId:"webdev-arena-frontend-2026-12-04"});

  add({id:"designarena-website-2026-12-14",name:"DesignArena / Website HTML / December 14",category:"frontend",question:"Which single-file websites did DesignArena voters prefer?",tests:"Pairwise human preference for websites generated as HTML without an agentic harness.",matters:"A separate preference pool, not comparable to WebDev Arena ratings or Design2Code similarity metrics.",read:"The twelve entries displayed in the official Website HTML summary. No 6.3 score was verified for this slice. Unlisted effort, costs, exact run dates and per-model votes are not inferred. The older Design2Code 484-page cohort remains a separate screenshot-to-code reference.",url:"https://intelligence.ai/leaderboard/code/website",label:"Website HTML non-agentic / twelve displayed highlights",rows:packet.design.map(([l,y])=>row(l,y,{effort:effort(l)})),metrics:[{...rating([1000,1500]),unit:"Elo"}],settings:{selection:"summary panel, not exhaustive",historical_screenshot_fidelity:"https://salt-nlp.github.io/Design2Code/"},family:"designarena-website",previousId:"designarena-website-2026-12-07"});

  const seconds=s=>["h","m","s"].reduce((n,u,i)=>n+(Number(new RegExp("(\\d+)"+u).exec(s)?.[1]??0)*[3600,60,1][i]),0);
  add({id:"vibe-code-v1-1-1-2026-12-11",name:"Vals Vibe Code Bench v1.1.1 / December 11",category:"frontend",question:"Do generated apps pass multi-step browser tests?",tests:"OpenHands builds apps from requirements; Vals checks workflows in a browser.",matters:"This is a functional test, separate from visual preference and screenshot reproduction.",read:"Top eight of the December 11 OpenHands score table. A test passes only when all required steps pass. Cost, tokens and duration are Vals' per-test figures, not the cost of a standalone first build. Do not pool with v1.1. The published score table does not specify effort by row.",url:"https://www.vals.ai/benchmarks/vibe-code-v1-1-1",label:"December 11 / top eight OpenHands configurations",rows:packet.vals.map(([rank,l,y,c,t,d])=>row(l,y,{rank,harness:"OpenHands",reported_usd_per_test:c,reported_million_tokens_per_test:t,reported_duration_seconds_per_test:seconds(d),reported_duration_label:d,model_release_date:l==="GPT-6.3 Astra"?"2026-12-11":null})),metrics:[pct("Functional browser test score")],settings:{harness:"OpenHands",version:"1.1.1",selection:"top eight rows",source_cost_label:"Cost / Test",source_duration_label:"Duration / Test"},snapshot:"2026-12-11",family:"vibe-code-functional",previousId:"vibe-code-v1-1-1-2026-12-03"});

  add({id:"healthbench-professional-2026-12-11",name:"HealthBench Professional / December system card",category:"medical",question:"Do the raw and length-adjusted clinical-assistance scores agree?",tests:"Clinician-authored rubrics score responses to difficult clinical tasks.",matters:"A rubric benchmark is not evidence of patient outcomes or a score for the healthcare API configuration.",read:"OpenAI's Table 22 reports maximum-effort configurations. Astra 6.3 improved over 6.2 on the raw rubric but fell after length adjustment. Visible length excludes formatting markup and was recalculated for all rows, so use this table for that comparison. Cohort sample size, exact run dates, time and cost are not specified in the table.",url:"https://deploymentsafety.openai.com/gpt-6-3-astra/actor-level-enforcement#351-healthbench-professional",label:"OpenAI system card / Table 22 / maximum effort",rows:packet.health.map(([l,y,raw,length])=>row(l,y,{effort:"max",unadjusted_value:raw,visible_characters:length,model_release_date:l==="GPT-6.3 Astra"?"2026-12-11":null})),metrics:[{...pct("Length-adjusted score"),unit:"points / 100"},{...pct("Raw rubric score","unadjusted_value","raw"),unit:"points / 100"}],settings:{source:"First-party model evaluation",grading:"Visible response length recomputed in this report"},publication:"2026-12-11",complete:true,family:"healthbench-professional"});

  add({id:"waymo-swiss-re-claims-2026-12-10",name:"Swiss Re / Waymo on-road liability claims",category:"physical",question:"How often did Waymo incur liability claims relative to matched human baselines?",tests:"Third-party auto liability claims over 220.7 million fully autonomous miles across five metro areas.",matters:"This measures claims against specific insured cohorts, not general driving skill or all crashes.",read:"Percentage reduction in claim rates relative to each ZIP-code-matched human baseline, not the rate itself. Data cover January 2019 to March 2026 in Atlanta, Austin, Los Angeles, Phoenix and the San Francisco Bay Area. Human baseline exposure is not identical to Waymo routes; claims thresholds and operating conditions constrain interpretation. No pool with Waymo’s separate crash-involvement dashboard.",url:"https://www.swissre.com/reinsurance/insights/waymo-safety.html",label:"December 10 study / five observed human baselines",rows:packet.driving.map(([l,p,b])=>row(l,p,{bodily_injury_reduction:b})),metrics:[pct("Fewer property damage liability claims"),pct("Fewer bodily injury liability claims","bodily_injury_reduction","bodily")],settings:{waymo_miles:220700000,observation_start:"2019-01-01",observation_end:"2026-03-31",baseline_matching:"ZIP code",source_detail:"https://waymo.com/blog/2026/12/swissre220milestudy/"},publication:"2026-12-10",complete:true,family:"waymo-onroad-safety"});
  metadata.cards["waymo-swiss-re-claims-2026-12-10"].observation_period_end="2026-03-31";
  notes["waymo-swiss-re-claims-2026-12-10"].date="Published December 10, 2026; observations through March 31, 2026.";
  coverage.cards.push(...cards);
  coverage.december_14_refresh={schema_version:1,checked_at:packet.checked_at,card_ids:cards.map(c=>c.id)};
  metadata.prepared_at=packet.checked_at;
  metadata.basis="New source snapshots and separate evaluation setups; earlier results retained.";
  const v=Object.values(metadata.cards);
  const families=new Map(Object.entries(coverage.familyGroups).flatMap(([key,ids])=>ids.map(id=>[id,key])));
  metadata.counts={all:v.length,plotted:v.filter(m=>m.evidence==="plotted").length,current:v.filter(m=>m.evidence==="plotted"&&m.cohort==="latest_collected").length,historical:v.filter(m=>m.cohort==="historical").length,source_only:v.filter(m=>m.evidence==="source_only").length,unavailable:v.filter(m=>m.evidence==="unresolved").length,default_families:new Set(Object.entries(metadata.cards).filter(([,m])=>m.evidence==="plotted").map(([id])=>families.get(id)||id)).size};
  const ids = new Set(cards.map(c=>c.id));
  const cardPatch=Object.fromEntries(Object.entries(metadata.cards).filter(([id,v])=>ids.has(id)||JSON.stringify(v)!==JSON.stringify(previous.metadata.cards[id])));
  const familyPatch=Object.fromEntries(Object.entries(coverage.familyGroups).filter(([id,v])=>v.some(c=>ids.has(c))));
  const patch={cards,notes,cardPatch,familyPatch,counts:metadata.counts,refresh:coverage.december_14_refresh,sourceFiles:[src,proof]};
  return {coverage,metadata,notes,patch,projection:{schema_version:1,checked_at:packet.checked_at,cards,notes,source_files:[src,proof],source_integrities:manifest.files}};
}
module.exports=build;
if(require.main===module){
  const out=build();
  const body = "// Generated by scripts/build-gallery-refresh-2026-12-14.cjs.\n" +
    "(() => {\n  const p=" + JSON.stringify(out.patch) +
    ";\n  const g=window.LAB_GALLERY;\n  if (!g || g.coverage.december_14_refresh) return;\n" +
    "  g.coverage.cards.push(...p.cards);\n  g.coverage.december_14_refresh=p.refresh;\n" +
    "  Object.assign(g.coverage.familyGroups,p.familyPatch);\n  Object.assign(g.notes,p.notes);\n" +
    "  Object.assign(g.cardMetadata.cards,p.cardPatch);\n  g.cardMetadata.counts=p.counts;\n" +
    "  g.cardMetadata.prepared_at=p.refresh.checked_at;\n  g.provenance.sourceFiles.push(...p.sourceFiles);\n})();\n";
  const file=path.join(root,"assets/gallery-december-14.js");
  if(process.argv.includes("--check")) assert.equal(fs.readFileSync(file,"utf8"),body);
  else fs.writeFileSync(file,body);
  console.log(JSON.stringify(out.metadata.counts));
}
