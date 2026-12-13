# BriefReady Round 3 evidence

**Team Crashout · 14 December 2026 IST**

Round 3 starts from the [Round 2 source named in the filed PDF](https://github.com/Junaid2-7777/BriefReady/tree/b9d4bc4eddfb646e257c28da759895afea1e09ce). The [final sprint plan](../../../docs/final-sprint/README.md#what-we-filed) gives the three original commitments. The [machine-readable summary](summary.json) feeds the website’s human and agent benchmark reports.

## Corpus and replay

Corpus v2 adds **144 fictional cases across 36 scenario groups**. The public development split has 72 cases and the training-eligible split has 72 cases from different stems. The 12-case public paired sample is part of development. A split and overlap manifest identifies exact case and label bytes. The benchmark custodian separately froze the sealed input, gold key and schedule before seeing product behavior. Independent here refers to separation from implementation. AI drafted and checked the labels.

[Corpus manifest](../../corpus/v2/manifest.json) · [Reproduction](../../REPRODUCE.md#round-3-commands)

## Optional holiday lookup

The isolated command-line pilot fetched the fixed GOV.UK calendar feed for two explicit selections. Both returned Boxing Day on 28 December 2026, for England and Wales and for Northern Ireland. The checked source date is the event date. Observation times and feed bytes are tracked separately.

| Controlled check | Passed | Scheduled |
| --- | ---: | ---: |
| Match, no listed match, coverage and stale source | 6 | 6 |
| Suppressed without a valid opt-in selection | 4 | 4 |
| Unavailable, simulated timeout, bad shape and byte limit | 4 | 4 |
| Exact brief, checklist and question output after three isolated outcomes on three fixtures | 9 | 9 |

**Disposition** · The lookup stays outside the deployed review. The experiment proves the fixed adapter and scope isolation in a command-line session. Activation would require a signed-out browser integration and the remaining release checks.

[Pilot receipt](holiday-pilot.json) · [Publisher calendar](https://www.gov.uk/bank-holidays) · [Publisher feed](https://www.gov.uk/bank-holidays.json)
