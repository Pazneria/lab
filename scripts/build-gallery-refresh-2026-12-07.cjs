"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const dir = "data/benchmark-refresh-2026-12-07/", src = dir + "source-packet.json", proof = dir + "evidence-manifest.json";
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
const copy = value => JSON.parse(JSON.stringify(value));

function build() {
  const packet = read(src), manifest = read(proof), bytes = fs.readFileSync(path.join(root, src));
  assert.deepEqual(manifest.files, [{ path: src, bytes: bytes.length, sha256: crypto.createHash("sha256").update(bytes).digest("hex") }]);
  assert.deepEqual([packet.arena.length, packet.design.length, packet.vals.length, packet.medical.length, packet.robot.length], [15,12,53,2,2]);
  assert.ok(packet.vals.every((r,i) => r[0] === i+1));
  assert.ok(packet.robot.every(r => r.slice(1).every(n => Number.isInteger(n) && n >= 0 && n <= 10)));
  const previous = require("./build-gallery-refresh-2026-11-30.cjs")();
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
    notes[id]={question,tests,matters,read:description,date:"Source reviewed December 7, 2026; exact evaluation dates unavailable"};
    metadata.cards[id]={evidence:"plotted",cohort:"latest_collected",cohort_basis:label,discovery_lifecycle:null,source_review:{date:packet.checked_at,mode:"primary_source_review",scope:"Public source review; no model evaluations run."},result_packet_checked_at:packet.checked_at,snapshot_at:snapshot,publication_at:publication,publication_label:null,evaluations:[{slice:label,earliest:null,latest:null,known:0,unknown:rows.length}],model_releases:{earliest:null,latest:null,known:0,unknown:rows.length}};
  }

  add({id:"webdev-arena-frontend-2026-12-04",name:"WebDev Arena / Frontend / December 4",category:"frontend",question:"Which frontend outputs do people prefer for the cost?",tests:"Voters compare generated web applications.",matters:"Preference is not a functional browser test.",read:"15 configurations from the publisher’s cost frontier, not the top 15 by rank. The full board reports 166 models and 928,620 votes. The amounts are Arena’s median USD per task; individual votes, timing and uncertainty are unavailable for this slice.",url:"https://arena.ai/leaderboard/code/webdev/frontend",label:"December 4 / 15 cost-frontier configurations",rows:packet.arena.map(([l,y,c])=>row(l,y,{effort:effort(l),reported_median_usd_per_task:c})),metrics:[rating([1000,2000])],settings:{models:166,board_votes:928620,selection:"cost frontier, not top ranks"},snapshot:"2026-12-04",family:"webdev-arena-frontend",previousId:"webdev-arena-frontend-2026-11-23"});

  add({id:"designarena-website-2026-12-07",name:"DesignArena / Website HTML / December source check",category:"frontend",question:"Which single-file websites did voters prefer?",tests:"Blind pairwise comparisons of single-file HTML generated without an agentic harness.",matters:"This is an independent preference source, not cross-Arena Elo or screenshot fidelity.",read:"Selected twelve entries in the HTML non-agentic board’s published summary. Only the ratings for that one panel are used. Unprinted reasoning effort, exact panel timestamp, per-model voting counts and latency are not assumed. Design2Code remains a separate historical benchmark for screenshot-to-code fidelity.",url:"https://www.designarena.ai/leaderboard/code/website",label:"Website HTML non-agentic / twelve displayed highlights",rows:packet.design.map(([l,y])=>row(l,y,{effort:effort(l)})),metrics:[{...rating([1000,1500]),unit:"Elo"}],settings:{selection:"summary panel, not exhaustive",historical_screenshot_fidelity:"https://salt-nlp.github.io/Design2Code/"},family:"designarena-website",previousId:"designarena-website-2026-11-30"});

  const seconds=str=>(Number(str.match(/(\d+)h/)?.[1]??0)*3600+Number(str.match(/(\d+)m/)?.[1]??0)*60+Number(str.match(/(\d+)s/)?.[1]??0));
  add({id:"vibe-code-v1-1-1-2026-12-03",name:"Vals Vibe Code Bench v1.1.1 / December 3",category:"frontend",question:"Do generated apps pass multi-step browser tests?",tests:"OpenHands generates applications from written requirements. Vals tests the resulting workflows in a browser.",matters:"This measures working behavior rather than aesthetic quality.",read:"All 53 listed OpenHands configurations. Cost and duration are Vals’ per-test figures, not standalone initial app-build costs. v1.1.1 requires all steps for each test to pass. An earlier snapshot is preserved; its grading is not mixed with v1.1 initial-build costs. Reasoning settings not printed in the shared score table are left blank.",url:"https://www.vals.ai/benchmarks/vibe-code-v1-1-1",label:"December 3 / 53 OpenHands configurations",rows:packet.vals.map(([rank,l,y,c,t,d])=>row(l,y,{rank,harness:"OpenHands",reported_usd_per_test:c,reported_million_tokens_per_test:t,reported_duration_seconds_per_test:seconds(d),reported_duration_label:d,model_release_date:l==="Ergo 1.0"?"2026-12-01":null})),metrics:[pct("Functional browser test score")],settings:{harness:"OpenHands",version:"1.1.1",modalities:"Written task specification and browser workflow testing",source_cost_label:"Cost / Test",source_duration_label:"Duration / Test"},snapshot:"2026-12-03",complete:true,family:"vibe-code-functional",previousId:"vibe-code-v1-1-1-2026-11-21"});

  const med=[
    ["medagent","MedAgentBench accuracy","accuracy"],
    ["medcalc","MedCalc-Bench-Verified accuracy","accuracy"],
    ["agentehr","AgentEHR F1 × 100","F1"],
    ["clinseek","ClinSeek-Bench grounding score","grounding"]
  ];
  add({id:"medgemma2-clinical-tools-2026-12-03",name:"MedGemma 2 / Clinical tool use",category:"medical",question:"How do the two MedGemma 2 variants do on clinical tool-use evaluations?",tests:"Four distinct Google-reported benchmark results in the release’s agentic and grounding chart.",matters:"A simulated EHR, clinical calculator and citation test are evidence about different skills, not evidence of improved patient outcomes.",read:"Switch metrics to see each benchmark separately. The clinical calculations use the Verified subset and sandboxed Python; the FHIR and SQL EHR tasks use tools. ClinSeek-Bench is internal. Exact per-cohort sample counts, effort, latency and cost aren’t reported in the chart. No across-benchmark average.",url:"https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/",label:"Google release chart / two MedGemma 2 variants",rows:packet.medical.map(([l,...v])=>row(l,v[0],{model_release_date:"2026-12-03",...Object.fromEntries(med.map(([k],i)=>[k,v[i]]))})),metrics:med.map(([k,l,u])=>u==="accuracy"?pct(l,k,k):{...pct(l,k,k),unit:"points / 100"}),settings:{source:"Agentic and EHR benchmarks figure",harness:"Lightweight evaluation harness where needed",evidence:"first-party benchmark results, not clinical validation"},publication:"2026-12-03"});

  const task=[["tape","Tape into brown bowl"],["mug","Copper mug onto tray"],["apple","Apple next to can"],["lemon","Lemon into white bowl"]];
  add({id:"molmo3-droid-physical-2026-12-03",name:"Ai2 Molmo3 / Physical DROID trials",category:"physical",question:"Can these policies complete pick-and-place tasks on a physical robot?",tests:"Ten physical trials per task per policy for four tasks sharing one zero-shot initial scene.",matters:"This is real hardware, unlike the paper’s separate simulator results. It is a small study at one setup, not a general reliability guarantee.",read:"The metrics show successes out of ten on each task. The first metric sums those rows (21/40 and 30/40), not a statistically independent test across 40 environments. The newer policy uses the Molmo3-4B backbone; both systems trained on the same amount of DROID data. Cost, time and uncertainty were not published in Table 9.",url:"https://allenai.org/papers/molmo3#page=13",label:"Ai2 report, Table 9 / one physical DROID setup",rows:packet.robot.map(([l,...v])=>row(l,v.reduce((a,b)=>a+b,0),{sample_size:40,sample_unit:"trials across four tasks in one scene",score_basis:"sum of published task success counts",...Object.fromEntries(task.map(([k],i)=>[k,v[i]]))})),metrics:[{...pct("Total successes across four tasks"),unit:"successes / 40",domain:[0,40]},...task.map(([k,l])=>({...pct(l,k,k),unit:"successes / 10",domain:[0,10]}))],settings:{environment:"physical DROID",attempts_per_task:10,tasks:4,initial_scenes:1,study:"first-party evaluation"},publication:"2026-12-03",complete:true});

  coverage.cards.push(...cards);
  coverage.december_07_refresh={schema_version:1,checked_at:packet.checked_at,card_ids:cards.map(c=>c.id)};
  metadata.prepared_at=packet.checked_at;
  metadata.basis="New source snapshots and separate evaluation setups; earlier results retained.";
  const v=Object.values(metadata.cards);
  const families=new Map(Object.entries(coverage.familyGroups).flatMap(([key,ids])=>ids.map(id=>[id,key])));
  metadata.counts={all:v.length,plotted:v.filter(m=>m.evidence==="plotted").length,current:v.filter(m=>m.evidence==="plotted"&&m.cohort==="latest_collected").length,historical:v.filter(m=>m.cohort==="historical").length,source_only:v.filter(m=>m.evidence==="source_only").length,unavailable:v.filter(m=>m.evidence==="unresolved").length,default_families:new Set(Object.entries(metadata.cards).filter(([,m])=>m.evidence==="plotted").map(([id])=>families.get(id)||id)).size};
  const ids = new Set(cards.map(c=>c.id));
  const cardPatch=Object.fromEntries(Object.entries(metadata.cards).filter(([id,v])=>ids.has(id)||JSON.stringify(v)!==JSON.stringify(previous.metadata.cards[id])));
  const familyPatch=Object.fromEntries(Object.entries(coverage.familyGroups).filter(([id,v])=>v.some(c=>ids.has(c))));
  const patch={cards,notes,cardPatch,familyPatch,counts:metadata.counts,refresh:coverage.december_07_refresh,sourceFiles:[src,proof]};
  return {coverage,metadata,notes,patch,projection:{schema_version:1,checked_at:packet.checked_at,cards,notes,source_files:[src,proof],source_integrities:manifest.files}};
}
module.exports=build;
if(require.main===module){
  const out=build();
  const body = "// Generated by scripts/build-gallery-refresh-2026-12-07.cjs.\n" +
    "(() => {\n  const p=" + JSON.stringify(out.patch) +
    ";\n  const g=window.LAB_GALLERY;\n  if (!g || g.coverage.december_07_refresh) return;\n" +
    "  g.coverage.cards.push(...p.cards);\n  g.coverage.december_07_refresh=p.refresh;\n" +
    "  Object.assign(g.coverage.familyGroups,p.familyPatch);\n  Object.assign(g.notes,p.notes);\n" +
    "  Object.assign(g.cardMetadata.cards,p.cardPatch);\n  g.cardMetadata.counts=p.counts;\n" +
    "  g.cardMetadata.prepared_at=p.refresh.checked_at;\n  g.provenance.sourceFiles.push(...p.sourceFiles);\n})();\n";
  const file=path.join(root,"assets/gallery-december-07.js");
  if(process.argv.includes("--check")) assert.equal(fs.readFileSync(file,"utf8"),body);
  else fs.writeFileSync(file,body);
  console.log(JSON.stringify(out.metadata.counts));
}
