# Round 3 filing audit

**14 December 2026 IST · Team Crashout**

Crashout built and evaluated work for each of the three Round 2 commitments. The release includes clause-level evidence, guarded intake with a recoverable draft, and the opt-in calendar. The wider candidates and their qualification outcomes remain reproducible alongside the release. [Round 2 filing record](README.md#what-we-filed) · [Filed Round 2 revision](https://github.com/Junaid2-7777/BriefReady/tree/b9d4bc4eddfb646e257c28da759895afea1e09ce) · [Judge walkthrough](JUDGE-GUIDE.md)

## 1. Broader reviews and the accuracy comparison

> **Broader, more accurate project reviews.** I’ll extend extraction and verification to mixed-service briefs, long requests and tricky conditions. I’ll compare the Round 2 and Round 3 builds on the same held-out set and measure how much explicit scope survives, whether the first question is useful, and whether either build adds unsupported commitments.

**Broader checks and paired comparisons delivered.** Multi-service requests, long inventories, print approvals and milestone wording have reproducible cases and fixed-candidate replays. The two-stage candidate retained 118/144 requirements against 104/144 for filed Round 2. Both broader candidates stayed in evaluation after missing release gates. [Development replay](../../benchmarks/corpus/v2/README.md#replay-failures-without-inference) · [Final qualification](../../benchmarks/runs/2026-12-14-routed-qualification/README.md)

In the [first paired blind comparison](../../benchmarks/runs/2026-12-14-round3/README.md#sealed-release-comparisons), Round 2 retained 37/151 explicit items and Round 3 retained 26/151. Each asked an accepted first question on 1/17 eligible cases. Reviewers found two distinct unsupported commitments for Round 2 and zero for Round 3, with only 8/28 and 6/28 usable reviews respectively. The [paced repeat](../../benchmarks/runs/2026-12-14-round3/README.md#paced-repeat-of-the-second-cohort) retained 102/163 versus 109/163, but both kept 92/101 on jointly usable cases. That repeat reused an exposed cohort.

The next independent comparison compared filed Round 2 with a two-stage candidate. Retained scope rose from 104/144 to 118/144 and useful first questions rose from 4/20 to 7/20. The candidate emitted zero material unsupported commitments on this schedule. It completed 22/28 reviewable requests, below the required 27/28. [Two-stage qualification](../../benchmarks/runs/2026-12-14-routed-qualification/README.md#two-stage-results)

In a separate cohort the one-call candidate reached 24/28 usable reviews. It retained 134/204 requirements versus 149/204 for Round 2, and produced five material unsupported propositions. These results leave the accuracy commitment partially delivered. [One-call qualification](../../benchmarks/runs/2026-12-14-routed-qualification/README.md#one-call-results)

## 2. Off-topic and mixed messages

> **Off-topic and mixed-input detection.** I’ll add a relevance check that can tell a valid brief, a mixed message with usable scope, and a clearly off-topic paste apart. If the app holds a review, it’ll say why and let the user revise without losing what they pasted. I’ll test close calls like buying a car versus building a booking site for a dealership.

**Reason-specific holds shipped. Mixed handling was built and tested.** The browser controls cover draft preservation, editing, cleared copy controls and the dealership boundary. Guarded intake passed 22/22 targeted replay checks, with 12/12 intended standalone holds and 0/10 genuine requests incorrectly held. Automatic mixed filtering remains gated. [Browser controls](../../e2e/intake.spec.ts) · [Guarded replay](../../benchmarks/runs/2026-12-14-request-intake/targeted-b-README.md)

The two-stage candidate held all 12/12 unrelated requests, wrongly held 0/28 genuine requests and passed 4/8 mixed reviews on its fresh cohort. It missed the 7/8 safe-mixed threshold and required two normal model calls for provider-backed reviews. [Two-stage qualification](../../benchmarks/runs/2026-12-14-routed-qualification/README.md#two-stage-results)

The one-call cohort reached 10/12 correct holds, 0/28 wrong holds and 5/8 safe mixed reviews. It met the call budget and missed both relevance thresholds. The production intake remains guarded and automatic mixed filtering stays off. [One-call qualification](../../benchmarks/runs/2026-12-14-routed-qualification/README.md#one-call-results)

## 3. Auditable data and optional public context

> **A larger, auditable dataset.** I’ll build a labelled, versioned set of synthetic or consented, redacted briefs and near misses. I’ll keep the holdout separate and replay failures against new versions. I’ll also evaluate a small opt-in lookup pilot for time-sensitive context from allowlisted public sources. If it passes relevance and provenance checks, the result will show the source and date and stay outside confirmed scope.

**Dataset and replay delivered.** [Version 2](../../benchmarks/corpus/v2/README.md) has 144 synthetic cases across 36 groups, split equally between public development and training candidates. [Version 3](../../benchmarks/corpus/v3/README.md) adds 144 development cases from 36 further groups. Independent evaluators kept blind inputs and keys separate. [Failure replay](../../benchmarks/corpus/v2/replay.json) uses 72 scripted development cases, already counted in v2. The public examples were AI-authored. No new training or human validation is claimed.

**Lookup evaluated and integrated.** The [original command-line pilot](../../benchmarks/runs/2026-12-14-round3/holiday-pilot.json) stayed outside the app. The [integrated follow-up](LOOKUP-INTEGRATION.md) tested explicit region and date selection, GOV.UK source attribution, event and retrieval dates, failure recovery and unchanged outputs. Nine of nine controlled comparisons preserved the rendered and copied brief, checklist and questions. Two signed-out local production runs confirmed one date in England and Wales. The [result record](../../benchmarks/runs/2026-12-14-bank-holidays/receipt.json) documents the tested configuration and limits. A calendar entry cannot change a client commitment.

The option also passed a signed-out hosted check with guarded intake. The GOV.UK result carried its source and checked date. The rendered and copied review outputs stayed identical. [Hosted pilot receipt](../../benchmarks/runs/2026-12-14-bank-holidays/release.json)
