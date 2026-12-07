# Intake development results · 7 December 2026 IST

The local candidate is based on `d6b9626` and the current workspace changes. It covers the paste, evidence, question ranking, edit, copy and retry paths relevant to R2-03 through R2-05. Public deployment verification remains open.

## Behaviour reproduced

| Synthetic input or control | Before | Local candidate |
|---|---|---|
| “I want a good website” | The live baseline’s first extraction failed local validation. A schema-valid fixture confirmed the entire vague sentence and produced zero questions. | Build a website is the sole builder task. The first question asks what the site should help visitors do. “Good” is an exact, highlighted quote with its own question. The server makes zero inference calls. |
| “Could you make us a site?” | The live baseline returned a builder task and zero questions. | The site stays in scope and the goal, pages and content ownership become concrete questions. |
| A narrow edit bounded by “This is the entire job” or “Nothing else is needed” | Some live responses classified the closure as an exclusion, causing atomic verification failure. | The original scope boundary is a checked constraint. The date retains its own line and complete controls return zero questions. |
| Online booking followed by “Only staff can confirm a place” | A prompt trial generated a workflow with no quote or attached it to the feature with a self-reference. The validator rejected both shapes. | The extractor emits the requested capability. The checker illustrates an unspecified confirmation path, then removes instant confirmation when the staff restriction is present. Capacity, photo ownership and payment exclusion remain visible. |

The short website route accepts explicit new-project requests and a bounded set of website shorthand. More detailed or uncertain text is handled by Adaption and checked against its source. Both routes use the same review shape and exports. Tests also witness measurable performance, exact copy, delivery roles and real prerequisites as counterexamples.

## Live extractor trials

The model sweep made 28 calls on six separate fictional briefs, including four targeted follow-ups. Each configuration got one attempt per assigned request. The timeout was 25 seconds. Both GLM models used reasoning effort `none`, while Qwen used its default.

| Configuration | Schema-valid | Median call time |
|---|---:|---:|
| GLM 5.3 Flash, v2 | 6/6 | 2.00 s |
| GLM 5.3 Flash, v3 | 6/6 | 2.78 s |
| GLM 5.2, v3 | 5/6 | 7.17 s |
| Qwen 3.5 397B, v3 | 0/6 | 25.00 s |
| GLM 5.3 Flash, targeted v4 follow-up | 4/4 | 2.57 s |

All six Qwen calls reached the configured timeout. The provider returned usage for 22/28 calls, totalling 29,158 prompt tokens, including 6,720 cached tokens, and 9,756 completion tokens. Billing for the timed-out calls was unavailable. GLM 5.3 Flash remains the candidate with `none` reasoning and the v6 extractor. [Adaption hosted models](https://docs.adaptionlabs.ai/inference-stacks/models/)

One blinded development comparison used GLM 5.3 Flash on 12 intake inputs and one attempt per arm. The v4 product preserved 28/28 keyed checklist requirements versus 9/28 for the strong prompt-only arm. The evaluator found zero unsupported confirmed commitments for v4 and one for the strong prompt-only arm. First-question accuracy tied at 2/5. All three complete controls stayed question-free in v4, compared with one in the strong prompt-only arm. The strong arm hit the same configured completion cap on 9/12 cases, which limited export completion. These figures describe the tested configurations on these cases. Run `development-2026-12-07-3976979f`.

After the booking, proof timing, performance and scope-boundary fixes, the v6 route completed 12/12 intake cases with one local review, 11 first-attempt Adaption reviews and zero repairs. All 12 reviews passed the mechanical evidence check. A developer spot check found 8/8 keyed questions, 5/5 keyed first questions and zero questions on all three complete controls. The median was 2.66 seconds with 3.88 seconds at p95 across the 12 in-process HTTP requests. The 12 inputs were visible development cases and the v6 run measured the product alone. Run `development-2026-12-07-a724949d`.

## Verification and next decision

- The local production browser suite passed 4/4, including both booking variants with live Adaption, the exact sparse paste and the fully specified edit. The controlled browser suite passed 17/17, including review supersession, clipboard fallback and retry. TypeScript, production build, 78 unit tests, offline replay and eight verifier mutations passed.
- Training preparation includes a validated 20-example synthetic seed and a separate 12-case intake evaluation. The provider trial supports qualifying the current extractor before fine-tuning. Any trained candidate needs a verified serving endpoint for the same strict extraction contract and a fresh comparison. [Extractor development kit](README.md)
- A private Adaptive Data Invent run finished at 15:35 IST and returned 32 fictional requests. One development review retained 22, spanning website goals, narrow edits, workflows and rollout scope. The other 10 repeated an existing decision pattern, made a weak control or mixed too many issues. The pilot produced zero prompts under ten words. Only prompts were retained for development. Adaption quoted and reserved four native credits. Itemized settlement was unavailable. [Adaptive Data Invent](https://docs.adaptionlabs.ai/adaptive-data/invent-a-dataset)
- The first retained prompt in each of the four generated families went through the live review endpoint. Three of four completed initially. The narrow edit exposed an unsupported paraphrase of the closing phrase “that’s all.” A verifier fix kept that phrase as an evidenced scope constraint and returned both edits in a checked checklist line on a fresh live call. The workflow sample preserved its unset alert threshold in the task’s condition and still omitted a client question about the threshold.

```powershell
npm run eval:public -- --suite intake --baseline none --repair --run
npm run train:seed -- --out .evaluation/briefready-seed.jsonl
```
