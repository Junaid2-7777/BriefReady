# BriefReady — Round 1 proposal, Team Crashout

[Original PDF](BriefReady_Round1_Crashout.pdf) · Markdown transcription of the nine-page proposal.

**Archive note.** Page boundaries, section numbers, tables, captions, proposal wording and reference destinations follow the PDF. Diagrams are linearised below. Italic paragraphs introduced by “Figure description” describe their visual relationships. The proposal dates its own plans and names OpenAI as its planned provider.

## Navigation

| PDF page | PDF bookmarks |
| --- | --- |
| [1](#page-1) | [Project and team identification](#project-and-team) · [1. Our understanding of the problem statement](#understanding) · [2. Users affected, their needs, and the setting](#users) · [Supporting evidence](#supporting-evidence) |
| [2](#page-2) | [Worked example: one message, six records, one question](#worked-example) |
| [3](#page-3) | [3. Our proposed solution and its distinctive value](#proposed-solution) |
| [4](#page-4) | [4. The complete product workflow](#workflow) · [5. The main features we intend to build](#features) |
| [5](#page-5) | [6. Technology stack, hardest problem, and design](#technology) |
| [6](#page-6) | [6 (continued). The hardest technical problem](#hardest-problem) · [Privacy, security and human oversight](#privacy) |
| [7](#page-7) | [7 and 11. Team responsibilities and participant details](#team) · [8. Development plan across Rounds 1, 2 and 3](#rounds) |
| [8](#page-8) | [8 (continued). Round 3: three proposed improvements](#round-three) · [9. Expected impact, and how we will measure it](#impact) · [10. Realistic future scope after the event](#future) |
| [9](#page-9) | [Where each required item is answered](#requirement-map) · [AI assistance and tools](#disclosure) · [Sources](#references) |

<a id="page-1"></a>

## Page 1 · Round 1 submission — The Plan

*CodeElitePune Hackathon · HackWithPune × We Code Coders*

<a id="project-and-team"></a>

**Round 1 proposal · Problem statement: BriefReady Project Brief Review**

### BriefReady

No receipt, no promise: a project brief that cannot confirm what the client did not say.

**Team** · **Crashout**

**Leader** · Junaid Ahamed

**Email** · [junuhammad2@gmail.com](mailto:junuhammad2@gmail.com)

**Members** · 1 — Junaid Ahamed (solo entry)

<a id="understanding"></a>

### 1 · Our understanding of the problem statement

A project request arrives by chat or email. Before anyone agrees a scope, somebody has to decide what the message actually commits the client to. We read the problem as being about that moment, and about one failure in particular: a request can clearly name a feature while leaving the customer experience undecided.

> “Let customers book a class online.”

The feature is named. Whether the studio approves each booking or the place is reserved at once is not. Those are two different products.

A freelancer can repeat the client’s words accurately and still promise the wrong product. A fluent generated brief makes this worse, because a guess looks the same as a fact. The organisers’ expected outcome names the test we design for: show what needs the client’s answer **without presenting assumptions as facts**.

<a id="users"></a>

### 2 · Users affected, their needs, and the setting

| Who | What goes wrong for them | What they need at that moment |
| --- | --- | --- |
| **Freelancer preparing a quote** | Works alone and replies within hours, so prices the build they imagined. The mismatch appears later as unpaid rework or a dispute. | To know which lines are safe to price now, and the one question to send before quoting. |
| **Small agency at handoff** | One person sold the work, another builds it and cannot tell the client’s words from the seller’s reading of them. | A record that keeps each commitment next to the phrase it came from. |
| **The client** | Assumes the meaning was obvious. Gets a long questionnaire, or no question and then the wrong product. | One short question that is easy to answer, in their own words. |

**Setting.** One pasted message, between receiving it and agreeing scope. No client account, no integration, no project history.

<a id="supporting-evidence"></a>

#### Evidence that the problem is real

In a survey of 228 companies in 10 countries (2014–15, one representative per company), **109 respondents (48%)** ranked “incomplete and/or hidden requirements” among their five most critical requirements problems. It was the most cited problem; “communication flaws between project team and customer” came second with 93 (41%). Méndez Fernández et al., *Naming the Pain in Requirements Engineering*, Table 9 ([arXiv:1611.10288](https://arxiv.org/abs/1611.10288)).

This is industry context from software organisations, not a study of freelancers. We have run no interviews or surveys of our own and claim none. The booking request on page 2 is an invented illustration; structured user feedback is planned for Round 2.

*BriefReady · Team Crashout · 1 / 9*

<a id="page-2"></a>

## Page 2 · Worked example

*BriefReady · Team Crashout*

<a id="worked-example"></a>

### WORKED EXAMPLE · One message, six records, one question

Follow the lines. Each **Confirmed** record hangs from the client’s own words. The **Unclear** record hangs from the first phrase and branches into two builds. The **Missing** record has no line: the message has nothing to point at.

**Client message · illustrative example, invented for this proposal**

> “Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.”

| Source phrase | Status | Record | Review |
| --- | --- | --- | --- |
| “Let customers book a class online.” | Confirmed | Product capability | Customers can book a class online. |
| “Each class has 12 places.” | Confirmed | Constraint | Each class has 12 places. |
| “We’ll supply the photos.” | Confirmed | Client responsibility | The client will supply the photos. |
| “No payments at launch.” | Confirmed | Exclusion | Payments are outside launch scope. |
| “book a class online” | Unclear | Quoted phrase: “book a class online” | **What happens immediately after the customer presses Book.** The phrase permits at least two different builds. |
| — | Missing | No source quote · the message gives no date | **Target launch date: To be confirmed.** It matters because the date sets the schedule and what “at launch” must include. |

**Possible build A** · request, then approval

An interpretation. Not a confirmed deliverable.

**Possible build A · illustration labels**

- Customer: “Request received. The studio will confirm your place.” Status: Waiting.
- Studio inbox: “1 request to review” with Confirm and Decline actions. The adjacent “Class list · 12 places” displays a question mark at the open place.

**Possible build B** · instant reservation

An interpretation. Not a confirmed deliverable.

**Possible build B · illustration labels**

- Customer: “You’re booked.” “Place 8 of 12.” Status: Reserved.
- “Class list · 12 places” marks the eighth place as occupied. “Place 8 is taken at once.”

**Question to copy** · “What should happen immediately after someone presses Book?” · Copy

*Figure description. Each of the four source clauses connects to its Confirmed record. The first clause also connects to an Unclear decision, then to both possible builds, which converge on the same question. The Missing date has no incoming evidence line.*

**Figure 1 · Concept illustration.** Notice that the pictures differ without their captions: a request waiting in the studio inbox, against a place already filled on the class list. The question is open, so the client can describe a third answer. The missing launch date is simply asked for.

**Exported checklist · excerpt**

| Field | Value |
| --- | --- |
| Deliverable | Deliver online class booking<br>After Book: To be confirmed |
| Constraint | Each class has 12 places |
| Client provides | Photos |
| Out of scope at launch | Payments |
| Launch date | To be confirmed |

**Check · one sentence changes the answer**

If the client adds “Only staff can confirm a place,” build B must disappear.

**Why:** both builds must agree with every Confirmed record, and the new sentence is a Confirmed constraint that an instant reservation contradicts. Until the client answers, the checklist commits us to neither build.

*BriefReady · Team Crashout · 2 / 9*

<a id="page-3"></a>

## Page 3 · Proposed solution

*BriefReady · Team Crashout*

<a id="proposed-solution"></a>

### 3 · Our proposed solution and its distinctive value

BriefReady will be a website for freelancers and small teams. A user will paste one project request and get an editable brief, a deliverables checklist and a short list of client questions, with the original message beside them. Our approach has one rule and two consequences.

<table>
  <tr><th scope="row">No receipt, no promise</th><td>A line will be labelled Confirmed only if it carries a verbatim phrase that <strong>our code, not the model,</strong> finds in the pasted message. Otherwise it cannot be shown as Confirmed and stays off the checklist.</td></tr>
  <tr><th scope="row">The clause decides</th><td>A found phrase is not yet a commitment. The words around it will be checked: a negation makes an exclusion, a hedge makes the record Unclear, a condition stays attached.</td></tr>
  <tr><th scope="row">Ask what changes the work</th><td>Questions will be ranked by the checklist lines their answers would change. For a real fork, BriefReady will show <strong>Two Possible Builds</strong> and one neutral question. A missing fact is asked for directly. A clear request gets its brief with no invented ambiguity.</td></tr>
</table>

**Why this is distinctive.** Anyone can test the claim: paste a message and try to get a Confirmed line that the message does not support. A brief from a general assistant offers no such test, because its facts and its guesses look alike.

| Design intent | A conventional generated brief | BriefReady |
| --- | --- | --- |
| A gap in the request | Often filled with a plausible detail | Marked Missing, shown as “To be confirmed” |
| Supporting quote | Absent, or paraphrased by the model | Located in the source by code, shown on click |
| “No payments at launch” | Can be dropped or turned into a feature | Kept as an exclusion in its own field |

Design intent, not a measured comparison. The planned measurement is on page 8.

**BriefReady · Review of 1 pasted request**

**Original request**

> Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.

Sent to an external AI service for review. Remove personal details you do not need.

**Review · 4 confirmed · 1 unclear · 1 missing**

| Status | Review | Type and action |
| --- | --- | --- |
| Confirmed | Customers can book a class online | Capability · Edit |
| Confirmed | Each class has 12 places | Constraint · Edit |
| Confirmed | Client supplies the photos | Client task · Edit |
| Confirmed | No payments at launch | Exclusion · Edit |

**Unclear** · What happens right after the customer presses Book

**Build A.** The customer sends a request. The studio confirms each place.

**Build B.** The place is reserved at once. The customer sees a confirmation.

*“What should happen immediately after someone presses Book?”*

Blocks 1 checklist line · asked first · Copy question

| Status | Review | Type and action |
| --- | --- | --- |
| Missing | Target launch date · **To be confirmed** | Date · Edit |

Copy brief · Copy checklist · Copy questions (2) · Nothing is sent to the client automatically

*Figure description. Numbered callouts identify 1 (source pane), 2 (records), 3 (expanded booking decision), and 4 (copy question). The booking phrase is highlighted in the left pane while its decision is open on the right.*

**Figure 2 · Proposed interface.** **1** The original request stays visible; clicking a record highlights its phrase. **2** Every record has a status, a type and an Edit action. **3** The unresolved decision opens as two short text builds; the product will describe them in words, not draw them. **4** One copy action per question, and three for the whole result.

*BriefReady · Team Crashout · 3 / 9*

<a id="page-4"></a>

## Page 4 · Workflow and features

*BriefReady · Team Crashout*

<a id="workflow"></a>

### 4 · The complete product workflow

1. **Paste** One request from a chat or email goes into a single box.
2. **Extract** The model returns typed records, each with a quote where one exists.
3. **Check** Code finds each quote, reads its clause and sets the final status.
4. **Read** Source and review sit side by side. A click shows the evidence.
5. **Edit** The user corrects any record, status or wording.
6. **Copy** Questions go to the client. Brief and checklist go to the quote.

*Figure description. The arrows run from Paste through Copy. The Check step is highlighted.*

**Figure 3 · Workflow.** Notice step 3: the status a user sees is set by application code after the model has answered, and steps 4 to 6 all read from the same checked records.

The workflow ends when the user copies text out. BriefReady will not message the client. When the client replies, the user can correct the open record by hand in Round 2; pasting the reply is a Round 3 commitment (page 8).

| The request contains | What BriefReady will do | Example |
| --- | --- | --- |
| A consequential fork | Show Two Possible Builds for the highest-ranked one, with one open question | “book a class online”: request-based or instant |
| A vague term | Mark the record Unclear, quote the term, ask what it means here | “modern”, “simple”, “ASAP”, “quickly” |
| An absent decision or fact | Mark it Missing, say why it matters, ask for it directly | No launch date; no owner for the content |
| Nothing unresolved | Produce the brief and checklist, with no forced question | A request that states pages, content owner and date |

<a id="features"></a>

### 5 · The main features we intend to build

1. **One-paste intake.** One text box. The original wording stays visible beside the review at all times.
2. **Extraction.** Explicit deliverables, features, constraints, dates and responsibilities, when the request states them.
3. **Three statuses.** Confirmed, Unclear and Missing, each with its own symbol and word so they read without colour.
4. **Evidence on click.** Confirmed and Unclear records show their phrase highlighted in the source. Missing records say why they matter.
5. **Evidence gate.** Quote location and clause checks in code. A record that fails cannot be Confirmed.
6. **Vague-term flags.** Words such as “modern”, “simple” and “ASAP” are flagged and never treated as a specification.
7. **Editable brief and checklist.** Built from Confirmed records only. Unresolved fields read “To be confirmed”. Constraints, client responsibilities and exclusions sit apart from builder deliverables.
8. **Prioritised client questions.** A short list ranked by the checklist lines each answer would change, with Two Possible Builds for the top fork.
9. **Copy actions.** Copy the brief, the checklist, all questions, or one question, as plain text.
10. **Safe failure.** If the review fails, the pasted request is kept and the user can retry. No partial result is shown as Confirmed.

**Outside the Round 2 build:** accounts, saved history, chat or email integrations, and multi-message conversations. Proposed interpretations will always be labelled and will never appear in the checklist.

*BriefReady · Team Crashout · 4 / 9*

<a id="page-5"></a>

## Page 5 · Technical plan · 1 of 2

*BriefReady · Team Crashout*

<a id="technology"></a>

### 6 · Technology stack, and why each choice fits

| Choice | What it will do | Why it fits one builder and 72 hours |
| --- | --- | --- |
| **React + TypeScript** | Source-and-review interface, editable fields, status labels, copy actions | The review is a list of typed records with local edits, which is what component state does well. Types catch a renamed field before a judge does. |
| **Node.js + TypeScript backend** | Validates the request, calls the model, runs the evidence checks | One language on both sides, so the record type is written once and shared. Small enough to deploy as one service. |
| **OpenAI Responses API with Structured Outputs** | Returns records in a fixed JSON Schema: status, quote where applicable, unresolved decision, suggested question | The response shape is constrained to our schema, so no time goes to parsing free text. It does not make the values correct, which is why the next row exists. |
| **Application logic** (our code) | Locates quotes, preserves the clause, flags uncertain readings, derives brief, checklist and questions | Plain string handling with unit tests. Deterministic, so it behaves the same on a request we have never seen. |
| **In-memory session state** | Holds the request and edited records while the tab is open | No database to design, secure or explain. A reload starts clean, which also limits what we keep. |

The OpenAI API key will live in a server-side environment secret and will never reach the browser or the repository. The specific model will be chosen and disclosed in Round 2, along with every library and service used. Reference: [OpenAI Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs).

**Browser · React + TypeScript**

- Paste box
- Source pane
- Editable review — a person corrects it
- Copy actions
- Session state held in memory only

**Backend · Node.js + TypeScript**

1. Validate the request
2. Call the model
3. Evidence checks: locate quote · keep clause · negation · hedge · condition · vague terms · final status
4. Derive brief, list, questions

API key: server environment secret

**External service · OpenAI Responses API · Structured Outputs**

Request text is processed outside our application.

*Figure description. Arrows trace four movements: browser → backend (pasted request); backend → external service (request text + schema leaves app); external service → backend (typed records, untrusted); backend → browser (checked records + offsets). The provider sits inside a dashed external-service boundary.*

**Figure 4 · Architecture.** Notice the dashed boundary: the request text is the only user data that crosses it. What comes back is treated as untrusted until step 3 has checked it, and the browser only ever shows checked records.

#### The record every output is built from

One schema, shared by the model call, the checks and the interface: **type** (deliverable, feature, constraint, date, responsibility, exclusion), **status**, **statement**, **quote** or null, **commitment** (stated, excluded, conditional, undecided), **undecided point**, **why it matters**, **question**, **interpretations** and **blocks**. Our code adds the quote’s character offsets and the enclosing clause.

#### One simple failure path

If the model call fails, times out, is refused or returns an incomplete response, the backend returns an error and nothing else. The pasted request stays in the box, the user sees “Review failed. Your request is still here.” with a Retry button, and no half-built review is displayed.

*BriefReady · Team Crashout · 5 / 9*

<a id="page-6"></a>

## Page 6 · Technical plan · 2 of 2

*BriefReady · Team Crashout*

<a id="hardest-problem"></a>

### 6 · CONTINUED · The hardest technical problem

The hardest problem is deciding whether the source actually supports a commitment. A valid response format tells us the answer has the right shape. A matching quote tells us the words exist. Neither tells us the client committed to anything.

**Illustrative sentence**

> “We haven’t decided whether customers can pay online.”

**A quote-only check** finds “pay online” in the message and would let “Online payment” stand as a Confirmed feature.

**BriefReady** keeps the whole clause, sees the hedge, and records: Unclear whether customers can pay online. It stays off the checklist.

*Figure description. Both columns use the highlighted words “pay online”. The enclosing clause also emphasises “haven’t decided whether”.*

**Figure 5 · Why a matching quote is not enough.** Notice that both checks see the same two words. Only the clause around them shows that nothing was promised.

#### How the design addresses it: four checks in code, then a person

| Check | What the code will do | If it fails |
| --- | --- | --- |
| **1 · Locate** | Find the model’s quote in the pasted text after normalising spacing, case and quote marks. Store its character offsets. | The record cannot be Confirmed. It is flagged “quote not found” and kept off the checklist. |
| **2 · Keep the clause** | Extend the span to the enclosing clause or sentence. That clause, with its qualifications, is the evidence shown to the user. | The whole sentence is shown. |
| **3 · Read the commitment** | Scan the clause for negation (“no”, “not”, “without”), hedges (“maybe”, “haven’t decided”, “ideally”, “later”) and conditions (“if”, “unless”, “once”). Compare with the commitment the model reported. | Negation becomes an exclusion. A hedge becomes Unclear. A condition stays on the record. If code and model disagree, the record is Unclear. |
| **4 · Stay consistent** | Check each proposed interpretation against every Confirmed constraint and exclusion. | The contradicted interpretation is removed, as with “Only staff can confirm a place” on page 2. |

**What this does not prove.** The checks show that a quote exists and that its clause was read with care. They cannot show that the statement is the right reading of the client’s meaning, and a word list will miss some phrasings. That is why every record is editable, why the evidence is one click away, and why the test set in Round 2 will include sentences written to defeat the list.

<a id="privacy"></a>

### RESPONSIBLE DESIGN · Privacy, security and human oversight

- **External processing, stated plainly.** The pasted request is sent to the OpenAI API for review. A notice beside the paste box will say so before the user submits.
- **Minimise what is sent.** Only the request text and our schema. No name, account or contact details are collected, because the product has no accounts.
- **Redaction advice.** The notice will recommend removing personal details that the review does not need, such as phone numbers.

- **No raw requests in our logs.** The application will log status codes, timings and counts, and will not write request text to its logs or to storage.
- **Retention claims.** We make no claim about how long the API provider keeps data. We will state its terms in Round 2 only after checking them against its documentation.
- **A person decides.** BriefReady drafts. The user edits, chooses what to copy and sends it. Edited records are marked as edited by the user.

*BriefReady · Team Crashout · 6 / 9*

<a id="page-7"></a>

## Page 7 · Team and development plan

*BriefReady · Team Crashout*

<a id="team"></a>

### 7 AND 11 · Team responsibilities and participant details

Crashout is a solo entry, which the event rules permit. This one roster serves both required items: participant details, and who is responsible for what.

| Participant | Role | Planned contribution |
| --- | --- | --- |
| **Junaid Ahamed**<br>Team leader<br>[junuhammad2@gmail.com](mailto:junuhammad2@gmail.com)<br>Team: Crashout | Sole member. Responsible for every part of the plan and the build. | **Product and research:** problem framing, the test requests, the evaluation on page 8.<br> **Frontend:** source-and-review interface, editing, status labels, copy actions.<br> **Backend:** request validation, the server-side model call, the failure path.<br> **AI and evidence logic:** record schema, prompt, the four checks, question ranking.<br> **Design:** layout, status symbols, grayscale and keyboard checks.<br> **Presentation and demo:** deployment, repository, README, disclosures. |

<a id="rounds"></a>

### 8 · Development plan across Rounds 1, 2 and 3

**Round 1 · 5–6 Dec · this document · Plan**

Problem, evidence, worked example, workflow, architecture, responsibilities and evaluation design. No product code exists yet.

**Round 2 · 7–10 Dec · 72 hours · Build**

The one-paste review runs end to end on a public link, with its repository. Three improvements are named.

**Round 3 · 13–16 Dec · 72 hours · Finish**

The three improvements are delivered, with testing evidence, known limits and a roadmap.

*Figure description. The three panels read left to right. The Plan panel is highlighted as the stage represented by this document.*

**Figure 6 · Three rounds.** Dates are from the event page. All product code will be written inside the official build windows.

#### Round 2: the 72-hour sequence

| Hours | Work | Done when |
| --- | --- | --- |
| **0–8** | One-paste flow: box, backend, model call with the schema, records on screen. Deploy the skeleton. | A pasted request returns records on the public link. |
| **8–24** | Evidence gate: locate, clause, commitment, consistency. Highlight on click. | The “pay online” sentence comes back Unclear. |
| **24–40** | Brief, checklist and ranked questions from the records. Editing and copy. Two Possible Builds card. | The booking example matches page 2. |
| **40–56** | Test set of about 20 requests, including the organisers’ “Build a modern website quickly”. Failure path. | No Confirmed record without a located quote. |
| **56–68** | Integration buffer. Feedback from outside users where available. README, architecture note, disclosures. | A person who has not seen it completes the flow. |
| **68–72** | Freeze. Check the link from a clean browser. Submit. | Link and repository open for judges. |

**Exit condition.** A judge opens the website, pastes a request we have never seen, and obtains an editable, source-linked brief and client questions. **Handoff:** deployed link, judge-accessible repository, architecture note, every API, model, library and AI tool used, and a contribution statement.

*BriefReady · Team Crashout · 7 / 9*

<a id="page-8"></a>

## Page 8 · Round 3, impact, future scope

*BriefReady · Team Crashout*

<a id="round-three"></a>

### 8 · CONTINUED · Round 3: three proposed improvements

We will name these three at the end of Round 2, each with one observable acceptance test.

| Improvement | Observable acceptance test |
| --- | --- |
| **1 · Conflicting stakeholder instructions** | When a later preference from another speaker contradicts an earlier one, both quotes are shown and the conflict stays visible as unresolved. Neither side is silently chosen. |
| **2 · Rank several ambiguities** by the work their answers would change | In a request with both, the choice between request-based and instant booking is listed above a cosmetic preference such as a colour. |
| **3 · Incorporate a client reply** into the relevant open decision | Pasting one reply resolves the record it answers, with the reply kept as its source. Unrelated questions stay open. |

<a id="impact"></a>

### 9 · Expected impact, and how we will measure it

The impact we expect is narrow and checkable: fewer promises the client never made, and one useful question sent before the quote instead of a dispute after the build. We have no results yet; everything below is planned.

| Planned measure | How it will be counted | Planned target |
| --- | --- | --- |
| **Unsupported promises** | Lines in the brief or checklist that a reviewer cannot support from the request | Fewer than the baseline in total |
| **Explicit requirements missed** | Stated requirements in the request that the output omits, against a key written beforehand | No more than the baseline |
| **First question is the right one** | Whether the first client question addresses the uncertainty the key marks as most consequential | Yes on most requests |
| **No unnecessary questions** | One fully specified request is included as a control | Zero questions on it |
| **Sensitivity to one phrase** | A pair of requests that differ by one sentence, such as “Only staff can confirm a place” | Only the affected record changes |
| **Gate integrity** | Automated test over every output in the set | Zero Confirmed records without a located quote |

**Method.** About twelve requests the builder has not tuned against, written by other people where available and anonymised. Reviewers receive the same requests with two outputs each: a conventional generated brief from the same model with a plain instruction, and BriefReady’s. The answer key is written first. A set this small shows direction, not statistical proof, and we will report it that way.

<a id="future"></a>

### 10 · Realistic future scope after the event

#### Brief revision history

Keep each version of a brief across several client conversations, with the message that caused each change. **Who benefits:** agencies at handoff, and freelancers in a later scope dispute. **To validate first:** whether users return with replies at all, and a storage and consent design.

#### One mixed-language intake flow

Accept requests that mix two languages in one message, as much client chat does. **Who benefits:** freelancers whose clients do not write in one language. **To validate first:** that quote location and the hedge and negation checks hold in that language pair, judged by fluent users, before any claim of support.

*BriefReady · Team Crashout · 8 / 9*

<a id="page-9"></a>

## Page 9 · Requirement map, disclosures, sources

*BriefReady · Team Crashout*

<a id="requirement-map"></a>

### FOR THE JUDGE · Where each required item is answered

| # | Required content | Page | What to look for |
| --- | --- | --- | --- |
| 1 | Understanding of the problem statement | 1 | The moment between message and scope |
| 2 | Users affected, their needs, the setting | 1 | Freelancer, agency handoff, client |
| 3 | Proposed solution and distinctive value | 2–3 | Worked example; “No receipt, no promise” |
| 4 | Complete product workflow | 4 | Figure 3, six steps |
| 5 | Main features | 4 | Ten features and what is out of scope |
| 6 | Technology stack, hardest problem, design response | 5–6 | Figure 4; the “pay online” sentence |
| 7 | Each team member’s responsibilities | 7 | Roster |
| 8 | Development plan across Rounds 1, 2 and 3 | 7–8 | 72-hour sequence; three acceptance tests |
| 9 | Expected impact and measurement | 8 | Six planned measures, no results claimed |
| 10 | Future scope after the event | 8 | Two extensions, each with a validation step |
| 11 | Team and participant details | 1, 7 | Team Crashout · Junaid Ahamed · junuhammad2@gmail.com |
|  | Evidence · privacy and human oversight · AI disclosure | 1 · 6 · 9 | Cited survey; external processing stated |

**Judging criteria.** Problem understanding: pages 1–2. Proposed solution: pages 2–4. Technical plan: pages 5–6. Originality: the evidence gate and Two Possible Builds, pages 2, 3 and 6. Feasibility and scope: pages 4 and 7.

<a id="disclosure"></a>

### DISCLOSURE · AI assistance and tools

**In this proposal.** This document was prepared with significant AI assistance. Claude (Anthropic) helped review the idea, draft and edit the text, draw the figures and typeset the PDF, working from the team’s brief and direction. The participant is responsible for its content and can explain every part of it.

**In the product.** BriefReady will call the OpenAI API to extract records. AI coding assistants are likely to be used during the build. Every significant tool, model, library, template and AI-generated component will be disclosed in the Round 2 and Round 3 submissions, as the rules require.

<a id="references"></a>

### SOURCES · References

Official problem statement, “BriefReady Project Brief Review”: [docs.google.com/document/d/1eaj1BcBkqxv03VBtTcBCkiPiOsy82leh](https://docs.google.com/document/d/1eaj1BcBkqxv03VBtTcBCkiPiOsy82leh/edit)

Official event page, CodeElitePune Hackathon: [wecodecoders.in/events/codeelitepune](https://wecodecoders.in/events/codeelitepune)

D. Méndez Fernández, S. Wagner, M. Kalinowski, M. Felderer, et al. “Naming the Pain in Requirements Engineering: Contemporary Problems, Causes, and Effects in Practice.” *Empirical Software Engineering*, 2016. Table 9. doi:[10.1007/s10664-016-9451-7](https://doi.org/10.1007/s10664-016-9451-7); preprint [arXiv:1611.10288](https://arxiv.org/abs/1611.10288).

OpenAI, “Structured model outputs” guide: [developers.openai.com/api/docs/guides/structured-outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

*BriefReady · Team Crashout · Junaid Ahamed · junuhammad2@gmail.com · 9 / 9*
