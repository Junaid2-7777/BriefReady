# Delivery plan, ownership and handoff

**Proposal and current stage.** Junaid Ahamed prepared the solo delivery plan for Team Crashout. On 6 December 2026 the organiser confirmed the team’s Round 2 selection. The build and evaluation milestones below remain plans until backed by implementation and run evidence. The stage email supplies current filing instructions. [Verified selection notice](../01-event/rounds-and-rules.md#verified-round-2-selection-notice) · [Round 1 proposal](../02-round-1-proposal/BriefReady_Round1_Crashout.md) · [Archive index](../README.md)

## Roster and responsibilities

| Event field | Value in the proposal |
| --- | --- |
| Team | Crashout |
| Product | BriefReady |
| Participant and leader | Junaid Ahamed |
| Leader's email | junuhammad2@gmail.com |
| Team size | One member. Junaid owns every work area. |

| Work area | Junaid’s planned contribution |
| --- | --- |
| Product and research | Frame the problem, develop test requests, run the planned evaluation and report limitations. |
| Frontend | Implement the side-by-side source/review interface, editing, status labels, evidence highlighting and copy actions. |
| Backend | Validate incoming requests, make the server-side model call and preserve a retry path on error. |
| AI and evidence logic | Define the shared record schema and prompt, implement four evidence checks and prioritise questions. |
| Design and accessibility | Design the layout and status symbols, then check grayscale and keyboard usability. |
| Presentation and demo | Deploy the product, prepare the repository and README, document architecture and disclose contributions and tools. |

These are planned responsibilities for one participant. Each actual submission should describe the participant’s own role and work for that round. The proposal credits Claude with idea review, drafting, editing, figures and typesetting. The participant takes responsibility for the content. Use the Round 2 and 3 disclosures to identify actual significant AI tools and reused material.

## Round 1 — The plan

**5–6 December 2026 IST.** The organisers scheduled the brief/format release for 5 December at 09:00, opening at 10:00, and PDF deadline for 6 December at 18:00. Round 1 asks for the problem, users, supporting evidence, solution, workflow, technology, individual contributions, feasibility, three-round plan, anticipated impact and future scope. Page 7 states that the proposal preceded any product code. The PDF and its Markdown edition are historical artifacts. Event-specific submission procedures are indexed in the [archive](../README.md).

## Round 2 — The build

**72 hours, 7 December at 10:00 to 10 December at 10:00 IST.** The core outcome is a deployed, usable one-paste review with a repository and PDF that open while the judge is signed out. The following work blocks and completion criteria come from proposal page 7. They allocate the complete 72-hour window.

| Elapsed hours | Planned work | Completion criterion |
| --- | --- | --- |
| 0–8 | Deploy a skeleton with text input, backend, schema-based model call and records on screen. | A pasted request returns records at the public link. |
| 8–24 | Implement quote location, enclosing clause, commitment checks and interpretation consistency. Highlight evidence on click. | The “haven’t decided whether customers can pay online” example returns Unclear. |
| 24–40 | Generate brief, checklist and ranked questions from reviewed records. Add edits, copy actions and the Two Possible Builds card. | The [booking example](../03-product/worked-cases.md) matches proposal page 2. |
| 40–56 | Exercise the failure path and about 20 development requests including “Build a modern website quickly”. | Every Confirmed record has a located quote. |
| 56–68 | Use the integration buffer, seek feedback from outside users where available, prepare the README, architecture note and disclosures. | A person unfamiliar with the product can complete the normal flow. |
| 68–72 | Freeze the build, check the link in a clean browser and submit the round materials. | Judges can open the product link and repository. |

**Exit condition.** A judge opens the deployed website while signed out, pastes an unfamiliar request and obtains an editable, source-linked brief and client questions without assistance. The handoff includes the working link, publicly readable repository, architecture note and technical decisions, all APIs, models, libraries and significant tools used, and a truthful individual contribution statement. Include testing or structured user feedback where available and the three substantive improvements proposed for Round 3. Keep the actual development history within the official build windows and disclose reused components and AI assistance.

The event and selection notice require an updated project PDF, completed features and an explanation of changes from the original proposal. Verify every submitted link from a signed-out session. Junaid obtains the form from the official group, then files the single team entry before 10 December at 10:00 IST. [Round-specific submissions and scoring](../01-event/rounds-and-rules.md#verified-round-2-selection-notice)

## Round 3 — The finish

**72 hours, 13 December at 23:59 to 16 December at 23:59 IST.** Round 3 admission remains conditional on selection and an organiser-confirmed seat. The three items below were proposed on page 8 for declaration at the end of Round 2. The final round measures delivery against the improvements actually named in the filed Round 2 packet.

| Proposed improvement | Observable acceptance test |
| --- | --- |
| Conflicting stakeholder instructions | A later stakeholder preference contradicts an earlier one. The review quotes both and keeps the conflict unresolved until authority or direction is clear. |
| Rank several ambiguities by the work their answers change | When booking behaviour and a cosmetic colour preference are both open, the request-versus-reservation question appears above the cosmetic question. Round 2 already includes a basic affected-lines ordering. This improvement must demonstrate how the product compares consequential ambiguities across the request. |
| Incorporate a client reply into the relevant decision | The user pastes a reply. It resolves the record it answers and remains attached as evidence. Unrelated questions remain open. Round 2 supports a manual edit to an open record. |

The intended final handoff covers a working product, repository, concise project presentation or report, evidence of tests and reliability improvements, changes since Round 2, accessibility and responsible-design explanation, known limitations, realistic roadmap, and complete participant/contribution details. The evaluation evidence should disclose which tests actually ran and which changes the team delivered.

The event's Round 3 tab calls for the final product PDF, full feature list, and the improvements made since Round 2. Cite evidence for the three named improvements in the final submission. [Round-specific submissions and scoring](../01-event/rounds-and-rules.md)

## After the event

| Possible extension | Who benefits | What must be validated first |
| --- | --- | --- |
| Brief revision history across conversations, with the message that caused each change | Teams at handoff and freelancers addressing scope disputes | Whether users return with replies often enough, and how consent and storage would work. The MVP keeps state in memory. |
| One mixed-language intake flow | Freelancers whose clients switch languages within a request | Pick a particular language pair, involve fluent reviewers, and validate original-quote alignment, negation and hedging on that pair before claiming support. |

See the [evaluation protocol](evaluation.md) for impact targets, baseline and limitations.
