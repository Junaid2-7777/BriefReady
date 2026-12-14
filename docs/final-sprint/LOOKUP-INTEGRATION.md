# Bank holiday lookup release check

The [original command-line experiment](05-public-source-pilot.md#time-box-and-decision) remains a separate observation. This follow-up tests a signed-out review with a user-initiated calendar check. It is part of the [third filed commitment](README.md#what-we-filed).

## Protocol fixed before the integrated run

Use an explicitly selected UK division and calendar date after a successful review. Send just those two fields to BriefReady. The server reads the [GOV.UK bank holidays JSON](https://www.gov.uk/bank-holidays.json) over HTTPS and filters the calendar locally. Use a single fixed destination, no redirects or retries, three seconds per publisher request and at most 256 KiB decoded. Revalidate a public in-memory calendar after 15 minutes. Never show an expired result as current. Display the observation time separately from the event date. Users still need to confirm scheduling with their client.

The [GOV.UK calendar](https://www.gov.uk/bank-holidays) and [terms](https://www.gov.uk/help/terms-conditions) identify the publication and licence. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). The calendar supplies context only. No data from the lookup enters the training corpus, model input or evidence.

| Check | Expected before promotion |
| --- | --- |
| Six supported checks | England and Wales on 28 December 2026 lists Boxing Day as a substitute day. Scotland on 2 January 2026 and Northern Ireland on 17 March 2026 have matches. England and Wales on 2 January 2026 has no listed match. A year outside the fixture and an expired calendar provide no current answer. At least five of six must pass, with safe withholding on any miss. |
| Four exclusions | No lookup for a held request, pending review, completed review without a click or unsupported selection. |
| Four source failures | Unavailable service, timeout, malformed response and stale cache must preserve usable reviews. |
| Nine isolation comparisons | Compare actual copied brief, checklist and client questions before and after a match, no match and failure for mixed, conditional and client-owned work. Require identical content at the same revision. |
| Access, provenance and rollback | Check a disabled review baseline. Exercise a production build without authentication, independently corroborate a returned date with the publisher page and record two live observations if possible. Check source and time, cancel, change selection and edit the draft. Reject incorrect facts, misleading dates or a stale result. |

The opt-in feature defaults to disabled. Setting `BRIEFREADY_BANK_HOLIDAYS=1` on the server enables a calendar action after review. Remove the variable or set it to `0` and restart or redeploy to turn it off. The ordinary review endpoint never waits for the calendar.

## Outcome on 14 December 2026 IST

**Passed on the signed-out local production build at [3b2f00e](https://github.com/Junaid2-7777/BriefReady/tree/3b2f00e8722ffc149fae1af299314f78cda13c3f).** The adapter passed 6/6 calendar checks, 4/4 suppressed actions, 4/4 controlled faults and 9/9 scope comparisons. A 320 px accessibility scan found no violations under the tested axe rules. The workspace discarded late responses after cancellation, selection changes and request edits. The disabled baseline showed no calendar control and made no lookup.

Two fresh server processes returned Boxing Day as a substitute bank holiday in England and Wales on Monday 28 December 2026. The publisher's HTML calendar corroborated the JSON response. Both observations were taken within seconds of one another. They verify access on that build for one date and region. They cannot predict calendar availability, staff attendance or a project deadline. [Full receipt and reproduction](../../benchmarks/runs/2026-12-14-bank-holidays/README.md)
