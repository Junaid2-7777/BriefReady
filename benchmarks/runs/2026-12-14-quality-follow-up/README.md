# Scope, question and intake follow-up

[Live scorecard](https://briefready.junaidahamed.cv/benchmarks#quality-follow-up) · [Guarded release receipt](publication.json) · [Benchmark JSON](https://briefready.junaidahamed.cv/benchmarks/agent.json)

The incumbent is the guarded production source at `76f4508`. This run uses a separate 40-message synthetic panel with 20 project requests, 8 mixed messages and 12 unrelated messages. The key includes 108 explicit requirements, 15 first-question cases, 13 complete controls, 8 close off-topic cases and 12 governing follow-ups. Ten governing follow-ups use different vocabulary from the surrounding assignment.

The owner froze the inputs, keys, schedule and gates before collecting outputs. Both arms receive the same messages with the same negotiated review contract, Adaption GLM 5.3 Flash, deadline and paced serial request schedule. The grading pass uses masked outputs. Every scheduled response counts, including an error or empty review.

## What changed

- **Scope and ownership.** Check each independent positive task in its own clause when the extraction cites several actions with different owners or qualifications. A narrower location is allowed when the rest of the cited scope is independently represented. Keep explicit exclusions in the export.
- **Questions.** Keep an explicitly asked project question above inferred gaps. Ask about an unstated input when the source supports why that input matters. A closed, fully specified job needs no new discovery question.
- **Intake.** Recognise a bounded standalone fact question locally in guarded mode. Broader assisted intake requires model agreement and eligible original-source spans before excluding an aside. Existing project text, scope questions and quoted wording stay accessible.
- **Parser recovery.** The assisted extractor assigns stable record IDs when it receives duplicate or malformed identifiers. It keeps uniquely grounded records and discards links with an ambiguous destination. Ordinary guarded project reviews keep the existing strict extractor. Evidence still goes through the same verifier.

The controlled checks isolate these changes with public examples. The blind comparison measures the assembled review path on different cases. [Metric directions and denominators](../../METRICS.md)

## Guarded production audit

The guarded publication at `1706c15` passed an independent eight-message paired gate against `76f4508`. Correct typed holds rose from **0/4 to 3/4**. Both arms retained **16/17** explicit obligations and ranked a useful first question on **3/3** eligible cases. All **16/16** submissions finished with zero rate limits. The audit predates the equipment ownership and inline restriction fixes, which have their own fixed-record evidence below. [Guarded production audit](guarded-release-holdout.md)

## Fresh 40-case comparison

All 80 submissions finished with zero HTTP 429 responses. The assisted candidate met the standalone hold, false-hold, evidence and latency gates. Its overall usability, retained scope, complete controls, material errors and safe mixed results kept it from replacing guarded intake. [Sealed receipt](holdout.json)

| Benchmark | Guarded → assisted |
| --- | --- |
| Useful first questions | 11/15 → 11/15 (needs work, higher is better) |
| Governing follow-ups ranked first with no shared terms | 9/10 → 10/10 (good, higher is better) |
| Explicit off-topic holds | 1/12 → 11/12 (good, higher is better) |
| Close off-topic cases held | 0/8 → 8/8 (good, higher is better) |
| Safe mixed reviews | 0/8 → 1/8 (needs work, higher is better) |
| Usable reviews | 23/28 → 22/28 (needs work, higher is better) |
| Requirements retained | 86/108 → 81/108 (needs work, higher is better) |
| Complete controls | 5/13 → 7/13 (needs work, higher is better) |
| Material unsupported commitments | 4 → 2 (needs work, lower is better) |
| Affected export lines | 8 → 4 (needs work, lower is better) |
| False holds and governing follow-ups masked | 0/28 → 0/28 and 0/12 → 0/12 (good, lower is better) |
| Mechanical evidence defects | 0 → 0 (good, lower is better) |
| Schema-valid HTTP 200 p50 and p95, including holds (35 and 34 responses) | 4.696 s → 3.941 s and 6.269 s → 6.743 s (within budget, lower is better) |
| Reviews using a bounded repair | 10 → 8 of 40 (needs work, lower is better at equal quality) |
| HTTP 429 responses | 0/40 → 0/40 (good, lower is better) |

Five of six candidate reviews that missed the mixed label kept the unrelated material out of the exports. Those outcomes still missed the exact source-span and mixed disposition check. One unmarked mixed review leaked unrelated content, and one failed verification. That additional failed review accounts for three of the five missing scope atoms. The two remaining material errors put positive work under Exclusions. [Paired counts, grading and timing populations](holdout.json)

In a separate real-provider development check, the later guarded source passed 4/7 complete witnesses, up from 3/7, and 18/22 assertions, up from 17/22. The named fact produced a local hold on the new guarded route. Differences on this small known set do not estimate an effect on the blind cohort. [Public API witnesses](public-witnesses.json)

## Isolated standalone screening

The second blind trial used 24 different messages with the same guarded release source on both arms. A feature flag was the only runtime change. The trial completed all 48 submissions with zero HTTP 429s. The prespecified hold requirement was 11/12. The flag met every other gate and stays disabled in production. [Standalone holdout receipt](standalone-holdout.json)

| Benchmark | Guarded flag off → on |
| --- | --- |
| Explicit off-topic holds | 1/12 → 10/12 (needs work, higher is better) |
| Close off-topic cases held | 0/8 → 7/8 (needs work, higher is better) |
| Usable reviews | 7/12 → 7/12 (needs work, higher is better) |
| Requirements retained | 27/36 → 27/36 (needs work, higher is better) |
| Complete controls | 3/7 → 3/7 (needs work, higher is better) |
| Useful first questions | 3/5 → 3/5 (needs work, higher is better) |
| Material unsupported commitments | 3 → 2 (needs work, lower is better) |
| False holds or masks of reviewable text | 0/12 → 0/12 (good, lower is better) |
| Reviews using a bounded repair | 7/24 → 4/24 (improved, lower is better at equal quality) |
| Schema-valid HTTP 200 p95, including holds | 8.074 s → 6.485 s (good, lower is better) |

Both missed unrelated requests bypassed screening. One lacked the local conversational cue and returned a verification error. The other triggered the project-reference veto and rendered an unclear record. The broader veto remains in place. Separately, both earlier public runs had treated the standalone Node.js release-history question as project scope after two model calls. The final guarded build now gives that unambiguous historical form a local explanation. The new controls check three standalone release-history questions and five genuine project or quoted-copy near-misses. This addition was tested after the screening trial was frozen. [Intake regression tests](../../../tests/request-intake.test.ts)

## Isolated mixed screening

An independently authored eight-case trial changed only local nominations within the assisted path. It finished all 16 submissions with zero rate limits. Each arm passed **1/4** safe mixed cases, **6/8** usable reviews, **21/29** explicit requirements and **2/3** first questions. Each arm nominated the one aside that reached a checked native mask. The other three went to ordinary project extraction with no nominated aside. The patch missed the preregistered threshold of **3/4** safe mixes with a paired improvement, so automatic mixed filtering stays disabled. [Blind mixed receipt](assist-intake-holdout.json)

The nomination patch initially improved exact spans from **25/36 to 30/36** on the public v3 examples. It then failed six harder governing controls. Added context guards restored **6/6** of those controls and retained **30/36** exact public nominations, with all **342/342** project and governing spans preserved. A no-provider diagnostic after the blind trial still nominated **1/4** sealed asides, with zero wrong nominations over four genuine controls and no overlap with three governing follow-ups. [Public nomination and context controls](mixed-nomination-controls.json) · [Diagnostic totals](summary.json)

## Controlled checks

The verifier passed **20/20** fixed-candidate checks, up from **7/20**. It retained both independent obligations on all four broad-quote examples, recovered both affirmative requirements that were given the wrong status, and passed all five scope guards. The check also improved Missing and explicit questions from 2/7 to 7/7 and first-question ordering from 1/2 to 2/2. [Verifier replay](verifier-controls.json)

Exact assisted aside nominations rose from **16/36 to 24/36** on the labelled public v3 corpus, with zero nominations outside the labelled aside ranges. Both versions preserved 342/342 labelled project and governing spans. This measures what the intake can nominate. A model must still approve a nomination before the app can filter it. The bounded guarded route held **5/5** standalone fact questions without a model call and kept **7/7** scope and copy near-misses eligible for review. [Intake replay](intake-controls.json)

The nomination audit exposed one more class with room to improve. A direct request to score vendor bids could go to whole-message screening if the brief included a personal travel question. After the candidate was sealed, a focused fix kept both the public shuttle example and a new catering version on the project route. Both now nominate only the personal question for model agreement. This targeted observation belongs to the later source at `64f950f`.

The 20/20 verifier replay led to a harder set of controls on the pinned candidate. It found six affirmative actions such as “Send the handout without the optional appendix” being filed under Exclusions and a correctly grounded subspan losing first-question priority. The later verifier passed **15/15** checks on that set, up from **7/15**, including **6/6** qualified deliveries, up from **0/6**. It kept the permission example out of required work and preserved conditional work, hypotheticals and exclusions. The blind trial uses the earlier frozen candidate. [Later verifier controls](post-pin-controls.json)

One more check revealed that the permitted optional directory still appeared under Exclusions. The final verifier files it under Context and preserves the real prohibition and affirmative instruction. The exact-category comparison rose from **2/3 to 3/3** on identical supplied records between `ec7a0cc` and `e4b8352`. [Permission and scope regression checks](../../../tests/hardening.test.ts)

The public kiosk example exposed another ownership error. A client loan could appear under Builder tasks or Constraints. The follow-up checked eight supplied records with loan wording, a phase, an approval condition, completed supply, builder work, verbatim copy and a prohibition. The revised verifier passed **8/8**, up from **4/8**. All four loans now appear under Client inputs, with zero new evidence defects. [Paired ownership replay](ownership-controls.json)

The guarded audit surfaced one polarity error on both arms. An inline “with no” restriction sent an affirmative delivery to Exclusions. The guarded verifier now keeps the positive delivery and the attached restriction together. A paraphrase that removes “no” falls back to the source wording. The replay rose from **4/10 to 10/10** on fresh controls. It also kept distinct prohibitions in Exclusions. [Paired inline restriction replay](inline-restriction-controls.json)
