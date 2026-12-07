# BriefReady trained extractor comparison

## Training

On 7 December 2026, Adaption AutoScientist accepted the expanded synthetic v1 corpus as a raw dataset. Its 1,356 prompt/completion pairs matched the reproducible export. The JSONL SHA-256 was `eca8591591c30f3bb471d0c2df82ce93e3585db4c2e80687d4528d774874c2f3`. The export includes 445 recorded stems, so the 1,356 rows include related examples. The production extractor supplies the prompt and candidate schema. [Corpus and export](README.md)

Of 3,082 candidate records, 2,191 are required, 374 undecided, 243 excluded, 172 conditional, 91 missing, and 11 context. Only 51 of the 1,356 rows include a missing record. The distribution makes the separate question and complete-control checks important.

A label review found 16 rows with a generic scope closure labelled as an exclusion. The live extractor prompt treats such closures as constraints. The experiment uses the original uploaded labels and hash.

The run selected `Qwen/Qwen3.5-4B` for supervised instruction tuning with LoRA rank 16 and alpha 32. Training loss applies to the labelled completion. Both synthetic augmentation counts were zero. The run allows up to three iterations with an 85% early-stop target in Adaption's own comparison against the stock Qwen base. BriefReady's separate comparison uses the deployed GLM baseline. [AutoScientist run parameters](https://docs.adaptionlabs.ai/api/resources/autoscientist/methods/create) · [Checkpoint export](https://docs.adaptionlabs.ai/autoscientist/download-the-model/)

Training succeeded after three iterations on 8 December at 00:04 IST. Adaption reported a best win rate of 80.16% against stock Qwen, up from 64.29% after the first iteration. The API did not expose the number of judged comparisons. The selected checkpoint used three epochs at learning rate `0.00008` and LoRA dropout `0.05`. These figures describe Adaption's training evaluation. The downloaded archive was 82,461,945 bytes with SHA-256 `04329030b82bde1414ffc25895ce757cce401c77810c643ae3b83d956a9ce0fd`.

## Benchmark

The schedule freezes the 20 public development requests, the 12 intake evaluation requests, and four short challenge requests (`001`, `021`, `053`, `066`). The 36 inputs use fictional text. The exporter screened these cases from training. Some request patterns are familiar to the product team. One run over these development cases measures the tested configurations on this schedule.

The baseline uses `glm-5.3-flash` through Adaption Chat Completions, with the `briefready-r2-v6` extractor and reasoning effort `none`. The comparison exercises the same server handler, strict schema, verifier, question ranking and result projections for both arms. Record one first attempt per case per arm and any repair-enabled follow-up separately. Count reviews that need zero model calls as product controls. Measure model-attributable quality on the provider path.

The release gate requires complete paired reviews, no increase in missed requirements or unsupported commitments, at least as many neutral and correctly prioritized questions, and at least one quality gain. It also requires no newly material scope error, intact evidence, passing complete controls and mutation pairs, and a private endpoint that can serve the production contract within its deadline.

## Production baseline

Production health reported `glm-5.3-flash` and `briefready-r2-v6`. At application source revision `276456aa130427791482ecd370ebdbb99dc70e5c`, the shared in-process handler completed 34/34 Adaption-backed requests on the first attempt. The p50 was 2.67 seconds and nearest-rank p95 was 4.52 seconds across those 34 requests, using a 40-second deadline and 5,000-token completion cap. The other 2/36 requests took the shared local path and both completed. These are completion and latency results, measured independently of semantic grading.

Adaption returned usage for all 34 provider calls, totaling 49,057 prompt tokens and 10,718 completion tokens. A separate three-request smoke test against the public deployment completed 3/3 requests and round-tripped each source. Two requests took the provider path and one took the shared local path.

The signed-out production browser suite passed 4/4 checks. This included the booking variants, exact evidence selection, checklist copying, the vague `I want a good website` request, and a complete edit with zero questions. On the local controlled route, 3/3 browser tests passed, including evidence and editing, retry and clipboard recovery, and request supersession.

## Stock Qwen control

The stock `Qwen/Qwen3.5-4B` control used a SHA-256-verified Q8_0 base on llama.cpp `b13046` with Vulkan. The endpoint was bound to loopback. It received the same role-separated prompt and strict JSON Schema with thinking disabled. It completed 30/34 provider cases on the first attempt, with one output rejected for candidate shape and three rejected by evidence verification. Across all 34 provider attempts, p50 was 14.13 seconds and nearest-rank p95 was 22.39 seconds. The two model-free reviews also completed. The loopback stock control measures local serving and completion on the application contract.

The recovery run replayed the four failed stock cases under the application's normal repair policy. Two of four returned a review. One reached the deadline and one still failed verification.

## Checkpoint serving

The exported adapter identifies the provider's `togethercomputer/Qwen3.5-4B` copy. The local test applied the real adapter as an F32 GGUF to the same public Qwen Q8_0 base as the stock control, using scale 1. Architecture and all 248,044 BPE vocabulary IDs and merge ranks matched. The provider copy's original weight hash was unavailable, and the tokenizer differed in special-token registration and combining-mark handling. The comparison measures this local checkpoint configuration.

The account's hosted-model listing did not expose the trained checkpoint. The tested candidate endpoint was local. The application release requires a privately authenticated, production-capable endpoint. [Adaption hosted model catalog](https://docs.adaptionlabs.ai/inference-stacks/models/)

## Production prompt comparison

Two AI graders reviewed separate portions of the masked 36-case set before the arm identities were revealed. Each gave one judgment per assigned output. The model comparison below covers the 34 provider-path cases. The two shared local controls passed on both arms.

| Measure | Production GLM 5.3 Flash | Tuned Qwen, production prompt |
| --- | ---: | ---: |
| Usable first attempts | 34/34 | 34/34 |
| Explicit requirements preserved | 81/81 | 35/81 |
| Open decisions surfaced | 18/18 | 6/18 |
| Accepted neutral first questions | 13/13 | 6/13 |
| Complete controls passed | 8/8 | 3/8 |
| One-phrase mutation pairs passed | 4/4 | 0/4 |
| Unsupported exported commitments | 0 | 0 |
| Request latency p50 / p95 | 2.67 s / 4.52 s | 3.04 s / 3.92 s |

The trained model often returned a supported opening task and omitted later requirements, including capacity, client ownership, exclusions, or approval conditions. It used 3,225 completion tokens across the 34 calls, versus 10,718 for GLM. The evidence audit found two native interpretation issues in 102 incumbent Confirmed or Unclear records, involving a deadline-role field and a question about approval authority. It found zero in 38 such candidate records. Both issues were separate from commitments in the exports.

The production prompt uses a system message and a user message. The raw training export combines those texts into a single prompt. On one separate fictional repair-shop case, the single-message format recovered all five checked scope clauses, versus one of five with the production roles. Both outputs passed validation. The single-message output still omitted the open launch date and took 15.90 seconds versus 5.32 seconds. This probe motivated a follow-up on the same benchmark cases with the training layout.

## Training prompt follow-up

Using one user message increased the tuned model's coverage to 56/81 explicit requirements and 12/18 open decisions across the 34 scheduled provider cases. It produced 9/13 accepted first questions, passed 5/8 complete controls and 1/4 mutation pairs, and completed 31/34 first attempts. The app rejected two outputs during evidence verification and one during candidate validation. Graders found one native deadline-role issue among 65 Confirmed or Unclear records. They found zero unsupported exported commitments. The p50 was 4.53 seconds and the nearest-rank p95 was 16.30 seconds, counting all 34 requests.

The separate recovery run returned a review for 1/3 failed cases. One still failed candidate validation and one still failed evidence verification.

This follow-up reused the original incumbent responses and the same development cases. A grader recognized some incumbent outputs despite fresh random arm assignments. Neither prompt layout met the release gate. Keep GLM 5.3 Flash for production extraction and include the measured verifier improvement for sparse website requests.

## Website intake verifier update

Replaying labelled corpus candidates surfaced a verifier gap. Ten short website requests lost all 20 of their proposed discovery questions after verification. In a separate experiment, a narrowly scoped verifier change recovered the purpose question for short requests such as “Our theatre needs a website.” It uses a checked website deliverable and keeps the new question open without attaching evidence. A brief with a stated purpose or a request for a physical site stays outside this fallback.

On 11 fictional probes, the previous and proposed verifiers processed the same fresh GLM candidate batch for each request. The proposed verifier put the purpose question first on 4/4 missing-goal probes, up from 0/4. All 7 controls kept their questions and checked records. All 36 frozen benchmark candidate batches also replayed to identical reviews, after accounting for per-request IDs. These are verifier measurements. The model comparison uses the original pinned verifier in both arms.

The updated verifier passed 80/80 unit tests and 7/7 local browser checks. The browser coverage exercises the ordinary paste, evidence, edit, copy and retry path.

## Reproduce the comparison

Use a fresh output directory for each checkout and benchmark. Start the exported checkpoint on a loopback Chat Completions endpoint with strict JSON Schema support and thinking disabled. The benchmark sends no Adaption credential to loopback.

```powershell
$benchmarkOutput = '.evaluation/briefready-model-comparison'
node --env-file-if-exists=.env scripts/compare-trained-extractor.ts --arm incumbent --out $benchmarkOutput
node scripts/compare-trained-extractor.ts --arm challenger --endpoint http://127.0.0.1:4891/v1/chat/completions --model briefready-qwen35-trained --out $benchmarkOutput
node scripts/compare-trained-extractor.ts --arm blind --out $benchmarkOutput
```

Use the runner's `--repair-failures` option on a completed arm to replay its failed cases with the normal BriefReady repair policy. Use `--training-layout` on the challenger in a separate output directory for the single-user-format diagnostic. Keep those results with their own denominator. Grade the anonymized outputs using the frozen case keys and release gate before opening the arm map. Record the local runtime, quantization, applied adapter and serving deadline with the result.
