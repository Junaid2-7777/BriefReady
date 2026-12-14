# BriefReady · Round 3 judge guide

**Team Crashout · Junaid Ahamed, solo entrant**

BriefReady turns a pasted client request into an editable brief, a builder checklist and ranked client questions. Follow a checked item back to the original wording before you quote the work.

[Open the workspace](https://briefready.junaidahamed.cv/app) · [Hosted benchmark report](https://briefready.junaidahamed.cv/benchmarks#qualification) · [Filing index](submission/README.md) · [Five-page filing PDF](https://raw.githubusercontent.com/Junaid2-7777/BriefReady/0161d33a52736f68d5cba4569061ff933af81da0/output/pdf/BriefReady_Round3_Crashout.pdf)

## Try it signed out in 60–90 seconds

1. Open [Class booking](https://briefready.junaidahamed.cv/app#class-booking) and select **Review request**. The sample asks for online class booking, caps each class at 12 places, assigns photos to the client and excludes payments at launch.
2. Open **Two possible builds**. Open **Why this is open**, then use **View source** to inspect the first question’s evidence. Switch to **Checklist** and select **Copy checklist**. Paste it anywhere to check the capacity, photo ownership and payment exclusion.
3. Select **Edit request**, append **“Only staff can confirm a place.”** and review again. The instant-confirmation option disappears. The copied checklist still carries the original three limits and reflects the staff-only rule. [Signed-out booking check](../../e2e/live.spec.ts)

For a quick recovery check, replace the request with `What's 2+2?`. Review, read the arithmetic guidance and edit the retained draft. A bare `I need a floor plan.` is accepted and opens a purpose question. [Guarded-intake checks](../../benchmarks/runs/2026-12-14-request-intake/README.md)

## Round 3 scorecard

| Official criterion | Points | What to verify |
| --- | ---: | --- |
| Completeness of the product | 25 | Paste, inspect source, edit and copy the brief, checklist or client questions. Use the booking walkthrough to see the whole handoff. [Feature inventory](../../README.md) |
| The three improvements delivered | 20 | Compare each filed promise with its implementation, tests and release decision below. [Filing audit](FILING-AUDIT.md) |
| Reliability under normal use | 20 | The publication passed 14/14 signed-out browser checks. Its receipt records 136 unit and service checks, 45 controlled browser checks and eight detected seeded faults. [Release receipt](../../benchmarks/runs/2026-12-14-routed-qualification/release.json) |
| Usability and real-world fit | 20 | Inspect the wording behind a commitment, revise an item, and check how an unsourced edit appears in the copy. Automated checks exercise retry, clipboard recovery and narrow screens. [Workflow and copy checks](EVALUATION-AND-RELEASE.md#ordinary-use-checks) |
| Documentation and roadmap | 15 | The README-only fresh clone built and opened the workspace on Node 24. The bare floor-plan example ran without a provider key. The PDF records the build, contributions and test limits. [Clean-clone receipt](../../benchmarks/runs/2026-12-14-request-intake/release.json) · [Filing index](submission/README.md) · [Roadmap](ROADMAP.md) |

The five weights total 100 points. The next usability measurement is a freelancer completing a handoff unaided. [Official Round 3 scorecard](https://wecodecoders.in/events/codeelitepune) · [Unaided-use plan](JUDGING-STRATEGY.md#observe-a-first-use-without-coaching)

## What shipped from the three proposals

1. **Broader, more accurate reviews · partial.** Added checks for scope, actors, conditions and date roles, with replay examples for mixed-service work. On separate blind panels, the two-stage candidate kept 118/144 scope items against Round 2’s 104/144, while the one-call candidate kept 134/204 against 149/204. They produced 22/28 and 24/28 usable reviews respectively, below the 27/28 gate. Both broad candidates were withheld. [Failure replay](../../benchmarks/corpus/v2/README.md#replay-failures-without-inference) · [Paired qualification](../../benchmarks/runs/2026-12-14-routed-qualification/README.md)
2. **Off-topic and mixed-input detection · partial.** The public release uses guarded guidance for standalone messages and sends mixed messages through the ordinary review. The experimental two-stage and one-call paths held 12/12 and 10/12 unrelated inputs and safely filtered 4/8 and 5/8 mixed inputs respectively. Both missed the 7/8 mixed gate. [Guarded release](../../benchmarks/runs/2026-12-14-request-intake/release.json) · [Blind results](https://briefready.junaidahamed.cv/benchmarks#qualification)
3. **Auditable dataset and optional lookup · delivered.** Published 144 labelled synthetic cases in v2 and 144 in v3, with 72 scripted failure replays drawn from v2 and blind keys held separately. The opt-in GOV.UK lookup shipped after signed-out verification. After a review, open **Check UK bank holidays** and select **England and Wales, 28 December 2026** to see the publisher, event date and retrieval time in a separate context result. [Corpus and replay](../../benchmarks/corpus/v2/README.md) · [V3 labels](../../benchmarks/corpus/v3/README.md) · [Hosted calendar receipt](../../benchmarks/runs/2026-12-14-bank-holidays/release.json)
