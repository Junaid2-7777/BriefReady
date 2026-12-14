# Reproduce a BriefReady benchmark

Use this runbook to choose a benchmark, reproduce the measurements and tell the next agent exactly what was tested. For the current results and their evidence, see the [benchmark index](README.md). For the policy behind case selection and adjudication, see the [benchmark protocol](../docs/07-execution/benchmark-protocol.md). For competition windows and acceptance requirements, see the [execution roadmap](../docs/07-execution/README.md) and [product contract](../docs/07-execution/build-contract.md).

## Choose the measurement

| Decision | Run | Controls and limits |
| --- | --- | --- |
| Did the verifier or exporter change its behaviour? | Unit suite, frozen candidate replay, independent scope world and checker mutations | Offline. Start here for changes to the meaning, evidence, decisions or projections code. Reusing exact candidate bytes holds generation fixed. |
| Can someone paste, inspect, edit, copy, cancel and retry? | Controlled Playwright specs | Fixture or fault responses make it possible to reproduce UI and transport behaviours. Inference quality needs its own study. |
| Does a released build work on the public paste-to-export path? | Signed-out live Playwright spec | The real deployment may call the provider. A smoke test verifies its specific workflows. |
| What does the full application add to a same-model plain or strong prompt? | Public evaluator with `--baseline plain` or `--baseline strong` | Both arms use the same selected hosted model. Compare usable captured work, unsupported promises, scope retention and the first question. |
| Is a hosted extractor or repaired product configuration viable? | Public evaluator with `--baseline none`, with a separate `--repair` run where appropriate | Report the exact inference route, first attempts, terminal failures and recovery calls. |
| Will a tuned checkpoint meet the current extractor's standard? | Trained-extractor runner through the common review handler | Compare the incumbent, stock control and trained variant on the frozen schedule, with a separate training-layout diagnostic. |
| Can the team claim an improvement on previously unseen work? | Newly sealed paired study following the protocol | Evaluation owners prepare and hold separate case families, run manifests, prompts and keys. Developer-visible reruns are regression evidence. |

Run `npm run corpus:v3` to check or regenerate the frozen developer-visible corpus. Run `npm run eval:intake:v3 -- --check` to verify the dated preflight receipt. It checks whole-request holds and mixed-mask spans before extraction, without provider credentials. The fresh paired inputs and answer keys stay in evaluator custody. [Public corpus and design notes](corpus/v3/README.md) · [Intake study](runs/2026-12-14-request-intake/README.md)

Run `node scripts/check-scope-routing.ts --checkout <candidate-checkout> --check` to reproduce public fixed-label evidence for the one-call candidate. This uses the public answer key and checks only local routing and protected source ranges. For the separately gated calendar, run `node --test tests/bank-holidays.test.ts` and the calendar Playwright spec. [Final qualification](runs/2026-12-14-routed-qualification/README.md) · [Calendar protocol](../docs/final-sprint/LOOKUP-INTEGRATION.md)

## Environment and evidence location

- Run commands from a known repository checkout. Record `git rev-parse HEAD`, runtime changes, `node --version`, `npm --version` and relevant browser, Python and deployment versions. The project pins Node `24.x` in [package.json](../package.json). Use that version for a fresh checkout. The grade aggregator uses Python 3 and the standard library.
- Install the locked dependencies with `npm ci`. For browser checks, install Chromium with `npx playwright install chromium`. The [checked-in Playwright config](../playwright.config.ts) uses Chromium, one worker, a retained-on-failure trace and a localhost server at port 5173 unless `BRIEFREADY_LIVE_URL` is set.
- Write new ad hoc captures under a unique `.evaluation/` run directory. Git ignores this directory. Use the exact case-set and capture digests from the run receipt. Keep training checkpoints, local provider credentials, raw provider replies, native/private logs, authentication material and sealed inputs in their existing private location. Git-ignore and deployment-ignore policy is recorded in [.gitignore](../.gitignore) and [.vercelignore](../.vercelignore).
- The hosted command reads `ADAPTION_API_KEY` from the process environment or the local `.env` accepted by the Node launcher. Add the credential only to an approved local server-side environment. Log the model, reasoning effort, timeout and token cap. Exclude the credential, provider-private resource identifiers, and any client text without consent from redistributable evidence. See [.env.example](../.env.example) and the [provider experiment policy](../docs/07-execution/adaption-experiments.md).
- Before publishing a report, label the input provenance. Use synthetic requests or text with consent and suitable redaction. Tenant data, partner data, private dumps and keyed sealed material stay under their established custody. A report may contain hashes and anonymized metrics while their raw supporting artefacts stay outside the checkout.

