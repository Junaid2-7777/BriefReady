# Review architecture and evidence checks

**Source.** Pages 3–6 specify an architecture and its intended failure behaviour. The exact model and wire contract are open. This document records the design as proposed and calls out implementation questions that the proposal leaves unsettled. [Round 1 proposal](../02-round-1-proposal/BriefReady_Round1_Crashout.md) · [Product workflow](README.md)

## Components and data flow

| Component | Planned responsibility | Reason for the choice |
| --- | --- | --- |
| React and TypeScript in the browser | Hold original text, checked records and edits in memory. Display the side-by-side review, evidence highlights, status labels, edits and copy controls. | The UI is a list of typed records with local edits. Reloading starts clean and the MVP needs no database. |
| Node.js and TypeScript on the server | Validate input, perform the external model call, check the returned records, derive the brief, list and questions. | The solo builder can share types across browser and backend and deploy the backend as one service. |
| OpenAI Responses API with Structured Outputs in the proposal | Produce candidate records against a fixed JSON Schema. | A predictable response shape reduces parsing work. Each value still requires verification. The Round 1 plan leaves model selection to Round 2. |
| Application-owned evidence logic | Use string handling and testable rules to locate quotes, keep their clauses, recognise uncertainty and check interpretations against confirmed constraints. | These checks can be reproduced on unfamiliar requests and audited independently of the model. |

The browser sends a pasted request to the backend. Across the external-provider boundary, the backend sends the request text and the application's schema. It receives untrusted typed records. After the checks, it returns reviewed data with original-text offsets to the browser. The application derives all user-facing outputs from the same reviewed records to keep the brief, checklist and questions consistent.

**Later resource update.** Junaid reported an available OpenAI API key and initially US$2,750 in Adaption AI credits. The execution brief uses US$2,700 as its planning envelope. The nine-page proposal names OpenAI. Adaption is a possible substitute at the model-call boundary. Account coverage, exact model support and behaviour with the real schema still require verification. A change of provider would also affect disclosure, the external-processing notice, and the API reference in future materials. [Provider record](../06-sources-and-resources/providers.md) · [Credit and model experiments](../07-execution/adaption-experiments.md)

## Proposed review record

The proposal describes the following information. It supplies no canonical property names for most fields, JSON example, endpoint route or versioned schema.

| Information | Purpose |
| --- | --- |
| Type | Deliverable, feature, constraint, date, responsibility or exclusion. |
| Status and statement | Confirmed, Unclear or Missing, plus the precise assertion or unresolved field. The model proposes a reading and the application checks it. |
| Quote | Supporting phrase where applicable. A genuine absence has a null quote. |
| Commitment | Stated, excluded, conditional or undecided. Preserve the qualification when displaying and exporting it. |
| Undecided point and why it matters | Identify the decision the client still controls and its consequence for scope. |
| Question and interpretations | Supply a short question, with hypothetical text alternatives when the issue merits them. |
| Blocks | Identify which checklist lines the answer would change. This supports question ordering and the UI’s “Blocks 1 checklist line” example. |
| Application-derived evidence | Character offsets into the original request and its enclosing clause. These are computed by application code. |

## Four checks in order

1. **Locate.** Match the proposed quote in the source after normalising spacing, case and quotation marks. Retain offsets into the original wording for highlighting. A failed match gets a “quote not found” flag and cannot support a Confirmed record.
2. **Keep the clause.** Expand the matched span to its enclosing clause or sentence and show the qualification with the phrase. If a clause boundary is unavailable, show the whole sentence.
3. **Read the commitment.** Inspect the clause for negations such as “no”, “not” and “without”, hedges such as “maybe”, “haven’t decided”, “ideally” and “later”, and conditions such as “if”, “unless” and “once”. An applicable exclusion gets its own field. A hedge leaves the commitment Unclear. A condition stays attached. If code and model disagree, the proposal assigns Unclear.
4. **Stay consistent.** Check each possible build against all Confirmed constraints and exclusions. Remove interpretations contradicted elsewhere in the request. Adding “Only staff can confirm a place” removes the instant-reservation interpretation from the booking example.

A located quote proves the words exist. The clause can expose qualifiers a shorter span omitted. Neither operation guarantees the assertion is the right interpretation of the client's meaning. Human review, visible evidence, editable records, and adversarial phrasings in the development set address the remaining risk. See [worked cases](worked-cases.md).

**A failed quote lookup is an extraction problem.** Both Confirmed and Unclear items require traceable wording. If the model returns a paraphrase the code cannot locate, that candidate cannot appear as an ordinary source-cited Unclear item. Nor does a failed lookup establish that the client omitted the information. Missing describes a relevant absence in the request. For accepted matches, use the offsets to display the client's original substring, including its casing and punctuation. The proposal leaves recovery for individual failed matches open; the retry path below covers a failed review as a whole. [Proposal evidence rules](../02-round-1-proposal/BriefReady_Round1_Crashout.md#hardest-problem)

## Privacy and failure behaviour

- Before submission, the interface tells users that an external model service will process their request and recommends removing unnecessary personal details such as phone numbers.
- Only the pasted request and the application's schema are described as crossing the provider boundary. The MVP has no accounts and collects no separate contact or profile information. Free-text requests can still contain personal information.
- The API credential belongs in a server-side environment secret. Keep its value outside the browser and repository.
- Application logs contain status codes, timings and counts. The design excludes raw request text from application logs and storage. Browser session data lives in memory while the tab remains open. Provider retention is a separate matter to check against the selected provider's terms in Round 2.
- When the model call fails, times out, is refused, or yields an incomplete response, return an error in place of the review. Preserve the original input and offer Retry. The proposed message is “Review failed. Your request is still here.”
- Users review changes, choose the text to copy and send it themselves. Edits are visibly marked as made by the user.

## Open questions for implementation

These questions arise from the proposal. They are neither decisions already made nor additional Round 2 commitments.

| Question | Why it matters |
| --- | --- |
| How will a normalised match map back to original offsets and recover the correct occurrence of repeated text? | A quote may repeat in opposite contexts or move in a normalised string after whitespace changes. Evidence highlighting must identify the right original clause. |
| How will a user-edited statement or status retain provenance when its meaning changes? | The plan allows status edits, requires edited attribution and requires evidence for confirmation. Copying a stronger assertion with the previous quote could misstate the source. |
| How will clause checks attach a qualifier to the right action, actor and phase? | A bare negation can occur inside a hedge, and “no payments at launch” limits one phase. Simple word matching can misclassify both. |
| How will the system decide whether two interpretations obey all explicit constraints? | A deterministic consistency check is promised. Its precise implementation and limits need testing against real language. |
| How will basic Round 2 ordering progress into the Round 3 ranking commitment? | Round 2 already prioritises questions using affected checklist lines and shows a top fork. Round 3 must visibly improve ranking across several ambiguities, e.g. putting booking behaviour ahead of cosmetic preferences. |
