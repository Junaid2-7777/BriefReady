# Adaption extractor comparison · 8 December 2026 IST

BriefReady kept GLM 5.3 Flash in production. The tuned Qwen checkpoint completed every request with the production prompt but lost 46 of 81 keyed requirements. The training-format follow-up recovered some of that scope and still failed the release gate. This archive preserves the actual study scope, the measured results, the per-case decisions, and the original scoring instructions. [Original run report](../../../docs/07-execution/model-development/trained-extractor.md)

| File | Contents |
| --- | --- |
| [summary.json](summary.json) | Historical runtime revision, settings, training and checkpoint provenance, frozen artifact hashes, first attempts, separate repair runs, semantic denominators, release gate decisions, and mutation-pair outcomes. |
| [cases.json](cases.json) | All 36 scheduled case IDs joined to four runtime captures and three scored model configurations. Includes usage, latency, normalized failure codes, requirement and decision IDs, reviewer notes, and native evidence audits. |
| [scoring-keys.json](scoring-keys.json) | Exact frozen scoring inputs. Includes the combined developer-visible synthetic requests, expected scope atoms, open decisions, first-question eligibility, complete controls and pair invariants. |
| [rubric.md](rubric.md) | Verbatim grading instructions frozen for the study. |

## Quantitative result

The runtime revision was `276456aa130427791482ecd370ebdbb99dc70e5c`, with `briefready-r2-v6`, a 40-second review deadline, and a 5,000-token completion cap. All configurations exercised the shared review handler. The GLM arm called Adaption. The three Qwen arms called a loopback inference server. The two model-free controls, `DEV-04` and `INTAKE-01`, completed on the deterministic product path. The table counts the other 34 requests. [Capture runner](../../../scripts/compare-trained-extractor.ts)

| Metric | Production GLM | Stock Qwen | Tuned Qwen, production prompt | Tuned Qwen, training prompt |
| --- | ---: | ---: | ---: | ---: |
| Completed first attempts | 34/34 | 30/34 | 34/34 | 31/34 |
| Scope atoms preserved | 81/81 | Ungraded | 35/81 | 56/81 |
| Open decisions surfaced | 18/18 | Ungraded | 6/18 | 12/18 |
| Accepted neutral first questions | 13/13 | Ungraded | 6/13 | 9/13 |
| Complete controls passed | 8/8 | Ungraded | 3/8 | 5/8 |
| Mutation pairs passed | 4/4 | Ungraded | 0/4 | 1/4 |
| Distinct unsupported commitments in exports | 0 | Ungraded | 0 | 0 |
| Request p50 / p95 | 2,669 / 4,515 ms | 14,129 / 22,390 ms | 3,036 / 3,918 ms | 4,529 / 16,301 ms |
| Completed separate recovery replays | 0 scheduled | 2/4 | 0 scheduled | 1/3 |

The p50 and p95 are nearest-rank values from all 34 scheduled provider attempts in an arm. The production-prompt LoRA emitted 3,225 completion tokens versus the GLM run's 10,718 and omitted much more requested scope. The native evidence audit found two issues in 102 GLM Confirmed or Unclear records, zero in 38 production-prompt LoRA records, and one in 65 training-prompt LoRA records. The lower native issue count on the production-prompt LoRA was measured over fewer emitted records. See `recordAudit` and per-case `nativeEvidence` for the associated errors. [Aggregate and per-case data](summary.json)

The training-prompt configuration recovered 21 additional atoms over the production-prompt LoRA and had three incomplete requests. Among its 31 jointly completed provider cases, it still missed 17 more atoms than the incumbent. The captured grade assigns zero hits and all applicable misses to each failed review. The repair replays remain separate. [Scoring inputs](scoring-keys.json) · [Historical rubric](rubric.md)

## How to read the per-case file

- Each case joins to the frozen scoring key by `id`. `canonicalFixture` is relative to the repo root. It identifies the origin of the exact synthetic source string.
- `route` is `provider` or `deterministic`. For local Qwen runs, `provider` still means the app took its inference path. Times are request wall milliseconds. Token usage comes from the runtime when available. Null token metrics mean the runtime omitted them.
- `request` contains first-attempt completion, HTTP status, error code, inference attempts and token usage. `semantics` contains graded atom and open-decision IDs, first-question disposition, complete-control disposition, unsupported counts and evidence findings. A case such as `DEV-01` can score as a usable review while missing capacity, client-supplied photos and the launch payment exclusion.
- `firstQuestionAccepted` is null when the case leaves first-question order ungraded. `completeControlPassed` is null when the case is outside the complete-control subset. The exact rules for `top`, native checks and mutation controls are in the rubric.
- The stock Qwen arm has null `semantics`. It was evaluated for completion, latency and recovery. The three failed training-prompt reviews have graded zero hits and a null native audit because they produced no complete output to inspect.
- `incumbentRegradeDifferencesForTrainingPromptComparison` records differences in the second AI grading of the same incumbent replies. These changed no scored aggregate metric. The fast-path examples remain product controls in both comparisons.
- `separateRepairReplay` includes only cases scheduled for the recovery run. A recovery success leaves the original first-attempt result intact.
- The primary comparison has 72 semantic rows and 72 native audits across all 36 case pairs. The follow-up has 72 semantic rows and 69 native audits, with three capture-status-only failures. Each completed output received one AI judgment across a two-grader split.

## Scope and preservation

The 36 cases contain 20 public development fixtures, 12 intake fixtures, and four selected short challenges. Exact normalized source overlap with the 1,356 training rows was zero after NFKC normalization, whitespace collapse, trimming, and lowercasing. The development fixtures are familiar. The study supports the release decision for this test set. Independent sealed cases and human observations require their own evidence.

The follow-up reused the original cases and incumbent replies after the discrepancy on the first comparison. A grader recognized some incumbent replies despite a fresh arm assignment. The 80.16% Adaption win rate came from its own stock-model comparison, whose judged count was unavailable. In this archive, keep the provider-reported rate separate from BriefReady's measured acceptance and coverage counts.

The local adapter used a public quantized Q8_0 base. SHA-256 hashes identify the downloaded training artifact, the converted GGUF adapter, the public base, the inference contract and the frozen study artifacts. The original private provider-base weight hash was unavailable. These latency numbers describe the laptop-hosted Qwen and Adaption-hosted GLM configurations under test.

The two historical scoring files preserve their original bytes. `scoring-keys.json` has SHA-256 `46b86f9b0f1a7a89f51dd30dcf5abaf82bfc057b65edcdc6ac1827a7ca5b7fba`, and `rubric.md` has SHA-256 `f2aa2fc397786b6d3b79eda48d001bcc332a0ecdd40ce7ddf82785569c0f769f`. Every source in the merged key was compared with its committed synthetic fixture. The public projection joins case IDs to semantic decisions and independently recomputes the aggregate counts and latency percentiles from the saved outcomes. Provider payloads, model weights, credentials, local filesystem paths and the historical blind-arm map are outside this archive.
