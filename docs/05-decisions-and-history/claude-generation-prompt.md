Create the finished Round 1 PDF submission for our team’s entry in the CodeElitePune Hackathon, organised by HackWithPune and We Code Coders. The product is BriefReady. Our proposed approach is called “Two Possible Builds.”

Use your document-generation tools to produce and attach the actual PDF. I want a polished, illustrated proposal that we can review and submit. Complete the writing, visual design, illustration, typesetting, export, and quality checks in this task.

TEAM INPUTS — I will fill these in before sending, or provide them when you ask

Exact team name for event records:
Team leader’s full name:
Team leader’s email:
Member roster, including the leader, one line per person:
  Full name exactly as it should appear on the certificate | event role | specific planned contribution
Additional participant fields explicitly required by the official template, if any:
Official submission template, if supplied:
Real research, anonymised examples, interview notes, or other evidence we have permission to use, if any:
Any correction to the proposed stack or division of work below:

Use only the people and details I supply. Preserve the spelling, spacing, and capitalisation of names. BriefReady is the product name. The team name is a separate field. If essential information is missing, ask for all of it in one short message. You may develop the rest of the document while those details are pending. If I ask for a draft immediately, make one with clearly identifiable placeholders and list them in your handoff. Only call a file submission-ready once the required details have been supplied.

1. ESTABLISH THE OFFICIAL FORMAT

Read the attached files and these primary sources if accessible:

Official problem statement
https://docs.google.com/document/d/1eaj1BcBkqxv03VBtTcBCkiPiOsy82leh/edit

Official event page
https://wecodecoders.in/events/codeelitepune

Round 1 submission form, for handoff reference
https://forms.gle/xKXP7bx7tsXeATgE8

If an official submission template is attached, inspect it before laying out the document. Preserve its required headings, order, page or word limits, page size, fields, filenames, and fixed design elements wherever specified. Fit the illustrations and visual identity into the space it allows. Adapt the proposed page map below accordingly. Distinguish the problem-statement document from a participant submission template.

If only the organisers’ content instructions are available, use the A4 editorial layout below. Tell me in the handoff that the separate template was unavailable for comparison. If I confirm that the announced headings are the entire format, use those headings as the governing format. The PDF itself should read like a competition submission throughout.

The judges award 25 points for problem understanding, 25 for the proposed solution, 20 for the technical plan, 15 for originality, and 15 for feasibility and scope. Use these weights to allocate space and attention. Give the judges evidence from which to form their own score.

2. WRITE FOR THE JUDGE WHO OPENS THIS PDF

Assume the reader knows the event brief and has reviewed several similar proposals. In the first minute they should understand who loses time or money, what BriefReady does with one pasted message, what makes our approach distinctive, and what we can realistically build in 72 hours.

Use the team’s voice. Use future tense for planned work. Prefer precise verbs, concrete examples, and short paragraphs. A technical judge should be able to challenge the architecture. A nontechnical judge should be able to explain the booking example to someone else after closing the PDF.

The central claim is this: A request can clearly name a feature while leaving the actual customer experience undecided. A freelancer can accurately repeat the client’s words and still promise the wrong product. BriefReady will expose a consequential difference while the client can still resolve it with a short answer.

Explain the stakes for a freelancer preparing a quote, a small agency handing work from the person who sold it to the person building it, and the client who assumes their meaning was obvious. Ground this in the moment between receiving a chat or email and agreeing to scope. Keep the focus on that moment throughout.

3. COVER EVERY REQUIRED CONTENT ITEM

Make all eleven items easy to find by heading, bookmark, or navigation entry. Preserve official headings wherever supplied.

1. Our understanding of the problem statement.
2. Users affected, their needs, and the setting in which the problem occurs.
3. Our proposed solution and its distinctive value.
4. The complete product workflow.
5. The main features we intend to build.
6. The technology stack, why each major choice fits, the hardest technical problem, and how the design addresses it.
7. Each team member’s responsibilities.
8. The development plan across Rounds 1, 2, and 3.
9. Expected impact and how we will measure it.
10. Realistic future scope after the event.
11. Complete required team and participant details, including the leader’s email and each person’s role and planned contribution.

Also cover supporting evidence, source attribution, privacy, human oversight, and significant AI assistance. Where responsibilities and participant details overlap, one well-designed roster may serve both sections if the official format permits and the cross-reference is clear.

4. DESCRIBE THE PRODUCT PRECISELY

BriefReady will be a website for freelancers and small teams. A user will paste one project request from a chat or email. The original message will remain visible beside the review. No client account or external integration will be required to complete this workflow.

The review will extract explicit deliverables, features, constraints, dates, and responsibilities when present. Use the organisers’ three status labels consistently:

• Confirmed — directly supported by the request. Preserve qualifications, conditions, and exclusions. Show the supporting phrase.
• Unclear — the client mentions the subject, but the wording permits materially different interpretations. Quote the relevant phrase and explain what remains undecided.
• Missing — a relevant decision or fact is absent. Explain briefly why it matters. There is no source quote for an absent fact.

