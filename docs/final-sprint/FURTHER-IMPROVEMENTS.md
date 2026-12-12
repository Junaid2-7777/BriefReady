# Further improvements and product roadmap

[Final sprint index](README.md) · [Filed sprint priorities](ROADMAP.md)

The next question after the finalist release is whether people use BriefReady again when a client replies. Today’s useful unit is one review. Improving the transition from an open question to an agreed scope could produce more value than expanding the number of features around the intake form. Validate that behavior before building an account or workflow platform.

This backlog preserves the historical conflict, ranking and reply proposals. They are post-filing product options unless a narrow fix is needed to honor one of the actual Round 3 commitments. New scoring, external links, persistent storage, multilingual extraction and model swaps earn effort only when an observed problem and a reproducible test justify them. [Original extension proposals](../07-execution/build-contract.md#round-3-extensions-on-the-same-records) · [Round 1 selection rationale](../05-decisions-and-history/selection-rationale.md)

## Order and selection

| Horizon | Priority | Dependency and decision |
| --- | --- | --- |
| Final-round reliability buffer | Repair issues that block the ordinary paste-to-copy journey, confirmed evidence and a valid submission. Add the smallest worthwhile accessibility change. | Work stops at the release freeze except for critical recovery. Make the required evidence and the actual submitted release agree. |
| First two weeks after the event | Collect structured, unaided observations, fix a handful of actionable scope or UX failures, and trial scoped client replies in session. | Advance the reply workflow when users demonstrably return with answers or repeatedly overwrite evidence-linked work through manual editing. |
| Following month | Add explicit conflict review and a simple dependency explanation when needed. Expand language and request families using approved fresh cases. Build an exportable session checkpoint only where repeat use supports it. | Every addition uses the same source/evidence and projection contracts. Expand one slice at a time with its own fair comparison. |
| After stable repeat use | Consider maintained provider fallback, controlled version history, client-facing links, project integration and a broader external-source service. | Require ownership, access, removal, cost and support paths before introducing persistent private client data or external publishing. |

Rank candidates using observed user harm or repeated task time, scope integrity, independent testability and the effort to maintain them. Count real workflow failures and quote-critical decisions before counting clicks. Keep evidence-backed fixes ahead of a purely visual feature. A numeric estimate can help sequence work if the inputs are recorded and different reviewers can contest them. Avoid treating projected internal coverage as an organiser’s score.

## Candidate 1 · Apply a client reply to one decision

**User need.** A freelancer asked “Who confirms a place after a customer picks a time?” The reply arrives later, possibly with an answer to several other points in the same message. The user should be able to attach the relevant part while preserving the original request and the rest of the open decisions.

**First version.** Start session-only with an explicitly selected unresolved decision ID. Add a new immutable reply source and bind its checked spans to that source’s ID. Show the exact prior question, clause and proposed resolution. Allow a third answer outside hypothetical builds. Require explicit confirmation to update the working review. Preserve deterministic projections and attribution. Run on the minimal reply, target and governing constraints the model needs. State any external processing before submitting the reply. Local operations keep network-free verification where feasible.

**Ship gate.** A reply “Only our staff can confirm places” resolves the authority decision and removes an incompatible instant confirmation branch. Unrelated delivery and colour questions remain open. A bare “yes” to an open question, a contradictory reply and a repeated identical reply must preserve the relevant unresolved state or reuse the same resolution without creating duplicate work. Run invalid target ID, target edited while in flight, and old source activation paths. The export can explain the relevant source without inventing a client promise.

**Measure.** Compare time and correctness of updating one answered decision versus manual editing. Score unrelated record preservation, duplicate protection, copy export honesty and evidence selection by source. If new participants cannot tell original from reply, address that before adding persistence. [Historical reply contract](../07-execution/build-contract.md#round-3-extensions-on-the-same-records)

## Candidate 2 · Surface stakeholder conflict and authority

**User need.** Two people can request mutually exclusive behaviors within the same release. Hiding the contradiction can turn a forwarded opinion into an expensive scope assumption.

**First version.** Retain two independently located clauses, explicit speaker where stated, deliverable or decision, and phase for each. Construct a conflict only when the interpretations cannot coexist under their scope and time. Ask who can settle it or what revised instruction governs. Use an explicit correction from the appropriate source only where the wording supports that authority. Present the two passages alongside the unresolved choice in accessible text.

**Ship gate.** Swapping speaker order leaves the conflict open. A preference and approval can coexist, unless the source makes them incompatible. “Four for launch, six next month” remains two scoped statements. Unknown speaker or scope stays visible without invented authority. Show the surviving dependencies and unverified notes correctly in screen and copied forms.

**Measure.** Construct pairs that differ only by a negation, speaker, authority grant or time phrase. Document false conflicts, failures to surface true conflicts and how often an initial question resolves the exact conflict. Start with one conflict class that has observed cost. Multiple concurrent stakeholder threads and cross-organisation access follow later.

## Candidate 3 · Rank decisions using the work they block

**User need.** When a brief names several unanswered details, asking who must approve a launch usually saves more quote time than asking for a visually preferred colour first. The user should see the reason for the order.

**First version.** Preserve the existing direct affected-work ranking. Build a small graph from verified dependency edges where the original text supplies a prerequisite. Count distinct downstream deliverables and resolve ties by source order. Prioritise dependencies before their dependants. Collapse or flag ambiguous loops as one unresolved decision where justified. Attribute user-pinned order to the user.

**Ship gate.** Move one prerequisite from one faithful deliverable to another and verify the order follows the number of affected distinct tasks. Check repeated paths, cycles, separately phased dependencies, false suggested links and complete microjobs. No new dependency can appear in the export without support. Two independent priorities can be accepted as a tied first question.

**Measure.** Compare first-question usefulness and counts of fragile ranking reversals. Include the current first question, the proposed first and the output of the earliest affected work. If the graph adds noise, keep one excellent priority with the current explanation. [Canonical first-question grading](../07-execution/benchmark-protocol.md#3-adjudicate-a-pair)

## Candidate 4 · Improve evidence navigation and change review

Put relevant preceding and following lines near the highlight, reveal exactly which words changed between checked and edited wording, and show the reason a feature was removed after the client changed a condition. Use short labels with persistent keyboard access. A change ledger keeps stable source IDs and distinguishes changes by the client, model suggestion, verification and human editing. Make it possible to undo a working edit without reverting unrelated evidence.

Start with one change between two source revisions in memory. Test long and repeated phrases, 320 CSS pixels, keyboard return, zoom and exact export text. Observe task success using approved scenarios and keep session text out of the collected evidence. The UI can make corrections easier and surface why an edit affects the quote. [Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/) · [W3C PROV concepts](https://www.w3.org/TR/prov-overview/)

## Candidate 5 · Support one language pair and mixed-language briefs

Choose from languages actually observed in user research. An English and Hindi or Hinglish slice could be a candidate if people and independent competent annotators are available. A small morphology or phrase check that preserves negation, units and actor is more useful than an unverified “supports every language” label. Keep original script, punctuation, text order, units and literal replacements. An optional translation is a helper in the display and receives its own attribution. Original-language evidence still supplies each checked span.

Create language-paired cases with the same semantic key and opposite-polarity controls. Include transliteration, deictic dates, mixed scripts, names that resemble commitments and line-breaking in narrow layouts. Measure both the user’s export language and scope preservation. Report each language separately. Do not advance when authentic ambiguity cannot be adjudicated. Treat unknown or unfamiliar language cautiously in the input gate.

## Candidate 6 · Give the user portable, private revision history

A departing freelancer may need a review again after the browser closes. Test this with a manual local export/import of a small versioned snapshot first. Define data contained, source and edit provenance, compatibility and deletion. Make explicit what is saved and where. Preserve sensitive text in memory until the user requests the export. An imported snapshot must validate schema, source offsets and identities before copy becomes available. Avoid hidden remote storage and background reprocessing.

If observed return usage justifies hosted persistence, write the retention and access model first. Resolve team ownership, supplied-client permissions, workspace isolation, export/delete and separate device access before a collaboration feature. Test expired access, redacted data, stale versions, identical imports and the case where deleting one record must not affect another team. Do not collect private documents for product improvement by default.

## Candidate 7 · Deepen the provider and model path

Qualification options in order are a measured prompt improvement, a small eligible hosted model comparison, then supervised adaptation and serving. There is value in an independent fallback if provider quotas, billing or availability repeatedly cause lost reviews. A lower-price candidate can cost more when retries and omissions are measured. Keep the baseline model available while testing the actual format, template and serving constraints. Consider no-inference processing for a narrow, provable positive intent before adding a default second model call.

Evaluate cost per usable checked review including billed errors, rates, first-attempt success, end-to-end p95, material scope errors, held behavior and speed in a signed-out target region when available. An isolated adapter failure cannot change stored reviews or consume the judge budget. Keep same-model and checkpoint attribution claims scoped. [Provider and external data plan](04-adaption-external-data.md) · [Historical credit and recovery plan](../07-execution/adaption-experiments.md)

## Candidate 8 · Work outside the browser without losing scope meaning

Start with portable Markdown and JSON exports validated against the same three views. Add a source locator and optional owner/phase fields without embedding private content unexpectedly. A more advanced handoff could map verified tasks into one project-management tool in a preview-first flow. Treat an external publish as a separate explicit action with a visible destination, contents and access state. Use stable export or job IDs to prevent duplicate side effects on retry. Comparison and clipboard controls stay available.

Ship the first connector only after real users ask for it more than once and after de-duplicated dry-run mapping proves that guards, exclusions and ownership retain their meaning. Unverified notes should remain labelled. Review whether the remote surface has a suitable place for conditions and whether the original customer text is expected to leave BriefReady. Marketing automation and outbound client messaging have low precedence relative to a faithful handoff.

## Candidate 9 · Deepen contextual retrieval only where it helps

If users opt in and the pilot proves both relevance and isolation, add a second source with a demonstrated use and explicit provenance. Use the publisher’s API or feed before crawling HTML. Track an owner, usage permissions, supported topics, change cadence, error budget and a source-removal process. Add deterministic source comparison to reveal disagreement. Display both citations or no assertive answer until the ambiguity resolves.

A later crawl should serve a fixed, user-tested lookup, stay within authorised sources and set bounds on origin, depth, rate, bytes, parsing, caching and invalidation. General web search and write-capable tooling would materially expand the privacy and trust boundary. Evaluate them as new capabilities with separate evidence. A crawl index can never create a confirmed project commitment. [Public-source pilot](05-public-source-pilot.md)

## Candidate 10 · User research and the feedback loop

Recruit intended users, including freelancers, small agency staff and one person reviewing work outside software. Run a small formative study before building persistence or a client portal. Ask them to identify what they can quote from a fictional message, choose a first question, and revise a brief after a short reply. Alternate order with their current manual approach when possible. Instrument task success, scope errors, uncertainty, and time to a defensible brief. Keep verbal feedback separate from measured behavior and disclose opt-in, sample and sample bias. Use an unrelated opener and empty/complete controls to reveal where the interface lures the participant into the wrong path.

Prefer observers and structured notes before collecting recordings. A repeatable client-text problem can be written as a synthetic fixture, reviewed for provenance and split correctly. Report outcomes and limitations without claiming general time savings from a handful of tasks. [Moderated usability testing](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing) · [Corpus review and provenance](03-auditable-dataset.md)

## Immediately after filing

Preserve the exact submitted source and public release receipt, review known failures and capture the actual organiser result separately. Evaluate whether normal use exposes availability, scope or usability gaps the chosen benchmark missed. Seed the next work cycle with the top reproducible failure and one behaviour goal. Delay feature work that needs a policy or infrastructure decision until the underlying user need and spend are established.

## Which improvements merit an earlier fix?

During F-07, use the [handoff probes](JUDGING-STRATEGY.md#try-to-break-the-handoff) and [unaided first-use exercise](JUDGING-STRATEGY.md#observe-a-first-use-without-coaching) to decide whether a small change belongs in the finalist release. Keep the larger candidates above on the post-event roadmap.

| If a reviewer observes this | Smallest useful response before freeze | Defer |
| --- | --- | --- |
| A pending edit disappears or the user copies a version they thought they had changed. | Make the choice to save or cancel visible before the conflicting action. Check keyboard focus and denied clipboard access. | A full revision history. |
| Two questions make sense on screen but become indistinguishable when pasted separately. | Name the checked item in each question where it is safe to do so. Verify single and bulk copy agree. | A new ranking engine or messaging integration. |
| An old client’s wording surfaces during a new review. | Isolate the two requests and retest late responses, previous-draft recovery and Back. | Accounts and persistent project storage. |

Record the failing action, affected revision, correction and rerun together. If the evidence points to extraction or verification, repair that layer through F-04 and return to the same user task. Follow the [release rules](EVALUATION-AND-RELEASE.md#release-and-rollback-runbook) for any issue discovered after freeze.
