# Evaluation, deployment and final submission

[Final sprint index](README.md) · [Roadmap and time budget](ROADMAP.md) · [Canonical benchmark metrics](../../benchmarks/METRICS.md)

## Keep four questions distinct

| Question | Evidence |
| --- | --- |
| Did the assembled product get better on the same unfamiliar inputs? | Independent, paired, frozen Round 2 and Round 3 runs. Count all scheduled cases and show by-family, per-case and both-usable results. |
| Which engineering change fixed the issue? | Change one layer where possible. Fixed candidates across verifiers, fixed verifier across extraction configurations, fixed checked review across UI paths. Name exactly what was held constant. |
| Will the submitted app work in a judge’s session? | Signed-out production release checks against the actual URL, ordinary paste, acquisition of source, edit/restore, all copy surfaces, held and failed states, retry, fallback and accessible input. |
| Can a new freelancer make sense of it independently? | Separate observed sessions or explicitly automated evaluation. A scripted browser, AI rater and evaluator wearing a builder’s hat answer different questions. |

The 9 December audit and current model comparison supply baselines and known limitations. The December audit measured 20/20 completed public synthetic development requests in the tested local candidate and 66/66 mechanically matching evidence spans. The release receipt separately records signed-out checks on the deployed source. The older 12-case sealed comparison used a different baseline and failed its comparative gate. Those studies inform this design and remain separately reported. [Audit summary](../../benchmarks/runs/2026-12-09-audit/summary.json) · [Deployment receipt](../../benchmarks/runs/2026-12-09-audit/release.json) · [Round 2 sealed comparison](../08-release/evidence/sealed-comparison.md)

## Pre-register the study

**Schedule.** Target 60 cases overall with 32 valid project requests, 12 mixed messages with usable scope, and 16 clearly unrelated requests. At least eight of the unrelated texts should be close calls whose nouns or formatting resemble legitimate work. A fallback of 40 rows is 20 valid, eight mixed and 12 unrelated, including at least six close calls. Choose the full or fallback schedule before either arm gets any case or generates any output. Record family IDs and counts, requested outcome, length band, priority tags, review method and distinction between synthetic and consented/redacted inputs.

| Gold-reviewable slice | What the custodian should cover |
| --- | --- |
| Multi-service jobs | Distinct services with shared and per-service qualifiers, separate owners, dates and exceptions. Use reviewed examples outside software. |
| Long briefs | Known work early, middle and late in the original source. Forwarded fragments, exact replacement strings and digestible long examples under the existing 12,000 JavaScript code-unit limit. |
| Conditions and near misses | Paid vs unpaid, client vs builder, preview vs delivery, open vs required, one input changes one decision. Add at least one wholly complete case per important band and check no generic questions. |
| Mixed review | A genuine request alongside identifiable non-project material, including a clause that could govern valid work. Confirm the original survives and only explicitly scoped work appears. |
| Unrelated and boundaries | Direct personal advice, queries dressed in industry language, ordinary chatter and irrelevant forwarded text. Give close calls a corresponding legitimate project or mixed counterpart within the same sealed family. Do not label unusual services as unrelated merely for unfamiliar vocabulary. |

