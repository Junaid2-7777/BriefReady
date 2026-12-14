# Round 3 improvement 02 · Input relevance

**Filed commitment**

> Off-topic and mixed-input detection. I’ll add a relevance check that can tell a valid brief, a mixed message with usable scope, and a clearly off-topic paste apart. If the app holds a review, it’ll say why and let the user revise without losing what they pasted. I’ll test close calls like buying a car versus building a booking site for a dealership.

Implementation and release gates below are proposed. Implement and evaluate the candidate within the authorised build window from 23:59 IST on 13 December 2026 to 23:59 IST on 16 December 2026.

## Classify the work being requested

Accept a request to create, change, prepare, produce, research or operate a project deliverable. A one-line fix, a vague idea naming an artefact, a design or writing job, routine operational work and a mixed-service job can all be valid. The subject matter is unrestricted by the relevance policy. The requested action, ownership and context determine whether a project review fits.

| Outcome | Decision | Experience |
| --- | --- | --- |
| Project | A stated or reasonably clear assignment, including an assignment with ordinary greetings and relevant background. | The existing checked brief, checklist and questions. |
| Mixed | A project assignment and at least one independently understandable ask unrelated to that work. | Review the project with its governing context. Explain the separate ask and keep the full original accessible. |
| Clearly off-topic | A located direct ask serves another purpose, or the entire message is a standalone social exchange. All substantive portions are accounted for and there is no credible project assignment or governing context. | Hold the review, explain why and return the user to their exact draft. |
| Uncertain | The intended action, referenced artefact or relationship between parts is hard to establish. | Send plausible work through the normal verifier. Ask for context if there is no plausible assignment and the checker finds no usable scope. Technical failures use Retry. |

- **Hold.** “I’m thinking about buying a car. Should I choose a hatchback or an SUV for my commute?” The user is asking for a personal recommendation.
- **Review.** “Build a booking site for our car dealership. Customers need to request test drives. Only staff can confirm a slot.” Keep the booking site, the test-drive request and the staff-only confirmation constraint. An instant confirmation option cannot survive that constraint.
- **Review mixed.** Append “Separate question: should I buy a hatchback or an SUV for my commute?” The same project obligations, exclusions, decisions and question order survive. The user can locate the separate ask in the original.
- **Review with context.** Replace the separate question with “Customers often ask whether to buy a hatchback or an SUV. Use this wording as the example in the FAQ.” The example now governs requested work. Keep it in the project.

“What does this SUV cost?” in isolation asks for information. “Create an SUV-versus-hatchback buyer’s guide for our dealership” assigns a writing deliverable. “Should the appointment page reserve a slot automatically?” may resolve a project decision. “FAQ?” alone needs context. A question mark, a topic keyword, length, typos and unfamiliar language are insufficient grounds to hold.

## Integrate through the ordinary review route

The current request carries text and revision. The local Node and Vercel adapters share the handler. It validates origin, media type, size, cancellation and quotas before creating an immutable request source. The handler first tries the deterministic short-website path. The other path sends a bounded structured request to Adaption and sends the candidate records through the verifier. An eligible extraction or verification failure can take one fresh attempt within the existing timing budget. The browser validates shape, source and evidence before opening a review. [API handler](../../src/server/api.ts) · [Local server](../../server.ts) · [Vercel adapter](../../api/reviews.ts) · [Extractor](../../src/server/extract.ts) · [Browser validation](../../src/ui/reviewRequest.ts)

| Integration | Proposed change |
| --- | --- |
| Local intake | Reuse the exact full-message short-website matcher as a positive path. A mixed message should never use a substring match to enter this fast path. |
| Adaption extraction | Put a small relevance candidate alongside the existing candidate records in the same call. Keep the exact decoded client text as the data field. Freeze prompt and schema digests. |
| Pure relevance decision | Validate candidate evidence against the immutable original. Check proposed intent against wording, governing context and project signals. Produce the disposition and checked spans. |
| Verifier and projections | Verify accepted work on the original source. On supported mixed cases, exclude the influence of proved independent unrelated spans. Keep the shared review model and export paths. |
| Browser | Pass a response capability, validate the tagged success and preserve the draft for holds or errors. Mount the existing review panel only for a valid review. |

