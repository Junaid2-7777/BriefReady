# App polish and hardening audit

7 December 2026. This record covers the update to the live BriefReady workspace. The [Round 2 release and its comparison](../08-release/README.md) remain available as dated project evidence.

## Findings and fixes

| Area | Finding | Fix and verification |
| --- | --- | --- |
| Identity | The header and favicon still used the earlier identity. | The workspace uses the Folded B lockup, the approved badge and its Apple touch and ICO variants, and a 1200 × 630 share image. Brand fonts are served from the app. The compatibility SVG matches the approved badge byte for byte. [Brand assets](../../branding/README.md) |
| Evidence navigation | On long inputs, jumping to a quote could leave the quote and the return controls far apart. | The independent source pane keeps its controls in reach. The jump handles UTF-16 offsets, highlights the source, and keeps related records and the return path keyboard-accessible. |
| Recovery | Cancel could lose focus. A non-JSON limit response looked like a connection error. A malformed success response could blank the workspace. Oversized paste and example switching could lose draft text. | The UI retains the draft and validates review payloads before rendering. Cancel restores focus, rate limits show a retry time, a stalled submission has a client deadline, and an oversized paste leaves the draft intact. A previous draft can be restored after trying examples. |
| Scope and exports | Escaped quotes, a nearby approver, or a duplicate could distort a checked record and its copied form. | Evidence matching preserves original offsets, scopes ownership and qualifiers, and deduplicates matching commitments with the same context. Attributed edits retain the user’s wording and update the derived outputs. |
| Service protection | The previous instance-wide control gave no individual client budget. | The app bounds accepted reviews per client per warm instance and caps inference starts and concurrency. Vercel applies a looser edge limit to review submissions. Tests cover limits, expiry, and rejected requests that must leave the inference budget available. |
| Transport | Request metadata and response policies needed explicit verification. | The service checks browser origin, method, media type, encoding, byte count and upload time. Production applies a restrictive Content Security Policy, framing and MIME protections, and referrer and permissions policies. Review responses carry `Cache-Control: no-store`. |

## Review limits

- Up to 12,000 UTF-16 code units of input. The streamed JSON ceiling is 73,024 bytes, including room for escaped text. The default body deadline is 10 seconds.
- 30 accepted review starts per client per minute, 180 inference starts per minute and 8 concurrent reviews, all per warm application instance. The instance stores short-lived keyed client identifiers and uses a shared bucket when no trusted address is available.
- Vercel has one active rule for `POST /api/reviews`, set to 120 requests per minute per IP per edge region. Controlled tests exercise the application’s rejection path. The public edge limit was verified from the live configuration. [Vercel rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- One fresh extraction can follow an eligible shape or verification error. It consumes the same inference time budget and a second inference slot. Refusals, quota errors, timeouts and cancellations do not trigger another extraction. The hosted review function opts into abort signals for client disconnects. [Vercel cancellation](https://vercel.com/docs/functions/functions-api-reference#cancel-requests)

## Test evidence

- The controlled browser suite checks the main workflow and ten regressions. Chromium, Firefox and WebKit passed the 320 px review, source navigation and clipboard flow. The audit also checked intermediate and desktop widths, a 200%-equivalent layout, forced colors, and automated accessibility assertions in the covered states.
- A local admission stress run checked 9,600 decisions across 12 virtual rate windows. Each window admitted exactly 180 starts. A separate set of 56 simultaneous synthetic review requests admitted 8 and returned a retry interval to the other 48. After the admitted requests finished, the next one was accepted. Both checks used a mocked provider.
- The offline replay of 19 captured public candidate batches found zero invalid source spans across 67 evidence-bearing records. An isolated warm verification run against a synthetic 11,258-code-unit note with 32 candidates measured a median of 31 ms versus 273 ms on the Round 2 core, with 10 measured runs per core. The result measures the checker on that input.
- The separate live public-development run `development-2026-12-07-f8619807` completed 20 of 20 synthetic requests. Nineteen completed on the first inference and one recovered after invalid provider output. All 71 returned evidence spans matched their source text and enclosing clause. Successful request latency was 2.888 s at p50 and 4.433 s at p95. Capture summary SHA-256 `a034e620e69e02ca3a86ba96f1ed064269a4256fe68473659a4d810a8bd6ecd3`. To repeat a fresh run, use `npm run eval:public -- --run --baseline none --repair`. This uses provider credits.

Completion measures availability for the sampled requests. Model omissions and unsupported ways of expressing scope are still possible. The application limits operate per warm instance, edge enforcement operates per region, and shared connections can hit the same client budget. The browser engines and accessibility modes above describe the scope of the checks.
