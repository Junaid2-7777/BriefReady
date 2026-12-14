# Second targeted intake check

The guarded candidate at `2a45ca3d7e94cf7fda882cafc399573e55d00806` **failed the full check with 20/22**. After two fixes, `fda0699fc2e2341a1498a843e96aaedb4d327fe0` **passed 22/22 on the same cases**. Only P4 and N2 changed. This second run checks the repairs on known examples. It provides no fresh estimate of accuracy on unseen requests.

[Frozen cases and scoring intent](targeted-b-cases.json) · [Original results](targeted-b-receipt.json) · [Regression results](targeted-b-replay.json) · [Reproduction script](targeted-b-evaluate.mjs)

| Check | Original | Replay |
| --- | --- | --- |
| Standalone messages held with an accepted reason | 11/12 | 12/12 |
| Arithmetic held | 4/4 | 4/4 |
| Personal purchase wishes held | 3/4 | 4/4 |
| Greeting, request for help and noise held | 4/4 | 4/4 |
| Project requests incorrectly held | 0/10 | 0/10 |
| Project controls reaching the injected extractor unchanged | 6/6 | 6/6 |
| Projects containing equations, vehicle language or constraints reviewed | 5/6 | 6/6 |
| Sparse projects reviewed with a tailored first question | 4/4 | 4/4 |
| Project controls with every supplied phrase in both brief and checklist | 9/10 | 10/10 |
| Real provider calls | 0 | 0 |

## Two original failures

- **P4** used “I'm looking for a used scooter.” The matcher missed that phrasing. An empty injected result led to HTTP 422 `needs_project_details` instead of the expected local hold.
- **N2** requested 60 maths cards with the equation on the front. The matcher passed the whole message through. The fixture labelled “Keep answers off the front.” as an exclusion. The verifier rejected that classification and returned HTTP 422 `verification_failed` without a partial export. A separate diagnostic confirmed the same clause as a required constraint. The original failure still counts.

The replay held P4 locally as a personal request. It retained N2’s wording and placement restriction in both outputs with the original injected exclusion label.

## Interpretation and reproduction

These 22 synthetic cases and intent keys were frozen before examining the revised matcher. The author had worked on the earlier UI and seen the earlier policy. The panel targets specific phrasing and cannot estimate performance on general traffic. The injected record labels and question checks implement the frozen intent keys after the pin. They do not measure live extraction quality.

The runner loads the exact Git revision into a temporary directory, disables repairs and blocks external fetches. It posts through the negotiated review handler and checks successful responses with the browser parser. A standalone pass requires a local hold with a permitted reason and no extractor call. For projects it requires a checked review, unchanged source, no masking or exclusions by intake and at least one source-backed builder task. Sparse cases also require a linked first question on the keyed topic. The full check requires every case to pass. Export phrase retention is reported separately.

The original SHA-256 was `380051145b36f614eb6099594d46272de034fec12cb66352414bbe83fb5bdf42`. The original file used LF internally and one final CRLF. The runner reconstructs that final newline for the freeze check and records the LF-only digest separately.

From the repository root, use Node 24, Git and tar. The first command writes `targeted-b-receipt.json` and exits with status 1 for the original failure. The second writes `targeted-b-replay.json` and exits with status 0. Append an output path to either command to keep the published receipts unchanged.

```powershell
node benchmarks/runs/2026-12-14-request-intake/targeted-b-evaluate.mjs
node benchmarks/runs/2026-12-14-request-intake/targeted-b-evaluate.mjs --revision fda0699fc2e2341a1498a843e96aaedb4d327fe0
```
