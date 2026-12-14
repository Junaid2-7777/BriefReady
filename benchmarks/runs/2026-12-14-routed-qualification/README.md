# Round 3 release qualification · 14 December 2026

**The signed-out app keeps guarded intake and adds an optional GOV.UK calendar check.** The release passed 14/14 browser checks across the app and benchmark pages, plus one live calendar check. [Try the app](https://briefready.junaidahamed.cv/app#class-booking) · [Release receipt](release.json) · [Judge guide](../../../docs/final-sprint/JUDGE-GUIDE.md)

Both experimental candidates were withheld. Neither reached 27/28 usable reviews or 7/8 safely filtered mixed messages. Each used its own 40-case set against the filed Round 2 build. All 160 scheduled submissions reached a recorded outcome, including errors, with zero HTTP 429 responses under serial pacing. [Filed commitments and audit](../../../docs/final-sprint/FILING-AUDIT.md) · [Previous intake study](../2026-12-14-request-intake/README.md)

## Candidate designs

| Run | Mechanism | Evidence |
| --- | --- | --- |
| Two-stage | One call labels numbered source passages. The server checks the boundaries and masks independently unrelated passages before a separate compact extraction call. | [Paired holdout](holdout.json) |
| One-call | The same completion proposes passage labels and source-linked records. The server checks the labels, removes records tied entirely to an approved aside and verifies remaining records against the retained clauses. | [Separate paired holdout](holdout-one-pass.json) |
| Fixed labels | Feed the one-call candidate’s local rules exact roles from the public v3 corpus. Read the withheld spans and verify their boundaries without model calls. | [Deterministic replay](controlled.json) |

Neither experiment asks the model for UTF-16 positions. Only the server binds passage identifiers and rebuilds exact evidence. The review keeps the original request on-screen, and the verifier rejects citations that overlap an excluded passage. The one-call model sees the full input, so evaluators also check copied scope and questions for unrelated content after filtering. The handler can use one bounded repair after a failed verification or invalid extraction.

## Release criteria

Each synthetic set contained 20 genuine work requests, 8 mixed requests and 12 unrelated messages. Both builds received the same messages within a comparison and used Adaption GLM 5.3 Flash. The comparison measures the full application, so it cannot attribute every scope difference to intake. [Broader-review thresholds](../../../docs/final-sprint/01-broader-accuracy.md#acceptance-and-release-gates) · [Relevance thresholds](../../../docs/final-sprint/02-input-relevance.md#proposed-release-gates)

The evaluators froze the expected requirements and question keys before capture and graded outputs with the build names hidden. Both graders were AI agents. The primary grader authored the two-stage schedule. The second grader worked on the verifier before seeing these inputs and independently scored selected outputs after the candidate code was fixed. These comparisons measure agreement with the keys. They do not establish how first-time users would judge the results.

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

All 80 submissions reached terminal outcomes with zero 429 responses and no harness retries. The second evaluator received eight masked pairs with 14 rendered outputs. Graders agreed on 79/81 individual requirement scores and 12/14 counts of unsupported commitments and affected lines. The primary evaluator adjudicated two responses against the frozen key and retained the original totals.

The one-call design met the normal-call budget. It fell short on usability, scope retention, complete controls, correct holds and safe handling of mixed requests. Material unsupported commitments also blocked release. The observed masks preserved the project text. Isolating model omissions from filtering errors would require a replay with identical proposed records under both policies.

## Public fixed-label replay

The replay held 36/36 unrelated requests with 0/108 wrong holds, exactly matched 36/36 mixed exclusion ranges and preserved all keyed project spans on 108/108 reviewable requests. On all 36 mixed cases, the scripted records produced identical briefs, checklists and ordered questions with approved asides masked or removed. The answer key supplies the roles and records. These checks measure handling of known cases and fixed candidates.

From this repository, point the runner at a clean checkout of the one-call candidate `4fa698c19021d66ab9d2dd691e454155f4cb2520`. The runner uses the checked-in public corpus and verifies the committed receipt.

Before the blind run, the initial combined prompt answered five of six public smoke requests with no checked work after repair. Requiring one role per passage and supplying an integrated example produced the intended route on six of six with one model call each. Three were mixed, two were projects, and one was a standalone personal ask. This is developer-visible debugging and reuse of known cases.

A separate public witness shows why exact evidence does not by itself prove an assignment. When a scripted candidate quotes imaginary poster work from a classroom quiz, the verifier puts the posters in Builder tasks. The paired literal-title control still preserves genuine worksheet work. The witness was authored from an aggregate failure category, independently of the sealed wording. [Scripted witness](controlled.json)

```sh
node scripts/check-scope-routing.ts --checkout <candidate-checkout> --check
```

## Calendar lookup

The optional lookup passed 6/6 calendar checks, including withholding dates outside coverage and expired data. It also passed 4/4 no-lookup controls and 4/4 simulated failures. All 9/9 comparisons preserved the rendered and copied review outputs. [Controlled and publisher checks](../2026-12-14-bank-holidays/receipt.json)

In the [signed-out release check](../2026-12-14-bank-holidays/release.json), selecting England and Wales and 28 December 2026 returned the Boxing Day substitute day, publisher and retrieval date. The browser sent just the region and date to the lookup and made zero model calls. The option runs alongside guarded intake. It was disabled in both held-out candidate comparisons.
