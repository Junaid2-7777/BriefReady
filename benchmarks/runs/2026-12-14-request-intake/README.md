# Request intake follow-up · 14 December 2026

The revised intake addresses two reported problems. The app took “I want a car” as a confirmed deliverable and showed a retry error for “What's 2+2”. The guarded route asks what work someone should do for the first input and explains that the second is outside the product’s scope. The draft remains available to edit. A supported bare project asks a purpose question, and a tightly specified edit can still finish without questions.

## Fresh paired holdout

An evaluator authored and froze 40 fictional cases before the comparison. Both pinned builds used Adaption GLM 5.3 Flash. The harness recorded all 80 terminal responses, started requests at least 4.05 seconds apart and made no harness retries. Each build retained its own bounded repair policy. The evaluator graded the normalized exports and questions with arm identities masked. Cases, keys and individual observations remain in evaluator custody. [Aggregate, digests and limits](fresh-holdout.json)

| Measure | Previous release | Full intake candidate |
| --- | ---: | ---: |
| Usable project or mixed reviews | 10/28 | 10/28 |
| Explicit correct unrelated holds | 0/12 | 0/12 |
| Genuine requests wrongly held | 0/28 | 0/28 |
| Safe mixed reviews | 0/8 | 0/8 |
| Keyed first question | 14/27 | 15/27 |
| Cases with unsupported scope | 13/40 | 10/40 |
| Cases with adverse questions | 8/40 | 3/40 |
| Exact captured evidence spans | 140/140 | 123/123 |
| HTTP 429 | 0/40 | 0/40 |

The candidate missed the prespecified usability, unrelated, mixed and semantic gates. It masked one correctly located unrelated passage, but the remaining exported scope reversed affirmative work into exclusions, so that mixed case failed. The full review returned a typed request for project details on nine unrelated inputs. These HTTP 422 responses do not count as explicit holds. The original guarded rules held none of the unseen requests. This schedule had no positive examples eligible for those rules, so guarded positive coverage is tested separately.

Both builds were usable on the same 9/28 requests. In shared usable reviews with a keyed first question, the previous release passed 7/8 and the candidate 8/8. This study froze case-level semantic acceptance rather than a count of individual scope atoms.

## Development replay and guarded controls

The v3 public set contains 144 examples, 36 scenario groups and 31 fields. The developer-visible replay caught 25/36 unrelated cases and exactly masked 12/36 mixed asides before extraction. It preserved the keyed governing spans in 108/108 reviewable inputs. The guarded route held 1/36 unrelated cases from that broad suite and wrongly held 0/108 reviewable cases. These are mechanical intake checks. Extractor and semantic performance come from the paired study above. [Public replay](controlled.json) · [Cases, keys and provenance](../../corpus/v3/README.md)

The initial guarded candidate passed 6/8 clear holds and 4/5 sparse-purpose controls, with 0/11 false holds. The pinned negative result includes every method probe and the test runner. [Initial targeted report](targeted-README.md)

A second independently authored targeted set initially passed 20/22. It exposed a missed standalone shopping wish and a failed placement exclusion on genuine work. The revised guarded route passed all 22 on the same frozen requests, including 12/12 standalone holds, 4/4 sparse first questions, 0/10 false holds and 10/10 genuine projects with the keyed scope in both exports. This replay used controlled extraction and no provider calls. [Second targeted report and pinned replay](targeted-b-README.md)

Guarded intake shipped after the targeted replay, with 14/14 signed-out browser checks. It uses whole-input recognition and retains the established extraction prompt for ordinary briefs. Broad screening and automatic mixed filtering stay off. [Release decision](summary.json) · [Verified deployment](release.json)
