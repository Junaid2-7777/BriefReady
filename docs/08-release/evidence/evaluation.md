# Round 2 engineering evaluation

## Reproduce the offline results

```console
npm test
npm run test:replay
npm run test:mutations
```

| Check | Observed result | Input and method |
|---|---|---|
| Faithful scoped requirements | 288 of 288 accepted with their keyed scope and the unrelated logo obligation intact | A fixed Cartesian product over 3 actions, 2 actors, 2 phases and 4 modalities produced 48 keyed meanings. Three phrasings and two clause orders rendered each meaning six ways. The oracle comes from the [fact matrix](../../../tests/fixtures/scoped-world.ts). |
| Counterfactual candidate errors | 864 of 864 candidate alterations stayed off committed scope, including 72 atomic rejections | Each generated source was tested with a changed actor, a changed phase and a changed modality. The suite checks for a corrected or withheld assertion or a typed atomic verification failure. [Checker matrix](../../../tests/scoped-world.test.ts) |
| Mutation sensitivity | 8 of 8 isolated checker and export mutants detected | An unmodified witness passed first. Each mutant then failed its witness in a temporary copy. The browser late-response fault is outside the eight-mutation denominator. [Mutation runner](../../../scripts/mutation-test.ts) · [Observed result](mutations.json) |
| Evidence offsets | Exact original UTF-16 substring match | The test combines a supplementary character, CRLF, collapsed whitespace, curly quotes and an accented label. A second test binds repeated language to the correct speaker’s clause. [Evidence tests](../../../tests/evidence.test.ts) |
| Authority and wording | The altered booking request excludes a conflicting system-confirmation variant | The tests cover both an explicit staff-only rule and a mandatory staff signer with timing still open. The second wording found a development defect when the verifier missed “confirm reservations.” [Evidence tests](../../../tests/evidence.test.ts) |
| Edit and export | A stronger quantity appears in the brief as a user note. The underlying task survives with quantity to be confirmed. | The checklist preserves phase restrictions, client ownership and prerequisites. A manual hold removes a commitment until source status is restored. Edits are scoped to their own revision. [Projection tests](../../../tests/projections.test.ts) |

These observations measure the checked behavior of the authored fixture grammar and deliberate faults. The scenarios are fictional and use hand-constructed candidates. The results establish coverage within this grammar.

## Replay one prevented commitment

Use `npm run test:replay -- --json` for the synthetic source, candidate batch, three projections, source-code digests and assertions. All three arms receive the same candidate suggesting “Let customers pay online.” The short source quote looks affirmative. Its governing sentence starts “We haven’t decided whether”.

| Arm | Payment | Booking page |
|---|---|---|
| Deliberately weakened quote-only arm | Confirmed builder task | Retained |
| Clause-aware verifier | To be confirmed | Retained |
| Full review with decision routing | To be confirmed, with a neutral client question | Retained |

The second witness includes an unlocatable claim about analytics. The full verifier returns `UNVERIFIED_EXTRACTION` and withholds the review. [Replay trace](evaluation-replay.json)

## Public development comparison

Three development runs used the local HTTP handler or its baseline counterpart and live Adaption `glm-5.3-flash`. The configuration capped each attempt at 5,000 completion tokens and 40 seconds. Each arm made one sequential attempt per scheduled request. Wall time includes the in-process HTTP review on the product side. Public browser timings are measured separately. [Run manifests and attempts](public-runs.json)

| Run | Product completion and latency | Comparator completion and latency |
|---|---|---|
| Eight public cases, strong prompt | 8/8, p50 3.142 s, p95 5.134 s | 1/8 captured as usable, 24.072 s for that result. Seven reached the token cap. The first capture discarded those partial responses, so their underlying scope cannot be graded. |
| Four public cases, plain prompt | 4/4, p50 3.082 s, p95 4.534 s | 4/4, p50 12.241 s, p95 13.243 s. The follow-up preserves any substantive baseline content that reaches the cap. |
| Entire 20-case public set, product only | 18/20, success p50 2.379 s, p95 5.254 s. Two failures took 1.568 s and 1.953 s. | Product-only reliability sample. |

The four-case paired set included booking, a bounded heading correction, a conditional map and a complete CSV request. One Codex development reviewer graded the final brief, checklist and questions after generation with arm identity visible. The offline scorer found **0 unsupported product claims on 0 lines and 0 missed explicit requirements of 14** versus **14 unsupported baseline claims on 20 lines and 1 missed requirement of 14**. The baseline committed to booking confirmation while only its method was open, and weakened the council-approval guard in the map checklist. The product asked a neutral keyed first question on 2/2 eligible cases, versus 1/2 for the plain baseline. Leave-one-family-out deltas and the line-by-line grounds are in the score artifact. The eight-case strong prompt run did not yield a complete comparison. [Plain comparison observations and score](validation-plain-comparison.json)

The 20-case live run completed 18/20 on the first attempt, below the proposed 19/20 target. DEV-08 produced no schema-validated candidate batch. DEV-13 reached the checker and failed closed. An offline replay at revision `843099d` completed all 19 saved, schema-valid batches with zero mechanical defects in 70 checked records. DEV-04 keeps the website in scope and asks what a “modern website” should mean. DEV-13 recovers the Café tab and checkout exclusion. DEV-16 makes the client ownership of product names explicit. The public set also exposed extraction omissions, including the English/Marathi poster variant question on DEV-14 and the missing attached layout on DEV-15. [Candidate replay](public-candidate-replay.json)

The development runner made 44 paid-route inference attempts across the three samples. Token counts give an indicative total of **0.03615 native credits** at the published hosted rate of 0.15 input and 0.50 output credits per million tokens. This excludes other qualification and deployment canaries. The catalogue describes hosted Responses pricing. Actual Chat Completions settlement and grant debit were unavailable. [Adaption hosted pricing](https://docs.adaptionlabs.ai/inference-stacks/models/#pricing) · [Attempt and token ledger](public-runs.json)

The capture runner accepts the twenty fictional public development fixtures. Its default invocation prints the schedule. With `--run` it calls Adaption with the pinned server settings. The `--baseline` option selects the plain prompt, the strong prompt, or a product-only run. Each attempt and its safe metadata land in the Git-ignored `.evaluation/` directory. The blind export holds scope and questions. A separate arm map restores execution identity. [Runner](../../../scripts/evaluate-public.ts) · [Comparison protocol](../../07-execution/benchmark-protocol.md)

```console
npm run eval:public -- --case DEV-01 --case DEV-02
```

The four-case result covers known development material. An isolated agent authored 12 independent cases and sealed them outside the checkout. The [sealed comparison](sealed-comparison.md) records first-attempt failures against that split. Participant usability observations and the second planned live load level remain outstanding.
