# Lab · AI benchmark gallery

A source-backed gallery of **103 individual cards**, grouped into **69 benchmark and model-report families with real graphs** in the default view. Cards span standard tests, community projects, frontend development, games, medicine, physical systems, workplace agents, long context, audio, video and languages. Related versions and setups have selectors; older direct URLs remain usable. Nine guides without admitted graphs and 52 additional research candidates stay in compact directories.

The page preserves all **20 original discovery records**, their 51 URLs and 30 null metric definitions. The original **18 result rows and seven graph views**, 340 standard rows, frontend packet and expanded community source records remain unchanged. The new coverage input adds 319 primary rows, 81 selected first-wave observations and 1,392 RuneBench skill summaries for 87 configurations. No global score, cross-benchmark rank or missing-value zero is introduced. Selected cohorts are clearly incomplete, and source review dates remain separate from publication and evaluation dates.

The [November 30 source refresh](docs/benchmark-refresh-2026-11-30.md) adds fresh frontend preference snapshots, Vals v1.1.1 functional browser results, two separate HealthBench Professional cohorts, and a simulated humanoid benchmark.

The [November 2 AA and RoboDojo-RC follow-up](docs/BENCHMARK-FOLLOWUP-2026-11-02.md) adds Carbon Medium to a current AA v5 selection and a separate real-robot partial-progress comparison.

The [November 2 source refresh](docs/BENCHMARK-REFRESH-2026-11-02.md) adds a dated DesignArena Website preference comparison, the October 30 Vals Index v2.2 table and separate LADDER robotics cohorts, with uncertainty and source-specific cost limitations.

The [Carbon and AA v5 update](docs/GEMINI-CARBON-AA-V5-2026-10-28.md) adds separately sourced Carbon results, a current AA v5 comparison for 29 collected configurations, an October 27 Arena Frontend selection and Vals functional web-app evidence. Earlier index versions remain separate and numerically incomparable. Carbon is in a restricted rollout; missing medical and physical-world evaluations remain unavailable.

The [October 26 refresh](docs/BENCHMARK-REFRESH-2026-10-26.md) adds 31 rows in three separate views: the first 20 of 151 configurations in Arena Frontend's October 22 preference table, five October HealthBench Professional model columns with adjusted and raw metrics kept separate, and six October MentalHealthBench deployment columns. Earlier snapshots and effort configurations remain accessible; exact run dates and measured costs remain unknown.

The [October 19 Frontend and source refresh](docs/BENCHMARK-REFRESH-2026-10-19.md) adds a dated 20-row selection from WebDev Arena's October 18 Frontend table, retaining its complete October 8 cohort. It also rechecks Design Arena, Design2Code, browser function benchmarks, driving, robotics and medical protocols without inventing new scores. The [Gemini 4 Argon update](docs/GEMINI-4-ARGON-2026-10-15.md) adds separate Google and AA report views and selected cohorts on existing charts; source review and all hosted checks passed at [`a4e0560`](https://github.com/Pazneria/lab/actions/runs/38788521443), with final publication-revision checks linked through [PR #79](https://github.com/Pazneria/lab/pull/79/checks). The October 12 refresh passed cloud generation, source review and all static and browser regressions at revision [`6b79810`](https://github.com/Pazneria/lab/commit/6b79810ef45589a3f2f59e77251daa293f9ab97b) in [validation run 38280533607](https://github.com/Pazneria/lab/actions/runs/38280533607). The October 12 refresh was published through [PR #75](https://github.com/Pazneria/lab/pull/75). See [the refresh data and validation note](docs/BENCHMARK-REFRESH-2026-10-12.md). The earlier October 5 coverage remains preserved. Archived research packets and exact source hashes support the displayed cohorts. See [the combined coverage draft and narrow security review](docs/COVERAGE-DRAFT-2026-10-05.md). The external homepage, room and infrastructure remain outside the change.

See [catalog audit and pending evidence](docs/CATALOG-AUDIT-2026-10-05.md),
[gallery integration and scoped security review](docs/GALLERY-INTEGRATION.md),
[current refresh and renderer review](docs/CURRENT-GALLERY-INTEGRATION.md),
[original result validation](docs/RESULTS-INTEGRATION.md), and
[catalog provenance](docs/CATALOG-INTEGRATION.md).

## Pages and data

- `walkable-3d/`: Jordan's personal walkable-scene benchmark, with static previews,
  isolated on-demand entry loading, local preferences, and a separate grading notebook.
  See [preservation, security, entry admission and validation](walkable-3d/README.md).
