# BriefReady — agent handoff

**Record date:** 7 December 2026, India Standard Time (UTC+05:30). **Project:** BriefReady Project Brief Review. **Team:** Crashout. **Participant, team leader and sole builder:** Junaid Ahamed. The repository was created under the GitHub account `Junaid2-7777`. The exact certificate name, leader email, and division of responsibilities are in the [roster](04-delivery/README.md#roster-and-responsibilities).

A freelancer pastes one client message before agreeing a quote. BriefReady keeps that message visible, produces an editable brief and checklist supported by the text, and gives the freelancer a short list of questions to copy. The model proposes records. Application code checks the supporting words and their surrounding clauses. A person can inspect the evidence, correct the output and decide what to send. For the most consequential genuine ambiguity, **Two Possible Builds** presents two plausible customer experiences in words and asks one neutral question. The worked example changes when the judge adds “Only staff can confirm a place.” [Live workspace](https://briefready-pi-lyart.vercel.app) · [Round 2 release and evidence](08-release/README.md) · [Original product specification](03-product/README.md)

## Read in this order

**Crashout has qualified for Round 2.** The verified organiser notice gives the build window as 7 Dec 10:00 through 10 Dec 10:00 IST. Junaid files one entry for the team through the official group’s submission link. Start with the [agent execution roadmap](07-execution/README.md) and the [dated selection notice record](06-sources-and-resources/sources-and-evidence.md#r2-selection-notice).

| Agent task | Start here | What to carry forward |
|---|---|---|
| Understand the proposal exactly | [Original nine-page PDF](02-round-1-proposal/BriefReady_Round1_Crashout.pdf) or [complete Markdown with page navigation](02-round-1-proposal/BriefReady_Round1_Crashout.md) | The proposal is the historical record of what Crashout planned in Round 1. All six figures have textual descriptions in the Markdown. |
| Determine what a particular round requires | [Rounds, deliverables and scorecards](01-event/rounds-and-rules.md) | All times are IST. Each round has a different scoring sheet and submission package. Use the source appropriate to the stage. |
| Build or review the central journey | [User workflow and ten features](03-product/README.md), [record model, evidence checks and decisions still open](03-product/architecture-and-evidence.md), [worked cases](03-product/worked-cases.md) | Preserve the distinction between supported work, uncertain wording and missing facts. An exclusion may be confirmed without becoming a builder task. |
| Schedule delivery or evaluate changes | [Solo delivery plan and acceptance tests](04-delivery/README.md), [evaluation protocol](04-delivery/evaluation.md) | The 72-hour build is sequenced. The development cases and held-out evaluation serve different purposes. |
| Inspect measured performance or reproduce a benchmark | [Repository benchmark index](../benchmarks/README.md) | Find dated outcomes, the exact source and fixture definitions, model selection, and regression evidence. |
| Choose the model provider or explain a change | [Provider and credit decision record](06-sources-and-resources/providers.md) | The proposal names OpenAI. The earlier Adaption estimate was US$2,750 and the current execution budget is US$2,700. Provider and model selection are open. |
| Understand why these features were selected | [Decision history](05-decisions-and-history/README.md), [100 candidates and scores](05-decisions-and-history/100-candidate-ledger.md), [original ranked 20](05-decisions-and-history/ranked-20.md), [selection rationale](05-decisions-and-history/selection-rationale.md) | Historical alternatives and stress cases explain tradeoffs. They do not expand the MVP. |
| Reconstruct how the document was prepared | [Claude PDF-generation prompt](05-decisions-and-history/claude-generation-prompt.md), [plain text for copying](https://raw.githubusercontent.com/Junaid2-7777/BriefReady/025a3939efa7480bc65563857e74291f13cebce4/docs/05-decisions-and-history/claude-generation-prompt.md), and [AI assistance and source register](06-sources-and-resources/sources-and-evidence.md) | The archived prompt includes the original blank input fields and hypothetical page layout. The completed PDF supplies the actual roster and nine-page design. |
| Retrieve the input supplied by the organiser | [Group announcements](01-event/organiser-announcements.md) and [pasted problem statement](01-event/problem-statement-as-pasted.txt) | The group notices include the form and sharing requirements. The linked Word document restores scoring tables lost in the paste. |

## Planning record at the start of Round 2

| Subject | Status on the record date |
|---|---|
| Round 1 and advancement | The organiser confirmed Crashout’s Round 2 place on 6 Dec. On 7 Dec the Drive PDF opened signed out and matched the archived file byte for byte. Its current link role is Commenter. The Round 1 notice specified Viewer. The exact Google Form receipt and a separate official layout template remain unverified. [Verification record](06-sources-and-resources/sources-and-evidence.md#round-1-pdf-access) |
| Product state | The proposal says no product code existed when written. This checkout contained only the initial `LICENSE` before the documentation archive. There is no deployed build, executed benchmark or user-test result evidenced here. |
| Build scope | Round 2 covers one pasted message, source-linked review, manual edits and copy. Session state lives in memory. The user sends the questions. Multiple-stakeholder conflict handling, improved ranking across ambiguities, and attaching a pasted reply to one decision are proposed Round 3 improvements. |
| Proposed implementation | React/TypeScript in the browser, Node.js/TypeScript on the server, structured model output, quote and clause checks in application code, retry with the original text on failure. The provider and exact model used in a real build must be recorded separately. |
| Evidence | The cited industry survey supplies context. Booking and payment are illustrative cases. The planned comparison uses about twelve held-out requests and a same-model baseline; about twenty development requests exercise the build. The six measures are targets. |
| Personal/project context | Junaid reported an existing OpenAI key and later the Adaption credit balance. The available provider documentation establishes API capabilities. No credentials, account verification, or inference results are included. |
| Later possibilities | Revision history and one independently validated mixed-language flow are post-event possibilities. They have their own adoption, consent, storage and language-validation questions. |

## How to resolve discrepancies

1. For event obligations, date and identify the organiser source. The published event page has separate round tabs. Individual selection and current submission links come from actual organiser communications. The index records what is known as of the date above.
2. For what was promised in Round 1, use the original PDF. Use its Markdown mirror for search, table lookup and diagram meaning. A later user update can change the implementation decision without changing what the proposal originally said.
3. For product design, read the implementation-facing docs alongside the worked cases. Treat an open question, illustrative number, candidate feature, research statistic, or design target according to its stated status. Source-linked claims and hypotheticals have different roles.
4. For later work, date new evidence and link it. Record actual tools, model, completed features, deviations and user feedback when known. A new decision should be traceable to its source and should preserve the earlier proposal record.

The original PDF is 196,638 bytes. Its SHA-256 is `20ab01a405e1bb7c4417aed3d9f5127bb96bfe45c25d7c109fc7bbc6f992c890`. The study, organiser links, research limitations and API references are collected in the [source register](06-sources-and-resources/sources-and-evidence.md).