## Offline checker, renderer and contract

```powershell
npm run typecheck
npm test
npm run test:replay
npm run test:mutations
npm run build
```

These commands need no live credentials. `npm test` runs `tests/*.test.ts` and `src/server/*.test.ts`. It covers evidence and source offsets, verified records, projections, edit attribution, API validation and failure handling, and mocks for provider timeout, cancellation and repair. A successful typecheck or build establishes that static gate. Retain the executed test counts separately.

| Targeted replay | What to assert | Source and retained evidence |
| --- | --- | --- |
| `node --test tests/scoped-world.test.ts` | The keyed grammar spans 48 distinct meanings and 288 requests. Each case keeps an unrelated logo control. On each source, actor, phase and modality substitutions produce 864 unsafe candidate checks in total. Count corrected or withheld errors and typed atomic rejections distinctly. | [World generator](../tests/fixtures/scoped-world.ts) · [World oracle](../tests/scoped-world.test.ts) · [Recorded engineering evaluation](../docs/08-release/evidence/evaluation.md) |
| `node --test tests/evidence.test.ts tests/hardening.test.ts tests/projections.test.ts` | Review evidence points to the correct original occurrence in UTF-16. Required, conditional, undecided and excluded meanings stay distinct. A phase-limited exclusion and a prerequisite survive projection. A stronger user edit is attributed to the user. Already-filled fields and complete micro-jobs do not acquire extra questions. | [Evidence](../tests/evidence.test.ts) · [Hardening](../tests/hardening.test.ts) · [Projections](../tests/projections.test.ts) |
| `node --test src/server/api.test.ts src/server/recovery.test.ts src/server/node-transport.test.ts` | The original text and revision survive; invalid extraction fails closed; eligible schema or evidence failures can repair once within the deadline. Cancellation, quota, capacity and timeouts have their specified test outcomes. Rate limiting and the transport fault are deterministic checks. | [API](../src/server/api.test.ts) · [Recovery](../src/server/recovery.test.ts) · [Transport](../src/server/node-transport.test.ts) |
| `npm run test:replay -- --json` | The same crafted batch feeds quote-only, clause-aware and full review. The quote-only arm admits an undecided payment as a builder task. Both real checker paths withhold it, and the full review keeps the question. A second witness rejects an unlocatable assertion as `UNVERIFIED_EXTRACTION`. | [Replay runner](../scripts/replay.ts) · [Frozen example](../docs/08-release/evidence/evaluation-replay.json) |
| `npm run test:mutations` | Every unmodified witness must pass before its fault is introduced. The runner applies eight one-at-a-time faults in a temporary copy and reports `detected`, `survived`, anchor changes or tooling failures. The superseded browser-response scenario has its own test and lies outside the eight-fault count. | [Mutation program](../scripts/mutation-test.ts) · [Recorded result](../docs/08-release/evidence/mutations.json) |

