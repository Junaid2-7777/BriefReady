# Benchmark and release history

This ledger includes the 9 December 2026 product audit. Dates and clock times use IST. The original files hold the detailed protocols, frozen manifests, grades and screenshots. A source revision identifies the exact build only when the receipt identifies a clean checkout or a deployed commit. The development manifests below record worktree changes alongside their base revisions.

## 14 December 2026 · Round 3

After the guarded release, two passage-based candidates addressed whole-message holds and filtering. Independent paired schedules, a fixed-label public replay and a separately qualified hosted GOV.UK pilot keep the type of evidence clear. [Round 3 qualification](runs/2026-12-14-routed-qualification/README.md)

The request-intake follow-up compared an unchanged previous release with a broad candidate on a fresh independently keyed 40-case schedule. The broad candidate missed the gate. A separate targeted program exercises reason-specific input guidance and bare project questions. Public corpus v3 adds 144 examples across software, architecture, vehicle procurement and general work. [Intake follow-up](runs/2026-12-14-request-intake/README.md)

Two independently authored paired schedules compare BriefReady to its filed Round 2 product. The public v2 corpus and fixed-candidate replay separately test how the checker and intake policy handle changed conditions and unrelated text. The public-source pilot used explicit selections and stayed outside the product. [Round 3 results and release decisions](runs/2026-12-14-round3/README.md)

## Evidence before the first application build

The Round 1 proposal defined the workflow and planned to measure unsupported promises, missed explicit requirements, first-question quality, question-free controls, sensitivity to a one-phrase change and evidence integrity. Its booking and payment examples were authored illustrations. “Build a modern website quickly” came from the organiser and became a known regression case. External requirements research informed problem selection. The paper's population was 228 software organisations across 10 countries. The project archive reports zero first-party interviews or surveys and no measured freelancer time savings at this stage. [Round 1 proposal](../docs/02-round-1-proposal/BriefReady_Round1_Crashout.md) · [Original evaluation plan](../docs/04-delivery/evaluation.md) · [Evidence provenance](../docs/06-sources-and-resources/sources-and-evidence.md)

## 7 December 2026 · Round 2 build and offline verification

`479464b` introduced the structured extraction, source verification and editable browser flow. The first Vercel deployment served the frontend but failed its API invocations because emitted JavaScript still referenced `.ts` imports. The release record traces the subsequent import fix, a deployed live route, signed-out verification and clean-checkout checks. `66d9fdc` separated vague style qualifiers from named designs. `843099d` kept reservations open when the client specified online booking without the confirmation workflow, and deduplicated equivalent builder scope. `9abe90f` packaged the frozen `843099d` release evidence. Its served configuration was `briefready-r2-v2`, hosted Adaption `glm-5.3-flash`, reasoning effort `none`, a 40-second ceiling and a 5,000-output-token cap. [Release record and revision](../docs/08-release/evidence/release.md)

| Offline measurement | Result | What was exercised |
| --- | --- | --- |
| Faithful scoped requirements | 288/288 accepted with their keyed scope and an unrelated logo obligation intact | 48 keyed meanings, from 3 actions × 2 actors × 2 phases × 4 modalities, rendered in 3 phrasings × 2 clause orders each |
| Deliberately altered candidates | 864/864 altered candidates stayed off committed scope, including 72 atomic rejections | Change actor, phase or modality on each of 288 sources. The test accepts a correction, withholding or a typed rejection where appropriate. |
| Offline fault sensitivity | 8/8 seeded faults detected | Controlling clause, repeated quote occurrence, Unicode offsets, projected guard, exclusion phase, ownership, compatible alternatives and edit attribution |
| Browser revision fault | 1/1 seeded fault detected separately | An isolated change that removed the post-decode revision guard let a stale request appear after a newer request. The unchanged witness had already passed. |
| Clean-checkout release checks | 38/38 offline tests, successful typecheck and build | Release verification reports a fresh checkout of the pinned source. |

