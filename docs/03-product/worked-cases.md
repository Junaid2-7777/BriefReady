# Worked examples and expected review behaviour

These are illustrative cases for reasoning about the product. The booking example and hedge about online payments come from pages 2 and 6 of the [Round 1 proposal](../02-round-1-proposal/BriefReady_Round1_Crashout.md). They are published examples and belong outside any evaluation set described as unseen. The general source/status and export rules are in the [product specification](README.md).

## The booking request

> Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.

This fictional message consists of four source clauses but yields **six** records. A single phrase can support a general capability and simultaneously leave its behaviour unresolved.

| Status | Record | Evidence | Export behaviour |
| --- | --- | --- | --- |
| Confirmed | Customers can book a class online. | “Let customers book a class online.” | Builder deliverable: deliver online class booking. |
| Confirmed | Each class has 12 places. | “Each class has 12 places.” | A constraint. It supplies the capacity and leaves allocation mechanics open. |
| Confirmed | The client will supply the photos. | “We’ll supply the photos.” | Client-provided input. It says who supplies them. |
| Confirmed | Payments are outside launch scope. | “No payments at launch.” | A launch exclusion. Its wording leaves later work open. |
| Unclear | What happens immediately after the customer presses Book? | “book a class online” | The after-Book field reads **To be confirmed**. This question affects the booking deliverable and is asked first. |
| Missing | Target launch date. | No quoted text exists. | The date reads **To be confirmed**. Ask for it directly because it affects scheduling. |

**Possible build A.** The customer requests a place and sees “Request received. The studio will confirm your place.” A staff member has a pending request to review.

**Possible build B.** The customer immediately reserves an available place and sees “You’re booked.” The illustrative class list shows a place taken immediately.

The open question is **“What should happen immediately after someone presses Book?”** The client can give a third answer. The two builds describe possibilities outside the checklist. The proposed UI shows two copyable questions altogether: the consequential booking question and the ordinary missing-date question.

**Change one sentence.** Append “Only staff can confirm a place.” An instant confirmed reservation now contradicts a source-backed constraint. Remove that proposed interpretation. Existing facts about capacity, photos and launch payments continue to come from their original clauses. The addition alone does not specify everything that staff will see or do.

For the paired-input test, the new staff-only rule itself is supported evidence. It can change the after-Book question, its alternatives and the copied output that depends on them. The date still reads **To be confirmed**. Comparing record counts or rendered text for exact equality would miss what this test is designed to establish.

## A matching phrase inside a hedge

> We haven’t decided whether customers can pay online.

The phrase “pay online” occurs verbatim. The enclosing clause reports an undecided feature. The checked record is **Unclear** and the checklist contains no promise to deliver online payment. This example tests that a match on the phrase alone cannot authorise a feature.

## The organisers’ vague request

> Build a modern website quickly.

The site itself is requested. “Modern” and “quickly” are quoted Unclear wording. Page count, functions, content ownership, and a concrete deadline require clarification where relevant to scoping the work. A date cannot be inferred from “quickly”. A complete review still gives the user an editable brief and checklist. It has no need to invent a specific stack, number of pages or a forced pair of designs. The original wording is in the [official problem statement](https://docs.google.com/document/d/1eaj1BcBkqxv03VBtTcBCkiPiOsy82leh/edit).

## A fully specified request

The proposal calls for a control whose relevant deliverables, content ownership and date are already settled. A successful review returns the supported checklist with zero unnecessary questions or manufactured ambiguity. The exact control text for the held-out evaluation is not supplied in the proposal.