The user will be able to edit the brief and checklist, inspect the evidence, and copy both the result and a short prioritised list of client questions. The deliverables checklist will contain only supported commitments. Use “To be confirmed” for unresolved fields. Keep constraints, client responsibilities, and proposed interpretations visibly distinct from builder deliverables.

Our signature interaction is “Two Possible Builds.” For one high-impact ambiguity, illustrate two plausible customer experiences consistent with the whole request. Ask one open, neutral question that distinguishes them. Let the client describe a third answer. For an ordinary missing fact, ask for it directly. For a sufficiently clear request, produce the brief without forcing an ambiguity.

5. MAKE THIS THE CENTREPIECE OF THE PDF

Use this exact invented request and identify it as an illustrative example:

“Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.”

Design a full worked example a judge can understand without reading any other page. Keep the source message visible and give the outputs actual content.

Confirmed product capability: customers can book a class online.
Confirmed constraint: each class has 12 places.
Confirmed client responsibility: the client will supply the photos.
Confirmed exclusion: payments are outside launch scope.
Unclear: what happens immediately after the customer presses Book.
Missing: the target launch date. Show “To be confirmed.”

Draw two small, original pictures of the customer experience. In the first, a customer submits a request and sees “Request received. The studio will confirm your place.” In the second, a place is reserved immediately and the customer sees “You’re booked.” Give the pictures enough visual difference to read without their captions: a request waiting for staff review versus a confirmed place on the class list.

Label both pictures as possible interpretations. Neither is a confirmed deliverable. Place the copyable question immediately below them:

“What should happen immediately after someone presses Book?”

Show the useful part of the exported checklist. It can include delivering online class booking. The 12-place constraint and payment exclusion should remain visible in their proper fields. The checklist must not commit the team to either approval flow.

Include one small verification example: if the client adds “Only staff can confirm a place,” the instant-reservation interpretation must disappear. Explain in one sentence why the answer changed. This example demonstrates the team’s technical reasoning more effectively than a general claim about AI accuracy.

6. GIVE THE TECHNICAL PLAN ENOUGH DEPTH

Use this proposed architecture unless the team supplies a correction:

• React and TypeScript for the source-and-review interface, editable fields, status labels, and copy actions.
• A small Node.js/TypeScript backend for request validation and a server-side call to the OpenAI Responses API.
• Structured Outputs for a predictable set of review fields, including status, source quote where applicable, unresolved decision, and suggested client question.
• Application logic to locate quoted text in the original request, preserve the supporting clause, flag uncertain interpretations, and generate the brief, checklist, and questions from the same reviewed records.
• In-memory session state for the MVP. Keep the OpenAI API key in a server-side environment secret. Never request or reproduce its value.

Explain why those choices suit a small team and a 72-hour build. The hardest problem is deciding whether the source actually supports a commitment. A valid response format and a matching quote are useful checks, but the words “pay online” also appear in “we haven’t decided whether customers can pay online.” Explain how the system will preserve the surrounding clause, check qualifications and exclusions, and let a person correct the result. Describe one simple failure path: if the model call fails, preserve the pasted request and let the user retry.

Draw a compact architecture diagram showing the browser, backend, OpenAI API, evidence checks, and editable review. Label arrows with what moves between components. Indicate that request text is processed by an external API. Describe planned privacy measures accurately: minimise transmitted data, avoid logging raw client requests in the application, and recommend redaction of unnecessary personal details. Make only data-retention claims we can verify.

Official technical reference
https://developers.openai.com/api/docs/guides/structured-outputs

7. MAKE FEASIBILITY AND IMPACT CREDIBLE

Round 1 — Plan. Explain the user problem, evidence, example, workflow, architecture, responsibilities, and evaluation design. Any interface image must be captioned “Proposed interface” or “Concept illustration.”

Round 2 — Build. The official build period is 72 hours. Show a credible sequence: establish the one-paste review flow, implement evidence and ambiguity checks, connect editing and copy, then test and deploy. The exit condition is a judge opening the website, pasting an unfamiliar request, and obtaining an editable, source-linked brief and client questions. Include the judge-accessible repository in the planned handoff. Assign work to the actual roster and allow time for integration.

Round 3 — Finish. At Round 2 the team will name three substantial improvements for Round 3. Present these as our proposed commitments, with one observable acceptance test each:
• Handle conflicting stakeholder instructions. A later preference from another speaker should leave an unresolved conflict visible.
• Prioritise several ambiguities by the work their answers would change. A decision between request-based and instant booking should ordinarily outrank a cosmetic preference.
• Incorporate a client reply into the relevant open decision while preserving its source. One reply must leave unrelated questions open.

After the event, choose one or two realistic extensions. A brief revision history across client conversations, or one mixed-language intake flow evaluated with fluent users, would fit. Explain who benefits and what must be validated before expanding.

