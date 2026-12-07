# BriefReady Round 2 release

**Team Crashout · Junaid Ahamed · CodeElite Pune**

[Live workspace](https://briefready-pi-lyart.vercel.app) · [Round 2 project PDF](BriefReady_Round2_Crashout.pdf) · [Release verification](evidence/release.md) · [Run and reproduce](../../README.md)

## Ten-feature crosswalk

| Proposal feature | Where to see it | Evidence |
|---|---|---|
| 1. Paste arbitrary requests | Enter a request in **Client request**. Select **Edit request** to open a new revision. | [Fresh live input](evidence/live-microjob.json) |
| 2. Extract commitments | Open **Scope** and check capability, limit, client-owned asset, exclusion and date roles. | [Live comparison](evidence/live-booking.json) · [Checker tests](../../tests/evidence.test.ts) |
| 3. Show status | Scope records pair a word with a symbol for Confirmed, Unclear, and Missing. | [Booking review](evidence/desktop-booking-review.png) |
| 4. Inspect evidence | Choose **View source**, read the enclosing clause, and select **Back to record**. Missing items explain the scheduling or scope consequence. | [Browser actions](../../e2e/review.spec.ts) · [Source renderer](../../src/ui/App.tsx) |
| 5. Check commitment | Review an undecided payment statement. The checker restores the hedge and keeps payment off the committed checklist. | [Offline replay](evidence/evaluation-replay.json) |
| 6. Flag vague wording | Load **Website refresh**. The website remains confirmed while “modern” and “quickly” need clarification. | [Evidence tests](../../tests/evidence.test.ts) · [Development evaluation](evidence/evaluation.md) |
| 7. Edit and restore | Edit a quantity or mark scope to be confirmed. Unverified wording appears as an attributed user note. | [Projection tests](../../tests/projections.test.ts) · [Browser actions](../../e2e/review.spec.ts) |
| 8. Rank questions and illustrate builds | Open **Ask first** and **Two possible builds**. Append the staff-only constraint to remove the instant option. | [Live comparison](evidence/live-booking.json) · [Amended mobile view](evidence/mobile-amended-review.png) |
| 9. Copy outputs | Copy the brief, checklist, questions and an individual question. The app offers selectable plain text when the clipboard is unavailable. | [Browser actions](../../e2e/review.spec.ts) |
| 10. Recover and retry | A typed failure retains the draft. A new source revision takes precedence over any earlier result. | [Controlled browser faults](../../e2e/review.spec.ts) · [Service tests](../../src/server/api.test.ts) |

## Decisions and limits

- The prototype uses Adaption `glm-5.3-flash` with reasoning disabled. This configuration returned structured records through the live route and supported a usable booking demo. The proposal had left provider selection contingent on a trial and usable credits.
- A genuine ambiguous clause stays Unclear. If a candidate's evidence cannot be located or the source and candidate cannot be reconciled, the service can return a retryable failure for the whole review. This makes the difference between a product extraction failure and a decision the client can answer visible.
- An edit can preserve checked wording or move a commitment to **To be confirmed**. Other changes remain attributed user notes. This release checks conservative wording equivalence and does not certify arbitrary paraphrases.
- Two hypothetical builds appear only for a consequential decision with two compatible, meaningfully distinct options. They are excluded from committed scope. The ordinary question remains available without the illustrations.
- The current checker supports a bounded set of source patterns. It can abstain, miss explicit requirements that the extractor never proposes, or need a second attempt. The reproducible evaluations include misses and failure outcomes.

## Proposed Round 3 improvements

The final-round build depends on admission, a confirmed seat, and the official window. These proposed declarations remain available for Junaid to file with the Round 2 packet.

| Improvement | Round 2 baseline | Round 3 acceptance and control |
|---|---|---|
| Resolve conflicting stakeholder instructions explicitly | A review can abstain when source scope conflicts. It has no dedicated side-by-side speaker conflict record. | Show both exact speaker clauses for incompatible booking instructions and ask who can settle them. Reversing speaker order must leave the conflict open. Instructions for different launch phases can coexist. |
| Rank several open decisions by the work their answers affect | Questions use direct links to confirmed builder work and source order for ties. | Show which deliverables depend on each decision and prioritise by distinct reachable work, respecting stated prerequisites. Move the relevant dependency to another choice and verify that the order follows it. |
| Attach a reply to one selected decision | The user can edit working scope and rerun an updated request. | An explicit booking reply closes only its selected decision and cites the reply text as its own source. Unrelated date and colour questions stay open. An ambiguous reply to an open-ended question leaves it unresolved. |

## Provenance

Junaid Ahamed is Team Crashout’s sole entrant, provided the proposal, roadmap and deployment account direction, and owns filing and validation with the organiser. Codex and collaborating agents implemented and evaluated the application, prepared the release evidence, and assisted with the updated report. The original proposal separately credits Claude for idea review, drafting and presentation. The archive, roadmap, dispatcher and public cases predate this build and were used as references or fixtures. [Proposal archive](../02-round-1-proposal/BriefReady_Round1_Crashout.md) · [Event rules](../01-event/rounds-and-rules.md)

The runtime uses React, Vite, TypeScript, Node, Adaption’s Chat Completions API and Vercel. Lucide supplies icons under the ISC license. DM Sans and Instrument Serif are distributed by Fontsource under the SIL Open Font License. Node’s test runner, Playwright, axe-core, Python, ReportLab and Poppler support evaluation and release production. Dependency versions are in the [lockfile](../../package-lock.json).
