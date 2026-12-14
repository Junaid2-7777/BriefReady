[![BriefReady · Scope you can trace. A highlighted request links to the words “12 places”.](branding/readme/masthead.png)](https://briefready.junaidahamed.cv)

# BriefReady

A freelancer quoting a booking site needs to know who confirms a place, who supplies the photos and whether payments belong in the first release. BriefReady turns a client’s message into an **editable brief**, a **builder checklist** and **ranked client questions**. Each sourced item links back to the client’s wording.

**[Try BriefReady without signing in](https://briefready.junaidahamed.cv/app#class-booking)** · [Judge guide](docs/final-sprint/JUDGE-GUIDE.md) · [Product PDF](docs/final-sprint/submission/README.md) · [Live benchmarks](https://briefready.junaidahamed.cv/benchmarks#quality-follow-up) · [Local setup](#run-locally)

## Try one change to a brief

> Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.

1. Open [Class booking](https://briefready.junaidahamed.cv/app#class-booking) and select **Review request**. Expand **Two possible builds** to compare confirmation options. Under **Why this is open**, select **View source** to find the words behind the first question.
2. Open **Checklist** and select **Copy checklist**. Check the 12-place limit, the client’s responsibility for photos and the launch exclusion for payments.
3. Select **Edit request**, add “Only staff can confirm a place.” and review again. Staff approval now rules out instant confirmation. The capacity, ownership and payment terms should stay in place.

For a quick review that needs no model call, try [A clear microjob](https://briefready.junaidahamed.cv/app#a-clear-microjob). The copy change, deadline and boundary are already specified, so no follow-up question is needed.

<details>
<summary>See the class-booking example and its original evidence</summary>

![Archived booking review showing the selected capacity record, the original “12 places” clause, client-owned photos and launch exclusion.](branding/readme/class-booking-review.png)

The screenshot uses a fictional archived review. [Before and after staff confirmation](docs/08-release/evidence/live-booking.json) · [Signed-out browser assertions](e2e/live.spec.ts)

</details>

## Round 3 evidence

Team Crashout · Junaid Ahamed · 14 December 2026. The points below are the [organiser’s weights](docs/01-event/rounds-and-rules.md#round-3--the-finish).

| Criterion | Points | What to inspect |
| --- | ---: | --- |
| Completeness of the product | 25 | [Review a request](https://briefready.junaidahamed.cv/app), inspect a quote, edit or restore it, then copy any of the three outputs. [Tested interactions](e2e/review.spec.ts) |
| The three improvements delivered | 20 | [Filed wording and outcomes](docs/final-sprint/FILING-AUDIT.md) cover scope accuracy, input relevance and the dataset with calendar lookup. |
| Reliability under normal use | 20 | The guarded release passed 24 signed-out checks, 180 unit and API tests and 46 controlled Chromium checks. All 8 seeded faults were caught. Both standalone and mixed intake passed their independent preregistered gates. [Verified release receipt](benchmarks/runs/2026-12-14-quality-follow-up/publication.json) |
| Usability and real-world fit | 20 | [Mobile and recovery checks](e2e/review.spec.ts) cover 320-pixel screens, interrupted reviews and blocked clipboard access. First-time freelancer outcomes remain unmeasured. |
| Documentation and roadmap | 15 | [Run locally](#run-locally), [reproduce the benchmarks](benchmarks/REPRODUCE.md) or [inspect the next tests](#roadmap). |

The 24 signed-out checks cover 14 app workflows, nine scorecard and archive checks, and one live calendar lookup. The [earlier Round 3 release receipt](benchmarks/runs/2026-12-14-routed-qualification/release.json) verifies the five-page PDF download.

## Benchmarks

The measured checkout contains **110,000+ tracked text lines**, including **21,362 lines in source and script files**. The total also includes datasets, benchmark records and documentation. [Line count and method](benchmarks/repository-size.json)

On a synthetic 12,000-code-unit Unicode input, warm local guarded-routing p95 fell from **188.933 ms to 1.354 ms** over 20 samples per arm. All **588/588** paired routing decisions agreed. This measurement covers the local parser and selector. [Local routing replay](benchmarks/runs/2026-12-14-quality-follow-up/linear-intake-routing-controls.json)

Standalone fragment screening passed **18/18** release gates on ten fresh blind requests. Correct holds rose from **0/4 to 4/4** and extraction calls fell from **14 to 10**. Both builds kept **18/18** scope obligations and returned **6/6** usable reviews. The panel found zero false holds, wrong masks or evidence defects. [Standalone screening qualification](benchmarks/runs/2026-12-14-quality-follow-up/standalone-bypass-holdout.json)

The revised mixed intake passed **19/19** release gates on a fresh 11-message blind panel. Exact safe mixed reviews rose from **1/5 to 3/5** and complete reviews from **3/5 to 4/5**. Both builds kept **30/34** scope obligations and used 13 extraction calls. The panel found zero false holds, wrong masks or evidence defects. [Fresh mixed-intake qualification](benchmarks/runs/2026-12-14-quality-follow-up/same-call-relevance-follow-up-holdout.json)

In fixed-candidate replays, pasted list questions ranked first in **4/4** cases, up from **0/4**. Settled launch dates stayed in scope with zero surplus questions on **4/4** controls, up from **0/4**. Explicit launch questions appeared once on **3/3** controls, up from **0/3**. These checks use the same candidate records on each revision. [Question completeness replay](benchmarks/runs/2026-12-14-quality-follow-up/question-completeness-controls.json)

Guarded contextual intake passed **18/18** frozen gates. It retained **33/33** explicit obligations and produced **8/8** usable reviews. Correct off-topic holds improved from **0/6 to 5/6**, safe mixed reviews from **0/4 to 2/4**, and useful first questions from **3/4 to 4/4**. The contextual candidate had zero false holds, wrong masks, evidence defects and provider repairs on that panel. [Fresh blind confirmation](benchmarks/runs/2026-12-14-quality-follow-up/contextual-intake-confirmatory-holdout.json)

The narrow release for affirmative grants with inline restrictions passed **15/15** gates. Its fresh panel retained **16/16** obligations and returned **5/5** usable reviews. One repaired review accounts for the aggregate gains over baseline. The fixed-candidate polarity comparison improved from **0/4 to 4/4**. [Narrow release holdout](benchmarks/runs/2026-12-14-quality-follow-up/imperative-polarity-holdout.json) · [Grant controls](benchmarks/runs/2026-12-14-quality-follow-up/qualified-grant-controls.json)

An independent closed-work qualification passed **13/13** gates, with scope up from **28/37 to 32/37** and extraction calls down from **10 to 9**. In fixed provider replays, six supported exact jobs ran locally with **zero calls**, and the three advisory-ID faults used half as many calls while preserving both exports. [Closed-work holdout](benchmarks/runs/2026-12-14-quality-follow-up/guarded-closed-job-holdout.json) · [Controlled throughput](benchmarks/runs/2026-12-14-quality-follow-up/guarded-throughput-controls.json)

A subsequent precision experiment passed **20/20** fixed role-capability controls and improved exact public nominations from **18/36 to 30/36**. The next structural variant passed **16/16** imperative controls and produced one exact zero-call job on a fresh panel. That panel tied the active release on total extraction calls and retained scope. [Controlled evidence and blind gates](benchmarks/runs/2026-12-14-quality-follow-up/README.md#further-precision-experiment)

The guarded release passed an independent eight-case audit. Typed holds rose from **0/4 to 3/4**, with **16/17** requirements and **3/3** useful first questions on each arm. There were **0 false holds** on four reviewable requests per arm. [Blind guarded-release receipt](benchmarks/runs/2026-12-14-quality-follow-up/guarded-release-holdout.md)

The production verifier passed **20/20** fixed-candidate checks, up from **7/20**, and **15/15** harder follow-up checks, up from **7/15**. Further controls put client loans under Client inputs (**4/8 to 8/8**) and kept affirmative deliveries with inline restrictions under Builder tasks (**4/10 to 10/10**). [Verifier replay](benchmarks/runs/2026-12-14-quality-follow-up/verifier-controls.json) · [Harder follow-up](benchmarks/runs/2026-12-14-quality-follow-up/post-pin-controls.json) · [Ownership replay](benchmarks/runs/2026-12-14-quality-follow-up/ownership-controls.json) · [Inline restriction replay](benchmarks/runs/2026-12-14-quality-follow-up/inline-restriction-controls.json)

The broad experimental path raised off-topic holds from **1/12 to 11/12**. An isolated standalone flag raised holds from **1/12 to 10/12** with no paired loss of scope or usable reviews. Both experimental routes remain gated. [Current scorecard and metric directions](https://briefready.junaidahamed.cv/benchmarks#quality-follow-up)

An isolated mixed-intake revision improved public nominations from **25/36 to 30/36** with added guards. The blinded provider comparison passed **1/4** mixed reviews on each arm, below the release gate. [Mixed screening evidence](benchmarks/runs/2026-12-14-quality-follow-up/README.md#isolated-mixed-screening)

A separate same-call fallback raised exact safe mixed reviews from **0/5 to 1/5** on 11 fresh messages, below the release gate of **2/5**. Both arms retained **31/32** obligations and held **2/2** unrelated messages. [Sealed fallback evaluation](benchmarks/runs/2026-12-14-quality-follow-up/same-call-relevance-fallback-holdout.json)

On the [earlier 40-case holdout](benchmarks/runs/2026-12-14-scope-retention/README.md), the candidate put the right question first on **18/21 requests, up from 11/21**, and correctly held **8/12 unrelated inputs, up from 2/12**. It masked zero of 20 genuine project questions. Both candidates from that study were withheld under the release gates. The guarded verifier includes the targeted fixes for reported work and exact punctuation evidence. [Earlier live results](https://briefready.junaidahamed.cv/benchmarks#scope-retention)

### Three improvements built and tested

| Filed improvement | Available in the signed-out app | What the evidence supports |
| --- | --- | --- |
| Broader project reviews | The verifier checks the surrounding clause for limits, ownership, approval conditions and phases. Try changing an approval or a quantity. | Controlled replay reproduces clause-level fixes. The two-stage candidate retained 118/144 requirements against 104/144 for Round 2. Both broader candidates missed the 27/28 usable-review gate. [Replay](benchmarks/corpus/v2/README.md#replay-failures-without-inference) |
| Off-topic and mixed inputs | Try “I want a car”, then **Edit request** and try “Draw a floor plan.” The first keeps the draft and asks for a task. The second asks what space the plan should cover. | Guarded contextual intake can hold standalone questions and identify checked unrelated passages. It passed all 18 release gates on a fresh blinded panel. [Guarded contextual confirmation](benchmarks/runs/2026-12-14-quality-follow-up/contextual-intake-confirmatory-holdout.json) |
| Larger dataset and opt-in lookup | The [v2](benchmarks/corpus/v2/README.md) and [v3](benchmarks/corpus/v3/README.md) datasets add **288 labelled synthetic messages in 72 scenario groups**. After a review, open **Check UK bank holidays** and select a region and date. | **Delivered.** [Nine of nine checks](benchmarks/runs/2026-12-14-bank-holidays/receipt.json) kept the rendered and copied outputs unchanged. The [live GOV.UK check](benchmarks/runs/2026-12-14-bank-holidays/release.json) showed the publisher and retrieval date. |

### How the two candidates compared

Each candidate faced the filed Round 2 build on a different set of 40 fictional messages. Of those, 28 contained reviewable work and 12 were unrelated. All **160/160** scheduled submissions returned a result or an error, with zero HTTP 429 responses. These were serial trials. They do not measure production load.

| Candidate, withheld from production | Usable reviews, Round 2 → candidate | Requirements kept, Round 2 → candidate | Candidate correctly held | Candidate safely filtered |
| --- | ---: | ---: | ---: | ---: |
| [Two-stage](benchmarks/runs/2026-12-14-routed-qualification/README.md#two-stage-results) | 18/28 → 22/28 | 104/144 → 118/144 | 12/12 | 4/8 |
| [One-call](benchmarks/runs/2026-12-14-routed-qualification/README.md#one-call-results) | 23/28 → 24/28 | 149/204 → 134/204 | 10/12 | 5/8 |

When given the correct labels and candidate records, the one-call checker kept the brief, checklist and ordered questions identical on [36/36 mixed examples](benchmarks/runs/2026-12-14-routed-qualification/README.md#public-fixed-label-replay). The held-out trials include the harder step of finding the right labels and extracting the work.

[Benchmark index](benchmarks/README.md) · [Study catalog](benchmarks/catalog.json) · [Round 3 qualification report](benchmarks/runs/2026-12-14-routed-qualification/README.md)

## Run locally

Use Node.js 24, npm and Git.

```sh
git clone https://github.com/Junaid2-7777/BriefReady.git
cd BriefReady
npm ci
npm run dev
```

Open the [local workspace](http://127.0.0.1:5173/app) and choose **A clear microjob** or paste “Draw a floor plan.” Both run locally without a provider key.

For fuller reviews, create a local `.env` from [.env.example](.env.example), set `ADAPTION_API_KEY` and restart the server. To enable the separate GOV.UK option, set `BRIEFREADY_BANK_HOLIDAYS=1`. Keep credentials on the server. Model-backed requests send the submitted text to Adaption, so use fictional or authorised text. The tab keeps the draft and edits in memory. Copy what you need before refreshing.

```sh
npm run typecheck
npm test
npm run test:mutations
npm run build
npx playwright install chromium
npm run test:e2e
```

## Roadmap

1. **Protect mixed requests.** Reproduce failures where a hypothetical assignment becomes a promise or a condition changes the scope. Retest both against new, independently keyed cases before widening automatic filtering.
2. **Test an unaided handoff.** Ask freelancers to check a new message, locate the first decision and copy a safe checklist. Record where they hesitate or lose a qualification.
3. **Follow a client reply.** If users return with answers, trial a session-only update that links the reply to the affected question and preserves the original source. [Roadmap and decision criteria](docs/final-sprint/FURTHER-IMPROVEMENTS.md)

## Technical reference

<details>
<summary><strong>How the source, scope records, and exports fit together</strong></summary>

```mermaid
flowchart TD
    accTitle: How BriefReady turns a client request into three outputs
    accDescr: Supported off-topic input gets guidance. Supported sparse projects and exact copy edits use local review. Other requests use model extraction. Both review paths check proposed scope against the original clauses.

    request["Paste the client's request"]
    request --> guidance["Recognized standalone non-project input<br/>Explain and invite revision"]
    request --> local["Supported sparse projects and exact edits<br/>Local review"]
    request --> model["Other requests<br/>Model extraction"]
    local --> check["Check each quote in its original clause"]
    model --> check
    check --> review["Review scope and open decisions"]
    review --> brief["Editable<br/>brief"]
    review --> tasks["Builder<br/>checklist"]
    review --> ask["Ranked client<br/>questions"]

    classDef checked fill:#D9F779,stroke:#68753B,color:#151B2D
    class check checked
```

The browser snapshots the message and its revision when you select **Review request**. Guarded intake can explain why a supported standalone input needs revision. The server handles supported sparse project requests and narrowly defined quoted copy edits locally. For fuller requests, Adaption proposes structured records. Both review paths use the same checked model. [Review endpoint](src/server/api.ts) · [Guarded intake](src/core/guarded-request-intake.ts) · [Sparse projects](src/core/sparse-project-intake.ts) · [Extractor and schema](src/server/extract.ts)

1. **Locate the evidence.** A checked quote has a source ID, start and end offsets, and the bounds of its enclosing clause. Offsets are half-open JavaScript UTF-16 positions. `source.text.slice(start, end)` must recover the exact quote. The enclosing words matter when “payments” occurs in “No payments at launch.” [Evidence matching](src/core/evidence.ts) · [Data types](src/core/model.ts)
2. **Decide what the client committed to.** The verifier checks the candidate against supported language patterns for actors, quantities, conditions, exclusions, and phases. An explicit exclusion can be Confirmed. Ambiguous wording can be Unclear. A Missing decision has no quotation and explains what the answer would settle. An unusable extraction can return a retryable failure. [Verifier](src/core/verify.ts) · [Decision rules](src/core/decisions.ts)
3. **Derive the outputs.** The brief groups builder work, constraints, client responsibilities, exclusions, dates, open items, context, and user notes. The checklist keeps the work and its boundaries. Questions are ordered by how many linked, active builder tasks they affect, with tie-breaks for website purpose and source order. Hypothetical builds appear only when a decision has compatible alternatives. [Output logic and serializers](src/core/projections.ts)
4. **Review and revise.** Use **View source** to inspect the passage and **Back to record** to return. You can edit a scope item, mark it **To be confirmed**, or **Restore wording**. If you change “12 pages” to “20 pages”, the new quantity is attributed to you. Copy the brief, checklist, question list, or a single question. If clipboard access fails, the workspace offers selectable text. [Review interface](src/ui/ReviewPanel.tsx) · [Edit and copy checks](tests/projections.test.ts)

</details>

<details>
<summary><strong>Read the complete model comparison and the sealed result</strong></summary>

![Scope retained on the 8 December synthetic development suite across the GLM and tuned Qwen configurations.](branding/readme/scope-retention.png)

The December 8 schedule contained 36 fictional requests. Two went through the shared model-free route. This table covers the other 34 first attempts on the pinned verifier. “Complete controls” are requests whose answer key calls for fully covered work and no unnecessary questions.

| First-attempt measure | GLM 5.3 Flash | Stock Qwen | Tuned Qwen, production prompt | Tuned Qwen, training prompt |
| --- | ---: | ---: | ---: | ---: |
| Usable reviews | 34/34 | 30/34 | 34/34 | 31/34 |
| Explicit requirements retained | 81/81 | Ungraded | 35/81 | 56/81 |
| Expected open decisions surfaced | 18/18 | Ungraded | 6/18 | 12/18 |
| Accepted first questions | 13/13 | Ungraded | 6/13 | 9/13 |
| Complete controls passed | 8/8 | Ungraded | 3/8 | 5/8 |
| Pairs differing by one phrase passed | 4/4 | Ungraded | 0/4 | 1/4 |
| Distinct unsupported commitments exported | 0 | Ungraded | 0 | 0 |
| Handler latency, median / p95 | 2.67 / 4.52 s | 14.13 / 22.39 s | 3.04 / 3.92 s | 4.53 / 16.30 s |

Adaption served GLM. Qwen ran locally with quantized weights. The tuned checkpoint used 1,356 verified synthetic training pairs. The training-prompt follow-up reused the incumbent responses. Timing reflects each serving setup, and semantic grades used the frozen key and automated graders. [Per-case outcomes](benchmarks/runs/2026-12-08-adaption/cases.json) · [Scoring keys](benchmarks/runs/2026-12-08-adaption/scoring-keys.json) · [Grading rubric](benchmarks/runs/2026-12-08-adaption/rubric.md) · [Training record](docs/07-execution/model-development/trained-extractor.md)

**Earlier sealed comparison, 7 December.** An independent agent authored and froze 12 fictional requests. A separate agent graded masked outputs from the checked product and a plain brief prompt using the same model. Across the full schedule, the checked product produced 0 distinct unsupported promises and missed 20/47 commitments. The plain prompt produced 28 unsupported promises and missed 3/47. Completion was 8/12 and 12/12 respectively. Across the eight pairs where both returned usable output, BriefReady made 14 fewer unsupported promises and missed one additional commitment. The comparative acceptance criteria failed. First-time freelancer outcomes and time savings remain unmeasured. [Sealed score and custody record](docs/08-release/evidence/sealed-round2-receipt.json) · [Metric definitions](benchmarks/METRICS.md)

</details>

<details>
<summary><strong>Trace the December 9 audit and reproduce the checks</strong></summary>

The audit tested revision [82c87cc](https://github.com/Junaid2-7777/BriefReady/tree/82c87cc9caab9fa5bff0bcc4845d743dbc4128b4). Its fixed-candidate replay reused 34 saved GLM candidate batches and two local reviews. All 36 retained their ordered record IDs, categories, and questions. All 108 inspected quotes matched their source and fell inside their enclosing clauses. The brief and checklist were byte-identical for 33/36 requests. The other three preserved quoted-copy punctuation, attached a deadline to the correct wireframe milestone, and separated Marathi and Dutch flyer quantities. [Audit receipt](benchmarks/runs/2026-12-09-audit/summary.json)

A separate December 8 replay explains a change you can try in the app. On four short website requests with an unstated purpose, asking the right first question went from **0/4 to 4/4**. All seven controls retained their questions and checked records. [Website-purpose release receipt](benchmarks/runs/2026-12-08-release/website-purpose.json)

The December 9 revision passed **96/96** unit and server tests, caught **8/8** seeded faults, and passed **24/24** controlled and **4/4** live Chromium workflows against the production build. Two instrumented Firefox checks terminated on both the baseline and the candidate. Standalone Firefox keyboard and pointer checks passed at both tested widths. The live audit ran the same 20 development inputs on three revisions. The [dated audit](benchmarks/runs/2026-12-09-audit/summary.json) reports the final run separately.

After deployment, signed-out Chromium sessions passed **9/9** browser checks on the public site, including a revised class booking, draft restoration, and the benchmark chart at mobile width. Both API checks passed, confirming the configured GLM model and the December 9 archive. [Public release receipt](benchmarks/runs/2026-12-09-audit/release.json)

Use the [local setup commands](#run-locally) for credential-free checks. Run `npm run test:replay` for a source-verification example.

For a fresh provider run, configure `ADAPTION_API_KEY` and run `npm run eval:public -- --run --baseline none --repair`. This consumes provider credits. For signed-out browser verification against a running instance, set `BRIEFREADY_LIVE_URL` and run `npx playwright test e2e/live.spec.ts`. The historical 36-case audit replay depends on its private synthetic capture. The public checkout includes regression tests, the scoring keys, case-level results, and hashes for comparing runs. [Reproduction runbook](benchmarks/REPRODUCE.md) · [Fixture inventory](benchmarks/FIXTURES.md) · [Continuous verification](.github/workflows/verify.yml)

</details>

<details>
<summary><strong>API contract, privacy, limits, and recovery</strong></summary>

`POST /api/reviews` accepts an uncompressed JSON body with a nonempty `text` string of up to 12,000 UTF-16 code units and a nonnegative integer `revision`. This request exercises local intake.

```json
{"text":"I want a good website","revision":1}
```

A completed review returns `review.source`, `review.records`, and operational `meta`, including the route used, attempt count, and duration. Model-backed reviews include the configured model name. Local intake reports `provider: "BriefReady"` and `model: null`. The browser validates record structure, quote offsets, and the submitted text and revision before accepting a response. Failures return a typed `error` with a retryability flag. `GET /api/health` reports provider configuration without making an inference call. [API handler](src/server/api.ts) · [Browser response validation](src/ui/reviewRequest.ts)

The workspace requests the negotiated format with `intake: "v1"`. When enabled, a reviewed response adds `outcome: "reviewed"` and an intake classification. A held response has `outcome: "held"`, the unchanged source and a checked reason. The workspace offers revision directly from that response. The legacy shape remains available. Check the `intake` field in health for the effective capability mode. [Intake modes](.env.example) · [Review outcomes](docs/final-sprint/02-input-relevance.md#integrate-through-the-ordinary-review-route)

Review text and edits live in tab memory. Refreshing the page clears the working review. On the model-backed path, the server sends the submitted text to Adaption and requests `store: false`. The provider key stays server-side. BriefReady keeps request text and model response bodies out of its application logs. Use client text you are authorised to share with that processor. [Provider request](src/server/adaption.ts) · [Workspace state](src/ui/App.tsx)

The default review deadline is 40 seconds. Each inference attempt has a 5,000-token completion cap. An eligible extraction or verification failure can trigger one fresh attempt within the remaining review deadline. The application defaults to 30 accepted reviews per minute per client address, 180 review or repair starts per minute per warm instance, and 8 concurrent reviews. The documented Vercel edge rule allows 120 review submissions per minute per IP per edge region. On a rate limit, the workspace retains the draft and displays the retry time when available. [Service settings](.env.example) · [Rate limiter](src/server/rate-limit.ts) · [Deployment audit](docs/09-app-audit/README.md)

For a local production build, run `npm run build` followed by `npm start` and open [the production-mode workspace](http://127.0.0.1:4173/app). Vite builds the three page entries, React renders the review workspace, and the Node service handles reviews. [Build configuration](vite.config.ts) · [Local server](server.ts) · [Vercel configuration](vercel.json)

</details>

<details>
<summary><strong>Repository map, machine-readable evidence, and project history</strong></summary>

The repository catalog tracks published studies. The hosted JSON tracks the revision deployed to the website.

| If you need… | Start here |
| --- | --- |
| The current inventory of studies, fixture sets, and receipts | [Machine-readable catalog](benchmarks/catalog.json) · [Benchmark index](benchmarks/README.md) |
| The data behind a specific reported result | [Round 3 qualification](benchmarks/runs/2026-12-14-routed-qualification/README.md) · [December 9 audit JSON](benchmarks/runs/2026-12-09-audit/summary.json) · [December 8 model comparison JSON](benchmarks/runs/2026-12-08-adaption/summary.json) |
| The complete public project reference for AI agents, including the underlying benchmark data | [Hosted project JSON](https://briefready.junaidahamed.cv/benchmarks/agent.json) · [Archive builder](src/build/benchmark-archive.ts) |
| A worked example or a regression to reproduce | [Worked cases](docs/03-product/worked-cases.md) · [Improvement witnesses](benchmarks/IMPROVEMENTS.md) · [Benchmark history](benchmarks/HISTORY.md) |
| The evidence rules and implementation boundaries | [Product contract](docs/07-execution/build-contract.md) · [Shared types](src/core/model.ts) · [Verifier tests](tests/evidence.test.ts) |
| The original submission and delivery record | [Round 1 proposal](docs/02-round-1-proposal/BriefReady_Round1_Crashout.pdf) · [Round 2 release and provenance](docs/08-release/README.md) · [Execution roadmap](docs/07-execution/README.md) |
| Official logos, colors, and editable brand assets | [Brand kit and Canva guide](branding/README.md) |

</details>

---

Built by **Team Crashout** for **CodeElite Pune**. BriefReady is licensed under the [GNU General Public License, version 3](LICENSE).