For a verifier-only comparison, capture the original request and one parsed candidate batch per case once. Run the two verifier versions over identical request and candidate bytes, preserving original offsets and using the same renderer unless the renderer itself is the variable under test. Normalize only run-generated identifiers when comparing outputs, preserving all semantic fields and invariants. Derive the before/after brief, checklist and ordered questions. Record the case ID, the one change under test, explicit atom and decision outcomes, and any changed unrelated case. Keep a broad unchanged control schedule beside the narrow repair witness. Use an inference capture only when the parsed batch is available. A failed attempt without a parsed batch has no checker replay input. [Historical website-intake comparison](../docs/07-execution/model-development/trained-extractor.md#website-intake-verifier-update)

### Recheck the 9 December audit

The receipt identifies the starting revision (`b5c1a0b`), tested revision (`82c87cc`), case and capture digests, and the three changed exports. For a public checkout, these focused tests reproduce the source-wording, ownership, edit, baseline-format and service regressions using synthetic fixtures and mocked provider responses. The complete audit run passed 96/96 unit and server tests and detected 8/8 injected faults. [Audit receipt](runs/2026-12-09-audit/summary.json) · [Improvement witnesses](IMPROVEMENTS.md#scope-and-exports-audited-on-9-december-2026)

```powershell
node --test tests/hardening.test.ts tests/projections.test.ts tests/baseline-format.test.ts
node --test src/server/api.test.ts src/server/recovery.test.ts src/server/node-transport.test.ts
```

Exact reproduction of the 36-case replay requires access to the original private synthetic incumbent capture. Match its SHA-256 to `fixedCandidateReplay.incumbentCaptureSha256` in the receipt. Run the same 34 saved batches and original sources through each revision's verifier, run the two local requests through the deterministic intake, then serialize the unedited brief, checklist and ordered questions. Compare record IDs, categories and question order across all 36. Compare both serialized exports byte for byte and inspect the three changed cases. For every sourced record, check that its original UTF-16 slice equals the quote and falls inside the recorded clause. [Frozen study key](runs/2026-12-08-adaption/scoring-keys.json) · [Replay results](runs/2026-12-09-audit/summary.json)

For a fresh generation run, use the core public suite and the server-side Adaption credential. The audit used `glm-5.3-flash`, reasoning effort `none`, a 40-second timeout and a 5,000-token completion cap. The first command previews the 20-case schedule without inference. The second records new outputs under `.evaluation/` and permits one eligible repair per review. Use each run's own completion count, provider-call count, evidence checks and timings. The receipt contains all three observed runs and their revisions. [Runner](../scripts/evaluate-public.ts) · [Audit receipt](runs/2026-12-09-audit/summary.json)

```powershell
npm run eval:public -- --baseline none --repair
npm run eval:public -- --run --baseline none --repair
```

## Controlled and public browser verification

### Controlled local browser

```powershell
# In a shell with BRIEFREADY_LIVE_URL unset
npx playwright test --list
npm run test:e2e -- e2e/benchmarks.spec.ts e2e/landing.spec.ts e2e/navigation.spec.ts e2e/polish.spec.ts e2e/review.spec.ts
```

The five named specs register 25 controlled Chromium tests. Discovery across all six specs lists 29, including the four live cases. The additional benchmark-page test checks that the displayed audit measurements match the receipt and that the earlier model comparison retains its date. The config reuses a server at `127.0.0.1:5173` if one is already running. Verify that the process serves the intended checkout. The controlled tests also cover navigation and restored drafts, 320 px reflow, long-draft evidence access, keyboard focus, four clipboard actions, obsolete manual copies after edits, and retry after interrupted reviews or rate limits. The review and polish suites intercept the review API for controlled scenarios. [Benchmarks](../e2e/benchmarks.spec.ts) · [Navigation](../e2e/navigation.spec.ts) · [Landing](../e2e/landing.spec.ts) · [Review](../e2e/review.spec.ts) · [Polish](../e2e/polish.spec.ts)

To repeat the production-build check locally, run `npm run build` followed by `npm start`. In a second shell set `$env:BRIEFREADY_LIVE_URL = 'http://127.0.0.1:4173'` and rerun the five named specs. With the Adaption key configured on that server, run `npm run test:e2e -- e2e/live.spec.ts` for the four provider-enabled workflow checks. The audit recorded 24/24 controlled and 4/4 live passes on the local production build. Two instrumented Firefox scroll tests terminated the page at both tested widths on the starting and audited revisions. Standalone Firefox keyboard and pointer checks reached the first and last evidence at both widths. [Browser results and limits](runs/2026-12-09-audit/summary.json)

The current config selects one Chromium browser. Historical Firefox, WebKit and accessibility observations carry their own tested scenarios and configuration. A successful Chromium default run is evidence for that Chromium schedule. Keep device, width, reduced-motion and forced-colors findings attached to the actual tests that exercised them.

### Signed-out deployment smoke

Set the observed deployment URL and a new local evidence directory in a separate shell. The public alias can move to a new release. Keep the tested deployment ID, revision and health payload with the results. The URLs below are the public BriefReady app and its health endpoint.

```powershell
$env:BRIEFREADY_LIVE_URL = 'https://briefready.junaidahamed.cv'
$env:BRIEFREADY_EVIDENCE_DIR = '.evaluation/live-smoke-unique-run-id'
Invoke-RestMethod "$env:BRIEFREADY_LIVE_URL/api/health"
npm run test:e2e -- e2e/live.spec.ts
```

The first case generates two reviews. It preserves the initial booking request, inspects a highlighted quote, copies the checklist, appends the staff-only constraint and verifies that the contradictory instant-confirmation alternative disappears. Check that capacity, client photo responsibility and launch payment exclusion survive, and that an unsettled client-facing response remains distinguishable from confirmation authority. The other three cases cover the vague organizer example, the deterministic short-website branch with `attempts: 0`, and a complete heading correction with zero open questions. The suite can therefore submit five review requests, at least one of which is deterministic on a build using the expected path. Read response metadata to count actual inference and repair attempts. With an evidence directory set, the suite writes selected screenshots and native JSON for the booking, vague-website and micro-job witnesses. [Live Playwright test](../e2e/live.spec.ts) · [Historical deployed evidence](../docs/08-release/evidence/release.md)

For the website-purpose verifier change, submit `Our theatre needs a website.` through the normal public path and require `What should the website help visitors do?` as the first question. Compare to a bounded edit such as `Our club needs its site contact address changed. Nothing else is needed.` with zero invented website-purpose questions. Report the deliberately chosen smoke inputs and results separately from the 36-case model comparison. [Shipped verifier change and controlled comparison](../docs/07-execution/model-development/trained-extractor.md#website-intake-verifier-update)

## Same-model public comparison and hosted-model sweeps

The public evaluator executes the real application request handler in process. A prompt-only arm calls Adaption directly with the same selected model, and the product arm may bypass the provider for sparse intake. It produces benchmark captures, rather than semantic grades. The core schedule has 20 public development cases. The intake schedule has 12 developer-authored synthetic cases. [Runner](../scripts/evaluate-public.ts) · [Prompt-only definitions](../scripts/public-benchmark-prompts.ts) · [Core cases](../docs/07-execution/benchmark-cases.json) · [Intake cases](../docs/07-execution/model-development/intake-evaluation.json)

Preview the exact schedule without inference. Repeating `--case` selects those IDs in fixture order, and a full mutation pair survives filtering only if both members are selected. `--seed` is an unsigned 32-bit integer that controls the paired execution order and masked sides. The default is `675321`.

```powershell
npm run eval:public -- --help
npm run eval:public -- --suite core --baseline plain --seed 675321
npm run eval:public -- --suite intake --baseline strong --case INTAKE-01 --case INTAKE-02 --seed 675321
```

After choosing the host model, setting the safe configuration and confirming the intended workload, add `--run` to execute. `plain` uses the conventional brief prompt. `strong` is the default evidence-aware prompt-only arm. Use `none` for a product-only schedule. The paired schedules use one inference attempt per provider-backed arm per case, with no repair. Recovery can be evaluated by running a product-only capture with `--repair` and retaining it as a distinct run.

```powershell
# Paired hosted experiment. Keep the paid route and known case workload intentional.
npm run eval:public -- --suite core --baseline plain --seed 675321 --run

# Standalone hosted product recovery experiment, with a separate attribution and result.
npm run eval:public -- --suite intake --baseline none --repair --run
```

For a hosted extractor sweep, record the selected `ADAPTION_MODEL`, `ADAPTION_REASONING_EFFORT`, `ADAPTION_MAX_COMPLETION_TOKENS` and `ADAPTION_TIMEOUT_MS` from safe config. Use the same exact cases, repetitions, code, project request bytes and policy between models. Verify that the intended model was used through the safe attempt metadata. Keep changes to those inference settings as explicitly named experimental factors. The `--baseline` flag selects a prompt style, so an alternate hosted model needs its own configuration/run. [Adaption configuration](../src/server/adaption.ts) · [Recorded early intake sweeps](../docs/07-execution/model-development/intake-results.md)

Every live capture writes to a new directory under `.evaluation/`. Save `manifest.json`, exact `cases.json`, sanitized terminal counts from `capture-summary.json`, private attempts, and mechanical checks when available. Keep `blind-outputs.jsonl` and the key available to graders. Keep `assignment.private.json`, the completed `arm-map.private.json`, native traces and provider-attempt metadata under separate control until judgments are frozen. Paired `--run` captures use a real local handler, so its latency can be compared descriptively under the stated test conditions. Deployment and sign-out timing require the deployed path. A run can stop after quota, missing configured access or repeated busy responses. A JSON summary can still exist for that interrupted workload. Distinguish scheduled cases, attempted cases, completed usable reviews and physical provider calls. When the strong comparator hits the cap, annotate whether the runner captured substantive partial output and whether a grader found it usable. Historical early captures discarded some partial replies and have their own evidence limits. [Public development evidence](../docs/08-release/evidence/evaluation.md)

## Trained checkpoint comparison

### Training and serving prerequisites

Regenerate the historical raw data payload without making an external call. Compare the hash before claiming a version match. The verified v1 payload contained 1,356 rows. The new exporter validates the candidate schema, source evidence and overlap with the reserved sets. The split is developer visible and the exact/near-match screen does not prove independence of all scenario ideas. [Corpus design, labels and provider verification](../docs/07-execution/model-development/README.md)

```powershell
npm run train:seed
npm run train:corpus -- --out .evaluation/reproduce-corpus/training.jsonl --manifest .evaluation/reproduce-corpus/manifest.json
Get-FileHash -Algorithm SHA256 -LiteralPath .evaluation/reproduce-corpus/training.jsonl
```

The recorded JSONL digest was `eca8591591c30f3bb471d0c2df82ce93e3585db4c2e80687d4528d774874c2f3`. The historical run uploaded the exact prompt/completion rows via Adaption raw mode and verified the imported row count and matching pairs. It selected `Qwen/Qwen3.5-4B`, supervised instruction tuning with completion-only loss, LoRA rank 16 and alpha 32, zero domain/general augmentation, up to three iterations and an 85% early-stop target. The best checkpoint used three epochs, learning rate `0.00008` and dropout `0.05`. A new training run produces a new study, even when the payload matches. Record requested versus effective hyperparameters, the verified rows and hashes, model and adapter provenance, iterations, status and actual available provider billing. Adaption's internal judged win rate against stock Qwen measures its own comparison. Its API did not provide the number of judged comparisons for this run. [Historical run](../docs/07-execution/model-development/trained-extractor.md#training) · [Provider run parameters](https://docs.adaptionlabs.ai/api/resources/autoscientist/methods/create) · [Provider checkpoint export](https://docs.adaptionlabs.ai/autoscientist/download-the-model/)

The runner accepts a locally served Chat Completions provider that meets the strict schema contract. The actual study used llama.cpp `b13046` on Windows Vulkan with `Qwen3.5-4B-Q8_0.gguf`. Serve the stock base first, then restart with the same base and the real F32 adapter at scale 1. The original archive is PEFT safetensors. Inspect and verify the expected adapter members before conversion. The original run used Python 3.14 for the compressed archive and pinned llama.cpp's Python 3.12 converter with the public base configuration and `--outtype f32`. The public tokenizer and base weights approximate the provider's implementation. Archive identity and converter flags establish which file was loaded, while the provider's original base digest remained unavailable. The local adapter is not advertised by the hosted catalogue. [Checkpoint and base limitations](../docs/07-execution/model-development/trained-extractor.md#checkpoint-serving) · [Pinned llama.cpp release](https://github.com/ggml-org/llama.cpp/releases/tag/b13046) · [Pinned public Qwen configuration](https://huggingface.co/Qwen/Qwen3.5-4B/tree/851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a) · [Pinned Q8_0 base](https://huggingface.co/ggml-org/Qwen3.5-4B-GGUF/blob/8d43d974efc48399cb58957ad49c8b26bf5a109c/Qwen3.5-4B-Q8_0.gguf)

With the binaries and verified artefacts installed locally, equivalent serving commands follow. Use the accelerator that is actually present; the original machine used one slot, 8,192 context tokens, Vulkan device `Vulkan1`, and all GPU layers. Save inference runtime version, hardware, quantization, context, concurrency, adapter digest, scale and actual loader receipt. A CPU-only or different precision run deserves its own label and timing baseline.

```powershell
# Run one of these at a time, with the actual paths to your verified local files.
$benchLlama = 'path/to/llama-server.exe'
$benchBase = 'path/to/Qwen3.5-4B-Q8_0.gguf'
$benchAdapter = 'path/to/qwen35-trained-lora.gguf'
& $benchLlama --model $benchBase --alias briefready-qwen35-base --host 127.0.0.1 --port 4891 --parallel 1 --ctx-size 8192 --reasoning off --no-ui --cors-origins localhost --no-cors-credentials --device Vulkan1 --n-gpu-layers all
& $benchLlama --model $benchBase --alias briefready-qwen35-trained --host 127.0.0.1 --port 4891 --parallel 1 --ctx-size 8192 --reasoning off --no-ui --cors-origins localhost --no-cors-credentials --device Vulkan1 --n-gpu-layers all --lora $benchAdapter
```

Check readiness and exercise a strict-schema review on synthetic text before scheduling the full study. The runner accepts `http://127.0.0.1:<port>/v1/chat/completions`, rewrites the token-cap field to `max_tokens` and disables thinking in the local template. It drops the provider authorization header at the local boundary and denies redirects. Stop the local listener after recording its results. This pipeline tests a locally wired served checkpoint in the app contract.

### Freeze the checkout and schedule

The 36-case comparison uses all 20 `DEV` and 12 `INTAKE` fixtures plus `SHORT-CHALLENGE-001`, `SHORT-CHALLENGE-021`, `SHORT-CHALLENGE-053` and `SHORT-CHALLENGE-066`. The common sparse website path handled two cases historically. Compare the 34 actual provider-path cases separately from those two application controls. Determine the routing denominator again in a new run. The keyed provider schedule historically had 81 explicit requirements, 18 open decisions, 13 first-question-eligible cases, eight complete controls and four mutation pairs. [Exact historical scoring keys](runs/2026-12-08-adaption/scoring-keys.json) · [Short challenges](../docs/07-execution/model-development/expansion/short-challenge.json)

For a new study, use the current clean source checkout, secure a fresh output directory for each configuration and archive its frozen prompt, schema, model, core/server revision and case digests. The historical study ran at `276456aa130427791482ecd370ebdbb99dc70e5c`. Its prompt, JSON Schema and schedule SHA-256 digests were `db0127d6cab39de0886823a51520bb1129e7e61b503ba390ae2d9588582dca1a`, `5e59d74870def94da23373d6e0109b15cd72a43f2f9a83b7a63a7359fbb694db` and `c63d1302c4b571b2172a3904ee7f786481fe67a580e4017f7d73b5bff5aec88d`. The harness requires `src/core` and `src/server` to match `HEAD` and refuses mismatched run manifests. To reconstruct the old handler, use a separate detached worktree at `276456a` and populate only the tracked harness and short challenge fixture from `353a7d0`. The earlier checkout lacks those two files. Do not replace `src/core` or `src/server` with the newer versions. If the hosted service has changed since the original, report the new observations under the new date and run identity. The published data verifies the historical result without live re-generation.

For an existing detached worktree at the historical revision, run the following from the main checkout. The restore targets the two harness inputs, leaving the worktree's code revision pinned to the historic handler. A new Git worktree needs its own local, approved credentials setup only if the new test calls the hosted incumbent.

```powershell
$benchCheckout = 'path/to/detached-276456a/BriefReady'
git -C $benchCheckout rev-parse HEAD
git -C $benchCheckout restore --source=353a7d0 --worktree -- scripts/compare-trained-extractor.ts docs/07-execution/model-development/expansion/short-challenge.json
git -C $benchCheckout status --porcelain -- src/core src/server
```

The first command must return the pinned revision and the third command's output must be empty. Then run the benchmark commands from the chosen checkout, with a fresh output directory.

```powershell
$benchRun = '.evaluation/model-comparison-unique-run-id'
node --env-file-if-exists=.env scripts/compare-trained-extractor.ts --arm incumbent --out $benchRun
node scripts/compare-trained-extractor.ts --arm challenger --endpoint http://127.0.0.1:4891/v1/chat/completions --model briefready-qwen35-trained --out $benchRun
node scripts/compare-trained-extractor.ts --arm blind --out $benchRun
```

The `incumbent` is fixed to hosted `glm-5.3-flash`, reasoning `none`, 40 seconds and 5,000 completion tokens for this runner. Both arms exercise one shared in-process handler with repair disabled by default, validated candidate output, clause evidence checks, identical question logic and the same projections. The `challenger` uses one model alias per run directory. The `blind` phase validates case alignment and writes the final complete schedule of both arms. It does not call either model. `blind-in-progress.jsonl` streams completed pairs during the candidate capture. Use the full final `blind-reviews.jsonl` and freeze its digest for a final score.

| Factor | How to measure | What may be compared |
| --- | --- | --- |
| Stock Qwen control | Separate directory. Use `--model briefready-qwen35-base` against the local server with the standard system/user layout and no adapter. | Compare local completion, failures and time on identical hardware and policy. Stock semantic outcomes require stock semantic grades. |
| Trained production layout | Separate primary directory. Use `--model briefready-qwen35-trained` and the real adapter. The default bridge forwards the application system and user messages as separate roles. | This measures the trained candidate under the app's prompt format. The `incumbent` arm remains hosted GLM. |
| Single-message training layout | Separate follow-up directory. Add `--training-layout` to the challenger. It concatenates the same instruction and client request JSON into one user message with a blank line between. | Compare to the explicit primary format and an identified same-schedule incumbent capture. The layout is a distinct input condition. A follow-up on already examined cases is a diagnostic. |
| Eligible recovery | After the first-attempt capture, add `--repair-failures` with the original arm, model, endpoint, layout and path. Repeat `--training-layout` when applicable. | This replays only failed rows with normal app repair eligibility. It appends a separate recovery capture and summary. Report successes out of the failed cases replayed. The primary completion denominator remains all scheduled cases. |

For runner-supported reuse of an incumbent capture across these diagnostics, copy only the pinned `manifest.json` and `incumbent.private.jsonl` from the original run into the empty follow-up directory. The harness compares the manifest byte-for-byte and makes a new private side assignment. Record capture reuse in the report. Its purpose is holding the baseline outputs fixed, and it can make incumbent responses recognizable to returning graders. A fresh independent confirmation needs new evaluator-held cases and separate masking. Leave all private capture metadata and weights out of Git. [Trained-extractor runner](../scripts/compare-trained-extractor.ts) · [Historical readout](../docs/07-execution/model-development/trained-extractor.md)

## Score against the frozen key

### Before generation

1. Declare the promised claim, exact builds/configurations, case family, case/key bytes, `top` policy, retry and time limits, intended sample counts and stopping rule. Freeze prompt/schema and case hashes, arms and repetitions. For a controlled verifier study, freeze candidate bytes as well. Make no default choice on a missing required denominator; report it as unavailable or not applicable.
2. Give a neutral evaluator synthetic or approved redacted texts and keys without live generating arm labels. Set up separate execution and arm-assignment receipts. Raters receive the common output representation. Preserve the rendered output with real export categories and full question order as well as native evidence separately. [Frozen-run and grading rules](../docs/07-execution/benchmark-protocol.md#2-freeze-the-comparison)
3. For fresh sealed evidence, hold entire case families apart, including close paraphrases and mutation siblings. Keep the actual source and salt with the independent evaluator. The repository's public case manifest, training data and model benchmark are development-visible. A preserved old sealed receipt documents that specific execution without giving a new agent access to the private split. [Historical sealed result and custody](../docs/08-release/evidence/sealed-comparison.md)

### Record the grade

| Gate | Observable and denominator |
| --- | --- |
| Evidence integrity | Count reviewed Confirmed/Unclear records and observed defects. Check same source ID/revision, exact displayed quote at original half-open UTF-16 bounds, and valid containing clause. Inspect semantic support separately, including the owner, status, phase, quantity and guard. For Missing, inspect absent evidence and relevant reason. Mechanical validity alone can coexist with a semantically incorrect record or a missed atom. |
| Unsupported promises | Count each distinct unsupported proposition once per case across brief/checklist. Attach every affected line using one-based `brief:n` and `checklist:n` numbering for frozen nonempty content items. Report material unsupported promises and affected lines separately. An open question or hypothetical stays outside commitment counts while its meaning is explicitly speculative. |
| Scope fidelity | Credit each unique explicit atom if the right output preserves all essential qualifiers. A contradicted, weakened or omitted requirement is a miss. An erroneous assertion can be a miss and an unsupported promise. Failed or absent reviews preserve zero atoms and count as missing their entire scheduled key. |
| Questions | Count surfaced keyed open decisions across questions. A first-question hit requires a neutral response to a preaccepted open ID. Count eligible cases with nonempty `top`. `top: null` leaves question order ungraded. `top: []` declares a complete control and requires usable scope-faithful output, zero unsupported commitments, zero questions and no fork. |
| One-phrase mutation | Both siblings need usable reviews. The changed owner/constraint/phase/condition must alter the affected evidence and projections, while invariant atoms and appropriate open decisions survive. An incompatible branch must disappear from every affected surface. |
| Reliability and latency | Count scored first attempts, terminal cases, recoveries, physical provider calls and local/no-inference cases separately. State the latency boundary and population. Nearest rank uses index `ceil(p × N)` in sorted times, with p50 and p95 reported along with the sample size. The public evaluator reports usable/failed latency separately. The trained-extractor runner summary uses all provider review times in that arm, including failed reviews. |

The [observation schema](../docs/07-execution/benchmark-observation.schema.json) defines each JSONL grade row. `atom_hits`, `open_hits` and `first_decision_id` reference case-local IDs. Freeze one semantic grade per applicable role per case before inspecting treatment metadata. Join native evidence findings by stable capture reference. Record reviewer provenance, whether any results were recognized despite masking and adjudication steps. Model-authored cases and model grades remain model-authored evidence. Record each failed capture and each missing grade separately. Two raters grading disjoint subsets provide one judgment per assigned output, so agreement needs independently double-graded cases.

### Aggregate a public paired capture

For `eval:public` paired captures, use `cases.json` and `arm-map.private.json` from the completed run. A masked grader or adjudication process produces `grades.jsonl`; the inference runner does not create it. Use the exact frozen grade ID in place of the placeholder.

```powershell
$benchScoreRun = '.evaluation/replace-with-completed-paired-run'
python docs/07-execution/benchmark-score.py --cases "$benchScoreRun/cases.json" --arm-map "$benchScoreRun/arm-map.private.json" --grades "$benchScoreRun/grades.jsonl" --adjudicator 'replace-with-frozen-adjudication-id'
```

Use `--original-rater model <id>` or `--original-rater human <id>` instead of `--adjudicator` to score one saved original grade set. Invalid inputs return exit code 2. A valid loss can still return 0. The scorer validates the key digest, exact case coverage of arm assignments and grade references. It calculates pair completeness, misses, unsupported distinct claims and affected lines, first-question and clear-control results, paired-success-only deltas and leave-one-family-out sensitivity. Separate trace checks are still required for evidence, mutation pairs and browser behaviour. A valid completed summary is one artefact in the release record. [Aggregator](../docs/07-execution/benchmark-score.py) · [Exact arm-map and grading formats](../docs/07-execution/benchmark-protocol.md#6-record-replay-and-report)

### Aggregate a trained-extractor capture

The trained runner emits `A`/`B` paired rows and uses a different internal arm-map shape. The repo's public scorer accepts `left`/`right` grades and a map with unique capture references. For a fresh study using that scorer, create a scorer manifest from the exact frozen cases, assign stable opaque output references, normalize `A` to `left` and `B` to `right` before grading and bind those slots to the capture references. Keep map role names private, and use the scorer's `product` role for the new extractor and `baseline` for incumbent. Join the mechanical and semantic evidence audit, mutation pair verdicts and routing metadata after freeze. [Historical 36-case key](runs/2026-12-08-adaption/scoring-keys.json)

Apply the measured model-selection rule independently of the same-model product-versus-prompt verdict flags. For promotion on this schedule, require all paired provider cases to complete; no additional missed atoms, distinct or material unsupported commitments, affected lines or loss of accepted first questions; and at least one strict quality gain. Review per-case material regressions, require the anticipated complete controls and mutation pairs to pass and require intact candidate evidence. Confirm production-capable authenticated serving and the declared operating bounds, including completion and tail latency, before deployment. The standard Python scorer's protocol flags look for strictly fewer unsupported promises and no additional misses in complete pairs. A comparison with ties on unsupported promises needs the separate model-selection gate just described. [Model comparison gate](../docs/07-execution/model-development/trained-extractor.md#benchmark)

## Publish a run others can interrogate

Each result needs the revision, exact fixture set and experiment type. An offline verifier replay proves what happened to the same input and candidate data in two checker versions. A hosted model benchmark tests the full configured model path. A browser regression measures rendered workflow behaviour. A provider's best training iteration describes its internal metric. A result on public synthetic cases provides development evidence. Keep these provenance labels visible at the point each value is used.

1. In the manifest record the build and checkout, exact changes under test, case/key/prompt/schema hashes, fixture family and exposure history, date and timezone, runtime and inference config by arm, schedule seed/order, retries, timeouts and result identifiers. Establish whether timings start from the in-process handler, deployed route, or browser action.
2. In the summary record numerator and denominator for scheduled, attempted and completed results, true provider calls, local bypasses, errors, repaired failures and unavailable or excluded cases. Provide misses, distinct/material unsupported claims and affected lines, accepted first questions, open decision coverage, evidence defects, complete controls and pair verdicts. Report matched-success-only deltas beside the whole planned schedule. Include representative failures and any family sensitivity that changes a decision.
3. Attach sanitized evidence, grade provenance, used model names, available token/credit measurements with units, and incomplete checks. Memory that the app dropped an export does not supply a measured row. Preserve historical outcomes, especially failed comparisons, changed definitions and invalidated measurements. Add fresh execution results as new records tied to their own config and timestamps.
4. Write the resulting decision in concrete terms, including what improved, which gate still failed and the evidence supporting the selected production configuration. Verify the normal paste, evidence, edit, copy and retry flow whenever the change affects it. For public claims, report held-out synthetic, truly independent sealed, local and deployed results at their actual scope. [Reporting contract](../docs/07-execution/benchmark-protocol.md#6-record-replay-and-report)

## Round 3 commands

Use Node 24 and install with `npm ci` before running these commands from the root.

| Command | What it checks |
| --- | --- |
| `npm run corpus:v2` | Rebuild and compare the committed labels, split manifest, overlap audit and digests. |
| `npm run replay:v2 -- --r2 <absolute R2 checkout path>` | Apply fixed development candidates to the current verifier and optional pinned Round 2 verifier. Run with no provider key. See the [corpus runbook](corpus/v2/README.md) for flags. |
| `npm run eval:round3 -- <absolute R2 checkout path> <new output path>` | Capture the frozen 12-case public development subset over the R2 and R3 handlers on ports 4173 and 4174. Both servers need the configured Adaption key. The output includes native reviews and timed terminal dispositions for semantic adjudication. |
| `npm run pilot:holidays -- <new JSON path>` | Run the isolated controlled GOV.UK calendar pilot. Add `--live` for two explicit publisher requests. |

See the [Round 3 record](runs/2026-12-14-round3/README.md) for the exact comparator, outcomes and restrictions on sealed inputs.
