## What they’re asking for

**Round 1 is a proposal for one specific website, BriefReady.** A freelancer pastes a client’s project request. The website shows the original beside an editable brief, distinguishes **Confirmed**, **Unclear**, and **Missing** details, and quotes the wording behind confirmed and unclear items. It produces a checklist of actual commitments, marks unresolved fields **To be confirmed**, and gives the freelancer a short, prioritised set of questions to copy back to the client. The distinction matters. “We need a booking website” confirms the client wants booking, while leaving open what happens when someone presses **Book**. [Official problem statement](https://docs.google.com/document/d/1eaj1BcBkqxv03VBtTcBCkiPiOsy82leh/edit)

**The immediate deliverable is one PDF in the organisers’ format, due 6 December 2026 at 6:00 PM IST.** It should cover the problem and evidence, affected users, solution and workflow, features, technology and hardest technical challenge, team details and individual contributions, three-round development plan, expected impact, and future scope. The detailed brief also asks for privacy and human oversight. Every teammate submits separately with the exact team name, full names, leader’s email, their own role and responsibility, and the same Drive PDF link. Set the PDF to **Anyone with the link → Viewer** and open it in incognito to verify access. Coding starts in Round 2. [Official event instructions](https://wecodecoders.in/events/codeelitepune) · [Submission form](https://forms.gle/xKXP7bx7tsXeATgE8)

## How I narrowed 100 ideas to 20

I made three passes through the materials. First, I checked the product requirements against the linked original. Second, I reconciled the round requirements with the event page. Third, I read them from a judge’s perspective. One detail affected the ranking substantially. Round 2 gives the team **72 hours** to deliver a working core, and Round 3 evaluates delivery of **three substantial improvements the team names in Round 2**. An idea needs a strong first demonstration and somewhere meaningful to go afterward. [Official event schedule and judging rules](https://wecodecoders.in/events/codeelitepune)

I started with **100 candidates**, 25 each around interpreting language, asking clients questions, real freelance situations, and modelling the work being requested. I cut **44** whose benefit another candidate delivered more convincingly, **27** whose main advantage was too narrow or mostly presentational, and **9** whose complexity or reliability risk outweighed their payoff. For example, two AI reviewers can agree on the same mistake, a completeness meter can penalise a perfectly clear one-line job, and an ambiguity heatmap can miss two plainly worded instructions that contradict each other.

I scored the finalists using the published weights: **problem understanding 25, solution 25, technical plan 20, originality 15, feasibility 15**. Ties favour the idea whose value a judge can verify on an unfamiliar request. These are my assessments from **paper stress tests**. An objective claim about beating every team would require their submissions and the judges’ results. Each finalist below has a specific test on which it can earn that comparison.

One competitive reality influenced the shortlist. An existing product already conducts AI client interviews and generates editable, structured briefs. “We use AI to ask clarifying questions” gives judges little reason to remember a team. Each finalist therefore does something more specific that a judge can try. [ReqBrief’s published workflow](https://reqbrief.com/how-it-works)

## The 20 best ideas, ranked

Every entry is a **standalone version of the complete BriefReady website**. The distinguishing idea is what that version does especially well.

### 1. Two Possible Builds — 95/100

**My pick for your team.** When a phrase permits two materially different products, show what the end user would experience in each, then give the freelancer the one question that separates them. Seeing the consequences makes the ambiguity understandable even to a client who has never written a software brief.

Suppose a judge pastes this request:

> “Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.”

The brief confirms online class booking, the 12-place limit, client-supplied photos, and the payment exclusion. Beside **“book a class online,”** it shows two possible experiences:

| Possible experience | What the customer sees after pressing Book |
|---|---|
| Request a place | “Request received. The studio will confirm your place.” |
| Reserve a place | “You’re booked.” An available place is reserved immediately. |

The freelancer copies one question: **“What should happen immediately after someone presses Book?”** The two experiences are optional illustrations. The client can describe a third. Until they answer, the checklist commits only to the booking capability they actually requested.

**How a judge can break it.** Add “Only staff can confirm a place.” The instant-reservation interpretation should disappear. Give it a fully specified request, and it should produce the ordinary brief without manufacturing a choice. Its biggest risk is steering the client toward an invented answer. Showing at most one consequential ambiguity and asking the open question first keeps that risk visible.

**Why it ranks first.** A judge can understand the problem, see the product’s distinctive contribution, and challenge its reasoning by changing six words. It earns **25/24/18/15/13** across the five criteria. Feasibility is the deduction because deciding whether both interpretations genuinely fit the whole request is hard.

### 2. Can We Promise This? — 94/100

A freelancer reviews the exact promises about to go into a brief or proposal. Each checklist line opens the **complete source clause** that supports it. The product checks the action, quantity, conditions, and exclusions separately. That catches a dangerous error that ordinary citations can disguise.

**Stress test.** “Build a booking page. We’ll decide later whether customers can pay online.” A generator can quote *pay online* perfectly and still make a false promise. This product should confirm the page, leave payment unresolved, and show the words that explain why. Change the second sentence to “Customers must be able to pay online” and the checklist should change.

**Judgment.** This has the strongest worst-case performance of the 20. Even a clear request benefits from a trustworthy handoff. Its main risk is looking like ordinary source highlighting, so the demonstration must include a **genuine quote attached to a false claim**. Score breakdown **25/24/18/13/14**.

### 3. How Many Deliverables? — 94/100

For design studios, video editors, and agencies, a costly ambiguity is often hidden in multiplication. The product lays out originals, languages, formats, and channels in a small grid. It fills only the combinations the client actually ordered. The freelancer can see exactly what remains unsafe to quote.

**Stress test.** “Three posters across our English and Marathi campaign. Some will also go to print.” Three posters, two languages, and a print requirement are all present. The total file count is still unknown. The best first question is **“Are the three posters three designs to adapt into both languages, or three finished posters in total?”** A follow-up can settle which ones need print files.

**Judgment.** This is the strongest specialist entry. A judge can see how a plausible interpretation could double the work. Its weakness is reach because many requests have no variants. If your team can obtain anonymised examples from a designer or studio, I’d consider choosing it over #1. Score breakdown **24/24/18/14/14**.

### 4–10

| Rank and idea | What the freelancer gets | Stress test and critique |
|---|---|---|
| **4. The Three Questions Before You Quote · 93** | A short reply ordered by which answers unlock the most consequential decisions. Each question shows which parts of the brief it could settle. | “Reuse the catalogue photos, prices and copy if they’re current.” Asking which catalogue material is still current can replace three separate exchanges. If the client replies “only the photos,” prices and copy must stay open. The risk is assuming one answer settles more than it does. |
| **5. The Correction Reader · 92** | A brief that recognises an explicit correction inside a pasted conversation and preserves the wording behind the change. | “Six pages. Correction: four at launch” yields four launch pages. Replace “Correction” with “Riya would prefer four” and the count becomes disputed. This is easy for a judge to test. The hard part is recognising authority and intent from sparse conversation. |
| **6. Decisions the Client Already Delegated · 92** | A review that distinguishes an unanswered client question from a choice the client has deliberately entrusted to the builder. It records who decides and any limits on that freedom. | “Choose any typeface you like as long as it supports Marathi.” The choice belongs to the designer, Marathi support is binding, and the font is still unspecified. Asking the client to choose a font wastes their time. The failure case is mistaking silence for permission. |
| **7. Rehearse the Handover · 92** | A freelancer previews how the client would recognise a finished deliverable. Each observable action traces back to the request. Open details become questions before they turn into acceptance conditions. | “Alert the manager when a paid order arrives, except test orders.” The rehearsal must preserve *paid* and the test-order exception. It should ask how the alert is delivered. An invented email notification would demonstrate the exact failure the product promises to catch. |
| **8. The Returning Client’s Brief · 91** | A change brief for the familiar message “same as before, except…”. It separates the requested change, explicitly retained terms, and references to previous work the freelancer needs to verify. | “Swap the gallery for a booking form. Keep everything else as quoted.” The replacement is clear. The old price, page count, and deadline remain unavailable. Its advantage is handling real repeat business from one paste. Its limit is the missing prior agreement. |
| **9. Today’s Process, Tomorrow’s Product · 91** | For teams digitising manual work, the review maps what happens today, what the client wants changed, and what must carry forward. This prevents a description of office practice from silently becoming a feature list. | “Today Jen signs paper timesheets. For the pilot, staff only upload a photo. Digital sign-off can wait.” The pilot checklist contains photo upload. Add “Jen must approve every upload” and approval enters scope. The challenge is following time and intent across sentences. |
| **10. The Five-Minute Job · 91** | A brief reviewer for small freelance fixes that knows when the request is already actionable. A missing detail earns a question only if its answer could change this job. | “In the homepage footer, change ‘adress’ to ‘address’. Leave everything else alone.” Produce one checklist item and zero discovery questions. Change it to “Correct the addresses across our sites” and ask which sites and addresses. Its credibility depends on passing **both** tests. |

### 11–20

| Rank and idea | What the freelancer gets | Stress test and critique |
|---|---|---|
| **11. What Did the Brief Drop? · 90** | A reverse review. Click a meaningful clause in the original and see where it went in the brief. Omitted obligations become visible before the user copies the result. | Bury “keep all existing URLs working” between a greeting and the launch discussion. The review must catch the constraint and let the greeting pass as context. The risk is counting covered words while losing their meaning. |
| **12. Ask Without Assuming · 90** | An editor that checks outgoing client questions for assumptions. It helps the freelancer avoid accidentally selling a feature while trying to clarify one. | With checkout undecided, “Which payment gateway should we integrate?” quietly commits to payments. Offer “Will customers pay through the site?” Once payments are explicitly requested, the gateway question becomes reasonable. The hard part is distinguishing a genuine presupposition from harmless wording. |
| **13. Who Supplies What? · 90** | An asset handoff brief separating who owns content, who must supply it, whether it has arrived, and whether it has been approved. Each unresolved dependency becomes a copyable request. | “We have product photos. Your team writes descriptions for twelve items.” Writing responsibility is settled. Delivery and approval of photos remain open. The risk is generating an exhaustive asset questionnaire, so the review should stay tied to assets that affect stated deliverables. |
| **14. Which Date Is the Deadline? · 90** | A small timeline distinguishing event dates, draft reviews, asset arrivals, and final delivery. A freelancer can spot a schedule that appears complete but lacks the one date they need. | “The expo is Friday. We’ll send artwork Thursday. Could we see a draft Wednesday?” Friday is the expo, and Wednesday is a requested review. Final delivery remains open. This is especially strong for campaigns and events, with less advantage on undated requests. |
| **15. Who Actually Approved It? · 89** | An agency can see what a stakeholder suggested, who holds approval authority, and which decisions are actually signed off. | “I prefer layout B. Priya signs off and hasn’t seen it.” Layout B remains a preference. Change the last sentence to “Priya signed off on B” and the status changes. The risk is assigning authority from a job title or name alone. |
| **16. The Reply Slip · 89** | Copy a numbered set of client questions, then record each reply against its original open field. The brief shows exactly what the new answer changed and keeps its source separate from the initial request. | Send three questions and receive “Yes, Friday.” The product should invite the freelancer to match the response to the relevant question. Automatically resolving all three would fail. Its main cost is an extra interaction, so the initial brief must already be useful on first paste. |
| **17. Conditional Scope · 89** | A brief that preserves “only if,” “unless,” and “after approval.” The freelancer sees which work is committed now and which work depends on a client decision. | “If the sponsor renews, add their logo to all pages. Otherwise keep the footer as it is.” Both instructions are clear, while the applicable branch remains open. Nested conditions are the weakness. The original clause should stay visible wherever interpretation is uncertain. |
| **18. Who Can Do What? · 88** | For portals and internal tools, the reviewer turns stated roles and actions into an editable permissions table. Unspecified cells expose questions that can materially change the build. | “Managers approve refunds. Agents see refund status.” Agent visibility is confirmed. Agent approval authority is unspecified, and an automatic denial would also be an invented rule. The idea is strong on multi-role software and adds less to a brochure-site request. |
| **19. The Mixed-Language Brief · 87** | A reviewer for freelancers whose clients switch languages mid-message. It preserves the original evidence and lets the freelancer copy questions in the client’s preferred language. | “Catalogue Friday tak chahiye, checkout abhi mat banana” asks for the catalogue by Friday and excludes checkout for now. A translation that drops the negation reverses scope. This moves up the ranking if your team can independently evaluate one language pair with fluent users. |
| **20. Who Changed This Promise? · 87** | An editable brief that preserves the origin of changes. A freelancer can amend a field and see whether the revised value came from the initial request, a later client answer, or their own draft. | The client says three pages. A teammate edits the brief to five. Five remains editable, while the old three-page quote can no longer serve as evidence for it. It solves a real handoff problem, though it is less memorable until the judge makes that first edit. |

## What I would enter

I’d enter **BriefReady — Two Possible Builds** and lead the PDF with the class-booking example. It does the work of an abstract pitch in a few lines. A studio owner can understand both experiences, a developer can explain why they require different work, and a judge can change the input to see whether the team understands the distinction.

I’d make the three-round plan concrete:

- **Round 1 — Show the problem.** Put the original message, two possible customer experiences, and the decisive question on one page. Add one consented, anonymised example from an actual freelancer if available. For supporting evidence, a study across 228 companies found that 48% named incomplete or hidden requirements among their leading requirements problems. That establishes the wider issue. A freelancer’s own example establishes why this particular product would help. [NaPiRE study, Table 9](https://arxiv.org/pdf/1611.10288)
- **Round 2 — Build one complete path.** Use React and TypeScript for the side-by-side source and editable review. A small server endpoint asks a language model for structured claims, quoted passages, and one optional ambiguity. Validate that every quote exists in the source, check each interpretation against explicit constraints, and leave uncertain cases open for human review. Generate the brief, checklist, and questions from the same reviewed records so they agree. Keep requests out of application logs and disclose the model used.
- **Round 3 — Deliver three visible improvements.** Handle conflicting instructions from different speakers, prioritise multiple ambiguities by how much they change the deliverables, and let a client reply close only the decision it answers. Each improvement gives judges a meaningful before-and-after test. [Official round requirements](https://wecodecoders.in/events/codeelitepune)

**The test I’d stake the entry on:** give two freelancers the same unseen request. One gets a conventional generated brief. The other gets Two Possible Builds. Ask each to write what they are ready to promise and the first question they would send. Count unsupported promises, explicit requirements they missed, and whether their first question resolves the disagreement. Include a fully specified request to catch unnecessary questions. If your product gets the two freelancers closer to the same understanding of the job, you have a stronger competition argument than any claim about how intelligent the AI is.