These are known-answer fixture results. Each mutation changes one implementation behavior in a temporary copy after an unchanged witness passes. The offline and browser mutations have separate denominators. [Engineering evaluation](../docs/08-release/evidence/evaluation.md) · [Scoped fixture generator](../tests/fixtures/scoped-world.ts) · [Mutation receipt](../docs/08-release/evidence/mutations.json) · [Browser revision witness](../e2e/review.spec.ts)

The offline payment replay fed the same batch to a deliberately weakened quote-only arm, a clause-aware verifier and the full review. The quote-only arm promoted “Let customers pay online” even though the enclosing sentence began “We haven’t decided whether.” The latter two arms kept payment open and retained the booking page. The full review supplied the neutral question. A second fixture with missing analytics evidence returned `UNVERIFIED_EXTRACTION` as an atomic failure. Relevant deterministic tests also cover exact quotes after CRLF and supplementary Unicode, repeated language tied to a speaker, preservation of a launch exclusion and a map prerequisite, and a stronger quantity edit carried as an attributed user note. [Saved replay](../docs/08-release/evidence/evaluation-replay.json) · [Evidence tests](../tests/evidence.test.ts) · [Projection tests](../tests/projections.test.ts)

### Initial public development runs

Three known-example runs used live Adaption `glm-5.3-flash` with the in-process HTTP review handler or its prompt-only counterpart. Each arm used one sequential attempt per scheduled input, a 40-second ceiling, a 5,000-output-token cap, temperature 0 and reasoning effort `none`, as recorded in the manifests. The durations below measure successful attempts on each path and are separate from browser timings. [Original run manifests and attempt ledger](../docs/08-release/evidence/public-runs.json)

| Closed on 7 December, IST | Schedule and development base | Product completed, success p50 / p95 | Comparator completed, success p50 / p95 | Outcome |
| --- | --- | --- | --- | --- |
| 12:15:07 | 8 public cases, v2, worktree based on `233e5a8` | 8/8, 3.142 s / 5.134 s | Strong prompt 1/8, 24.072 s for its sole usable capture | Seven strong responses reached the cap. This capture policy discarded their substantive partial outputs, so their semantic results are unavailable. |
| 12:18:43 | 4 public cases, v2, worktree based on `8ca2f22` | 4/4, 3.082 s / 4.534 s | Plain prompt 4/4, 12.241 s / 13.243 s | Capture retained substantive content even on length-limited responses. Booking, heading correction, conditional map and CSV were paired. |
| 12:19:53 | 20 public cases, v2, worktree based on `8ca2f22` | 18/20, 2.379 s / 5.254 s | Product only | DEV-08 had invalid provider output and DEV-13 failed verification. The failures took 1.568 s and 1.953 s. First-attempt completion was below the 19/20 planning target. |

One development reviewer graded the four-case pair with arm identities visible. Product versus plain, respectively, the grade was 0 versus 14 distinct unsupported commitments, 0 versus 20 affected export lines, 0/14 versus 1/14 requirements missed, and 2/2 versus 1/2 accepted first questions. The plain arm invented booking confirmation and weakened the council approval guard. This public development comparison used the same model under different product and prompt paths. The 44 provider attempts across the three original schedules produced an indicative estimate of 0.03615 native credits at published hosted rates. The billing endpoint settlement was unavailable. [Four-case observations, grades and leave-one-family-out results](../docs/08-release/evidence/validation-plain-comparison.json) · [Development interpretation](../docs/08-release/evidence/evaluation.md)

The release `843099d` replayed all 19 captured schema-valid public batches with zero mechanical defects in 70 checked records. DEV-13 recovered the Café tab and its checkout exclusion in replay. The release also kept the vague website in scope and preserved client ownership of product names in DEV-16. The original 18/20 live completion stands on its original denominator. DEV-14's separate English/Marathi allocation question and DEV-15's missing attached layout were observed extraction omissions. [Public offline replay](../docs/08-release/evidence/public-candidate-replay.json)

### Frozen Round 2 comparison

