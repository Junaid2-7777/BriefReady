# BriefReady benchmarks

[Try the signed-out app](https://briefready.junaidahamed.cv/app#class-booking) · [Judge guide](../docs/final-sprint/JUDGE-GUIDE.md) · [Product PDF](../docs/final-sprint/submission/README.md) · [Interactive results](https://briefready.junaidahamed.cv/benchmarks#quality-follow-up) · [Reproduce](REPRODUCE.md)

## Start here

**Production on 14 December 2026 uses guarded contextual intake and the opt-in GOV.UK calendar.** The app explains standalone holds, preserves the draft and accepts a proposed unrelated passage only after classification and evidence verification. The first contextual experiment and the independent release confirmation have their own receipts. [Current release configuration](runs/2026-12-14-quality-follow-up/publication.json) · [Three filed improvements](../docs/final-sprint/FILING-AUDIT.md)

| Question | Result | Inspect |
| --- | --- | --- |
| Can someone complete a review signed out? | 24/24 checks passed on publication `2e43f03` from application source `f9310eb`. Fourteen app checks included standalones, closed jobs and mixed reviews. Nine scorecard checks covered navigation and 28 archived receipts. One check covered the live calendar. | [Current release receipt](runs/2026-12-14-quality-follow-up/publication.json) · [Live scenarios](../e2e/live.spec.ts) · [Scorecard checks](../e2e/benchmarks.spec.ts) |
| Does the workflow recover from interruptions? | 178 unit and service tests and 46 controlled Chromium checks passed. The tests caught all 8 deliberately seeded faults. Coverage includes retries, stale responses and denied clipboard access. | [Current release checks](runs/2026-12-14-quality-follow-up/publication.json) · [Browser controls](../e2e/review.spec.ts) · [Faults](../scripts/mutation-test.ts) |
| What can guarded intake recognise? | After repairs, 22/22 known examples passed. It held 12/12 standalone messages, held 0/10 genuine projects and asked a tailored question on 4/4 sparse projects. | [Original 20/22 and replay](runs/2026-12-14-request-intake/targeted-b-README.md) |
| Did the calendar change any scope? | All 9/9 controlled comparisons preserved rendered and copied outputs. The hosted check used one date in England and Wales and made zero model calls. | [Fixtures and counts](runs/2026-12-14-bank-holidays/receipt.json) · [Hosted check](runs/2026-12-14-bank-holidays/release.json) |

These are application and browser checks. Unaided first-time use by freelancers and time saved on real estimates remain unmeasured.

## Current scorecard

The website highlights measured gains, largest first within each scorecard, and puts unchanged outcomes after gains. The full project JSON and study receipts retain every result and qualification decision. [Benchmark highlights](https://briefready.junaidahamed.cv/benchmarks) · [Complete archive](https://briefready.junaidahamed.cv/benchmarks/agent.json)

Short indirect requests now reach standalone screening even when the source lacks a standard question cue. On ten fresh blind cases, typed holds rose from **0/4 to 4/4**, extraction calls fell from **14 to 10**, and scope stayed at **18/18** with zero false holds. The candidate passed **18/18** frozen gates. [Standalone screening qualification](runs/2026-12-14-quality-follow-up/standalone-bypass-holdout.json)

The released contextual intake passed **18/18** frozen gates on 14 fresh messages. It kept all **33/33** explicit requirements and raised correct standalone holds from **0/6 to 5/6** and exact safe mixed reviews from **0/4 to 2/4**. The separate closed-work panel passed **13/13** gates. The current release also includes the affirmative-grant fix, which passed **15/15** gates on a five-case panel. All four matched usable pairs retained the same scope. The candidate recovered the remaining baseline failure with one additional extraction call. [Latest follow-up](runs/2026-12-14-quality-follow-up/README.md) · [Website scorecard and metric directions](https://briefready.junaidahamed.cv/benchmarks#quality-follow-up)

The deployed mixed-intake follow-up passed **19/19** gates on its own 11-message panel. Exact safe mixed reviews rose from **1/5 to 3/5**, and complete controls rose from **3/5 to 4/5**, with no paired loss of scope. [Sealed mixed-intake qualification](runs/2026-12-14-quality-follow-up/same-call-relevance-follow-up-holdout.json)

## Scope retention and intake follow-up

The [follow-up](runs/2026-12-14-scope-retention/README.md) pairs candidates with the guarded Round 3 incumbent on two separate 40-case holdouts. On the second set, useful first questions rose **11/21 → 18/21**, typed unrelated holds **2/12 → 8/12**, and safe mixed reviews **0/8 → 3/8**. No governing passage was masked on the 20 cases that tested one. Both candidates missed their rollout gates. The standalone scripted verifier checks support the narrower fixes that accompany the guarded release. [Live results](https://briefready.junaidahamed.cv/benchmarks#scope-retention)

## Two held-out comparisons

Each study used **40 new synthetic requests** against both the filed Round 2 application and a candidate. Every set contained 20 projects, 8 mixed messages and 12 unrelated inputs. All **160/160** submissions reached a terminal outcome, including failures. No HTTP 429 responses occurred under the serial schedule. Compare each candidate with the baseline in its own column. The cases and keys differ between columns.

| Measure, Round 2 → candidate | [Two-stage](runs/2026-12-14-routed-qualification/holdout.json) | [One-call](runs/2026-12-14-routed-qualification/holdout-one-pass.json) |
| --- | ---: | ---: |
| Usable project or mixed review | 18/28 → 22/28 | 23/28 → 24/28 |
| Explicit requirements retained | 104/144 → 118/144 | 149/204 → 134/204 |
| Useful first question on eligible requests | 4/20 → 7/20 | 7/23 → 8/23 |
| Complete requests handled correctly | 5/8 → 6/8 | 4/5 → 2/5 |
| Unrelated inputs correctly held | 0/12 → 12/12 | 0/12 → 10/12 |
| Mixed requests safely filtered | 0/8 → 4/8 | 0/8 → 5/8 |
| Distinct material unsupported commitments | 2 → 0 | 6 → 5 |

Both candidates had **0/28 false holds**. Both missed the 27/28 usable-review target and the 7/8 safe-mixed target. The two-stage candidate retained 14 more requirements overall, with a one-item advantage on the 18 jointly usable reviews. The one-call candidate met the provider-call budget but retained fewer requirements than its baseline. Neither qualified. [Paired results, latency and limitations](runs/2026-12-14-routed-qualification/README.md)

## Inspect the 288 public examples

| Corpus | What it contains | What the scripted check found |
| --- | --- | --- |
| [v2](corpus/v2/README.md) | 144 labelled messages in 36 groups. Separate sets of 72 development and 72 potential training examples. | [Development replay](corpus/v2/replay.json) passed 36/72 mechanical checks in review-only mode and 72/72 with the supplied relevance labels enabled. With labels, 18/18 mixed outputs matched the project alone. |
| [v3](corpus/v3/README.md) | 144 development messages across 36 more groups and 31 fields, including software, architecture, vehicle procurement and general services. | [Fixed-label replay](runs/2026-12-14-routed-qualification/controlled.json) held 36/36 unrelated messages and preserved identical project exports on 36/36 mixed pairs. |

The v3 replay gives the checker the correct passage roles and candidate records. It tests how the checker handles supplied labels. The live candidates also had to infer those labels. A [public failure example](runs/2026-12-14-routed-qualification/README.md#public-fixed-label-replay) shows how a classroom example became an unsupported builder task.

To verify both corpus exports and replay the v2 development checks, run these commands from a [local checkout](../README.md#run-locally) with Node 24. They require no provider key.

```sh
npm run corpus:v2
npm run corpus:v3
npm run replay:v2
```

The [fixed-label command](runs/2026-12-14-routed-qualification/README.md#public-fixed-label-replay) uses the original one-call candidate checkout. The public corpora are developer-visible, AI-authored synthetic material. They are separate from the held-out suites.

## Find a study or source

The [earlier Round 3 trials](runs/2026-12-14-round3/README.md) retain both failed comparisons and the paced repeat. The [earlier intake study](runs/2026-12-14-request-intake/README.md) reports a separate 40-case comparison and a rules-only replay on v3. The earlier rule set masked 12/36 mixed examples exactly. The later fixed-label replay supplied the roles directly, so those scores measure different tasks.

The [structured project reference](https://briefready.junaidahamed.cv/benchmarks/agent.json) includes the workflow and public source library under `projectContext`, followed by `catalog`, `documents`, `studies` and `historicalEvidence`. Use `jq '.projectContext.navigation' agent.json` to explore a saved copy. [Original evaluation plan](../docs/04-delivery/evaluation.md)

| Question | Record | What you will find |
| --- | --- | --- |
| What was tested? | [Benchmark catalog](catalog.json) and [fixture guide](FIXTURES.md) | Machine-readable study and suite IDs, fixture membership, frozen keys, evidence paths and outcomes |
| What has improved over time? | [History](HISTORY.md) and [improvement witnesses](IMPROVEMENTS.md) | Earlier releases, observed failures, controlled before/after tests and remaining gaps |
| Which model should the app use? | [December 8 Adaption run](runs/2026-12-08-adaption/README.md) and [model decision record](../docs/07-execution/model-development/trained-extractor.md) | Incumbent, stock Qwen, trained Qwen on the production layout and a follow-up matching training layout |
| What counts as a pass? | [Metrics and decisions](METRICS.md) | Completion, scope, question ranking, evidence, controls, latency and gates for changing the model |
| How do I reproduce it? | [Reproduction runbook](REPRODUCE.md) | Credential-free tests, provider runs, grading, repair replays and recording a new study |
| Which build is live? | [Current guarded release receipt](runs/2026-12-14-quality-follow-up/publication.json) · [Earlier release qualification](runs/2026-12-14-routed-qualification/release.json) | Each receipt records the revision and scope of its own checks. |

## Model selection and the 8 December release

Release `353a7d02dcebf3f4b6bccea93588d25354d77f18` went to production on 8 December 2026 IST with Adaption `glm-5.3-flash`, the `briefready-r2-v6` extractor and reasoning effort `none`. Its new website-purpose check asks what a short, explicitly requested website should help visitors do when that purpose is unknown. Four of four missing-purpose probes acquired the right first question, seven of seven controls retained their questions and checked records, and all 36 frozen requests replayed to identical checked reviews with the fixed extractor outputs. Three signed-out API checks and four signed-out browser checks passed on the deployed release. [Release receipt](runs/2026-12-08-release/website-purpose.json)

The model decision is based on the earlier pinned verifier at `276456aa130427791482ecd370ebdbb99dc70e5c`. The schedule contained 36 fictional development requests, including two common model-free reviews. The table covers the other 34 requests. Latencies include all scheduled first attempts on the in-process app handler with its corresponding model endpoint. The separate stock-Qwen row has completion and timing results only.

| First-attempt measure | GLM 5.3 Flash | Stock Qwen 3.5 4B | Tuned Qwen, production roles | Tuned Qwen, training layout |
| --- | ---: | ---: | ---: | ---: |
| Usable checked reviews | 34/34 | 30/34 | 34/34 | 31/34 |
| Explicit requirements retained | 81/81 | Unscored | 35/81 | 56/81 |
| Keyed open decisions surfaced | 18/18 | Unscored | 6/18 | 12/18 |
| Correct neutral first questions | 13/13 | Unscored | 6/13 | 9/13 |
| Complete controls passed | 8/8 | Unscored | 3/8 | 5/8 |
| One-phrase pairs passed | 4/4 | Unscored | 0/4 | 1/4 |
| Unsupported exported commitments | 0 | Unscored | 0 | 0 |
| Wall time p50 / p95 | 2.67 s / 4.52 s | 14.13 s / 22.39 s | 3.04 s / 3.92 s | 4.53 s / 16.30 s |

The tuned checkpoint came from 1,356 verified synthetic prompt/completion pairs. AutoScientist reported an 80.16% win rate against stock Qwen in its own training evaluation. In BriefReady, the production-role checkpoint completed every request and omitted 46 keyed requirements. The training-layout follow-up retained 21 more requirements and had three first-attempt failures. Both checkpoint layouts failed the release gate. The local tests used a quantized public base. The original provider weight hash was unavailable, and the follow-up reused the original incumbent responses. [Per-case outcomes](runs/2026-12-08-adaption/cases.json) · [Run summary](runs/2026-12-08-adaption/summary.json) · [Limits and interpretation](METRICS.md)

## Keep the comparisons separate

| Evidence | What changed | What the result establishes |
| --- | --- | --- |
| Round 2 sealed comparison | Conventional brief prompt versus checked BriefReady with the same model | On 12 independently authored fictional requests, product produced fewer unsupported promises but completed only 8/12 and missed more requirements. The comparative gate failed. [Sealed receipt](../docs/08-release/evidence/sealed-round2-receipt.json) |
| Public development comparisons | Prompt-only baseline versus checked BriefReady, or product availability alone | Results on inspectable cases. Severe truncation limited the strong-baseline run. The scoped four-case plain comparison and the entire 20-case product run have different denominators. [Historical development evidence](../docs/08-release/evidence/evaluation.md) |
| Fixed-candidate replay | Swap checker or projection behavior while preserving the candidate batch | Reveals fixes to scope support, ownership, evidence, question routing and exports independently of new extraction. [Checker and release witnesses](IMPROVEMENTS.md) |
| Model selection | Change the extractor configuration behind a pinned verifier | Measures performance of the tested configurations on the development suite. Provider-hosted GLM and quantized local Qwen have different serving conditions. [Adaption suite](runs/2026-12-08-adaption/README.md) |
| Browser, transport and load tests | Exercise the product interface and failure handling | Supports the tested paste-to-copy workflow, availability and service controls. Separate provider model scores and actual participant outcomes. [Reproduction](REPRODUCE.md) |
| Corpus audit and training | Screen, label, export, import and train examples | Establishes which examples and labels were loaded and how a provider evaluated training. Application benchmarks establish whether the resulting reviews improve. [Corpus development](../docs/07-execution/model-development/README.md) |

## Hand off or add a run

1. Identify what changed. Start with an offline witness when changing a clause rule, a comparison when changing models, and the browser workflow when changing how the user sees or copies scope.
2. Pin the source tree, release, model, prompt/schema digests, input and key digests, limits and retry policy. Keep developer-visible fixtures separate from an independently authored evaluation. Preserve a stable primary schedule with all terminal results.
3. Record completion, explicit scope, unsupported commitments, first questions, complete controls, mutation pairs and evidence integrity before making a model or release claim. Link negative results and a witness when one exists.
4. Add a dated entry to [the catalog](catalog.json) and [the history](HISTORY.md), with a run directory when there are new shareable artifacts. Put results and observations alongside their exact scope and limitations. Preserve old measurements even after a fix. Keep credentials, raw client text, private custody files, provider account responses and model weights in their own access-controlled locations.

Repository-relative paths in [the catalog](catalog.json) start at the checkout root. Its study IDs are stable labels for the evidence, and each study specifies what it measured. The fixture files, scorers and original historical receipts stay at their existing paths.
