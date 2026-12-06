# BriefReady product specification

**Authority and status.** This is an agent-facing interpretation of the Round 1 plan for Team Crashout. The listed behaviours are proposals. For exact claims and the original illustrations, read pages 1–6 of the [proposal](../02-round-1-proposal/BriefReady_Round1_Crashout.md). For other source types and later decisions, start with the [archive index](../README.md).

## The decision BriefReady supports

A freelancer receives a project request by chat or email and must decide what to promise in a quote. A client may clearly name a feature while leaving a decision about its behaviour open. The freelancer can repeat the words accurately and still price the wrong build. An agency faces the same problem when the person who sold the work hands it to someone else. A client needs a question they can answer in their own words before those different expectations turn into rework.

BriefReady accepts one pasted message, keeps the original visible, and generates an editable brief, a deliverables checklist and a short list of questions. Its first claim is that a commitment needs a source passage and a reading of the surrounding clause. **Two Possible Builds** is the interaction for explaining a consequential ambiguity after those checks. It offers two text descriptions of different customer experiences and one neutral, copyable question. A missing fact can be requested directly. A sufficiently specific request can produce zero questions.

The proposal cites a survey of software organisations for industry context. It reports no project interviews or measured effects. The worked examples are invented. The comparison against a conventional generated brief on proposal page 3 expresses design intent. The planned comparison with real outputs appears in the [evaluation protocol](../04-delivery/evaluation.md).

## Six steps in the normal workflow

| Step | User or system action | Observable result |
| --- | --- | --- |
| 1. Paste | The freelancer enters one request in a text box. A notice explains external processing and recommends removing unnecessary personal details. | The original wording stays available beside the review. |
| 2. Extract | The backend asks the model for candidate records with a quote wherever source wording exists. | The response has structured fields and awaits application checks. |
| 3. Check | Code locates the source, recovers the whole clause, checks the commitment and tests the consistency of proposed interpretations. | The application assigns the displayed status. See [architecture and evidence](architecture-and-evidence.md). |
| 4. Read | The freelancer scans type, status and statement. Selecting a sourced record highlights the underlying wording. | They can examine why something is confirmed, unclear or missing and which question has the greatest impact. |
| 5. Edit | The user can correct a record, its status or its wording. A user edit carries a visible attribution. | The checked records and the user's identified edits drive the outputs. Manual corrections are part of Round 2. |
| 6. Copy | The user copies the brief, checklist, complete question list, or one question as plain text. | The freelancer decides what to send to the client and what to carry into the quote. Copying is the end of the product workflow. |

## Status and output rules

| Label | Evidence and meaning | What the user receives |
| --- | --- | --- |
| **Confirmed** | The request directly supports the statement. Preserve qualifications, limits, ownership, timing and exclusions. The application locates the phrase in the original text. | A supported commitment in the appropriate output field. A confirmed exclusion or client responsibility has its own field. |
| **Unclear** | The client mentions the subject, but the wording allows materially different readings or leaves commitment uncertain. Quote the phrase and retain its clause. | A visible unresolved decision and a question. For the highest-impact genuine fork, two explicitly hypothetical experiences help explain what depends on the answer. |
| **Missing** | A relevant fact or decision is absent. The empty field has no source span. Explain how the missing information affects this request. | A field marked **To be confirmed** and a direct question where useful. |

The checklist's builder deliverables come from supported commitments. The export also shows labelled constraints, client responsibilities, exclusions and unresolved fields. A heading or question can acknowledge an open decision without promising a deliverable. Proposed builds remain outside the checklist. Words such as “modern”, “simple”, “ASAP” and “quickly” prompt clarification in context.

## Ten features promised for the MVP

The organiser lists six suggested capabilities. The table maps those capabilities to Crashout’s numbered commitments below. Feature 10 adds the team’s failure-and-retry behaviour. The judging weights apply to separate round criteria. [Official problem statement](https://docs.google.com/document/d/1eaj1BcBkqxv03VBtTcBCkiPiOsy82leh/edit) · [Round scorecards](../01-event/rounds-and-rules.md)

| Organiser capability | Proposal feature numbers |
|---|---|
| Accept one pasted request and keep its wording visible | 1 |
| Extract stated deliverables, features, constraints, dates and responsibilities | 2 |
| Label each point and cite the phrase for Confirmed and Unclear items | 3, 4, 5 |
| Flag vague wording and identify significant missing decisions | 4, 6, 8 |
| Generate a supported, editable brief and checklist with unresolved fields marked | 7 |
| Suggest a short, prioritised, copyable list of client questions | 8, 9 |

1. One-paste intake with persistent access to the original during review.
2. Extraction of explicit deliverables, features, constraints, dates and responsibilities.
3. Three labelled statuses, each with a symbol that remains meaningful in grayscale.
4. Clickable source evidence on Confirmed and Unclear records, and a rationale on Missing records.
5. An application-controlled check on quote location and clause meaning before confirmation.
6. Flags for vague words and questions about what those words mean for the work.
7. An editable brief and checklist with supported deliverables, separate constraints and responsibilities, and visible unresolved fields.
8. A short question list ordered by affected work. The top consequential ambiguity can open Two Possible Builds.
9. Four plain-text copy actions for the brief, checklist, question list or individual question.
10. Retry after a failed review with the original request retained and no partial confirmation.

Round 2 excludes accounts, saved project history, multi-message conversations, chat and email integrations, and automatic client contact. The proposal's drawings illustrate the choice for judges. The product presents those alternatives in words. Applying an incoming reply to one decision belongs to Round 3. Persistent revision history and validated mixed-language intake are post-event possibilities. See [delivery and ownership](../04-delivery/README.md) and [worked cases](worked-cases.md).
