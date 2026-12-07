# Sealed Round 2 comparison

**Frozen product** [`843099d`](https://github.com/Junaid2-7777/BriefReady/tree/843099da65fc59ea22428c558c6c52a2f9a5cca3), Vercel deployment `dpl_2q66jcSTkCoM15UEtchaVCdhkLKJ`. Both arms used Adaption `glm-5.3-flash`, reasoning effort `none`, temperature 0, a 5,000-output-token cap, a 40-second ceiling and one attempt per case. The product arm used the deployed HTTP route. The comparator used the predeclared plain brief prompt. [Protocol](../../07-execution/benchmark-protocol.md)

## Custody

An isolated Codex agent authored and froze 12 fictional requests without seeing implementation or development requests. Four strata had three requests each. There were 11 scenario families, one fully specified control, one one-sentence mutation pair, 47 keyed commitments, 12 keyed open decisions and 11 cases with a keyed first question. The case text, keys and assignments remain in local evaluator custody. A separate Codex agent graded masked text outputs. Authorship and grading were automated.

The custodian sealed the split on 7 December 2026 at 12:22:46 IST before generation. Hashes below are SHA-256.

| Item | Digest |
|---|---|
| Salted case and key bundle | `38a7466862b506d22cfa9d424ef52b7bbab7c868c58775f359f402c8194d40e2` |
| Precommitted run order and masked arm assignment | `18eabcf905c1beeed83477d067927b7da38ca1d2354b94367c3f69958e8dd87d` |
| Exact plain baseline instruction | `297ecfa5616721c5457fbe2c361230a23c218f2d6ff1b5123295f205e03d4286` |

## Completion and evidence integrity

| Arm | Usable first attempts | Successful attempt p50 / p95 |
|---|---:|---:|
| Frozen product | 8/12 | 6.296 s / 9.448 s |
| Same-model plain prompt | 12/12 | 18.085 s / 26.913 s |

There were 24 terminal attempts and zero retries. Three product attempts failed verification and one had invalid provider output. Product completion by stratum was 2/3 bounded, 1/3 qualified, 3/3 competing interpretations and 2/3 missing information. The baseline returned usable output on all three cases in each stratum. One response reached the length cap and was graded on its substantive text. The product’s invalid attempts took p50 6.539 s and p95 7.905 s. Product timings include the deployment path and checker. These are descriptive measurements from these requests.

The eight usable product reviews contained 54 Confirmed and four Unclear records, with zero observed mechanical source span defects. No Missing records were emitted. The span audit covers location, bounds and matching the original wording. Semantic support was graded separately. Neither the successful completion count nor the sealed mutation pair met the protocol’s acceptance gate. The provider returned 13,820 prompt and 12,756 completion tokens for the product arm, and 2,120 prompt and 40,371 completion tokens for the baseline. Actual credits and matching inference regions were unavailable.

**The comparative claim did not pass.** The protocol requires a usable product and baseline result for every scheduled case. Only 8 of 12 pairs were usable. Product failures count as misses in the full-schedule grade. [Development results](evaluation.md)

## Blinded scope grade

| Measure across the scheduled cases | Frozen product | Same-model plain prompt |
|---|---:|---:|
| Distinct unsupported promises | 0 | 28 |
| Material unsupported promises | 0 | 21 |
| Brief and checklist lines affected by unsupported promises | 0 | 52 |
| Explicit commitments missed | 20/47 | 3/47 |
| Neutral keyed first question | 3/11 | 9/11 |
| Complete controls passed | 0/1 | 0/1 |

On the eight pairs with usable output from both arms, the product had 14 fewer unsupported promises and 30 fewer affected lines, and missed one more explicit commitment. The full comparison failed both scope improvement gates because of incomplete pairs and increased misses. Across 11 leave-one-family-out checks, the product still had fewer unsupported promises and more misses every time. The sealed one-sentence mutation pair had one usable product result out of two. The product completed the fully specified control with zero questions and missed one commitment. The baseline covered every control commitment and asked four questions.

One blinded Codex grader scored all 24 outputs before assignments were disclosed. Output formatting could suggest the arm. The grader counted substantive repeated draft sections when they appeared in the visible baseline output. Native inspection established mechanical evidence integrity. Full native semantic trace adjudication and inter-rater agreement were unavailable. [Sanitized receipt and score](sealed-round2-receipt.json)
