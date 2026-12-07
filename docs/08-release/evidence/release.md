# Round 2 release verification

The build began in the official Round 2 window on 7 December 2026. The execution dispatcher recorded the 12:00 IST handoff on the starting repository revision `233e5a8`. The final production deployment was created at 12:26:38 IST.

| Release identifier | Value |
|---|---|
| Product source | [`843099da65fc59ea22428c558c6c52a2f9a5cca3`](https://github.com/Junaid2-7777/BriefReady/tree/843099da65fc59ea22428c558c6c52a2f9a5cca3) |
| Public URL | [BriefReady](https://briefready-pi-lyart.vercel.app) |
| Vercel deployment | `dpl_2q66jcSTkCoM15UEtchaVCdhkLKJ` |
| Provider | Adaption `glm-5.3-flash`, effort `none`, extractor `briefready-r2-v2`, 40-second provider deadline, 5,000 output token cap |
| Build instructions | [Clean setup and reproduction](../../../README.md#run-locally) |

## Browser checks

| Scope | Observation | Proof |
|---|---|---|
| Signed-out booking comparison | Two hypothetical booking experiences before the staff-only clause. No instant option after it. Capacity, photos, the launch payment exclusion and open date survived the change. The desktop clipboard contained the checked launch checklist. | [Trace](live-booking.json) · [Desktop review](desktop-booking-review.png) · [Amended mobile review](mobile-amended-review.png) |
| Signed-out vague website | The website stayed in scope. “Modern” and “quickly” each had an original source span and an open question. | [Trace](live-vague-website.json) |
| Signed-out fresh microjob | The headline correction was retained. The review had zero client questions. | [Trace](live-microjob.json) |
| Keyboard and narrow layout | At 320 CSS pixels, source selection worked in both directions and returned focus. Keyboard tabs and editing worked. Actual clipboard read-backs covered the brief, checklist, all questions and one question. A scoped axe check found zero violations in the Questions view. | [Controlled Chromium spec](../../../e2e/review.spec.ts) |
| Recovery | A simulated timeout retained the original text and returned no partial scope. Retry completed. Simulated clipboard denial opened selectable text and restored button focus on closing. An earlier response that ignored abort could not replace the new result. Refresh cleared session data. | [Controlled Chromium spec](../../../e2e/review.spec.ts) · [API tests](../../../src/server/api.test.ts) |

In a disposable copy of the exact source revision, the late-response witness passed with the revision guard intact. Removing the guard after JSON decoding made the same witness fail because request A became visible after request B. The witness saw one stale scope line where it expected zero. Together with the eight isolated checker and export mutations, all nine Round 2 fault witnesses detected their seeded change. [Browser witness](../../../e2e/review.spec.ts) · [Offline mutation results](mutations.json)

One independent AI evaluator received the public URL and a quote-preparation task, then wrote its own fictional workshop request. It found the source and read back all four clipboard exports. It spent 43.7 seconds from the successful paste and submit attempt to the last copy, including 4.95 seconds of generation. This is one tool-assisted observation. The evaluator saw duplicate builder scope and ranked the launch date first because the reservation method was absent. It also saw a synonymous manual edit move the responsibility to user notes, then restored the source wording. The release deduplicates equivalent builder scope and recovers the open reservation method from a clear capability phrase. A [fresh live follow-up](reservation-follow-up.json) showed the reservation question first and unique builder lines. Conservative edit attribution remained visible during the original observation.

## Release decisions

- The first Vercel deploy served the frontend and failed its API invocations because emitted JavaScript still imported `.ts` files. Updating relative import emission restored the public API. Subsequent tests used the public alias and a clean Chromium context.
- A clean checkout of the final source passed typecheck, build and 38 offline tests. Anonymous requests loaded the production HTML and both referenced bundles. The live credential was absent from all three responses.
- Development exposed a vague design qualifier, a map approval duplicate, one missing date label rendered as `:null`, and wording that prevented an exact Café source match. The regressions remain in the test suite. The release replays 19 saved typed development batches successfully. The original live sample still stands at 18/20 first-attempt completion. [Development results and remaining omissions](evaluation.md)
- The provider account permitted hosted inference. The billed credit debit and eligible grant balance were unavailable. The qualification, small public comparisons and regression calls were run separately from the planned high-volume sponsor campaign. Adaptive Data, training and higher-volume load remain unqualified.
- The source and app are publicly readable. The [submission procedure](../../07-execution/event-playbook.md#5-assemble-the-two-packets) calls for Junaid to file one entry using the official group link. The release verification records the build and packet. A filing receipt is a separate organiser record.

## Roadmap status

| Task | Outcome | Evidence and remaining work |
|---|---|---|
| R2-01 · Live slice | Passed | Signed-out health and arbitrary live requests. The provider key is held in the production environment and ignored locally. |
| R2-02 · Evaluation custody | Passed | An isolated agent froze 12 fictional cases and their keys outside the repository. A separate grading agent received matched exports with masked arm identities. |
| R2-03 · Evidence and confirmation | Passed | [Offline replay and fixture evidence](evaluation.md) covers quote-only payment, condition, phase, offsets and ownership. |
| R2-04 · Judge workflow | Passed | The six browser checks and independent AI task cover source, editing, ranked questions, export, narrow layout, and recovery. |
| R2-05 · Qualify and freeze | Limited | Pinned production deployment and passing release gates. Public development first-attempt completion fell short of 19/20 and the larger sponsor qualification remains unmeasured. |
| R2-06 · Comparative performance | Limited | [Public development evaluation](evaluation.md) reports plain and strong baseline completion and scope verdicts. The [sealed comparison](sealed-comparison.md) missed its completion gate. |
| R2-07 · Rehearse and package | Passed | [PDF](../BriefReady_Round2_Crashout.pdf), [three proposed improvements](../README.md#proposed-round-3-improvements), and signed-out browser verification. |
| R2-08 · File Round 2 | Limited | Junaid is the filing owner. The organiser deadline is 10 December 2026 at 10:00 IST. |

Round 3 development depends on selection, a confirmed seat, and the official build window.