- `benchmarks.html`: stable visual gallery, category/search filters and score-graph filter.
- `index.html`: stable root gallery, used by the 3D room’s benchmark station.
- `results.html?benchmark=hle-diamond`: interactive detail page for any card.
- `catalog.html`: retained full research index with status/setting filters.
- `results-technical.html`: retained original three-benchmark result explorer.
- `data/catalog.original.json`: parent-supplied original discovery input.
- `data/results.original.json`: original 18 rows, protocols, sources and graph configurations.
- `data/results-rune-evidence.json`: numeric-only validation evidence for 720 samples and clocks.
- `data/standard-benchmarks.original.json`: archived first 30-row standard cohort input.
- `data/gallery-current-2026-10-01.json`: 22 current and historical source cohorts.
- `data/community-expanded-2026-10-01.json`: complete expanded community records.
- `data/gallery-renderer-contract-2026-10-01.json`: reviewed dated renderer contract.
- `data/gallery-notes.json`: separate editorial explanations; no research values.
- `data/gallery-metadata-2026-10-05.json`: derived evidence availability, cohort history and date semantics.
- `data/gallery-renderer-contract-2026-10-05-audit.json`: earlier status/date contract.
- `data/coverage-renderer-contract-2026-10-05.json`: combined draft renderer contract.
- `data/coverage-research-2026-10-05/`: reconstructed parent research, pinned text/CSV sources and provenance.
- `assets/coverage-graphs.js`: local signed-score, typed-unit and cost/time chart renderer.
- `assets/gallery.js`, `assets/gallery.css`: text-safe gallery/detail implementation.
- `assets/results.js`, `assets/results.css`: shared validated original chart renderer.
- `assets/catalog.js`, `assets/results-data.js`, `assets/gallery-data.js`: generated projections.

The site uses local scripts, SVG/DOM graphs and system fonts. It needs no package
installation, backend, account or external runtime resource. No evaluations or
paid API runs are performed. Direct file previews work; with JavaScript disabled,
original JSON and source interpretation remain available.

## Preview and generation

Open `index.html` directly or serve the repository on loopback:

```powershell
python -m http.server 5188 --bind 127.0.0.1
```

Visit `http://127.0.0.1:5188/`. Regenerate and validate the static data:

```powershell
node scripts/build-catalog.cjs --check
node scripts/build-results.cjs --check
node scripts/build-coverage.cjs
node scripts/build-gallery-metadata.cjs
node scripts/build-gallery-refresh-2026-10-12.cjs
node scripts/build-gallery.cjs
```

The gallery builder asserts archival checksums, exact cohort counts and source
relationships, including HLE partition/tool membership and null generic cost/time.

## Validation

Playwright and axe-core are developer-only tools, not frontend dependencies.
Use existing installations through `LAB_PLAYWRIGHT_MODULE`, `LAB_AXE_SCRIPT` and
optional `LAB_BROWSER_CHANNEL=msedge`. If needed, install them separately from the
site with lifecycle scripts disabled. Tests launch and close their own headless
browser; they do not interact with existing desktop sessions or apps.

```powershell
node tests/verify-coverage.cjs
node tests/verify-ranking-order.cjs
node tests/verify-gallery-navigation.cjs
node tests/verify-gallery-selection.cjs
node tests/verify-deployment-routing.cjs
node tests/verify-real-catalog.cjs
node tests/verify-ui.cjs
node tests/verify-results.cjs
python tests/verify-static.py
```

The coverage command checks the expanded gallery, exact values, signed axes, cost/time bases, exclusions, version controls and mobile/accessibility behavior. The ranking command checks best-to-worst ordering for every renderer and selected metric, including signed scores, stable ties and missing values. Higher-is-better scores descend; lower-is-better error and adverse-outcome rates ascend. StationeryBench ordering stays within each task. Time series retain chronological sample order, and scatterplots retain their two measurement axes; their tables use the labeled outcome score. Unknown directions keep native source order and disclose that the preferred direction is not established. Sorting describes reported observations within the displayed cohort and does not establish a controlled or cross-benchmark ranking. The older gallery/current/audit scripts describe previous fixed-size renderer contracts; the combined coverage contract supersedes their old card-count expectations.
The navigation
command checks Back/Forward, repeated view switches, filter/scroll restoration,
reload, direct links, keyboard, touch and the storage-disabled fallback. The selection
command checks that filters and Show all clear hidden result details, preserve visible
selections, and reset details when changing cohorts or graph settings. The deployment
routing command checks the retained catalog and results pages and verifies that
the gallery and detail pages are rejected as substitutes. The next three commands
retain regression coverage for the original research renderers. Reports and
screenshots go to ignored `evidence/`. The existing source-response report retains
the BARN certificate failure; no warning is bypassed. Functional and scoped
security checks are not a security certification.

## Publication

The selected repository is `Pazneria/lab`, with its existing `main`/root legacy
GitHub Pages workflow at **https://pazneria.github.io/lab/**. Publish tested,
reversible commits through a pull request after fetching and preserving remote
work. Publish the October 12 refresh only after final-revision checks pass and current main is reconciled. This change owns the benchmark UI/data; homepage and the separately owned
3D `lab-space` room remain outside its scope. The homepage’s Lab link opens
`lab-space/`; that room’s benchmark station opens the root gallery. Preserve
both destinations and the additional `benchmarks.html` route.

After deployment, run the same browser checks against the live site:

```powershell
$env:LAB_GALLERY_BASE='https://pazneria.github.io/lab/'
node tests/verify-gallery.cjs
node tests/verify-gallery-audit.cjs
```

Live mode also compares 15 served files to the exact checked-out Git commit.
Confirm the Pages build head and successful workflow separately; capture those
receipts with the merge and browser evidence. Library provenance remains
parent-supplied input, not successful Windows materialization. The failed transfer
helper has not been retried or modified.
