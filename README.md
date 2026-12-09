# BriefReady

BriefReady turns a raw client request into an editable project brief, a builder checklist, and ranked questions to ask before quoting. Each reviewed commitment links to the client’s words. Team Crashout built it for CodeElite Pune Round 2.

[Open BriefReady](https://briefready.junaidahamed.cv) · [Go straight to the app](https://briefready.junaidahamed.cv/app) · [Round 1 proposal](docs/02-round-1-proposal/BriefReady_Round1_Crashout.pdf) · [Execution roadmap](docs/07-execution/README.md)

## Try the review

1. Paste a client request or load **Class booking**. Press **Review request**. Try “I want a good website” to see how BriefReady separates the requested website from the decisions that affect its quote.
2. Open **View source** on a scope record. BriefReady highlights the quoted words in their original clause. Where a clause supports multiple records, open its related scope list.
3. Read **Ask first**. Open **Why this is open** to see the affected work. Some decisions have two hypothetical experiences you can expand.
4. Open the pencil on a scope record and edit its working wording or mark it to be confirmed. A change like `12 pages` to `20 pages` keeps the new quantity in the brief’s user notes. Use **Restore wording** to reinstate the checked value.
5. Open **Brief**, **Checklist**, or **Questions** to copy the current projection or one question. If the browser denies clipboard access, select and copy the plain text BriefReady opens below the review.
6. For the booking example, press **Edit request**, append `Only staff can confirm a place.`, and run a fresh review. Instant reservation conflicts with the new source clause. Capacity, photos and the launch payment exclusion still apply.

## Run locally

Use Node.js 24 and npm. Copy `.env.example` to `.env` if you do not already have one, then set an Adaption API key. The key is read by the Node service only.

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5173> for the landing page or <http://127.0.0.1:5173/app> for the review workspace. For a local production build, run `npm run build` and `npm start`, then open <http://127.0.0.1:4173>. `GET /api/health` checks configuration without making an inference call.

```sh
npm run typecheck
npm test
npm run test:replay
npm run test:mutations
npx playwright install chromium
npm run test:e2e
```

The unit suite, controlled browser tests, replay, and mutation checks run without a provider key. Set `BRIEFREADY_LIVE_URL` to run `e2e/live.spec.ts` against a live instance. That suite submits synthetic requests and uses provider credits. The [extractor development kit](docs/07-execution/model-development/README.md) contains the synthetic training seed, a separate intake evaluation, and commands for previewing and running a comparison.

## How it works

```mermaid
flowchart LR
    A[Client message] --> B[Node review endpoint]
    B --> L[Short website intake]
    B --> C[Adaption structured candidates]
    L --> D
    C --> D[Quote and clause checks]
    D --> E[Commitment and compatibility checks]
    E --> F[Checked review]
    F --> G[Brief, checklist and questions]
    H[Attributed edits] --> G
```

The React view submits one immutable revision to `POST /api/reviews`. BriefReady recognizes a bounded set of short, explicit website requests and reviews them on the server with zero inference calls. It preserves phrases such as “good” and “soon” as open decisions and asks about the website’s goal before narrower discovery. Fuller requests go through Adaption structured extraction and local schema validation. Both paths use the same source offsets and review model. For eligible Adaption extraction or verification failures, the service can make one fresh attempt within the same deadline. The browser derives and copies all outputs from the checked review and its attributed edits.

The deployment uses Vite, React and Node on Vercel. The qualified runtime uses Adaption `glm-5.3-flash` with explicit reasoning effort `none`. [Runtime API](src/server/api.ts) · [Verification](src/core/verify.ts) · [Exports and edits](src/core/projections.ts) · [Original build contract](docs/07-execution/build-contract.md)

## Privacy and limits

When a review uses Adaption AI, the server sends the submitted text and requests `store: false`. Short requests recognized by the server stay within BriefReady. BriefReady stores reviews in tab memory. Refreshing the page clears the working review. The app returns bounded operational metadata and keeps input and model response bodies out of its own logs. Review only text you are authorised to share with the processors. [Provider API](https://docs.adaptionlabs.ai/api/resources/chat/subresources/completions/methods/create)

BriefReady can miss explicit work when the extractor omits it, and the language checks cover a bounded set of patterns. Complex or contradictory requests may produce an open record or a retry. Verify scope against the original before quoting. Errors keep the input editable. When an app or edge limit is reached, the page keeps the request and shows when the retry becomes available.

The review endpoint accepts same-origin browser submissions and headerless JSON clients. It checks request media types, bounds the streamed body and stops slow uploads. The app defaults to 30 accepted reviews per minute per client address within a warm instance, 180 review or repair starts per minute per warm instance, and 8 concurrent reviews. Vercel separately limits `POST /api/reviews` to 120 requests per minute per IP in each edge region. Addresses can be shared, and instance counters are ephemeral. [.env.example](.env.example)

## Delivery and evidence

- [Benchmark catalog, full results, regression witnesses and reproduction](benchmarks/README.md)
- [December 9 scope and workflow audit, including fixed-candidate and live Adaption results](benchmarks/runs/2026-12-09-audit/summary.json)
- [Round 2 release notes](docs/08-release/README.md)
- [Offline and public development evaluation](docs/08-release/evidence/evaluation.md)
- [App polish and hardening audit](docs/09-app-audit/README.md)
- [Canva brand guide and downloadable logos](branding/README.md)
- [Round 3 declarations and submission procedure](docs/07-execution/event-playbook.md)

BriefReady is licensed under the [GNU General Public License, version 3](LICENSE). See the [release notes](docs/08-release/README.md#provenance) for dependency, tool and evidence disclosures.