An isolated AI author froze 12 fictional cases on 7 December at 12:22:46 IST without seeing the implementation or development requests. Four strata of three cases each spanned 11 families. The private answer key covered 47 explicit commitments, 12 open decisions, 11 keyed first questions, one complete control and one one-sentence mutation pair. A separate AI grader scored masked outputs before assignment disclosure. Output format could reveal the arm. The public artifacts retain salted custody hashes and sanitised results. Raw cases, keys and assignments stay in evaluator custody. [Sealed study and custody](../docs/08-release/evidence/sealed-comparison.md) · [Sanitised result](../docs/08-release/evidence/sealed-round2-receipt.json)

| Frozen measure | Deployed `843099d` | Same-model plain prompt |
| --- | ---: | ---: |
| Usable first attempts | 8/12 | 12/12 |
| Successful attempt p50 / p95 | 6.296 s / 9.448 s | 18.085 s / 26.913 s |
| Distinct unsupported promises | 0 | 28 |
| Material unsupported promises | 0 | 21 |
| Export lines affected by unsupported promises | 0 | 52 |
| Explicit commitments missed | 20/47 | 3/47 |
| Accepted neutral first questions | 3/11 | 9/11 |
| Complete controls passed | 0/1 | 0/1 |

The comparison did not pass because only 8/12 pairs were usable and the app missed more explicit requirements. Of the four failed product attempts, three failed verification and one returned invalid provider output. Per-stratum completion was 2/3 bounded, 1/3 qualified, 3/3 competing interpretations and 2/3 missing information, versus 3/3 per stratum for the baseline. The sealed mutation pair had one usable product result out of two. On the eight common usable pairs the app produced 14 fewer unsupported promises and 30 fewer affected lines and missed one more commitment. All 11 leave-one-family-out checks retained this trade-off between fewer unsupported promises and more misses. The one fully specified product control asked no questions and omitted one requirement. Its comparator covered the scope and asked four questions. [Detailed failure and scope accounting](../docs/08-release/evidence/sealed-comparison.md)

The eight successful product reviews contained 54 Confirmed and four Unclear records with zero observed mechanical source span defects. This audit checked location, bounds and exact source wording. Semantic support was a separate grade. Across 24 terminal attempts and zero retries, token counters were 13,820 prompt and 12,756 completion for the product, and 2,120 prompt and 40,371 completion for the plain baseline. One length-limited plain output was graded for substantive content. The provider's settled charges and matched serving region were unavailable. [Sealed result receipt](../docs/08-release/evidence/sealed-round2-receipt.json)

### Signed-out release and independent review

The Round 2 browser receipts witnessed original-clause navigation, the change from unspecified booking to staff-only confirmation, exact source and clipboard preservation, vague website qualifiers and a fresh microjob with zero questions. Controlled Chromium checks also exercised 320 px layout, keyboard focus, actual read-back of all four copy actions, timeout and retry, clipboard denial, refreshing the session, and protection against a superseded result. The scoped Questions view axe check recorded zero violations in the tested state. [Release checks](../docs/08-release/evidence/release.md) · [Saved live booking trace](../docs/08-release/evidence/live-booking.json) · [Controlled browser spec](../e2e/review.spec.ts)

One AI evaluator wrote its own workshop request and used the deployed app. It took 43.7 seconds from the successful submit attempt through the last copy, including 4.95 seconds of generation. It found duplicate builder scope and a launch-date question ranked first because the otherwise open reservation method was absent. A fresh follow-up after `843099d` showed unique builder lines and the reservation question first. Conservative edit attribution remained observable when the evaluator tried a synonymous responsibility edit. The timing and findings describe that single automated encounter. [Independent observation and release follow-up](../docs/08-release/evidence/release.md) · [Fresh follow-up receipt](../docs/08-release/evidence/reservation-follow-up.json)

## 7 December 2026 · Runtime hardening, audit and redesign

