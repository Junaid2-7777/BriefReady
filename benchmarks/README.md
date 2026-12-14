# BriefReady benchmarks

This directory is the entry point for evaluation, historical results and release decisions. It covers the checker, model, training corpus, hosted review route and browser workflow. Observations retain their original build, input set, method and denominator. The website has a visual report with graphs and a link to the structured archive for agents. The competition proposal and its planned targets remain in the [original evaluation plan](../docs/04-delivery/evaluation.md). [Website benchmark report](https://briefready.junaidahamed.cv/benchmarks)

## Start here

The final qualification compares passage-based candidates against the filed Round 2 application on separate fresh holdouts. It also records the independent browser and publisher checks for the shipped opt-in calendar. [Qualification and release decision](runs/2026-12-14-routed-qualification/README.md) · [Filing audit](../docs/final-sprint/FILING-AUDIT.md)

The request-intake follow-up uses a fresh 40-case paired holdout for broad behavior and a separate public v3 replay for the deterministic rules. The paired candidate missed the broad gate with 0/12 correct holds and 0/8 safe mixed reviews. The study keeps targeted checks for clear standalone inputs and sparse projects separate. [Intake results and release decision](runs/2026-12-14-request-intake/README.md) · [Public v3 corpus](corpus/v3/README.md)

The Round 3 record links the paired release comparison, a reproducible labelled corpus, fixed-candidate witnesses and a separate opted-in holiday lookup evaluation. Use the capability status in the public release receipt to check which behaviors were enabled. [Round 3 benchmark record](runs/2026-12-14-round3/README.md)

The [project reference for AI agents](https://briefready.junaidahamed.cv/benchmarks/agent.json) opens with its purpose. `projectContext` contains the product workflow, engineering contracts, project history and an embedded library of public sources. The benchmark data follows at the existing `catalog`, `documents`, `studies` and `historicalEvidence` keys. To read one section from a saved copy, use `jq '.projectContext.navigation' agent.json`.

On 9 December, all 36 saved requests retained their question order and record categories. Three exports changed to preserve the client’s exact replacement copy, deadline or item counts. The final local production build also completed 20/20 fresh development requests, with 19 Adaption calls and one local review. [Audit receipt and limits](runs/2026-12-09-audit/summary.json) · [Before-and-after witnesses](IMPROVEMENTS.md)

| Question | Record | What you will find |
| --- | --- | --- |
| What was tested? | [Benchmark catalog](catalog.json) and [fixture guide](FIXTURES.md) | Machine-readable study and suite IDs, fixture membership, frozen keys, evidence paths and outcomes |
| What has improved over time? | [History](HISTORY.md) and [improvement witnesses](IMPROVEMENTS.md) | Earlier releases, observed failures, controlled before/after tests and remaining gaps |
| Which model should the app use? | [December 8 Adaption run](runs/2026-12-08-adaption/README.md) and [model decision record](../docs/07-execution/model-development/trained-extractor.md) | Incumbent, stock Qwen, trained Qwen on the production layout and a follow-up matching training layout |
| What counts as a pass? | [Metrics and decisions](METRICS.md) | Completion, scope, question ranking, evidence, controls, latency and gates for changing the model |
| How do I reproduce it? | [Reproduction runbook](REPRODUCE.md) | Credential-free tests, provider runs, grading, repair replays and recording a new study |
| Which version was tested? | [December 9 audit](runs/2026-12-09-audit/summary.json) and [public release receipt](runs/2026-12-09-audit/release.json) | Local runs identify their own revisions. The public receipt records two endpoint checks and nine signed-out browser checks on the deployed commit. |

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
