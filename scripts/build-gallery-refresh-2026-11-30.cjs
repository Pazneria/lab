"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const dir = "data/benchmark-refresh-2026-11-30/", src = dir + "source-packet.json", proof = dir + "evidence-manifest.json";
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
const copy = value => JSON.parse(JSON.stringify(value));

function build() {
  const packet = read(src), manifest = read(proof), bytes = fs.readFileSync(path.join(root, src));
  assert.deepEqual(manifest.files, [{ path: src, bytes: bytes.length, sha256: crypto.createHash("sha256").update(bytes).digest("hex") }]);
  assert.deepEqual([packet.arena.length, packet.design.length, packet.vals.length, packet.chat_health.length, packet.healthcare.length, packet.sim.length], [15,15,51,6,2,4]);
  assert.ok(packet.vals.every((r,i) => r[0] === i+1));
  assert.ok(packet.design.every((r,i) => r[0] === i+1 && r[3]+r[4] === r[7]));
  const previous = require("./build-gallery-refresh-2026-11-23.cjs")();
  const coverage = copy(previous.coverage), metadata = copy(previous.metadata);
  const notes = {}, cards = [];
  const pct = (label, field = "value", id = "score") => ({id, label, field, unit:"percent", domain:[0,100], direction:"higher_is_better"});
  const rating = (domain) => ({id:"rating",label:"Preference rating",field:"value",unit:"Elo",domain,direction:"higher_is_better"});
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
    notes[id]={question,tests,matters,read:description,date:"Source reviewed November 30, 2026; exact evaluation dates unavailable"};
    metadata.cards[id]={evidence:"plotted",cohort:"latest_collected",cohort_basis:label,discovery_lifecycle:null,source_review:{date:packet.checked_at,mode:"primary_source_review",scope:"Public source review; no model evaluations run."},result_packet_checked_at:packet.checked_at,snapshot_at:snapshot,publication_at:publication,publication_label:null,evaluations:[{slice:label,earliest:null,latest:null,known:0,unknown:rows.length}],model_releases:{earliest:null,latest:null,known:0,unknown:rows.length}};
  }

  add({id:"webdev-arena-frontend-2026-11-23",name:"WebDev Arena / Frontend / November 23",category:"frontend",question:"Which frontend results do voters prefer?",tests:"People compare generated web applications.",matters:"This measures preference, not whether individual browser workflows function.",read:"The 15 configurations listed on the cost frontier are not the top 15 by rank. The full frontend table reports 163 models and 904,376 votes. Per-row vote counts and intervals are unavailable in the captured view. Arena reports median cost per task; the sample and accounting details for that statistic are not specified here.",url:"https://arena.ai/leaderboard/code/webdev/frontend",label:"November 23 / 15 cost-frontier configurations",rows:packet.arena.map(([l,s,c])=>row(l,s,{effort:effort(l),reported_median_usd_per_task:c,votes:null,confidence_interval:null})),metrics:[rating([1000,2000])],settings:{models:163,board_votes:904376,selection:"cost frontier, not top ranks"},snapshot:"2026-11-23",family:"webdev-arena-frontend",previousId:"webdev-arena-frontend-2026-11-22"});

  add({id:"designarena-website-2026-11-30",name:"DesignArena / Website HTML / November 30",category:"frontend",question:"Which generated sites do voters prefer?",tests:"A pairwise preference board for non-agentic HTML website generation.",matters:"Preference, screenshot fidelity, and functional browser testing answer different questions.",read:"First 15 rows of 60 available. Timing aggregation and unprinted reasoning settings are unknown. The source renders its margin of error as a percentage, so that printed value is preserved, not treated as an Elo confidence interval. Battle counts are votes per configuration, not independent tasks.",url:"https://www.designarena.ai/leaderboard?section=website&board=website",label:"Website HTML (non-agentic) / first 15 of 60",rows:packet.design.map(([rank,l,s,wins,losses,win_rate_percent,reported_moe_percent,battles,reported_time_seconds])=>row(l,s,{rank,effort:effort(l),wins,losses,win_rate_percent,reported_moe_percent,battles,reported_time_seconds})),metrics:[rating([1000,1500])],settings:{updated_at:"2026-11-30T14:16:00Z",methodology_url:"https://notes.designarena.ai/methodology/",reported_time_definition:null},snapshot:"2026-11-30",family:"designarena-website",previousId:"designarena-website-2026-11-23"});

  add({id:"vibe-code-v1-1-1-2026-11-21",name:"Vals Vibe Code Bench v1.1.1 / Functional web apps",category:"frontend",question:"Do generated applications actually pass browser tests?",tests:"Vals uses browser workflows to check that apps built from written requirements work.",matters:"This tests function, not aesthetic preference or screenshot similarity.",read:"Complete 51-model leaderboard. Vals regraded the v1.1 apps with a new browser tester, second-judge review of failures, and a requirement that all substeps pass. The applications were not rebuilt, so score differences across versions are not capability trends. The table's own date precedes the separately stated v1.1.1 release date. Cost, token count and duration are retained as Vals reports them per test, not as a cost to grade each browser check.",url:"https://www.vals.ai/benchmarks/vibe-code-v1-1-1",label:"v1.1.1 / 51 OpenHands configurations",rows:packet.vals.map(([rank,l,s,reported_usd_per_test,reported_tokens_per_test,reported_duration_per_test])=>row(l+" (OpenHands)",s,{rank,harness:"OpenHands",reported_usd_per_test,reported_tokens_per_test,reported_duration_per_test})),metrics:[pct("Functionality score")],settings:{version:"1.1.1",benchmark_release:"2026-11-23",harness:"modified OpenHands",tools:"shell, files, browser and sandbox services",source_stated_tests_per_app:"20–60 in protocol description; exact run counts not stated",max_turns:1000,max_hours:5},snapshot:"2026-11-21",publication:"2026-11-23",complete:true,family:"vibe-code-functional",previousId:"vibe-code-v1-1-carbon"});

  add({id:"healthbench-professional-chat-2026-11-23",name:"HealthBench Professional / ChatGPT deployments",category:"medical",question:"How are ChatGPT deployment configurations scored on clinician tasks?",tests:"Physician rubrics score responses to 525 clinician tasks; a second metric adjusts for response length.",matters:"An evaluation of responses, not patient outcomes.",read:"All six configurations in Table 12 of the November 23 GPT-6.2 in ChatGPT system card. The adjusted and raw scores are shown separately. Reasoning effort and exact dates for individual runs are not in the table; these are not the API or trusted-search cohort.",url:"https://deploymentsafety.openai.com/gpt-6-2-chatgpt/healthbench-professional",label:"ChatGPT card / Table 12 / 6 configurations",rows:packet.chat_health.map(([l,s,unadjusted_value,mean_response_length_characters])=>row(l,s,{unadjusted_value,mean_response_length_characters})),metrics:[pct("Length-adjusted score"),pct("Raw rubric score","unadjusted_value","raw")],settings:{cases:525,table:12},publication:"2026-11-23",complete:true,family:"healthbench-professional",parallel:true});

  add({id:"healthbench-professional-search-2026-11-16",name:"HealthBench Professional / Search-enabled configurations",category:"medical",question:"How do the two disclosed search-enabled setups compare?",tests:"OpenAI evaluated systems with search enabled at the highest reasoning effort on 525 clinician tasks.",matters:"The specialized search and clinical harness are part of the measured system.",read:"OpenAI disclosed 74.4% for Astra and a 6.3-point margin over Fable 5.2; 68.1% for Fable is derived from those rounded published numbers. This is a selected comparison, not a universal leaderboard. A separate OpenAI comparison reported API cost per scored response; those costs are not assigned to this score cohort.",url:"https://openai.com/index/more-ways-to-move-care-forward-with-chatgpt-for-healthcare/",label:"OpenAI search-enabled comparison / 2 disclosed setups",rows:packet.healthcare.map(([l,s],i)=>row(l,s,{effort:"highest available",web_search:true,score_basis:i?"derived from reported rounded score and margin":"published length-adjusted score"})),metrics:[pct("Length-adjusted score")],settings:{cases:525,search:true,validated_clinical_outcomes:false},publication:"2026-11-16",family:"healthbench-professional",parallel:true});

  add({id:"aa-robotics-sim-v01-2026-11-25",name:"AA-Robotics-Sim v0.1 / Simulated humanoid",category:"physical",question:"How do language models control a simulated humanoid after practice?",tests:"Ten tasks in Isaac Sim, with ten fresh evaluated episodes per task following five practice episodes.",matters:"The score reflects control with this harness and simulator, not physical deployments.",read:"These are the four configurations whose overall scores and fully successful episode counts are printed together in AA's introduction. Partial-credit points are not a completion rate. The source reports episode cost and agent time excluding practice; both are unavailable for Sol Max. RoboDojo-RC and Waymo remain separate physical-world evidence.",url:"https://artificialanalysis.ai/articles/aa-robotics-sim",label:"v0.1 / 4 disclosed headline configurations",rows:packet.sim.map(([l,s,successes,reported_usd_per_evaluation_episode,reported_minutes_per_evaluation_episode])=>row(l,s,{effort:effort(l),successes,reported_usd_per_evaluation_episode,reported_minutes_per_evaluation_episode})),metrics:[{...pct("Mean partial-credit score"),unit:"points / 100"},{...pct("Fully successful episodes","successes","successes"),unit:"episodes / 100"}],settings:{simulator:"NVIDIA Isaac Sim",robot:"Unitree G1",controller:"NVIDIA SONIC plus arm motion planner",harness:"Stirrup",practice_per_task:5,evaluation_per_task:10,tasks:10},publication:"2026-11-25"});

  coverage.cards.push(...cards);
  coverage.november_30_refresh={schema_version:1,checked_at:packet.checked_at,card_ids:cards.map(c=>c.id)};
  metadata.prepared_at=packet.checked_at;
  metadata.basis="New source snapshots and separate evaluation setups; earlier results retained.";
  const v=Object.values(metadata.cards);
  const families=new Map(Object.entries(coverage.familyGroups).flatMap(([key,ids])=>ids.map(id=>[id,key])));
  metadata.counts={all:v.length,plotted:v.filter(m=>m.evidence==="plotted").length,current:v.filter(m=>m.evidence==="plotted"&&m.cohort==="latest_collected").length,historical:v.filter(m=>m.cohort==="historical").length,source_only:v.filter(m=>m.evidence==="source_only").length,unavailable:v.filter(m=>m.evidence==="unresolved").length,default_families:new Set(Object.entries(metadata.cards).filter(([,m])=>m.evidence==="plotted").map(([id])=>families.get(id)||id)).size};
  return {coverage,metadata,notes,projection:{schema_version:1,checked_at:packet.checked_at,cards,notes,source_files:[src,proof],source_integrities:manifest.files}};
}
module.exports=build;
if(require.main===module){
  const out=build();
  for(const [name,value] of [["gallery-refresh-projection",out.projection],["gallery-metadata",out.metadata]]){
    const f="data/"+name+"-2026-11-30.json";
    if(process.argv.includes("--check")) assert.deepEqual(read(f),value);
    else fs.writeFileSync(path.join(root,f),JSON.stringify(value,null,2)+"\n");
  }
  console.log(JSON.stringify(out.metadata.counts));
}
