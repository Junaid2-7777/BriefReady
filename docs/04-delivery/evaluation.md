# Evaluation protocol and evidence status

The proposed impact is fewer unsupported promises and an early question that resolves a decision before a quote is agreed. All measures and targets below are **planned**. The Round 1 proposal reports no project-specific interviews, surveys, product test results, measured time savings, or competitive performance. It cites existing research as background on software requirements. [Proposal, pages 1 and 8](../02-round-1-proposal/BriefReady_Round1_Crashout.md)

## Two sets with different purposes

| Set | Intended size and use | Interpretation |
| --- | --- | --- |
| Development requests | About 20 requests during hours 40–56 of Round 2. Include the organisers’ vague website request, the failure path, and language intended to defeat the simple qualifier list. | The builder can inspect and tune against these. A passing case shows that the implemented path handled that example. |
| Held-out comparison | About 12 requests that the builder has not tuned against. Obtain them from other people where available and anonymise them. | Compare BriefReady against a conventional generated brief on the same input. The sample is intended to show direction. |

Write an answer key before judging outputs. Record explicit commitments, important missing or unclear decisions and the question that would settle the most consequential uncertainty. For each held-out request, give reviewers both a conventional generated brief produced by the same model with a plain instruction and the output of BriefReady. Keeping the model constant helps isolate the contribution of record extraction, evidence checks and review design. Label case provenance and distinguish the public worked illustrations from any genuinely unseen pair. The proposal does not specify the exact model, number of reviewers, blinding, numerical threshold for “most”, or a formal statistical test.

## Six planned measures

| Measure | What to count or inspect | Proposed target |
| --- | --- | --- |
| Unsupported promises | Brief or checklist lines that a reviewer cannot support from the request | Fewer than the baseline in total |
| Explicit requirements missed | Requirements present in the prewritten key but omitted from the output | No more than the baseline |
| First question is the right one | Whether the first question addresses the uncertainty identified as most consequential in the key | Yes on most requests |
| No unnecessary questions | A fully specified request used as a control | Zero questions on it |
| Sensitivity to one phrase | Paired requests differing by one sentence, such as “Only staff can confirm a place” | The proposal says “Only the affected record changes.” Count the newly stated constraint and its consequences for the affected decision; check unrelated commitments separately. |
| Gate integrity | Automated inspection across all records in the set | Zero Confirmed records without a located quote |

Count both unsupported promises and explicit requirements missed. An empty checklist can avoid unsupported claims while omitting everything the client did request. Likewise, gate integrity measures quote presence. It cannot certify a correct interpretation of “we haven’t decided whether customers can pay online.”

For the booking pair, the staff-only clause should remove the instant-reservation example. The linked question or export can change in consequence. The 12-place limit, client-supplied photos, launch payment exclusion and unresolved launch date should retain their meaning and status. This comparison implements the proposal's one-phrase target without freezing derived output or inventing a complete staff workflow. [Worked pair](../03-product/worked-cases.md#the-booking-request)

## What each example exercises

| Input or action | Expected evidence |
| --- | --- |
| Canonical class-booking message | Four Confirmed, one Unclear and one Missing. The customer’s booking experience remains open. The highest-impact question comes first. |
| Add the explicit staff-confirmation constraint | Remove instant reservation as a possible build. Preserve other facts and trace the change to the new clause. |
| “We haven’t decided whether customers can pay online.” | Quote is locatable, enclosing clause is an undecided commitment, payment stays off the deliverables list. |
| “Build a modern website quickly.” | Website request retained, vague terms highlighted, unresolved details represented honestly. |
| Clear request | Supported brief and checklist, no invented fork or unnecessary question. |
| Failed, refused, incomplete or timed-out model response | Original input remains available for retry, with no half-built review displayed as confirmed. |
| User inspects, edits and copies a review | Evidence highlights refer to the original wording, user edits carry attribution, the three document-level copy actions and one-question copy action agree with the review. |

The first four cases are known illustrations or named checks. Use fresh analogous cases for the held-out comparison. Scope, source examples, open implementation questions and the three later-round acceptance tests are documented in [worked cases](../03-product/worked-cases.md), [architecture](../03-product/architecture-and-evidence.md) and the [delivery plan](README.md).