`bb9956c` hardened the browser and service. `d0ebf6e` resolved additional source and touch regressions, including supplied assets, duplicate scope, exact outside approvals, and questions on bare website requests. `06b7bd0` separated restoring a working draft from submitting it. `e678078` updated the brand identity. `d6b9626` redesigned the public landing page and separated the app at `/app`. The landing specs exercise navigation into the app, viewport containment and reduced motion. The repository evidence describes functionality and accessibility checks in the tested states. [App audit and fixes](../docs/09-app-audit/README.md) · [Landing spec](../e2e/landing.spec.ts) · [App regression spec](../e2e/polish.spec.ts)

| Hardening observation | Measured result and limits |
| --- | --- |
| Browser capabilities | Chromium, Firefox and WebKit passed the covered 320 px review, source navigation and clipboard flow. The audit includes intermediate and desktop widths, 200%-equivalent layout, forced colors, and automated accessibility assertions. |
| Admission across virtual time | 9,600 decisions across 12 virtual windows, 180 starts admitted per window with a mocked provider. This covers window limiting. |
| Simultaneous admissions | 8 accepted and 48 sent a retry interval out of 56 simultaneous synthetic reviews, followed by successful acceptance after the eight finished. This covers one controlled application instance with a mocked provider. |
| Warm checker microbenchmark | 31 ms median versus 273 ms with the Round 2 core after 10 measured runs per core, on one synthetic request of 11,258 UTF-16 code units and 32 candidates. This measures the verifier, including its optimized quote handling on that note. |
| Saved-batch replay | Zero invalid source spans across 67 evidence-bearing records in 19 public candidate batches. The distinct initial release replay counted 70 checked records on its own revision. |
| Subsequent saved-batch replay | 49/49 keyed commitments, 17/17 open topics and 9/9 keyed first questions across 20 saved candidate batches. All 66 replayed evidence spans matched. This used the updated checker and made zero new provider calls. |
| Hosted GLM public development rerun | 20/20 usable, 19 on first inference and one after eligible repair, 71/71 matching evidence spans, success p50 2.888 s and p95 4.433 s. This was a separate in-process run with v2 on a worktree based on `9abe90f`. |

