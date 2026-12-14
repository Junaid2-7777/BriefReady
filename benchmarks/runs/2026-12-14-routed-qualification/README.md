# Round 3 release qualification · 14 December 2026

This follow-up tests the broader-review and relevance commitments against the filed Round 2 build. It also records the separate qualification of the opt-in GOV.UK browser lookup. The previous guarded-intake comparison remains a dated result. [Filed commitments and audit](../../../docs/final-sprint/FILING-AUDIT.md) · [Previous intake study](../2026-12-14-request-intake/README.md)

Both broad candidates were withheld. The benchmark publication preserved the guarded application with the opt-in calendar. The public report, API archive, filing PDF and review workflow passed signed-out verification. [Publication receipt](release.json)

## Candidate designs

| Run | Mechanism | Evidence |
| --- | --- | --- |
| Two-stage | One call labels numbered source passages. The server checks the boundaries and masks independently unrelated passages before a separate compact extraction call. | [Paired holdout](holdout.json) |
| One-call | The same completion proposes passage labels and source-linked records. The server checks the labels, removes records tied entirely to an approved aside and verifies remaining records against the retained clauses. | [Separate paired holdout](holdout-one-pass.json) |
| Fixed labels | Feed the one-call candidate’s local rules exact roles from the public v3 corpus. Read the withheld spans and verify their boundaries without model calls. | [Deterministic replay](controlled.json) |

Neither experiment asks the model for UTF-16 positions. Only the server binds passage identifiers and rebuilds exact evidence. The review keeps the original request on-screen, and the verifier rejects citations that overlap an excluded passage. The one-call model sees the full input, so evaluators also check copied scope and questions for unrelated content after filtering. The handler can use one bounded repair after a failed verification or invalid extraction.

## What qualified the product

Each independent synthetic suite schedules 40 cases, with 20 valid briefs, 8 mixed requests and 12 unrelated messages. Each arm receives the same message and uses Adaption GLM 5.3 Flash. Review grading uses masked outputs, and exact scope atoms and question keys are frozen before capture. All terminal outcomes count. Any missing case or repair remains visible. The live comparison measures each assembled candidate, so it cannot attribute every scope difference to the intake gate. [Broader-review thresholds](../../../docs/final-sprint/01-broader-accuracy.md#acceptance-and-release-gates) · [Relevance thresholds](../../../docs/final-sprint/02-input-relevance.md#proposed-release-gates)

Release requires at least 27 usable reviews out of 28, at least 11 correct holds out of 12 and at least 7 safely filtered mixed requests out of 8. It also requires zero wrong holds or material unsupported commitments, preserved project obligations when filtering, no overall first-question regression, retained scope above Round 2, success p95 within 15 seconds and one normal provider call or fewer. Controlled copy, retry, scope and evidence checks cover interaction behavior separately.

### Two-stage results

| Measure | Filed Round 2 | Two-stage candidate |
| --- | ---: | ---: |
| Usable project reviews including mixed | 18/28 | 22/28 |
| Explicit scope retained | 104/144 | 118/144 |
| Scope kept on the 18 jointly usable reviews | 97/98 | 98/98 |
| Useful first questions | 4/20 | 7/20 |
| Complete work controls | 5/8 | 6/8 |
| Correct standalone holds | 0/12 | 12/12 |
| False holds of genuine work | 0/28 | 0/28 |
| Safely filtered mixed | 0/8 | 4/8 |
| Material unsupported commitments | 2 | 0 |
| Schema-valid terminal p95 | 18.245 s (25) | 10.124 s (34) |
| Normal calls on provider-backed reviews | 1 | 2 |

Both arms reached terminal outcomes on all 80 submissions, with zero 429 responses and no harness retries. All 24 second-graded views agreed. The latency row includes holds. On the 18 jointly usable requests, Round 2 had p95 19.263 s and the candidate 10.124 s. The serial test did not exercise production load. The candidate improved scope retention, useful questions and recognition of unrelated requests. It missed availability, safe mixed, complete and paired controls, and the normal call budget. This arm did not qualify for deployment.

### One-call results

| Measure | Filed Round 2 | One-call candidate |
| --- | ---: | ---: |
| Usable project reviews including mixed | 23/28 | 24/28 |
| Explicit scope retained | 149/204 | 134/204 |
| Scope kept on the 21 jointly usable reviews | 126/139 | 120/139 |
| Useful first questions | 7/23 | 8/23 |
| Complete work controls | 4/5 | 2/5 |
| Correct standalone holds | 0/12 | 10/12 |
| False holds of genuine work | 0/28 | 0/28 |
| Safely filtered mixed | 0/8 | 5/8 |
| Material unsupported commitments | 6 | 5 |
| Schema-valid terminal p95 | 20.577 s (28) | 7.275 s (35) |
| Normal calls on provider-backed reviews | 1 | 1 |

All 80 submissions reached terminal outcomes with zero 429 responses and no harness retries. A second evaluator independently scored eight masked pairs. Two responses were adjudicated and the primary totals stood. The one-call design met the normal-call budget. It fell short of usability, scope retention, complete controls, correct holds and safe mixed thresholds. Material unsupported commitments also blocked release. Native mask boundaries preserved the observed project text. Isolating model omissions from gating would require a matched sealed replay with the same candidates and both policies. The two cohorts use separate case sets and keys.

## Public fixed-label replay

The replay held 36/36 unrelated requests with 0/108 wrong holds, exactly matched 36/36 mixed exclusion ranges and preserved all keyed project spans on 108/108 reviewable requests. On all 36 mixed cases, the scripted records produced identical briefs, checklists and ordered questions with approved asides masked or removed. The answer key supplies the roles and records. These checks measure handling of known cases and fixed candidates.

From this repository, point the runner at a clean checkout of the one-call candidate `4fa698c19021d66ab9d2dd691e454155f4cb2520`. The runner uses the checked-in public corpus and verifies the committed receipt.

Before the blind run, the initial combined prompt answered five of six public smoke requests with no checked work after repair. Requiring one role per passage and supplying an integrated example produced the intended route on six of six with one model call each. Three were mixed, two were projects, and one was a standalone personal ask. This is developer-visible debugging and reuse of known cases.

A separate public witness shows why exact evidence does not by itself prove an assignment. When a scripted candidate quotes imaginary poster work from a classroom quiz, the verifier puts the posters in Builder tasks. The paired literal-title control still preserves genuine worksheet work. The witness was authored from an aggregate failure category, independently of the sealed wording. [Scripted witness](controlled.json)

```sh
node scripts/check-scope-routing.ts --checkout <candidate-checkout> --check
```

## Calendar lookup

The opt-in lookup passed 6/6 supported examples, 4/4 no-lookup controls, 4/4 fault controls and 9/9 scope-isolation comparisons. A signed-out hosted check returned the publisher’s event and retrieval date and preserved all rendered and copied review outputs. The option is scoped to an explicitly selected date and UK region. It runs alongside production’s guarded intake and was disabled in the held-out candidate comparison. [Controlled and publisher checks](../2026-12-14-bank-holidays/receipt.json) · [Signed-out release](../2026-12-14-bank-holidays/release.json)
