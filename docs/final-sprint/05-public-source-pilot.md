# 05 · Opt-in public-source lookup

[Filed commitment](README.md#what-we-filed) · [Corpus scope and allowed uses](03-auditable-dataset.md#provenance-and-allowed-use) · [Release decisions](EVALUATION-AND-RELEASE.md)

## The experiment

Test whether fresh, citable information helps someone ask a better client question without changing their confirmed scope. A client might ask for an England event site with a release date to be agreed, or a website on a currently supported framework version. One optional card could show a relevant holiday on a date the user selects or the latest publisher release for the named framework. The client still owns the launch decision. A vendor release does not decide deployment compatibility or which version the builder promised.

Evaluate a narrowly allowlisted public lookup outside the paste-to-review request. Prefer official structured feeds or APIs. This is the smallest defensible way to test retrieval quality, freshness, provenance and failure behavior. A general crawler introduces editorial, rights, staleness and isolation issues before we know whether the context is helpful. [Further improvements](FURTHER-IMPROVEMENTS.md)

The first milestone is an **offline fixture plus bounded live-source evaluation** during the window. Promote a public feature only when the release gates below pass. Keep the main review and the corpus release independent of the pilot. Corpus growth uses approved and reviewed data under its own lineage rules. Fetching contextual information for a user does not authorise storing it for training.

## What a small live experiment can use

Approve at most one source in the first implementation. Start with the calendar feed if its terms and structured payload remain suitable. The release endpoint is a fallback or a development-only comparison. Candidates below were researched on 12 December 2026 IST. Recheck service docs, usage conditions and the actual payload in the window. The experiment records the actual fetch and check date when it runs.

| Source candidate | Fixed purpose and input | Data retained and provenance | Skip or disable when |
| --- | --- | --- | --- |
| GOV.UK Bank Holidays JSON | Check one UK region and a date or bounded year explicitly selected by the user. Download the fixed publisher feed, then filter locally for the chosen region/date. | Region, event title, event date, canonical GOV.UK link, source title, UTC retrieval time when the numeric date was verified. A verified empty match reports that the feed had no listed match. Display publisher attribution and coverage limits. [GOV.UK holiday calendar](https://www.gov.uk/bank-holidays) · [Publisher JSON](https://www.gov.uk/bank-holidays.json) · [GOV.UK terms](https://www.gov.uk/help/terms-conditions) | Authority, relevant national subdivision, valid date or current feed coverage is unclear. A calendar is contextual only and cannot decide a deadline. |
| Vite releases via GitHub REST | Check the official repository’s latest release result via a fixed public endpoint only when Vite is the selected subject. Require a plain Vite `vMAJOR.MINOR.PATCH` tag with a recorded publication time. Treat the endpoint outcome as repository-specific. | Official repository, release tag, date published, fetched time and vetted source URL. Omit release-note prose and external redirects. Label the result “latest Vite release returned by GitHub.” For a “latest stable npm version” label, corroborate with the publisher’s stable channel. [Vite release policy](https://vite.dev/releases) · [GitHub latest-release endpoint](https://docs.github.com/en/rest/releases/releases#get-the-latest-release) | API is rate limited, GitHub returns another monorepo package or an ambiguous tag, the repository or link fails validation, or a user asks which version to install. The endpoint cannot answer compatibility or support lifetime. |

For a faster first prototype, use one reviewed fixture from the actual allowed source and a short explicit question once the source policy is approved. The release hypothesis is that a useful card can be implemented with one fixed-source adapter and no language-model summarisation. If the result depends on an inference over prose or the user expects general advice, record the pilot limitation.

## Input and UI path

1. Finish the ordinary review using the immutable request and checked records. The lookup starts only from a separate opt-in action. Do not run it for a held or still-submitting review.
2. Offer a small topic control with the exact source name and the fields to be used. Require the user to select an approved topic and any structured parameter. Explain what it will fetch and where the answer will appear. Keep the text box and all current scope visible.
3. Resolve the topic ID on the server to a fixed public request. The raw brief, quotations, customer details, question and free-form search strings stay out of the lookup payload and the source call. A local topic suggestion from the current record may preselect a source only if a user sees it and explicitly chooses to look up.
4. Render a separate context card below or beside the review. It can contain a citation, a date and a plain statement of why it might matter. A no-match, timeout or stale source state leaves the brief usable.
5. Offer a source link or let the user revise the original request. New scope can enter the verified workflow only via the actual request or a clearly attributed user change. A lookup card has no operation that upgrades a scope record.

Suggested opt-in copy is “Check the publisher for current context. BriefReady sends only the selected topic and keeps this result separate from your scope.” A date card can say “Source checked 15 December, 14:20 IST. Confirm the launch date with your client.” Show the actual source and check time after the user initiates a successful lookup.

## Separation between evidence and context

Keep pilot metadata outside `Review`, `CheckedRecord`, `Evidence`, the original source and provider prompts. Treat it as a small client-side session view keyed by the active review revision and selected topic. Render it as plain text and link out to an allowed source URL. Discard updates from late responses after the source or topic changes. A transport failure affects only the lookup. Close/reset it when the user edits the input, and do not resurrect the result in a fresh session.

| Component | Proposed responsibility |
| --- | --- |
| Server endpoint | Separate topic allowlist, strict request validation, fixed structured request, time and response byte limits, isolated service budget and typed outcome. Store a short cache only for approved public response fields. One topic failure never queues new review work. |
| Adapter | One maintained mapping per authority. Validate status, content type and shape, reject unexpected redirects, parse known JSON fields and check the resulting citation URL. Constrain returned page links to the preapproved authority. |
| View state | Opt-in, pending, context available, no source match, stale or unavailable. Include publisher, retrieval timestamp and publication/event time when the source supplies it. Preserve main-review copy controls. |
| Checked review | Read only the original request and verified candidate contracts. Types and tests prevent pilot content from reaching source offsets, commitments, ranked questions, edit verification, all copy controls or benchmark case generation. |

Proposed context result fields are `topicId`, `status`, `publisher`, `canonicalUrl`, `observedAt`, optional source date, short value structured by adapter, and optional freshness/coverage note. The source date has the meaning set by the publisher, such as an effective event date or release publication date. The observation date records a successful fetch or revalidation. It cannot replace a missing publication timestamp. Show a known observation older than the pilot TTL only as stale evidence with no current answer, or suppress it if that distinction would be confusing.

For one adapter, start with **one request per user action**, an outbound timeout of **3 seconds**, a max response limit of **256 KiB**, no automatic outbound retries during a signed-out demo, and an independently cached public response for up to **15 minutes**. If a publisher provides validators, use conditional requests and record the successful validation time. Cache rules and budgets are proposed defaults. Measure against quota, source-specific freshness and actual deployment behavior. [HTTP caching and validation](https://www.rfc-editor.org/rfc/rfc9111.html) · [GitHub rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)

## Source permissions and scope of retrieval

- Use publisher content within documented terms. Save the citation and the small fields needed by the experiment. Skip a source with unresolved access, usage or redistributability. An open feed, visibility or the presence of a dataset card alone does not establish permission to retrain or redistribute associated text. [GOV.UK terms](https://www.gov.uk/help/terms-conditions) · [Open Government Licence v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)
- Use constant HTTPS hosts and paths controlled by the adapter. Avoid a public URL fetch box or model-directed navigation. Keep outbound access narrowly scoped, validate responses and avoid following redirects in the pilot. Use a separate typed schema that cannot return HTML or execute content. [OWASP server-side request forgery prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- If a later crawl is justified, review written permissions, source ownership, workload size, rate limits, retention and follow-up rights per source. Honour the Robots Exclusion Protocol where applicable in addition to source terms. Respect canonical URLs, expiration, opt-out and removal. Establish permission independently from the crawler preferences in robots rules. [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html)
- Limit operational records to adapter ID, status, duration, byte count and date. Do not keep user payloads or scraped pages. Private review text remains with the established review flow and its disclosed processor. Browser or provider responses do not get new operational permissions through retrieved text.

## Evaluation plan

Freeze one supported intent and the adapter configuration before looking at results. The reference consists of authorised structured fixtures captured during the window with known outcomes and a smaller live check using the real source. Record publisher URL, checked time, response or fixture hash where permitted, parsed fields and expected judgment. Measure relevance as whether the result answers the selected contextual question and fits the stated topic, jurisdiction and date. A contextual answer can be relevant even when the underlying client decision remains open.

| Trial | Target | Expected observation |
| --- | ---: | --- |
| Correct context, stale context and no match | 6 supported requests, including at least 2 date/region or tag-boundary controls | The adapter selects the correct item or returns the documented no-match result. All context shows source and an accurate check date. A stale value is visibly historical. |
| No lookup warranted | 4 cases covering held, review still pending, ready without an explicit lookup and an unsupported topic | Zero outbound requests. Relevant region or entity must be selected explicitly from approved options after the review is ready. |
| Source failure | 4 controlled checks, one each for unavailable, timeout, unexpected shape and stale cache | Context shows an understandable state and keeps the existing review usable. No raw provider or source HTML is exposed. |
| Scope isolation | At least 3 ready-review fixtures, covering mixed, conditional and owner-specific work | Compare rendered brief, checklist and question values before and after successful lookup, no match and failure. They must be byte-identical at the same review revision. Context cannot confirm a record. |
| Freshness and access | 2 successful independent retrieval observations or documented inability | Repeat from a fresh session at two times while the source is reachable, or use one live observation and label the remainder offline. Capture the actual read path and observed time. No claim of persistent source coverage. |

**Proposed activation gate.** Pass all scope isolation, opt-in, authority and provenance checks. Pass at least **5/6** supported relevance cases with any remaining case safely withheld. Suppress all **4/4** unintended lookups and preserve review usability in all **4/4** faults. Require a usable signed-out production-like test and at least one independently corroborated live output. An incorrect returned fact or misleading date blocks activation. Report the unavailable or out-of-scope result. Run the review baseline with the feature disabled. Enable it in the candidate only if its evidence clears these gates before the H46 freeze. Confirm the rollback path at H56.

### What reviewers should see

- **Success witness.** Run a synthetic, supported review. Copy scope, then click the opt-in action. The small result displays source, source date and retrieval time. Copy scope again and compare. Neither the requirement date nor the neutral question changed.
- **Negative control.** Paste the dealership booking variant and leave the topic unset. The app shows the checked review without a lookup. In a separate controlled request, an unsupported region or topic fails validation without an outbound request.
- **Report.** State whether the pilot ran offline, attempted live, or activated publicly. Give result counts, observed live dates, scope invariants, no-match and failure cases, what the pilot doesn't cover, and a decision tied to each gate.

## Time box and decision

On 14 December IST, the isolated opt-in pilot passed six controlled relevance and freshness checks, four suppressed actions, four source faults and nine scope-isolation comparisons. Two independent fetches returned the same calendar bytes for explicit region/date selections. Deployment activation was deferred because the experiment ran outside the browser workflow. [Pilot results and limitations](../../benchmarks/runs/2026-12-14-round3/README.md#optional-holiday-lookup)

Allocate up to **2.5 of the roadmap's 29 focused hours inside H16–H46**, including the source review, one adapter or fixture test and evidence. If the filing path or core workflow loses its buffer, finish only the reproducible offline and permitted live evaluation and record its scope. When testing is incomplete, say which acceptance evidence remained unavailable. Preserve the verified exports throughout the pilot.
