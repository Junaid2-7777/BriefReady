# Opt-in bank holiday check · 14 December 2026

The [integrated pilot](../../../docs/final-sprint/LOOKUP-INTEGRATION.md) passed the local release checks on [3b2f00e](https://github.com/Junaid2-7777/BriefReady/tree/3b2f00e8722ffc149fae1af299314f78cda13c3f) in guarded mode. This study follows the [earlier command-line evaluation](../2026-12-14-round3/holiday-pilot.json). The [integrated receipt](receipt.json) includes the fixture digest, controlled outcomes, disabled baseline and both live observations.

| Check | Result |
| --- | --- |
| Matches, jurisdiction, coverage and freshness | 6/6 |
| Suppressed actions without publisher traffic | 4/4 |
| Controlled faults with the review still usable | 4/4 |
| Identical rendered and copied outputs at the same revision | 9/9 |
| Signed-out production-build observations with the live publisher | 2/2 |
| Model attempts across the disabled baseline and live checks | 0 |

The controlled browser tests compare three checked reviews with three calendar outcomes each. The mixed, conditional and client-owned fixtures use injected review records. The live check instead ran the real local website review path with “I want a good website”. The disabled baseline and both enabled observations produced the same digest across the rendered and copied brief, checklist and questions.

The [GOV.UK calendar](https://www.gov.uk/bank-holidays) and [structured feed](https://www.gov.uk/bank-holidays.json) agreed that 28 December 2026 is a substitute day for Boxing Day in England and Wales. The application checked the feed at 03:26:42 and 03:26:45 UTC on 14 December. These observations came from separate local server processes and browser sessions within seconds of one another. They cover one selected date and region. Hosted access requires its own check.

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). See the [publisher terms](https://www.gov.uk/help/terms-conditions). The server sends no request text, customer details, date or region to the publisher. It filters one fixed calendar locally, caches approved calendar fields and a validator for 15 minutes, and withholds expired results when revalidation fails. All displayed results stay outside scope and copy actions.

## Reproduce

Use Node 24 and Chromium with the repository at the revision above. No model key is necessary. In the first PowerShell terminal, run the controlled adapter tests and start a disabled production build.

```powershell
npm ci
npx playwright install chromium
node --test tests/bank-holidays.test.ts
npm run build
$env:BRIEFREADY_INTAKE = 'guarded'
$env:BRIEFREADY_BANK_HOLIDAYS = '0'
node server.ts
```

In a second terminal, run the controlled browser cases and disabled baseline.

```powershell
$env:BRIEFREADY_LIVE_URL = 'http://127.0.0.1:4173'
$env:BRIEFREADY_CALENDAR_CHECK = 'disabled'
npx playwright test e2e/bank-holidays.spec.ts
```

For a real publisher check, stop the first server, set `$env:BRIEFREADY_BANK_HOLIDAYS = '1'` and run `node server.ts` again. In the second terminal, use the following command. Restart the server between observations to avoid reusing a cached result. Set `BRIEFREADY_CALENDAR_RECEIPT` to a new output file for each observation if a JSON capture is needed.

```powershell
$env:BRIEFREADY_CALENDAR_CHECK = 'enabled'
npx playwright test e2e/bank-holidays.spec.ts --grep "signed-out local website review"
```

The live assertion depends on the publisher retaining this historical entry. The fixture checks remain reproducible when official coverage changes.
