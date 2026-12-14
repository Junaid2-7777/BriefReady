# BriefReady final sprint

**Team Crashout · CodeElitePune Round 3 · Updated 14 December 2026 IST**

The final build has one job. A freelancer should be able to paste an unfamiliar message, see what they can safely quote, and leave with a question that moves the job forward. The tougher inputs have to work at the same point in the workflow as the original demo. A judge should be able to change a clause, try a legitimate brief with unrelated chatter, or paste a personal purchase question and see a different outcome for a defensible reason.

## Round 3 organiser update

**Junaid Ahamed, team leader, submits once for all of Crashout. No separate member entries.** The Round 3 WhatsApp message shared by Junaid on 14 December takes precedence over the general per-participant filing guidance for this round. It specifies [eight required items](EVALUATION-AND-RELEASE.md#filing-packet-and-evidence-records). All eight must arrive before the deadline. The message gives no submission URL.

The finalist notice sets the 72-hour window from **13 December 2026 at 23:59 IST to 16 December 2026 at 23:59 IST**. Aim to file by **16 December at 21:59 IST** to leave two hours for recovery. Crashout received a Top 50 invitation and a team confirmation fee ticket. Keep the admission records, official submission link and eventual receipt private. [Event schedule and rules](https://wecodecoders.in/events/codeelitepune) · [Participation terms](https://wecodecoders.in/terms)

The organiser asks teams to finish the product submitted in Round 2. Apply the six instructions to BriefReady as follows.

1. **Deliver exactly the [three filed improvements](#what-we-filed).** If any commitment proves genuinely impossible, name it in the final PDF, explain why and state what was delivered. Keep the original commitment visible.
2. **Close unfinished features.** Check every advertised action. Fix broken paths or remove the unfinished option from the release and disclose the gap.
3. **Handle normal interruptions.** Check bad input, an empty workspace, refresh and repeated actions using the [reliability checks](EVALUATION-AND-RELEASE.md#ordinary-use-checks).
4. **Make the interface self-explanatory.** A first-time visitor should find the source, edit scope and copy the right output [without coaching](JUDGING-STRATEGY.md#observe-a-first-use-without-coaching).
5. **Test end to end and fix what fails.** Repeat each failed [journey](REHEARSAL.md) on the corrected release, including the ordinary paste-to-copy path.
6. **Prove the README works.** Start from a fresh clone and follow only the [public setup instructions](../../README.md#run-locally). Check the local example and explain what requires a provider key.

The [100-point scorecard](EVALUATION-AND-RELEASE.md#judges-proof-map) is unchanged. The detailed tests and internal checkpoints are Crashout’s plan for meeting these instructions.

## What we filed

The Lufolio Round 2 entry and its updated PDF govern this plan. Earlier proposals for stakeholder conflicts, dependency-aware ranking and attaching a reply remain useful product ideas. Their appearance in the original dispatcher and the 7 December packet is historical. The three declarations below are the Round 3 acceptance scope.

> **Broader, more accurate project reviews.** I’ll extend extraction and verification to mixed-service briefs, long requests and tricky conditions. I’ll compare the Round 2 and Round 3 builds on the same held-out set and measure how much explicit scope survives, whether the first question is useful, and whether either build adds unsupported commitments.

> **Off-topic and mixed-input detection.** I’ll add a relevance check that can tell a valid brief, a mixed message with usable scope, and a clearly off-topic paste apart. If the app holds a review, it’ll say why and let the user revise without losing what they pasted. I’ll test close calls like buying a car versus building a booking site for a dealership.

> **A larger, auditable dataset.** I’ll build a labelled, versioned set of synthetic or consented, redacted briefs and near misses. I’ll keep the holdout separate and replay failures against new versions. I’ll also evaluate a small opt-in lookup pilot for time-sensitive context from allowlisted public sources. If it passes relevance and provenance checks, the result will show the source and date and stay outside confirmed scope.

The first two commitments change the product. The third delivers a reusable corpus and failure-replay path plus a time-boxed lookup evaluation, with a release decision based on its results. Model tuning is one possible experiment. A new checkpoint, full-site crawling, and additional workflow features are outside the critical path.

**Adaption decision.** Adaption documents Hugging Face dataset import and AutoScientist training on supported bases, including Qwen3.5-4B. GLM 5.3 Flash is in the hosted inference catalog and has no listed AutoScientist training configuration. A compatible exported checkpoint needs a separately verified serving route. Keep GLM as the sprint baseline and build the corpus and replay regardless of training. [Adaption and external data research](04-adaption-external-data.md)

## Navigation

| Start here for | Document | What you can do with it |
| --- | --- | --- |
| A signed-out product check | [Round 3 judge guide](JUDGE-GUIDE.md) | Run the class-booking example and find the evidence for each weighted criterion. |
| Sequence, ownership and priorities | [72-hour roadmap](ROADMAP.md) | Choose the next task, check what opens each phase and stop optional work before it displaces filing. |
| Actual Round 3 outcomes | [Execution record](ROUND3-RESULT.md) | Trace task outcomes, limitations and the final filing packet. |
| Status of each filed commitment | [Filing audit](FILING-AUDIT.md) | See paired scope and relevance evidence, the dataset record and the signed-out browser lookup. |
| Making the product easy to judge | [Round 3 judging strategy](JUDGING-STRATEGY.md) | Challenge one assumption, check whether copied questions make sense on their own, observe first use and count complete jobs on the paired schedule. |
| Retaining scope across varied jobs | [01 · Broader accuracy](01-broader-accuracy.md) | Pick the extraction and verification changes, use paired behavioural controls and protect exact evidence. |
| Handling unrelated and mixed input | [02 · Input relevance](02-input-relevance.md) | Implement the intake decision and review states without losing valid work or the pasted message. |
| Labelling, splitting and audit | [03 · Auditable dataset](03-auditable-dataset.md) | Create a versioned corpus, seal the holdout and use failure witnesses in the next release. |
| Sponsor tooling and outside data | [04 · Adaption and external data](04-adaption-external-data.md) | Choose eligible data sources and a credible experiment with a tested serving path. |
| Opt-in source lookup | [05 · Public-source pilot](05-public-source-pilot.md) | Evaluate the narrow ingestion path, freshness and the boundary around commitments. |
| Producing results the judges can reproduce | [Evaluation and release](EVALUATION-AND-RELEASE.md) | Compare frozen releases, score the full schedule, record failures, test deployment and assemble the packet. |
| Rehearsing the whole flow | [Judge rehearsal](REHEARSAL.md) | Try a mixed-service request, change one condition, recover from an off-topic hold and explain a corpus witness. |
| Additional ideas and product direction | [Further improvements](FURTHER-IMPROVEMENTS.md) | Pick an optional repair only after the filed work is proven, and carry the rest into a post-event backlog. |

## How decisions are made

1. Start with the exact Round 2 behaviour named in the filed packet and a specific failure. The packet links source revision [`b9d4bc4`](https://github.com/Junaid2-7777/BriefReady/tree/b9d4bc4eddfb646e257c28da759895afea1e09ce). The 9 December receipt identifies the deployment tested against that source. On 12 December the public health endpoint reported `ready`, Adaption `glm-5.3-flash` and `briefready-r2-v6`. This is a runtime signature from the mutable alias. Identify the exact checkout or deployment in each actual comparison. [9 December release receipt](../../benchmarks/runs/2026-12-09-audit/release.json) · [Public health endpoint](https://briefready.junaidahamed.cv/api/health)
2. Keep the original request visible. Evidence resolves to the enclosing clause in the immutable source. Carry actor, phase, numbers, conditions and exclusions through the shared projections. A manual edit remains attributable to the user until source support exists.
3. Keep three outcomes inspectable. A valid brief gets a checked review. A mixed message keeps its usable scope and original text. A clear off-topic request gets an explanation and a way to revise. Neither a hold nor a failed verification produces exports for that attempted review.
4. Prefer the production GLM 5.3 Flash setup for the first integrated candidate. Compare a proposed replacement only after serving, schema, coverage, evidence, first-question, tail-latency and recovery checks pass. Keep a qualified release available for rollback. [Model decision and caveats](../../benchmarks/README.md#model-selection-and-the-8-december-release)
5. Evaluate unfamiliar case families as well as familiar examples. Preserve the original blind results when they reveal weaknesses. Publish counts and limits, including support errors, omissions and failures, with no inputs from actual client sessions.

## Source precedence

| Question | Source to use |
| --- | --- |
| What did the organiser ask us to deliver? | The finalist notice sets the window. The [14 December WhatsApp update](#round-3-organiser-update) governs Round 3 scope, filing ownership and the submission list. Use the official group’s Round 3 link when issued. Keep dated private copies outside the repo. |
| What did we promise? | The text recorded at the top of this page and in the filed Round 2 PDF. The older [Round 2 release notes](../08-release/README.md) preserve an earlier candidate submission and roadmap. |
| What does the app do now? | The implementation, the exact release under test and [benchmark archive](../../benchmarks/README.md). The original [build contract](../07-execution/build-contract.md) gives design invariants and historical decisions. |
| Which plan is active? | This directory governs finalist scope and sequence. The original [execution roadmap](../07-execution/README.md) and dispatcher preserve the earlier plan. Its conflict, ranking and reply tasks are candidates in the [further improvements backlog](FURTHER-IMPROVEMENTS.md). |
| What can Adaption or a data source do? | Current official API, model and dataset documentation plus a fresh account-specific check during the window where relevant. A public capability does not establish account access, credit coverage or checkpoint serving. |

This update records instructions and planned checks. A dated release record establishes what shipped and what passed.