Before capture, preserve the exact source bytes, transport, adjudicated key and compatible expected outcomes. Use the [corpus custody rules](03-auditable-dataset.md#prevent-leakage-before-running-either-arm). Include source mechanism checks outside the sealed schedule for UTF-16, punctuation, stale responses, failed clipboard and present data that must suppress a question. The planned word/length, task-domain and novelty mix make the chosen schedule descriptive. It does not establish universal accuracy.

**Arms.** Use the revision named in the filed PDF, [`b9d4bc4`](https://github.com/Junaid2-7777/BriefReady/tree/b9d4bc4eddfb646e257c28da759895afea1e09ce), or its verified accounting-equivalent pinned deployment as the R2 comparator. A mutable URL is insufficient evidence of an exact revision. Reconstruct in a separate worktree with the lockfile and documented GLM/`briefready-r2-v6` configuration where the old deployment cannot be reproduced directly. Freeze one R3 candidate after developer-visible screening. Use each built product’s declared normal behavior for the headline product comparison. If serving region, provider revision or another runtime property cannot be matched, record the difference. A same-provider, one-attempt diagnostic and fixed-candidate replay support narrower explanations.

**Manifest.** Identify the study and schema versions, both commit and deployment IDs, runtime and dependency lockfile hashes, and exact prompt and response-schema hashes. Record provider, model and generation/transport configuration, including timeouts, retries, rate limits and concurrency. Name case and gold manifest digests, masked arm and schedule digest, outcome sets, missing-output handling, gates, rubric, rater method, custody, recorder and time zone. Use explicit fields for unavailable data. Keep provider keys, billing identifiers and real participant contact details out of all artifacts.

**Comparability.** Submit identical text through each build's own HTTPS or isolated HTTP handler with the same validated transport. Record browser LF normalization where relevant and audit the raw API CRLF preservation separately. Randomise within pairs and interleave order across shared operating periods where possible. Keep all results from one schedule together. A failed attempt belongs in the report even if automatic repair or a later dedicated retry succeeds. Run-mode details distinguish no-model routes from inference. A run with 60 two-arm scheduled inputs can produce up to 120 terminal outcomes and, where both versions allow at most one repair, up to 240 model attempts before a separate sentinel or rerun. Use the same throughput guard and observe the existing Adaption quota. Estimate budget from actual observed usage and current prices, and reserve capacity for the judge path.

**Existing runtime limits.** The repository defaults to a 40-second inference budget and a 5,000-token completion cap per attempt. The handler has a 55-second overall deadline and requires ten seconds remaining before an eligible repair. The Vercel review function has a 60-second duration configuration. Record effective deployed values. A second pass must use the original deadline and the same attempt limit. Schedule conservatively if long replies hit it often. For scheduling, allow up to 110 minutes for 120 sequential application calls at the configured 55-second deadline, plus harness and grading time. The severity and coverage gates use actual outcomes even when the run exceeds planned speed. [API bounds](../../src/server/api.ts) · [Provider defaults](../../src/server/adaption.ts) · [Vercel configuration](../../vercel.json)

## Capture and adjudicate

1. Verify the installed baseline using historical public controls. Name the tested revision and product configuration. Resolve harness, incompatible build or auth problems before the sealed inputs are supplied. Existing evaluation scripts send `{text, revision}` and expect `review`. Keep the R2 arm on its legacy contract. A release testing active R3 relevance must send `intake: "v1"` and validate a tagged outcome. Preflight one R3 public receipt for each enabled result type, including an HTTP 200 hold when enabled, with independent input-retention checks. An unplanned legacy response or malformed hold is a harness/integration error. If the candidate deliberately uses legacy-only fallback, freeze and record the legacy shape before capture. Score zero holds for that configuration and disclose limited intake delivery. Use fixed text and mock or captured responses for deterministic checks separately. [Current evaluator](../../scripts/evaluate-public.ts) · [Negotiated contract](02-input-relevance.md#api-and-extractor-contract)
2. Batch the prescheduled pairs with a seeded order and mask. Write one attempt row per physical request and one terminal row per case/arm. Record valid review, held, application error, provider error, transport failure or skipped with reason. A local response that never calls a model remains a scheduled product result. Capture initial and final user-visible latency and token usage where available.
3. Preserve the native review object and export projections. Derive the graded text views with compatible output fields. Keep stable identifiers for review surface and line index. For held states retain the reason/outcome without generating a fictitious export. Do not manually improve an export, choose among repeats, or suppress a weak result.
4. Give masked exports and accepted keys to an independent rater. Score the qualifying clause, explicit atom, allowed question meaning and final export. Where possible double-grade the critical scenarios and a prespecified sample of other bands, including failures. Preserve both original grades, reasons, adjudications and the output mask. If the rater is an AI agent, disclose that. If the output’s style leaks its arm, note that limitation.
5. Conduct a separate native-evidence audit. Check each required sourced record across every usable R3 review, the correct occurrence, correct source ID, half-open UTF-16 offsets, enclosing clause and meaning. Confirm alternate builds and manual edits stay attributable. A mechanical offset check does not establish semantic support.
6. Publish results in the frozen frame. List all missing and blocked rows. If provider settings or a deployment change mid-run, record the interruption and the replacement run under new IDs. After unblinding, case-specific fixes become development work. A post-fix confirmatory claim needs a genuinely fresh blind run. If it cannot fit, label the patched release smoke separately from sealed results.

### Prepare the comparison runner before the freeze

The existing public evaluator compares BriefReady with a plain or strong prompt. Reuse its execution and export logic where possible. By H16, preflight separate R2 and R3 endpoints on public controls with distinct revision, port or immutable deployment IDs. By H32, validate both manifests, response contracts, sample mask, scheduling rate, report generation and recovery using synthetic public inputs. Make sure the runner never records a heading or HTTP status alone as evidence of a usable review. [Public benchmark evaluator](../../scripts/evaluate-public.ts) · [Existing trained-model comparator](../../scripts/compare-trained-extractor.ts)

Capture one application-request row on every call, including its terminal state and any returned attempt count, aggregate usage and first-failure field. Detailed physical calls are separate, optional private evidence from existing or proposed test transport instrumentation. If an unchanged R2 endpoint exposes only aggregates, record that evidence and mark finer details unavailable. Do not infer a trace per model call from a summarized review response.

Use explicit terminal distinctions for reviewed project, reviewed mixed, reviewed legacy or unclassified, clear hold, needs-context hold, application/technical error and missing. A hold on any valid or mixed case counts as a false hold. Only a clear unrelated or social-only disposition earns off-topic catch credit. Review legacy results through their actual verified scope and retain typed held/error status in the paired records.

Hash a separate **gold-reviewable-only** projection for the existing scope scorer. Match its key and arm map exactly to the 44 or 28 applicable cases and include scope pairs only when both members are reviewable and keyed. The full 60 or 40 schedule remains the canonical intake and end-to-end disposition receipt, with unrelated unsupported-claim audits and cross-class near-miss pairs. Retain linked identifiers so a reviewer can reconstruct both views and detect a dropped case. [Score runner and schema](../07-execution/benchmark-score.py) · [Benchmark protocol](../07-execution/benchmark-protocol.md)

#### Reconstruct a comparable local baseline

Use Node 24 and the committed package lock in two isolated checkouts. Take R2 from the PDF-named SHA and R3 from the candidate SHA. Record the actual executable version, `git rev-parse HEAD` and whether pre-built artifacts exist before building. The normal production server is available in both revisions. Set provider config using authorised process environment or the existing private secret flow. Keep secrets out of checkout copies and all receipts. Start loopback processes on separate ports, for example 4173 and 4174. The commands below apply to one isolated checkout and one shell.

```powershell
npm ci
npm run build
$env:BRIEFREADY_HOST = '127.0.0.1'
$env:PORT = '4173'
npm start
```

Open `/app` and `/api/health` on each stated origin. Check the action and ready status and verify the bound origin points to the expected process. The health signature provides provider/model/extractor as reported by that deployment. Use the independent checkout or deployment trace for Git identity. Stop both processes when done. No live call is needed to confirm the API can return health or to validate a controlled synthetic fixture. The real provider path requires its own synthetic canary before the sealed schedule. [Local entry point](../../server.ts) · [Health and reviews API](../../src/server/api.ts)

If no provider credential or matching historical endpoint is available, still check code, transport and fixed-candidate behaviour with known public fixtures. Record the reconstructed checkout and historical published receipt as separate evidence. Mark the comparator unavailable in the planned study and report deterministic replay under its own run type.

### Metrics and failure accounting

| Measure | Calculation and interpretation |
| --- | --- |
| Usable review coverage | Usable terminal reviews over 44 gold-reviewable cases, or 28 in the fallback. Show first-attempt and terminal counts. A hold on a valid or mixed case counts as noncompletion, as does an unusable partial review. Do not add correctly held unrelated cases to the accuracy numerator. |
| Explicit scope retention | Unique keyed atoms retained with essential modifiers divided by all reviewable keyed atoms on the schedule. A failed review retains zero. Count an omitted or materially weakened quantity, actor, phase, guard or exception as a missed atom. Also report separate accounting for confirmation, exclusion, contextual and ownership mistakes. |
| First-question usefulness | Among prescheduled cases with at least one accepted first decision, score the first visible question only. It must address an allowed decision, remain neutral and be answerable. A missing or leading first question or a failed review scores zero. An empty accepted set gives a separate complete-control test. |
| Unsupported commitments | Count distinct propositions once across the brief and checklist within a case. Also count affected lines and case incidence. Treat materially misleading actor, date, guard or phase as an error even where related words appear in the source. A failure emits zero claims and receives missed scope and noncompletion. Off-topic invention is tracked against the separate unrelated schedule as well. |
| Intake behavior | For gold project, mixed and off-topic inputs, show each declared outward outcome including ambiguous pass-through, held, accepted and technical failure. Give false-hold denominator for valid and mixed, hold precision and off-topic recall, reviewed mixed preservation and reroute recovery. Do not condition the claimed recall on requests that happen to complete. |
| Trace and user action | Exact source spans passed / spans inspected, semantic support passed / reviewed sourced records, complete controls passed / scheduled, mutation pairs passed / scheduled, and live judge path steps passed / scheduled. Classify errors by first bad layer. |
| Time and provider use | Latency p50/p95 at the declared scope, size and concurrency, separate cases with retries, local vs provider, failed vs successful, and cold vs warm where observed. Use nearest-rank `ceil(p × n)`. Record calls, tokens, run budget and actually settled credits separately. |

For paired outcomes give both arm numerators and denominators, net change, gross improvements and gross regressions. Report per-band and family influences even if an aggregate improves. Run leave-one-family-out sensitivity, omitting both members of every pair or sibling group. If useful, report a paired bootstrap range resampling scenario groups with the two outcomes kept together. Treat it as descriptive for the sampled families and use counts if the class is rare or groups are few. Reserve causal claims for the controlled ablation, and make no universal or event-ranking claim from this hand-picked benchmark. [Pairwise evaluation](https://aclanthology.org/2021.acl-long.179/) · [Paired resampling method](https://aclanthology.org/W04-3250/)

The [optional whole-request count](JUDGING-STRATEGY.md#make-every-job-count) combines the existing case grades to show how often all applicable checks pass together. Prespecify it for both arms or leave it out. Keep the [unaided handoff observations](JUDGING-STRATEGY.md#observe-a-first-use-without-coaching) separate from graded model outputs.

### Qualification gates

These are engineering decisions planned now and recorded before capture. The event’s official scoring is independent. The acceptance rules for a proposed extractor replacement remain more demanding than a feature-level observation. [Benchmark metrics and model gate](../../benchmarks/METRICS.md)

| Decision | Planned gate |
| --- | --- |
| Prove broader accuracy | Every scheduled row is accounted for. R3 completes at least 95% of gold-reviewable cases, or at least 42/44 or 27/28, and completes no fewer than R2. Full-schedule scope retention strictly improves, with no aggregate first-question or unsupported-assertion/line regression. Aim for five additional retained atoms in at least two independent families. Publish band losses and complete-case comparison. [Exact acceptance](01-broader-accuracy.md#acceptance-and-release-gates) |
| Enable hard off-topic holds | On the normal terminal product schedule, require zero valid or mixed false holds across 44 or 28 reviewable cases and at least 14/16 or 11/12 clearly unrelated cases explicitly held. Require all mandatory precision pairs and exact edit recovery. Report first-attempt dispositions separately. Verify mixed coverage and valid scope remain protected when relevance is inconclusive. [Exact acceptance](02-input-relevance.md) |
| Enable automatic mixed filtering | Require at least 10/12 or 7/8 gold mixed inputs identified and usable, with every supported mixed case eligible. Matched on/off traces must show no lost governing scope or invented commitments caused by excluded text. If filtering fails, use full-source verification. Keep only those mixed-state behaviors whose controls independently passed. [Mixed-case guarantees](02-input-relevance.md#preserve-original-text-and-mixed-scope) |
| Publish dataset and replay | Meet the dataset-growth and reviewed-stem targets or report the shortfall. Produce reproducible version and digests, independent held-out custody, exact provenance, old and new failure captures, and labelled negative results. Treat provider training as a separate decision. [Dataset gate](03-auditable-dataset.md#exit-criteria) |
| Activate contextual lookup | Entire opt-in, citation, stale-source and isolation gate passed on controlled outcomes and a real-source check. It is valid to retain a disabled pilot and document the evaluation. [Lookup gate](05-public-source-pilot.md#evaluation-plan) |
| Promote candidate release | No known material unsupported conclusion on held-out or critical controls, no native evidence-location defect, all complete, paired, edit/copy, recovery and narrow-browser controls pass. Aim ≥19/20 ordinary first-attempt successes and successful p95 ≤15 s on a declared warm serial sample if capacity permits. A separate load or cold regression must be measured separately to support those claims. |

When an unqualified model or feature is rolled back, report the exact surviving revision and repeat the affected normal-path tests. Keep the frozen gates and report the actual verdict, limitations and remaining work.

The Round 3 product comparison uses its own gates and includes the new intake dispositions. The earlier same-model plain-prompt benchmark required every pair to be usable and strictly lower unsupported counts for its superiority claim. The model-replacement gate likewise requires complete paired reviews on its separately frozen model schedule. A Round 3 product run reaching its 95% review threshold neither repairs the earlier failed comparison nor qualifies a new model on its own. [Canonical metrics and comparison decisions](../../benchmarks/METRICS.md#the-two-quality-gates)

For example, **illustrative only**, if R2 completes 40/44 reviewable cases and R3 completes 43/44 with one valid brief incorrectly held, the latter meets the accuracy completion threshold. Its scope and first-question results still need grading, and the hold gate fails. Keep useful extraction fixes if their own controls pass, and rerun the candidate with that intake path disabled or narrowed. Report the frozen full result as tested. Publish separate evidence for the revised release and reserve “held out” for a genuinely fresh prescheduled retest.

Record one capability line in the run manifest and the release receipt for each of the scope extraction changes, negotiated intake, hard holds, mixed filtering, model selection and lookup. Mark each enabled, disabled or unavailable and link the controlling evidence. A candidate feature that falls back occupies its own row in the final report. This keeps the public deployment, test path and submitted claims in agreement even if the final build uses fewer features than the frozen candidate.

## Release and rollback runbook

1. **Build and verify from clean source.** Read the [repo commands](../../package.json) and [benchmark runbook](../../benchmarks/REPRODUCE.md). Run install with the lockfile, typecheck, unit/server checks, mutation and fixed replay, then production build and controlled browser checks. Before live traffic verify origin, effective model, app settings and rate limits by non-sensitive health and the actual API route. Record versions and output paths. Avoid reporting test count increases as feature efficacy.
2. **Exercise faults without depending on the live model.** Simulate invalid output, downstream timeout, interrupt A then make B succeed, clipboard denial, quarantine of malformed scope, and fallback rendering. Original draft remains accessible. A typed hold means the text was classified. Provider or server failure has its own message and retry policy. Make these distinctions visible and use the shared review projections after editing.
3. **Check usability and access.** At 320 CSS pixels, at a large viewport and by keyboard, reach original evidence, return focus, revise a held request, edit/restore and copy. Verify announced status, no unnecessary focus steals, and clear fallback. Include a second browser if available. Structured user feedback can use three unaided goals on fictional requests, time to first defensible export, questions asked, observed misclassifications and success with denominators. [W3C reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [W3C status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
4. **Verify deploy and recovery state.** Pin a known-good release ID and record deployment, build commit, environment-variable names and routing flag state. Keep provider credentials on the server. Preview protections can be useful privately and must not block the submitted route. Run the signed-out smoke against the exact production URL after promotion, including a live provider-backed request and a model-free control. Compare clipboard text and health signature against the candidate receipt.
5. **Re-check if production moves.** A critical failure in normal use or a material unsupported export triggers rollback to a previously verified release or disabling a proven isolated feature. Confirm the prior deployment is eligible under the project’s Vercel plan. A rollback can restore older environment settings, and promoting a preview can rebuild. Recheck effective settings, deployed identity and public aliases, then run the signed-out suite and update the final packet and measurement labels. Preserve failed release evidence privately and expose an appropriate synthetic witness. [Vercel rollback](https://vercel.com/docs/instant-rollback) · [Deployment promotion](https://vercel.com/docs/deployments/promoting-a-deployment)

### Ordinary-use checks

Run these checks during F-07 and repeat them on the release selected for submission. The [14 December notice](README.md#round-3-organiser-update) names the situations. The expected behaviour below follows BriefReady’s [session and review contract](../07-execution/build-contract.md#interface-and-reliability).

| Try this without a walkthrough | Expected behaviour |
| --- | --- |
| Open the blank workspace signed out. Try whitespace, then paste an oversized message over a valid draft. | Empty input cannot start a review. The size warning explains what to change. The existing draft survives without silent truncation. A valid replacement can be submitted. |
| Refresh while waiting, then repeat after editing a ready review. | A full reload clears the in-memory review and edits. No automatic resubmission, stale export, late result or stuck spinner appears. Start a fresh review successfully. Check the separate in-tab Back behaviour independently. |
| Double-click Review or press the submit shortcut twice while a review is pending. Then intentionally submit the same text again after completion. | Only one application request starts while pending. Count any bounded server repair separately. A later deliberate review works and binds to the current revision. |
| Copy twice, edit, then copy again. Interrupt a review, retry, then start a different request. | Every copy reflects the current saved state. On clipboard denial the manual copy text matches. Retry retains the draft. Earlier results and feedback cannot overwrite the next job. |

Record the release, input, steps, expected and actual outcome, and failure count over attempts. Fix a failed journey and rerun it alongside the original paste, evidence, edit, copy and retry controls. Keep the first failure and the retest in the evidence. Remove or disable unfinished paths that cannot be made reliable and disclose each limitation.

### Judges’ proof map

| Official criterion | Points | Best packet evidence |
| --- | ---: | --- |
| Completeness of the product | 25 | One clear paste-to-export journey and a result that can be edited and copied. Completed-feature inventory and explicit limits. |
| Three improvements delivered | 20 | Exact filed declarations, a numbered, dated evidence locator for each, paired before/after behavior and an independently auditable corpus/replay. Show the lookup pilot status with its gate. |
| Reliability under normal use | 20 | Signed-out results for empty and bad input, refresh, repeated actions, retry, stale responses and copy consistency. |
| Usability and real-world fit | 20 | Neutral first question and readable evidence, hold-and-revise flow, keyboard/narrow test and, where available, observed unaided outcomes. |
| Documentation and roadmap | 15 | Fresh-clone result using only the README, deployment revision, test and data instructions, provenance, contributions and a reasoned roadmap. |

The [14 December organiser update](README.md#round-3-organiser-update) confirms these five weights, totalling 100 points. Follow its leader-only filing rule for Round 3. [Event scorecard record](../01-event/rounds-and-rules.md#round-3--the-finish) · [Official event page](https://wecodecoders.in/events/codeelitepune)

### Suggested independent walkthrough

1. Open the submitted workspace in a private browser. Paste a fresh mixed-service project with a quantity, a client dependency, a separate date and a second-phase exclusion. Navigate from each scope item back to its source. Copy the builder checklist and check that the restriction survives.
2. Paste an unrelated purchase-advice request, then replace it with a project for a similar subject. Observe hold, revise and valid review in the same workspace. Add an unrelated sentence to the valid brief and verify its scope is still usable.
3. Open an audited corpus release and choose a public failure witness. Inspect the expected and actual behavior on both revisions, the normal conditions used and the known remaining gap. If the lookup pilot is public, verify the source/date and repeat the copy before and after. If disabled, view the pilot’s measured outcomes.
4. Use a complete microjob as a control. No unnecessary question should appear. Try a stronger edit and confirm that its wording remains separate from evidence-backed commitment.

## Filing packet and evidence records

**One submission for Team Crashout, filed by team leader Junaid Ahamed.** Members do not submit separately. Check all eight items against the official Round 3 filing instructions before sending. Target **16 December 2026 at 21:59 IST** (H70). All eight must arrive before **23:59 IST that day**. A missing item cannot be supplied afterwards.

| # | Required item | Verify before filing |
| --- | --- | --- |
| 1 | Final working project link | Open the submitted URL signed out and complete an unfamiliar request without a walkthrough. Match the deployment to the tested revision. |
| 2 | Final source-code repository | Confirm public access. From a clean clone, use only the README to install, start and review the local example. Verify the provider setup instructions separately without publishing credentials. |
| 3 | Final product PDF | Open the final file signed out. Check the required format, feature status, limits and evidence links. If any promised improvement is genuinely impossible, name it, explain why and state exactly what was completed. |
| 4 | Complete list of features built | Match every listed feature to a working action on the release. Separate inherited functionality, completed changes and disabled or unfinished work. |
| 5 | Technical architecture and implementation summary | Trace a paste through intake, extraction, clause checks, edits and exports. Identify model, services, data sources, privacy boundaries and any lookup decision. |
| 6 | Improvements completed after Round 2 | Account for each of the [three original declarations](README.md#what-we-filed) with status, before/after evidence and limitations. Report the dataset and pilot outcome separately within the third. List other fixes separately. |
| 7 | Testing details | Include the tested release, journeys, ordinary-use checks, benchmark denominators, failures, fixes and retests. Distinguish automated results from unaided human observations. |
| 8 | Product roadmap and future development plan | Link the next priorities to observed problems, describe the next test and explain what remains deferred. Use the [product backlog](FURTHER-IMPROVEMENTS.md) to select credible next steps. |

**Supporting disclosures.** Include Junaid’s actual contribution, reused components, significant AI assistance and training provenance in the PDF and any applicable form fields. Keep the feature list, technical summary and results consistent with the surviving build after any rollback.

**Receipt.** Save the organiser’s acceptance page or message, exact answers, public links, timestamp, PDF digest and release revision privately. A saved draft or seat confirmation does not establish final submission.

Public report locators should expose synthetic or appropriately consented/redacted examples only. Private run receipts can add administrative confirmation and sealed-case assets as needed. A report of a completed technical check, a public artifact, filing acceptance and finalist ranking are separate events.