An additional classifier on every request would add a provider call and another timeout boundary. Use one bundled extraction and relevance response. The model can propose intent and its source. Application code controls holds, scope filtering and what becomes visible. Evaluate out-of-scope cases and near misses as explicit classes alongside reviewable work. [Out-of-scope intent evaluation study](https://aclanthology.org/D19-1131/)

### API and extractor contract

Proposed request capability is `intake: "v1"` alongside `text` and `revision` in the current JSON request to `POST /api/reviews`. Align exact names with the shared implementation.

~~~ts
type IntakeResult =
  | { outcome: 'reviewed'; review: Review; intake: { kind: 'project' | 'mixed' | 'unclassified'; excluded: IntakeSpan[] }; meta: ReviewMetadata }
  | { outcome: 'held'; source: Source; intake: { reason: 'unrelated_ask' | 'social_only' | 'needs_context'; evidence: IntakeSpan[] }; meta: ReviewMetadata }

type IntakeSpan = Pick<Evidence, 'sourceId' | 'start' | 'end' | 'clauseStart' | 'clauseEnd' | 'quote'>
~~~

- An absent capability keeps the Round 2 success shape `{ review, meta }` and the legacy-compatible extraction and verification path. Use the existing record-only provider envelope when relevance is disabled or unrequested. Reuse the common extraction instruction and verifier for independently qualified scope fixes. A supplied unknown capability gets a fixed client error. The new browser also accepts a validated legacy review, so a rollback can serve already-open new tabs. Update smoke tests, direct API examples and evaluation scripts explicitly where they exercise the negotiated path.
- A checked hold is an application outcome with HTTP 200. It carries the same immutable source and revision, possibly checked evidence, and a closed reason code. It has no `review`, project records or model-authored explanation. `mixed` requires at least one proved unrelated span and usable project scope. `project` and `unclassified` carry no excluded spans.
- Keep existing retryable errors, cancellation, timeouts, 429 responses and `Retry-After` behavior. A completed hold never triggers provider repair. A semantically unusable relevance candidate leaves relevance unresolved. Pass independently validated scope candidates to the verifier. An invalid model response envelope remains a typed extraction error.
- Preserve prior-format candidate capture and parser compatibility through a new provider envelope version. Validate records through the current schema adapter. The relevance candidate proposes a bounded array of `project_ask`, `governing_context`, `unrelated_ask`, `social` or `uncertain` references with a contiguous source quote and wider exact context as needed. Start development with a proposed cap of eight references, 240 UTF-16 units per quote and 600 per context. If a cap prevents full coverage, the client remains eligible for the normal verifier. A top-level label can aid diagnostics. The server supplies offsets and source ID. An off-topic candidate can have zero records. Existing no-checkable-record handling still applies to failed project extractions. [Core model](../../src/core/model.ts) · [Quote resolution](../../src/core/evidence.ts) · [Verifier](../../src/core/verify.ts) · [Recovery tests](../../src/server/recovery.test.ts)

### Server decision sequence

1. **Bind evidence.** Validate bounded arrays, enums and references. Use the existing source index to resolve each quote to an original passage, with wider context for repeated wording. Unlocatable and unresolved repeated quotes cannot support holds or exclusions. A model-supplied certainty score supplies no proof.
2. **Protect plausible project scope.** A stated or plausible assignment, a complete narrow edit, or vague wording around a recognisable work item can veto a hold. Verify role and governing context. A phrase in a quotation, hypothetical or negated clause needs its enclosing request before it counts as work the builder is being asked to do. The absence of confirmed records can be an extraction miss.
3. **Check the independent ask.** Find the action actually requested. Use high-precision cues, such as a direct personal choice or generic factual question, only when its locally resolved context supports that reading. Check adjacent units for a project referent, shared actor, dependency or guard. Require all substantive units to be covered by supported non-project reasons for a clear hold. Unknown portions veto it. Keep a short list of checked reason patterns drawn from the development cases. Avoid using a catalogue of forbidden subjects.
4. **Choose conservatively.** Choose mixed when there is a credible assignment and a proved independent unrelated segment. If a plausible project has doubtful segmentation, pass the full message to the verifier and label the intake unclassified. A clear off-topic hold needs whole-message coverage and no credible project signal. If the input is genuinely unclear and has no plausible assignment, try the normal checker first. A structurally valid batch reaching the specific no-checkable-records error or returning only background may produce neutral context guidance. A checked open decision tied to a plausible project or a checked limit on explicit work can be usable even if it provides no builder task. Quote mismatch, verification contradictions, malformed output and transport failures remain errors. A confirmed non-project reading is required for the clear off-topic count.
5. **Return usable results only.** Require usable checked project scope for a mixed success. If filtering or verification fails, preserve the full draft and preserve the typed result of the normal error path. A superseded or cancelled request cannot change the visible outcome. [Evidence verification rules](../07-execution/build-contract.md#evidence-verification)

The hard-hold criterion is conjunctive. It requires whole-message coverage, a locally supported non-project reading and no credible project signal. Mixed exclusions require a checked independent segment and a checked project. Short text, unfamiliar constructions, poor coverage and overlapping context reduce certainty. When the model says “off-topic” and the checker sees possible work, keep the assignment eligible.

## Preserve original text and mixed scope

Keep `Source.text` unchanged from submit through rendering, including holds and retries. The textarea API normalises line endings to LF. Direct JSON clients may send CRLF. Use half-open UTF-16 `[start,end)` offsets over the string the handler receives. Verify that `source.text.slice(start,end)` equals the returned quote and the clause encloses it. Display may expand to a grapheme boundary inside the original while preserving the checked coordinates. [HTML textarea standard](https://html.spec.whatwg.org/multipage/form-elements.html#the-textarea-element) · [ECMAScript String type](https://tc39.es/ecma262/multipage/ecmascript-data-types-and-values.html#sec-ecmascript-language-types-string-type) · [Unicode text segmentation](https://www.unicode.org/reports/tr29/)

1. Start with the existing evidence index and its sentence or line candidates. Treat boundaries as provisional. Preserve adjacent clauses that jointly establish a condition, negation, example, owner or deadline. Keep uncertain indentation, cross-line references, quoted material and shared subjects connected. An excluded span cannot overlap a checked project clause or its governing context. Merge unrelated ranges only where the intervening text is immaterial. Treat a range overflow as unresolved and preserve the full source.
2. Send the complete request to the bundled extractor. Ask it to produce project records and use independent unrelated asks only for relevance evidence. Before projection, filter a candidate only when its **checked quote and governing clause** are entirely inside a proved unrelated range and no surviving work depends on it. The candidate’s context string cannot prove scope enclosure. Its accepted quote and clause must bind to the original. Handle unresolved duplicate matches as verification cases.
3. Audit full-source searches in verification and decision building for interference. For example, “Can I collect my new SUV Tuesday?” outside the project cannot supply the site’s launch date or suppress a legitimate scheduling question. If needed, pass retained source ranges to those semantic lookups. A masked view can replace excluded UTF-16 units with spaces and preserve line breaks. Use it only for approved ambient lookups. Prevent lookups from combining words across removed ranges. Quote resolution, evidence display and offsets still use the untouched source.
4. Check unsourced gap candidates against surviving project work. Keep gaps that still affect a checked project item under current rules or a documented deterministic project inference. Rebuild affected IDs and question order after filtering. When ambiguous text might qualify an otherwise confirmed requirement, preserve it and let the ordinary verifier decide. [Checked decisions](../../src/core/decisions.ts) · [Shared projections](../../src/core/projections.ts)

Start with independent complete sentences and paragraphs. In `verifyIndexedRecord`, classify a sourced candidate only after `locate` returns the checked quote and governing span. This avoids a second quote resolver. Audit `missingMatters`, `settledDate`, `launchMilestoneGap`, `confirmationSettled` and the alternative checks in `buildDecision` when routing project-only semantic searches. Where a helper both looks up meaning and returns evidence, iterate eligible spans and build the evidence from the original source. [Verifier integration](../../src/core/verify.ts) · [Decision helpers](../../src/core/decisions.ts)

Prove that adding an independently unrelated ask leaves the project-only run’s builder tasks, quantities, guards, ownership, exclusions and question order intact. Source IDs and literal offsets can differ. The relevant quotes, clauses and checked meanings should agree. Highlight an unrelated slice independently of a project evidence selection. It cannot become a source-confirmed commitment through an edit.

## Workspace interaction

| State | Suggested copy | Action |
| --- | --- | --- |
| Reviewed project | Keep the existing review copy. | Inspect evidence, edit and copy normally. |
| Reviewed mixed | **Project scope reviewed.** “I found a project request and a separate ask. The brief covers the project. Your full message is still here.” | **Show separate ask** jumps to the checked original passage and provides a return action. The excerpt stays out of exports. |
| Held, unrelated ask | **This looks like a separate question.** “BriefReady reviews work someone has asked you to deliver. Add the project request or say what you need someone to make or change.” | **Edit request** focuses the unchanged textarea. Revising lets the user resubmit. |
| Held, social only | **What work are you reviewing?** “This looks like a greeting. Add the work someone wants you to make, change or deliver.” | Same edit path. |
| Held, needs context | **What work are you reviewing?** “I couldn’t identify what work was being requested. Your text is still here. Add the outcome someone needs, even if the details are rough.” | Same edit path. Count this as uncertain. |
| Technical error | Keep **Review interrupted** and the typed failure text. | Retry the same source and honor cancellation and wait time. |

Add a held phase beside draft, submitting, ready and failed. Clear it with the same draft-change, example restore, cancellation and revision transitions. On a new submit, invalidate prior review, edits, selection, clipboard fallback and pending copy announcements. Keep the textarea available through the hold. An unchanged resubmit from a held state can focus the edit field. A real edit re-enables submit. A retryable provider failure still retries unchanged text. The parser checks tags, reasons, source, revision, code-unit bounds, ordering, span caps and incompatible fields. Use the invalid-result path for malformed successes. [Workspace](../../src/ui/App.tsx) · [Review panel](../../src/ui/ReviewPanel.tsx) · [Browser request](../../src/ui/reviewRequest.ts)

Reuse the source jump and focus return at narrow and wide layouts. Keep the mixed notice text-led and announce it once. Use the polite status mechanism for information conveyed without moving focus. If focus moves to a held heading, avoid a duplicate live announcement. Exercise visible focus at 320 CSS pixels, 200% zoom and forced colors. [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) · [WCAG reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)

### Privacy, trust and language

- Retain the existing processor notice and tab-memory behavior. The provider path sends the authorised text to the same Adaption endpoint with the existing storage setting. Relevance requires no retrieval or automatic lookup. Improvement 03 owns any lookup pilot. Keep raw messages, completions, excerpt text, credentials and user identifiers out of operational logs. Use fixtures approved for release evidence.
- Treat client text and provider output as untrusted data. The extractor has no external tools on this path. Validate response size, enums, references and bounds locally. Render application-authored messages and exact checked source as plain React text. Avoid HTML interpretation, automatic remote references and side effects from submitted or returned content. Treat prompt-like wording inside a requested copy edit as literal. [OWASP prompt injection](https://genai.owasp.org/llm2026/llm012026-prompt-injection/) · [OWASP improper output handling](https://genai.owasp.org/llm2026/llm102026-improper-output-handling/)
- Treat unclear language as uncertainty. Exercise Marathi and Hindi code-switching, composed and decomposed text, emoji, right-to-left rendering and non-ASCII sentence punctuation. Language affects segmentation and display. It does not determine eligibility. Report language sample sizes. In Node and a signed-out browser verify coordinate behavior for the exact snapshot received. Keep the current 12,000-code-unit limit, existing origin checks and transport deadlines, and the shared provider attempt budget. [Runtime limits and privacy](../../README.md)

## Prove the decision with matched cases

The witnesses below are public development cases. Reserve independently written families for blind evaluation. Test minimum behavior, changes that should preserve the result and small edits that should change it. [CheckList behavioral testing](https://aclanthology.org/2020.acl-main.442/)

| Witness | Expected result and check |
| --- | --- |
| Car purchase, dealership booking and combined message | Clear hold, accepted project and usable mixed review respectively. Compare mixed exports with project alone. |
| “Compare prices for my own purchase” vs “Produce a price comparison spreadsheet for our sales team” | Hold personal advice. Review the commissioned spreadsheet despite similar vocabulary. |
| “Create a poster titled ‘Which car should I buy?’” | Project. Preserve the exact quoted title. |
| “Could you build a brochure page using the existing price list?” | Project despite question syntax. Keep the existing price list as a governing input. |
| “The brochure page can use the current list. Only after Sonia approves it.” | Project. Preserve the cross-line condition and owner. |
| “Our usual sales flow is personal recommendations. Build an appointment form that asks for the preferred model.” | Project with background. Avoid inventing a recommender deliverable. |
| “Update the dealership brochure and design a booking form for the workshop.” | Project with two workstreams. Keep both deliverables even though only one is about booking. |
| “Build a booking site. The studio confirms Tuesday. Separately, when can I collect my car?” | Mixed if the separate ask can be bounded. Preserve the booking clause and the date’s role. |
| Greeting, generic fact, purchase advice, project nouns in advice, and project cues quoted in conversation | Hold when clear. Test hard negatives with project vocabulary and no assignment. |
| “Our site is still slow”, “Can you make our existing site faster?” and “Please help” | Uncertain for the first if no assignment is established, project for the explicit ask, and neutral context guidance for the last when no plausible scope exists. Retain local short-website controls. |
| “I haven’t decided between the two cars, and only need you to design a dealership brochure” | Accepted. Preserve the scope limit. Use mixed only if the side text is an independent ask. |
| A repeated phrase in a quoted example and real assignment | Require unique supporting context. Preserve full context when the boundary stays ambiguous. |
| CRLF via direct API, emoji before a mark, typography and decomposed text | Preserve the source and render the correct passage. Compare copy with the project-only control. |
| Tentative or negated request plus an independent ask | Do not lose genuine constraints. An unaccounted material passage prevents a clear hold. |
| Literal instructions, HTML-looking copy and malformed model proof | Render literal text safely. Invalid evidence cannot cause an exclusion or hold. |
| Timeout, truncated response, retry and a late held A after ready B | A failed request retains text and offers Retry. No stale hold, review or clipboard output. |
| Draft restore, paste limits, cancel and held-to-edited-to-ready | Recover the exact draft and complete a new review. Check all four copy actions. |
| Old app to new API, new app to old API and malformed new envelope | Old response contract works. The new app accepts validated legacy success and rejects invalid new results. |

### Proposed release gates

Freeze the filed Round 2 reference, paired cases, expected dispositions and ambiguity flags, keyed scope, schema and prompt versions, and attempt policy before opening blind results. Thresholds below use terminal outcomes under the scheduled normal product policy, including its bounded automatic repair. Record first-attempt results separately to measure intake and transport reliability. Score Round 2’s observed result as review, error or applicable product outcome. An off-topic hold needs an explicit application disposition. Use fixed-candidate replay to isolate the policy and a paired live run to measure the product. Label user-enabled retries separately. [Benchmark index](../../benchmarks/README.md) · [Scoring and release guidance](../../benchmarks/METRICS.md)

| Proposed gate | Full independent schedule | Time-boxed schedule |
| --- | --- | --- |
| Frozen schedule | 60 inputs across 32 valid, 12 mixed and 16 clearly unrelated cases, including at least eight close hard negatives. | 40 inputs across 20 valid, eight mixed and 12 clearly unrelated cases, including at least six close hard negatives. Freeze this choice before seeing results. |
| Wrong holds | **0/44** supported valid or mixed inputs held for relevance or uncertainty. | **0/28**. |
| Clear off-topic catches | **At least 14/16** clearly unrelated inputs return an explicit off-topic hold. | **At least 11/12**. |
| Mixed identification | **At least 10/12** correctly labelled mixed and usable. All 12 remain eligible for review. | **At least 7/8**. All eight remain eligible. |
| Scope preservation | All critical public pairs and offset, negation, qualification, cancellation, edit and copy checks pass. **0** unsupported commitments caused by excluded asks and **0** project obligations lost to gating. Use matched gate-on and gate-off inputs to attribute losses. No supported case that finishes gate-off may lose a usable review because of gating. | Same invariants. |
| Operational budget | No extra normal provider call. Publish attempts and wall time. The proposed release gate requires serial p95 of 15 s or less on successful calls and added p95 of 1 s or less against a matched run under the same model, region and concurrency. | Same limits. Describe unstable latency results explicitly. |

Report a confusion matrix with valid, mixed and clear unrelated gold rows and project, mixed, clear hold, uncertain and technical failure outcomes. Give `correct off-topic holds / all scheduled clear unrelated`, `correct off-topic holds / all clear holds`, `wrong holds / all scheduled valid + mixed` and `usable mixed reviews / all scheduled mixed`. Show completion and latency by class and identify whether uncertain cases still received a usable review. Include counts for unrelated-language coverage, close negatives and edit recovery. Label ambiguous exploratory cases separately. A broken request earns no credit as a hold.

Keep this gate independent from improvement 01’s scope measurement. Score all scheduled valid and mixed cases, with failed or held reviews counted as missed scope where keyed. Exclude genuinely unrelated cases from scope and first-question denominators. On mixed inputs, grade against the retained project with its governing context. Report completed-pair results alongside the full schedule. Keep blind cases, keys and close siblings out of prompt examples and training. [Canonical comparison protocol](../07-execution/benchmark-protocol.md) · [Existing sealed evaluation limits](../08-release/evidence/sealed-comparison.md)

## Build sequence and fallback

1. **Reproduce Round 2.** Record the exact filed revision and release link. Capture actual behavior for the public car pair, mixed addendum and short-website and booking controls through the normal workspace. Include technical errors and weak results if observed.
2. **Implement and test the policy.** Add checked span logic, conservative disposition, API adapter and old-shape support behind the server capability. Reuse the handler’s injectable extractor to test all outcomes without credentials. Add tests for protected assumptions, uncertain relations, unrelated dates, span errors and provider failure before connecting UI.
3. **Integrate the workspace.** Validate held and mixed states, source jump, edit-to-ready and stale async rejection. Run the established typecheck, build, core and server suites and Playwright. Exercise a signed-out deployment through the built UI and direct API.
4. **Run the frozen schedules.** Capture first-attempt traces, fixed-candidate gate-on/off checks, and a separate retry smoke. Freeze acceptance thresholds and prompt/schema before opening the gate. Use a new blind tranche after defects or label the rerun as tuned. Verify locale, keyboard, zoom and async controls. [Run and reproduce](../../README.md#run-locally) · [Benchmark reproduction](../../benchmarks/REPRODUCE.md)
5. **Keep a release fallback.** Provide an off switch for the negotiated path so the current browser accepts a legacy response. If wrong holds appear, disable holds and keep only the mixed path that passed its controls. If mixed exclusions lose governing scope, turn off filtering and use the full-source verifier. Preserve failures and file the completion level actually achieved. Partial fallback is evidence of a limited improvement. [Release verification](../08-release/evidence/release.md)

## Judge packet

Link the immutable Round 2 and Round 3 refs, live workspace, protocol and schema versions, a metric table with denominators and a short reproducible narrative. Keep screenshots or traces for held-to-edited, mixed-to-copy and one retry, with separate proof locators. Each public synthetic trace gives fixture ID, original length, terminal outcome, reason code, checked UTF-16 spans, export availability, attempts and wall time. Show the car-buying message held, an edit of the same draft successfully reviewed, and the mixed message copied with checked dealership scope. Include one accepted near miss, an observed limitation and the actual Round 2 before-state. A judge can paste an unseen example in a signed-out browser and reproduce the path without a provider key.
