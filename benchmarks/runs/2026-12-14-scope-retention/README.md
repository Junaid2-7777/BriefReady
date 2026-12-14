# Scope retention and intake follow-up

[Live benchmarks](https://briefready.junaidahamed.cv/benchmarks#scope-retention) · [Machine-readable archive](https://briefready.junaidahamed.cv/benchmarks/agent.json) · [Guarded release receipt](publication.json) · [Original qualification](../2026-12-14-routed-qualification/README.md)

**The second holdout produced 18/21 useful first questions, up from 11/21, and 8/12 explicit off-topic holds, up from 2/12.** Guarded intake remains active. The public verifier includes the narrower punctuation and hypothetical-clause fixes.

Both follow-ups compare a new candidate with the guarded Round 3 incumbent at `bb454f9`. The earlier qualification compared its candidates with the filed Round 2 build. Each follow-up used its own independently authored set of 40 synthetic messages. Each set contained 20 project requests, 8 mixed messages and 12 unrelated messages. Compare the two arms within each set.

## Initial follow-up

The `837cd95` candidate added local relevance checks, a shorter extraction prompt and source-detail verification. The first blind comparison found better complete controls and off-topic handling. Usable reviews stayed at 23/28, and the candidate retained one more requirement across all 28 reviewable messages.

| Measure | Guarded incumbent | Initial candidate |
| --- | ---: | ---: |
| Explicit requirements retained | 76/99 | 77/99 |
| Usable project and mixed reviews | 23/28 | 23/28 |
| Correct first question | 4/10 | 5/10 |
| Complete controls passed | 7/18 | 11/18 |
| Typed holds on unrelated messages | 0/12 | 3/12 |
| Mixed requests filtered safely | 0/8 | 3/8 |
| Material unsupported commitments | 1 | 1 |

All 80 scheduled submissions reached a terminal outcome with zero 429s. The candidate failed the release gates. A separate control showed that it could remove “How long does a recovery link stay valid?” from a password-reset brief. The synthetic cases and answer keys are private, with frozen digests and aggregate results in the [first holdout receipt](holdout.json).

On the public v3 development replay, the initial candidate identified 36/36 standalone unrelated inputs and exactly masked 29/36 mixed passages. Both policies preserved 342/342 labelled project and governing spans. All 29 exact masks produced the same brief, checklist and question order as the project-only version using the supplied, identical candidates. The password-reset counterexample was outside that corpus. [Public replay receipt](public-routing.json)

## Stronger check before excluding a passage

Three public probes of `3f66e93` each returned HTTP 200 in one provider call. It correctly filtered an unrelated train question from an archive brief and explicitly held a standalone question about streetlights. It also incorrectly excluded the recovery-link question from the password-reset brief and returned no questions. The final follow-up adds a local test for positive evidence of disconnection before the model can approve an exclusion. Soft wording such as “by the way” cannot qualify a passage by itself. If a proposed exclusion overlaps a checked record with scope, the handler preserves the original review. The original text reaches the model and returns to the browser with exact offsets.

A plausible standalone conversational message can also get an explicit out-of-scope result when the model agrees and produces zero review records. The new hold and exclusion checks share the extraction call. Complete local paths, request limits and the bounded repair policy still apply.

The second independent set includes 20 governing follow-ups, of which 18 have zero shared tokens of four or more letters with the surrounding project text. Mask preservation and whether the governing question appears in the output are separate checks.

| Measure | Guarded incumbent | Semantic candidate `3038bac` |
| --- | ---: | ---: |
| Correct first question | 11/21 | 18/21 |
| Governing follow-up ranked first | 11/20 | 18/20 |
| Follow-up ranked first, zero shared tokens | 9/18 | 16/18 |
| Typed holds on unrelated messages | 2/12 | 8/12 |
| Mixed requests filtered safely | 0/8 | 3/8 |
| False holds on project or mixed requests | 0/28 | 0/28 |
| Governing follow-ups masked | 0/20 | 0/20 |
| Explicit requirements retained | 129/139 | 125/139 |
| Usable project and mixed reviews | 27/28 | 26/28 |
| Material unsupported commitments | 3 | 5 |

All 80 submissions reached a terminal result with zero HTTP 429s. The candidate left five mixed inputs unclassified as mixed and returned `needs_project_details` for four unrelated inputs. The full configuration missed the release gates for usable reviews, scope retention, unsupported commitments, off-topic holds and safely filtered mixed requests. [Second holdout receipt](holdout-semantic.json)

## Fixed-candidate verifier checks

On the scripted comparison, the verifier retained 10/10 delivery details, up from 1/10, and attached all four punctuation-variant evidence spans to the exact original wording. The additive hypothetical check kept 3/3 imaginary commitments contextual, up from 0/3, and retained all three genuine work and ownership controls. A subsequent punctuation change rejected 3/3 embedded phrases that the semantic candidate confirmed as invented work. It still passed all 4/4 exact-span controls. These checks replayed identical supplied candidates. [Cases and reproduction command](controlled-verifier.json)

## Reproduce the public comparison

Use Node 24 and check out the two pinned revisions in separate directories. No provider key is required for these replays.

```sh
node scripts/compare-public-routing.ts <bb454f9-checkout> <837cd95-checkout> --check
node scripts/compare-controlled-verifier.ts <bb454f9-checkout> <837cd95-checkout> <3038bac-checkout> <b15d05d-checkout> --check
node --test tests/hardening.test.ts src/server/intake.test.ts src/server/recovery.test.ts
```

The provider comparisons used one in-flight request and paced starts. Both used Adaption GLM 5.3 Flash and the same typed request contract, with calendar lookup disabled. Terminal errors count as missing scope and unusable reviews when applicable. Judges can reproduce the public controls without access to the sealed inputs.