The hosted rerun closed at 13:10:44 IST and has published run label `development-2026-12-07-f8619807`. Its capture-summary SHA-256 is `a034e620e69e02ca3a86ba96f1ed064269a4256fe68473659a4d810a8bd6ecd3`. Its eligible repair recovered an invalid provider output. The earlier 18/20 first-attempt run and the subsequent 20/20 semantic replay measure different versions and paths. [Audit observations](../docs/09-app-audit/README.md#test-evidence)

## 7 December 2026 · Intake qualification and the v6 release

`276456a` shipped the `briefready-r2-v6` extractor, maintained hosted GLM with reasoning disabled and added a deterministic review for explicit sparse new-website requests. “I want a good website” goes straight to the single checked website task and grounded discovery. The first question asks what the website should help visitors do. “Good” remains visible as exact source wording with an open definition. “Could you make us a site?” gets concrete goal, page and content ownership questions. The short route feeds the shared projection code with a normal review shape. Specific or more detailed requests still use validated model candidates. [Intake behavior and implementation evidence](../docs/07-execution/model-development/intake-results.md) · [Website intake rules](../src/core/website-intake.ts)

The v6 changes also preserve narrow edit boundaries as checked scope constraints, retain inline deadlines under the right role, distinguish real performance targets from vague pace or quality, and keep evidenced authority separate from an optional booking illustration. Staff-only confirmation removes instant confirmation while preserving the booking capability, capacity, photos and launch payment exclusion. Several prompt variants had previously returned an unquoted booking workflow or a self-reference, which failed validation. [Intake trial notes](../docs/07-execution/model-development/intake-results.md#behaviour-reproduced) · [Intake test keys](../docs/07-execution/model-development/intake-evaluation.json)

### Live extractor sweep

Six fictional inputs received one attempt per configuration, plus four targeted GLM v4 follow-ups, for 28 provider calls. This separate sweep used a 25-second timeout. Both GLM models used reasoning effort `none`. Qwen used its default. These are provider schema-validation results. [Original sweep](../docs/07-execution/model-development/intake-results.md#live-extractor-trials)

| Model and prompt | Schema-valid | Median call time |
| --- | ---: | ---: |
| GLM 5.3 Flash, v2 | 6/6 | 2.00 s |
| GLM 5.3 Flash, v3 | 6/6 | 2.78 s |
| GLM 5.2, v3 | 5/6 | 7.17 s |
| Hosted Qwen 3.5 397B, v3 | 0/6 | 25.00 s |
| GLM 5.3 Flash, v4 follow-up | 4/4 | 2.57 s |

All six hosted Qwen calls reached the deadline. The other 22 calls reported usage of 29,158 prompt tokens, of which 6,720 were cached, and 9,756 completion tokens. Billing for the timed-out calls was unavailable. This hosted 397B test is separate from the later local Qwen 4B tests. [Sweep and provider notes](../docs/07-execution/model-development/intake-results.md)

### Twelve-case intake development runs

The following capture metadata was checked against the saved summaries, manifests, attempt statuses and mechanical checks. All six runs used worktrees based on `d6b9626`, with development changes recorded in their manifests. They tested the in-process HTTP path on the same visible intake schedule. The snapshots are chronological observations and do not isolate a single code change. Status counts include the one local review per run. p50 and p95 cover successful full reviews. The mechanical column counts all inspected native records on completed product replies, including records with no evidence, and is distinct from evidence span counts or semantic coverage. [Intake notes and public keys](../docs/07-execution/model-development/intake-results.md)

| Closed on 7 December, IST | Configuration | Usable / scheduled | Product inference count | Product success p50 / p95 | Mechanical records inspected, zero defects |
| --- | --- | ---: | ---: | ---: | ---: |
| 15:11:29 | v4, product only, repair available | 12/12 | 11 | 2.742 s / 3.155 s | 37 |
| 15:15:04 | v4 paired with strong prompt, one attempt per arm | Product 12/12 and strong 12/12 | 11 | 2.701 s / 3.637 s | 36 |
| 15:15:40 | v4, product only, repair available | 12/12 | 11 | 2.379 s / 3.397 s | 38 |
| 15:21:44 | v6, product only, repair available | 11/12 | 12 | 2.540 s / 4.643 s | 38 |
| 15:23:38 | v6, product only, repair available | 12/12 | 11 | 2.252 s / 3.264 s | 40 |
| 15:27:04 | v6, final product-only intake check, repair available | 12/12 | 11 | 2.658 s / 3.879 s | 40 |

The 15:21:44 v6 run lost `INTAKE-11` after an initial verification failure and an unsuccessful repair. That request specifies one exact line of supplied copy, “Pay at the door,” in a plain-text deliverable with a complete scope boundary. Its key keeps payment processing outside the work. The final capture succeeded on all eleven first provider attempts, served the one deterministic review and used zero repairs. The final developer spot check found 8/8 keyed questions, 5/5 keyed first questions and zero questions on all three complete controls. This is product-only evidence on visible development cases. Its published run label is `development-2026-12-07-a724949d`. [Final v6 record](../docs/07-execution/model-development/intake-results.md)

The earlier blinded v4 pair, published as `development-2026-12-07-3976979f`, used the same model in both arms. The output grader found 28/28 versus 9/28 keyed checklist requirements, zero versus one unsupported confirmed commitment, and 2/5 versus 2/5 accepted first questions for product and strong prompt respectively. Complete controls stayed question-free on 3/3 versus 1/3. The strong outputs were available for grading, including 9/12 at their completion cap. The strong arm's successful p50 and p95 were 27.662 s and 30.860 s. Preserve the cap behavior when citing the comparison. [Blinded development result](../docs/07-execution/model-development/intake-results.md)

### Browser and public deployment checks across revisions

These one-shot receipt timings measure individual submitted requests. Each booking row includes the original and staff-amended submissions. The organiser example is the vague website task. The fresh microjob is a separate synthetic edit with zero questions. Each column has one observation per stated request. The exact “I want a good website” browser test, where present, has its own assertions and no recorded latency in these receipts. [Live browser assertions](../e2e/live.spec.ts)

| Environment and date | Booking original / amended | Organiser example | Fresh microjob |
| --- | ---: | ---: | ---: |
| Round 2 public release, v2 `843099d`, 7 December | 3.819 s / 3.180 s | 2.406 s, hosted | 2.744 s |
| Local v6 qualification, 7 December | 4.396 s / 3.981 s | 0.076 s, local | 2.466 s |
| Public v6 `276456a`, 7 December | 4.796 s / 4.177 s | 0.310 s, local | 2.399 s |
| Local v6 with website-purpose verifier, 7 December | 8.264 s / 3.695 s | 0.104 s, local | 2.838 s |
| Public v6 `353a7d0`, 8 December | 3.847 s / 4.150 s | 0.370 s, local | 2.980 s |

The v6 intake qualification recorded 4/4 local live browser specs and 17/17 controlled browser tests, with a passing TypeScript check, production build, 78 unit tests, offline replay and eight verifier mutations. The release retained the input on abort and controlled retry, kept support attribution through editing and passed clipboard fallback. The booking timings include only the review requests; test-run totals and interactions are separate counters. These timings are descriptive and include different environments and, for the vague website, a route change. [Tracked v2 browser receipts](../docs/08-release/evidence/live-booking.json) · [Organiser example receipt](../docs/08-release/evidence/live-vague-website.json) · [Fresh microjob receipt](../docs/08-release/evidence/live-microjob.json) · [v6 qualification](../docs/07-execution/model-development/intake-results.md#verification-and-next-decision)

## 7–8 December 2026 · Data expansion, trained challenger and verifier release

### Invent prompts, authored labels and training are separate instruments

| Stage | Observation | How to interpret it |
| --- | --- | --- |
| Invent pilot, 7 December, 15:35 IST | 32 fictional prompts generated, 22 retained by a development reviewer, 0 below ten words. Four native credits quoted and reserved. | No targets were approved. Among four reviewed family representatives, 3/4 first live requests completed. The failed narrow edit exposed an unsupported rendering of “that’s all”, which a verifier fix recovered on a fresh call while preserving both edits. A workflow example retained the unset threshold condition and omitted the corresponding client question. |
| Invent expansion, 7 December evening | Four batches of 256. The screen retained 256 conditional workflows, 253 narrow-edit or exact-copy requests, 256 launch or ownership cases, and 256 vague-website cases, totalling 1,021/1,024. | Two potential contact or identifier shapes and one lexical near duplicate were removed. All generated inputs had at least ten words. The 104 native credits were quoted and reserved. Itemised settlement was unavailable. Reviewed samples still showed recurring patterns. This remained an unlabelled prompt pool. |
| Authored corpus export | 1,356 prompt/completion pairs, 31 families, 445 recorded stems, 257 inputs under ten words, and 3,082 candidate records. | 20 original authored examples + 248 short authored examples + 768 structured variants + 320 interface, accessibility and handover variants. All rows passed offline checking, and all 1,356 downloaded prompt/completion pairs matched the private raw import and local export. Variants share stems. |
| Reserved challenge inputs | 86 short challenge cases with 14 authored pairs, plus the existing 12 intake and 20 public cases. | Exact normalized text, close wording and known sibling stem checks protect split membership. These visible development sets can share familiar scenario patterns. |
| AutoScientist | Three LoRA iterations completed at 00:04 IST on 8 December. Best win rate 80.16% against stock Qwen, up from 64.29% after iteration one. | The run selected Qwen3.5 4B, rank 16, alpha 32, zero augmentation, three epochs for the selected checkpoint, learning rate `0.00008` and dropout `0.05`. The provider's number of comparisons was unavailable. Its win rate compares against stock Qwen and belongs to the provider's own benchmark. |

The v1 corpus is fully synthetic. Counts of generated prompts, reviewed labels and graded inference outcomes describe different stages. The training audit found 16 generic scope closures labelled as exclusions in the frozen export, whereas the shipping extractor treats them as constraints. Keep the original run and hash attached to these results. [Corpus lineage and commands](../docs/07-execution/model-development/README.md#expanded-corpus) · [Invent pilot notes](../docs/07-execution/model-development/intake-results.md#verification-and-next-decision) · [Training settings and file digests](../docs/07-execution/model-development/trained-extractor.md#training)

### Application comparisons on the frozen 36-case development schedule

The schedule combined 20 public development cases, 12 intake cases and four short challenge cases. Two deterministic cases used the same local route across arms and both passed. The other 34 ran through the original shared verifier at `276456a`. Stock Qwen and the tuned adapter ran in a local loopback server with the same public Qwen3.5 4B Q8_0 base. The training export names a Together base whose weight hash was unavailable. The adapter architecture and vocabulary were checked, and special-token registration and combining marks differed. The incumbent used GLM through Adaption with the production inference configuration. Both output grades and timings apply to these runtime and request combinations. [Schedule, grading and serving limits](../docs/07-execution/model-development/trained-extractor.md)

| Provider-path measure | Production GLM | Stock Qwen local | Trained Qwen, production roles | Trained Qwen, single user message |
| --- | ---: | ---: | ---: | ---: |
| Usable first attempts | 34/34 | 30/34 | 34/34 | 31/34 |
| Explicit requirements preserved | 81/81 | — | 35/81 | 56/81 |
| Keyed open decisions surfaced | 18/18 | — | 6/18 | 12/18 |
| Accepted first questions | 13/13 | — | 6/13 | 9/13 |
| Complete controls passed | 8/8 | — | 3/8 | 5/8 |
| Mutation pairs passed | 4/4 | — | 0/4 | 1/4 |
| Unsupported exported commitments | 0 | — | 0 | 0 |
| Request p50 / p95, seconds | 2.67 / 4.52 | 14.13 / 22.39 | 3.04 / 3.92 | 4.53 / 16.30 |

Stock was a serving and completion control. Its four failures comprised one invalid candidate and three evidence verification failures. Repair recovered 2/4. With the production roles, the tuned model completed every request but often returned a supported opening task while omitting later capacity, ownership, payment boundaries or prerequisites. Its 3,225 completion tokens were much lower than GLM's 10,718 over the same 34 requests. A separate repair-shop probe suggested that the single user message used during training affected completeness. It recovered 5/5 clauses versus 1/5 with the role split, with the launch date still omitted and timing rising from 5.32 s to 15.90 s. The probe motivated a second test on the frozen schedule. [Stock, production-prompt and standalone diagnostic results](../docs/07-execution/model-development/trained-extractor.md#stock-qwen-control)

The training-layout follow-up recovered 21 more explicit requirements and three more accepted first questions than the trained production-role arm, while three first attempts failed. Separate recovery succeeded for 1/3 failed cases. One still failed candidate validation and another failed evidence verification. Even restricted to the 31 commonly usable requests, the tuned format missed 17 more requirements than GLM. Both tested layouts fell short of release gates. One grader recognised some reused incumbent outputs despite fresh assignments, so treat the format comparison as a follow-up on visible development material. Hosting checks also found the team's trained checkpoint absent from the available hosted catalogue. The release kept GLM 5.3 Flash for extraction. [Follow-up and release decision](../docs/07-execution/model-development/trained-extractor.md#training-prompt-follow-up)

### Dataset finding that shipped, verifier improvement

Replaying labelled candidates exposed ten short website requests that lost all 20 proposed discovery records during verification. `353a7d0` added a narrow fallback that restores a missing purpose question for a checked short website deliverable. It preserves an explicit goal, avoids treating an ambiguous or physical site as a new website, and leaves the new question open without pretending a source quote supplies the answer. One witness is “Our theatre needs a website.” [Verifier comparison and treatment](../docs/07-execution/model-development/trained-extractor.md#website-intake-verifier-update) · [Implementation](../src/core/decisions.ts)

The paired verifier experiment used the same GLM candidate batch on the old and proposed checker for each of 11 fictional inputs. The intended website-purpose question ranked first on 4/4 gaps versus 0/4 before. All seven controls kept their questions and checked records. All 36 frozen candidate-batch replays yielded identical reviews after ignoring per-request IDs. These comparisons isolate the verifier change on these sampled batches. They leave the headline model comparison at the pinned original verifier. [Website verifier evidence](../docs/07-execution/model-development/trained-extractor.md#website-intake-verifier-update)

The released change passed all 80 unit tests and seven local review/live browser checks. Production at commit `353a7d0` then passed 4/4 signed-out browser specs and 3/3 targeted API smoke checks. “Our theatre needs a website” gave one question and used hosted GLM extraction. “I want a good website” kept the same first question plus three other questions through the local route. The scoped contact-address edit gave zero questions through hosted extraction. [Recorded change and checks](../docs/07-execution/model-development/trained-extractor.md#website-intake-verifier-update) · [Live spec](../e2e/live.spec.ts) · [Published revision](https://github.com/Junaid2-7777/BriefReady/commit/353a7d02dcebf3f4b6bccea93588d25354d77f18)

## 9 December 2026 · Scope and workflow audit

All 36 fixed-candidate reviews retained their ordered record IDs, categories and questions. All 108 evidence spans matched the original source and fell within their enclosing clauses. Three cases changed their brief or checklist. The checker recovered punctuation in a quoted replacement, identified the wireframe deadline, and kept the two Marathi flyers and four Dutch flyers independently editable. The other 33 produced byte-identical brief and checklist exports. [Audit receipt](runs/2026-12-09-audit/summary.json)

The audited application at `82c87cc` completed all 20 public development requests, including 19 Adaption calls and one local review. All 66 evidence spans matched. The local production build passed 24 controlled Chromium tests and four live workflow tests. Firefox passed the standalone keyboard checks at both widths. Two instrumented Firefox scroll-panel tests terminated the page on both the candidate and the untouched baseline. Independent user outcomes and a new sealed comparison remain open. [Runs, revisions and browser limits](runs/2026-12-09-audit/summary.json)

The published audit at `b9d4bc4` passed both endpoint checks and all nine signed-out browser checks. Five exercised the public benchmark report and archive. Four exercised review workflows. [Deployment and smoke results](runs/2026-12-09-audit/release.json)

## Planned claims and outstanding evidence

- **Human use.** The source archive provides industry background and one independent AI task observation. Human participant outcomes, comparative human task time and product-wide savings still require participant records. [Original evaluation plan](../docs/04-delivery/evaluation.md) · [Round 2 release evidence](../docs/08-release/evidence/release.md)
- **Fresh deployed generalization.** The sealed Round 2 comparison established the observed trade-off on its frozen `843099d` release. Later public benchmarks reuse visible development families and sometimes reuse candidate batches. A fresh independently frozen split against the current deployed product would support a new generalization claim. [Sealed result limits](../docs/08-release/evidence/sealed-comparison.md) · [Benchmark protocol](../docs/07-execution/benchmark-protocol.md)
- **Load and spending.** Admission tests used a mock, provider comparisons used small sequential attempts, and public browser samples are functional canaries. The public two-load-level qualification and optional 1,440-call campaign are plans. Published load thresholds and native-credit estimates are distinct from actual throughput, settled charges and the live application budget. [Experiment plan](../docs/07-execution/adaption-experiments.md) · [App limits and measured checks](../docs/09-app-audit/README.md)
- **Round 3.** Explicit stakeholder conflict, ranking by affected work, and attaching a reply to one decision are proposed improvements with separate fixtures and controls. Their implementation and release evidence belong to the applicable admission and build window. [Proposed declarations](../docs/08-release/README.md#proposed-round-3-improvements) · [Execution roadmap](../docs/07-execution/README.md)