For impact, propose a small evaluation the team could actually run. Give reviewers the same unseen requests and compare a conventional generated brief with BriefReady. Measure unsupported promises, explicit requirements missed, and whether the first client question resolves the consequential uncertainty. Include a fully specified request to check unnecessary questions and a case where one changed phrase should change the output. Label planned tests and targets as such. Use real results only when supplied.

For supporting evidence, prefer genuine anonymised material supplied by the team. One suitable published reference is Méndez Fernández et al., “Naming the pain in requirements engineering,” Table 9. In the study, 109 of 228 respondents (48%) identified incomplete or hidden requirements among their leading problems. Describe the surveyed population accurately. If using this finding, verify it against the paper and cite it beside the claim. It provides industry context. The booking example illustrates the freelancer use case. Never invent interviews, testimonials, survey results, time savings, or user counts.

Research source
https://arxiv.org/pdf/1611.10288

8. ART-DIRECT THE DOCUMENT

Use a distinctive visual language based on a marked-up project brief. A quoted phrase is its recurring visual element. A fine annotation line connects the original words to the decision they support. On the worked-example page, that line branches into the two possible booking experiences. This visual device should explain how the product thinks.

Use a warm paper background, near-black ink, and restrained deep teal. Reserve a dark amber and a slate tone for status distinctions. Pair status colours with text and distinct symbols so the document works in grayscale. Use a readable editorial serif for major headings and a humanist sans serif for body text, diagrams, and captions. Embed the fonts. Good defaults, if available, are Source Serif 4 and Source Sans 3.

Give the document a clear reading order, generous margins, consistent alignment, and enough white space around the main example. Aim for 11–12 pt body text and at least 9 pt diagram labels at A4 size. If space gets tight, edit the prose before shrinking the type. Use page numbers, descriptive headings, restrained running headers, and PDF bookmarks where supported. Keep meaningful text selectable and links clickable.

Create these original visuals:
• The two illustrated customer experiences on the worked-example page.
• An annotated proposed interface showing the original request, evidence-linked review, unresolved decision, and copy action. Fill it with real text from the example so a judge can read it.
• A workflow diagram from paste through review and editing to the client question and copyable brief.
• The technical architecture diagram with the external API boundary visible.
• A compact three-round roadmap if it communicates the milestones more clearly than a table.

Give each figure a short caption explaining what the judge should notice. Use vector shapes and live text where practical. If depicting a screen or drawing a scene, typeset its labels separately so they remain sharp and correctly spelled. Use original explanatory artwork. Omit stock photography, decorative AI imagery, giant logos, ornamental badges, gradients behind body text, and generic illustrations of robots.

If no official pagination is supplied, aim for roughly six or seven A4 portrait pages. Suggested reading order:

Page 1 — Project and team identification, the problem, affected users, and a small piece of evidence. Make the first page useful; a title alone is insufficient.
Page 2 — The complete, illustrated “Two Possible Builds” example.
Page 3 — Proposed interface, complete user workflow, and core features.
Page 4 — Technical architecture, hardest problem, evidence checks, and privacy.
Page 5 — Team responsibilities, three-round development plan, and deliverables.
Page 6 — Expected impact, evaluation, and future scope.
Final space or page — Complete participant details, contributions, AI/tool disclosure, and concise sources. Consolidate with an earlier roster when the official format permits.

Change this pagination when it improves legibility or the official template requires it. Every page should earn its space.

9. EXPORT AND VERIFY THE ACTUAL FILE

Use whichever reliable PDF toolchain is available to you. Generate the proposal document and its illustrations only. Round 1 is the planning stage.

Before delivery, complete three checks:

Content check. Map all eleven required items to actual pages. Check every name and the leader’s email against my input. Check that each person has an identifiable planned contribution. Verify the booking example end to end, the three Round 3 improvements, the accuracy of citations, and the truthful disclosure of material AI assistance, including assistance preparing the proposal where applicable.

Visual check. Render and inspect every exported page. Look at the whole document as thumbnails, then inspect individual pages at normal reading size. Fix clipped arrows, awkward wraps, stranded headings, crowded tables, blank pages, low contrast, tiny labels, missing glyphs, and mockups that cannot be read. Check the worked example in grayscale. Re-render after corrections.

File check. Reopen the final PDF. Check page count, page numbers, selectable text, embedded fonts, working links, bookmarks where supported, and filename. Compare extracted headings and participant names against the originals. If a particular check cannot be performed in your environment, identify it accurately in the handoff.

Return the downloadable PDF first. Use the official filename if one is specified. Otherwise use BriefReady_Round1_[TeamName].pdf, making only filename-safe substitutions. If the environment genuinely cannot generate a binary PDF, deliver a complete, self-contained print-ready HTML document with embedded visuals, print styles, explicit page breaks, and concise PDF export instructions. Say which artifact was actually produced.

In the handoff outside the PDF, identify any unresolved fields or template uncertainty. Then give the team the short submission reminder: upload the final PDF to Google Drive, set “Anyone with the link” to “Viewer,” verify the PDF link in an incognito window, and have every teammate submit their own entry with the same PDF link, exact team details, and their own role and contribution. We will handle the upload and form submissions ourselves.
