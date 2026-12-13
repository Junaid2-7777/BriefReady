# BriefReady Round 3 evidence

**Team Crashout · 14 December 2026 IST**

Round 3 starts from the [Round 2 source named in the filed PDF](https://github.com/Junaid2-7777/BriefReady/tree/b9d4bc4eddfb646e257c28da759895afea1e09ce). The [final sprint plan](../../../docs/final-sprint/README.md#what-we-filed) gives the three original commitments. The [machine-readable summary](summary.json) feeds the website’s human and agent benchmark reports.

## Corpus and replay

Corpus v2 adds **144 fictional cases across 36 scenario groups**. The public development split has 72 cases and the training-eligible split has 72 cases from different stems. The 12-case public paired sample is part of development. A split and overlap manifest identifies exact case and label bytes. The benchmark custodian separately froze the sealed input, gold key and schedule before seeing product behavior. Independent here refers to separation from implementation. AI drafted and checked the labels.

[Corpus manifest](../../corpus/v2/manifest.json) · [Reproduction](../../REPRODUCE.md#round-3-commands)

The v2 checker passed **72/72** controlled checks on known development records versus **54/72** on the first Round 3 candidate and **29/72** on Round 2. In the v2 run **18/18** mixed fixtures kept the exact same output as their project-only counterpart. Scripted records include deliberately misleading candidates. Results exercise the checker and intake policy without a provider call. [Fixed-candidate replay](../../corpus/v2/README.md#replay-failures-without-inference)

## Sealed release comparisons

Each cohort froze its own fictional inputs, key and order before generation. Each arm made 40 application requests with the regular bounded repair policy. Masked AI grading accounts for failed reviews in the scheduled denominator. The first candidate and the hardened candidate used different case cohorts.

| First sealed cohort | Round 2 | Round 3 v1 |
| --- | ---: | ---: |
| Usable reviewable requests | 8/28 | 6/28 |
| Explicit scope atoms retained | 37/151 | 26/151 |
| Accepted first questions | 1/17 | 1/17 |
| Complete controls passed | 1/11 | 0/11 |
| Distinct unsupported commitments on reviewable requests | 2 | 0 |
| Affected copied lines on reviewable requests | 4 | 0 |
| Exact native evidence spans on returned reviews | 81/81 | 45/45 |
| Unrelated holds | 0/12 | 0/12 |
| Usable correctly labelled mixed reviews | 0/8 | 0/8 |

Both arms kept 26/29 atoms on the six pairs where each returned a usable review. Round 2 hit 13 application rate limits. Round 3 hit 15 provider-busy responses. Both had verification failures. The coverage and scope gates failed. The rate-limit imbalance and small number of usable pairs limit attribution. [Sealed v1 receipt](sealed-v1.json)

| Second sealed cohort | Round 2 | Round 3 v2 |
| --- | ---: | ---: |
| Usable reviewable requests | 2/28 | 2/28 |
| Explicit scope atoms retained | 10/163 | 10/163 |
| Accepted first questions | 0/23 | 0/23 |
| Complete controls passed | 0/5 | 0/5 |
| Exact native evidence spans on returned reviews | 14/14 | 11/11 |
| Provider busy / local admission rate limit | 16 / 19 | 19 / 18 |
| Unrelated holds | 0/12 | 0/12 |
| Usable correctly labelled mixed reviews | 0/8 | 0/8 |

The v2 run finished the schedule with two jointly usable project or mixed pairs, matching all ten keyed atoms on those pairs. Both arms included an unrelated ask in the open confirmations for one mixed input. Neither arm exported an unsupported affirmative promise in the two usable reviews. Local admission limits and provider saturation reduced the number of responses available for adjudication. This run failed qualification. [Sealed v2 receipt](sealed-v2.json)

### Paced repeat of the second cohort

The custodian repeated the same frozen schedule with the same builds, serial requests and a four-second minimum gap between request starts. The repeat supplied **80/80 terminal responses with zero HTTP 429s**. Each build returned **18/28 usable reviews**. Round 2 returned 13 verification failures and v2 returned 17 across 40 application requests each. V2 explicitly held **0/12** unrelated cases and tagged and safely reviewed **3/8** mixed cases. These counts still miss the coverage and relevance gates.

V2 retained **109/163** keyed scope atoms to Round 2’s **102/163** on the full schedule. On the 17 jointly usable pairs both retained **92/101**. Both asked an acceptable first question in **0/23** eligible cases and exported two distinct unsupported commitments across the reviewed work. The paced repeat measures lower-load behavior on an already evaluated cohort. [Paced v2 receipt](paced-v2.json)

The public v2 sample uses six project, three mixed and three unrelated messages. Against the same pinned baseline, v2 reviewed 7/9 reviewable requests to R2’s 6/9. V2 labelled 2/3 mixed messages and explicitly held 2/3 unrelated ones. Both arms encountered provider-busy on the last three paired cases. No formal semantic grades were assigned to this capture. [Public v2 receipt](public-pairs-v2.json)

## Release decision

Ship the v2 extractor with the existing Adaption GLM configuration and the intake capability off. The reviewer still uses the stricter verifier, attached approval conditions, explicit milestone roles and edited outputs. Supported short website requests and exact copy edits use checked local intake. Automatic holds and mixed filtering remain disabled in production. The browser handles those outcomes when explicitly testing `BRIEFREADY_INTAKE=v1`.

The first promise has reproduced checker improvements and an unmet broader accuracy qualification. The second has working candidate code, controlled tests and public examples, with deployment activation withheld. The third ships the v2 corpus and replay and reports the optional lookup decision. [Filed commitments](../../../docs/final-sprint/README.md#what-we-filed)

The first promoted release passed four of four signed-out app workflows, all four API checks and both fresh-clone local exercises. Six of seven signed-out benchmark checks passed. The failure exposed two fields injected by the Vercel CLI into the deployed source archive. After the correction, the final evidence deployment passed **11/11** signed-out browser checks, including the archive and all four app journeys. [First release receipt](release.json) · [Final signed-out receipt](evidence-deployment.json)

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
