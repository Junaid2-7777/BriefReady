import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { buildProjectContext, pagePurpose, repositoryUrl } from './project-reference.ts';

export const benchmarkArchivePath = '/benchmarks/agent.json';

const guideSources = {
  overview: 'benchmarks/README.md',
  history: 'benchmarks/HISTORY.md',
  improvements: 'benchmarks/IMPROVEMENTS.md',
  metrics: 'benchmarks/METRICS.md',
  fixtures: 'benchmarks/FIXTURES.md',
  reproduction: 'benchmarks/REPRODUCE.md',
  trainedExtractorStudy: 'benchmarks/runs/2026-12-08-adaption/README.md',
  frozenRubric: 'benchmarks/runs/2026-12-08-adaption/rubric.md',
} as const;

const historicalSources = {
  round2ProductAudit: 'benchmarks/runs/2026-12-09-audit/summary.json',
  round2ProductAuditRelease: 'benchmarks/runs/2026-12-09-audit/release.json',
  scriptedReplay: 'docs/08-release/evidence/evaluation-replay.json',
  injectedFaults: 'docs/08-release/evidence/mutations.json',
  publicCandidateReplay: 'docs/08-release/evidence/public-candidate-replay.json',
  reservationFollowUp: 'docs/08-release/evidence/reservation-follow-up.json',
  sealedScoreReceipt: 'docs/08-release/evidence/sealed-round2-receipt.json',
} as const;

const browserSources = {
  booking: 'docs/08-release/evidence/live-booking.json',
  fixedMicrojob: 'docs/08-release/evidence/live-microjob.json',
  vagueWebsite: 'docs/08-release/evidence/live-vague-website.json',
} as const;

const trainedExtractor = 'benchmarks/runs/2026-12-08-adaption';
const websiteRelease = 'benchmarks/runs/2026-12-08-release/website-purpose.json';
const round3 = 'benchmarks/runs/2026-12-14-round3';
const requestIntake = 'benchmarks/runs/2026-12-14-request-intake';
const qualification = 'benchmarks/runs/2026-12-14-routed-qualification';
const scopeRetention = 'benchmarks/runs/2026-12-14-scope-retention';
const qualityFollowUp = 'benchmarks/runs/2026-12-14-quality-follow-up';
const releaseEvidenceSource = `${qualification}/release-evidence.json`;
const benchmarkModulePaths = new Set([
  `/${trainedExtractor}/summary.json`, `/${websiteRelease}`, `/${round3}/summary.json`, `/${requestIntake}/summary.json`, `/${qualification}/summary.json`,
  `/${releaseEvidenceSource}`, `/${scopeRetention}/summary.json`, `/${qualityFollowUp}/summary.json`,
  `/${qualityFollowUp}/publication.json`,
]);

type Json = null | boolean | string | number | Json[] | { [key: string]: Json };
type PublicRun = { checks: Record<string, Json>[] } & Record<string, Json>;

function parseBrowserReceipt(text: string): Json {
  const sourceIds = new Map<string, string>();
  return JSON.parse(text, (key: string, value: Json) => {
    if ((key !== 'id' && key !== 'sourceId') || typeof value !== 'string' ||
        !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(value)) return value;
    const alias = sourceIds.get(value) ?? `synthetic-source-${sourceIds.size + 1}`;
    sourceIds.set(value, alias);
    return alias;
  }) as Json;
}

async function serializeBenchmarkArchive(root: string): Promise<string> {
  const read = (source: string) => readFile(resolve(root, source), 'utf8');
  const json = async (source: string) => JSON.parse(await read(source)) as Json;
  const publicRuns = 'docs/08-release/evidence/public-runs.json';
  const plainComparison = 'docs/08-release/evidence/validation-plain-comparison.json';
  const [releaseEvidence, publication] = await Promise.all([
    json(releaseEvidenceSource), json(`${qualification}/release.json`),
  ]);
  const [scopeSummary, scopePublicRouting, scopeVerifier, scopeHoldout, semanticHoldout, scopePublication] = await Promise.all([
    json(`${scopeRetention}/summary.json`), json(`${scopeRetention}/public-routing.json`),
    json(`${scopeRetention}/controlled-verifier.json`), json(`${scopeRetention}/holdout.json`), json(`${scopeRetention}/holdout-semantic.json`),
    json(`${scopeRetention}/publication.json`),
  ]);
  const [qualitySummary, qualityHoldout, standaloneHoldout, guardedHoldout, assistIntakeHoldout, qualityIntake,
    mixedNominations, qualityVerifier, qualityLaterVerifier, qualityOwnership, inlineRestrictions,
    qualityPublicWitnesses, qualityPublication, unifiedIntakeHoldout, datedDeliveryControls, guardedThroughput,
    closedJobHoldout, contextualConfirmation, precisionControls, targetedFollowUp, structuralControls, structuralHoldout,
    qualifiedGrantControls, qualifiedGrantHoldout, questionCompletenessControls, fallbackRelevanceHoldout,
    followUpRelevanceHoldout, standaloneBypassHoldout, mixedContextRecoveryHoldout, linearIntakeRouting] = await Promise.all([
    json(`${qualityFollowUp}/summary.json`), json(`${qualityFollowUp}/holdout.json`), json(`${qualityFollowUp}/standalone-holdout.json`),
    json(`${qualityFollowUp}/guarded-release-holdout.json`), json(`${qualityFollowUp}/assist-intake-holdout.json`),
    json(`${qualityFollowUp}/intake-controls.json`), json(`${qualityFollowUp}/mixed-nomination-controls.json`),
    json(`${qualityFollowUp}/verifier-controls.json`),
    json(`${qualityFollowUp}/post-pin-controls.json`), json(`${qualityFollowUp}/ownership-controls.json`),
    json(`${qualityFollowUp}/inline-restriction-controls.json`),
    json(`${qualityFollowUp}/public-witnesses.json`), json(`${qualityFollowUp}/publication.json`),
    json(`${qualityFollowUp}/guarded-unified-intake-holdout.json`),
    json(`${qualityFollowUp}/dated-delivery-controls.json`), json(`${qualityFollowUp}/guarded-throughput-controls.json`),
    json(`${qualityFollowUp}/guarded-closed-job-holdout.json`),
    json(`${qualityFollowUp}/contextual-intake-confirmatory-holdout.json`),
    json(`${qualityFollowUp}/guarded-precision-controls.json`),
    json(`${qualityFollowUp}/release-follow-up-targeted-holdout.json`),
    json(`${qualityFollowUp}/guarded-structural-controls.json`),
    json(`${qualityFollowUp}/structural-follow-up-holdout.json`),
    json(`${qualityFollowUp}/qualified-grant-controls.json`),
    json(`${qualityFollowUp}/imperative-polarity-holdout.json`),
    json(`${qualityFollowUp}/question-completeness-controls.json`),
    json(`${qualityFollowUp}/same-call-relevance-fallback-holdout.json`),
    json(`${qualityFollowUp}/same-call-relevance-follow-up-holdout.json`),
    json(`${qualityFollowUp}/standalone-bypass-holdout.json`),
    json(`${qualityFollowUp}/mixed-context-recovery-holdout.json`),
    json(`${qualityFollowUp}/linear-intake-routing-controls.json`),
  ]);
  const [qualificationSummary, qualificationHoldout, onePassHoldout, qualificationControls, browserPilot, hostedPilot] = await Promise.all([
    json(`${qualification}/summary.json`),
    json(`${qualification}/holdout.json`),
    json(`${qualification}/holdout-one-pass.json`),
    json(`${qualification}/controlled.json`),
    json('benchmarks/runs/2026-12-14-bank-holidays/receipt.json'),
    json('benchmarks/runs/2026-12-14-bank-holidays/release.json'),
  ]);
  const [intakeSummary, controlled, freshHoldout, intakeCorpus, initial, panelB, panelBReplay] = await Promise.all([
    json(`${requestIntake}/summary.json`),
    json(`${requestIntake}/controlled.json`),
    json(`${requestIntake}/fresh-holdout.json`),
    json('benchmarks/corpus/v3/manifest.json'),
    json(`${requestIntake}/targeted-receipt.json`),
    json(`${requestIntake}/targeted-b-receipt.json`),
    json(`${requestIntake}/targeted-b-replay.json`),
  ]);
  const [round3Summary, holidayPilot, round3Corpus, sealedV1, sealedV2, pacedV2, publicPairsV2, round3Release] = await Promise.all([
    json(`${round3}/summary.json`),
    json(`${round3}/holiday-pilot.json`),
    json('benchmarks/corpus/v2/manifest.json'),
    json(`${round3}/sealed-v1.json`),
    json(`${round3}/sealed-v2.json`),
    json(`${round3}/paced-v2.json`),
    json(`${round3}/public-pairs-v2.json`),
    json(`${round3}/release.json`),
  ]);
  const [projectContext, catalog, repositorySize, guides, historical, browser, summary, caseOutcomes, scoringKeys,
    websitePurposeRelease, publicLedger, plainScore] = await Promise.all([
    buildProjectContext(root),
    json('benchmarks/catalog.json'),
    json('benchmarks/repository-size.json'),
    Promise.all(Object.entries(guideSources).map(async ([id, source]) => [id, { source, markdown: await read(source) }] as const)),
    Promise.all(Object.entries(historicalSources).map(async ([id, source]) => [id, { source, data: await json(source) }] as const)),
    Promise.all(Object.entries(browserSources).map(async ([id, source]) => [id, { source, data: parseBrowserReceipt(await read(source)) }] as const)),
    json(`${trainedExtractor}/summary.json`),
    json(`${trainedExtractor}/cases.json`),
    json(`${trainedExtractor}/scoring-keys.json`),
    json(websiteRelease),
    json(publicRuns) as Promise<{ pricing: Json; runs: PublicRun[] }>,
    json(plainComparison) as Promise<{ reviewer: Json; grading_basis: Json; run: Json; score: Json; observations: Record<string, Json>[] }>,
  ]);

  return JSON.stringify({
    'what is this page?': pagePurpose,
    schemaVersion: 1,
    format: 'briefready-benchmark-archive',
    humanPage: '/benchmarks',
    repository: repositoryUrl,
    scope: 'Public project context, implementation, history and source materials, followed by the benchmark catalog, guides, studies and historical evidence. Repository-relative paths start at the checkout root.',
    projectContext,
    catalog,
    repositorySize,
    documents: Object.fromEntries(guides),
    studies: {
      releaseEvidence: { report: releaseEvidence, publication },
      qualityFollowUp: {
        summary: qualitySummary, holdout: qualityHoldout, standaloneHoldout, guardedHoldout, assistIntakeHoldout, unifiedIntakeHoldout,
        intakeControls: qualityIntake, mixedNominationControls: mixedNominations,
        verifierControls: qualityVerifier, laterVerifierControls: qualityLaterVerifier, ownershipControls: qualityOwnership,
        inlineRestrictionControls: inlineRestrictions, publicWitnesses: qualityPublicWitnesses, datedDeliveryControls,
        guardedThroughput, closedJobHoldout, contextualConfirmation, precisionControls, targetedFollowUp, structuralControls, structuralHoldout,
        qualifiedGrantControls, qualifiedGrantHoldout, questionCompletenessControls, fallbackRelevanceHoldout, followUpRelevanceHoldout,
        standaloneBypassHoldout, mixedContextRecoveryHoldout, linearIntakeRouting,
        publication: qualityPublication,
      },
      scopeRetention: {
        summary: scopeSummary, publicRouting: scopePublicRouting, controlledVerifier: scopeVerifier,
        initialHoldout: scopeHoldout, semanticHoldout, publication: scopePublication,
      },
      trainedExtractor: { summary, caseOutcomes, scoringKeys },
      websitePurposeRelease,
      round3: {
        summary: round3Summary, holidayPilot, corpus: round3Corpus, sealedV1, sealedV2, pacedV2, publicPairsV2, release: round3Release,
      },
      requestIntake: {
        summary: intakeSummary, controlled, freshHoldout, corpus: intakeCorpus,
        targeted: { initial, panelB, panelBReplay },
      },
      qualification: {
        summary: qualificationSummary, twoStageHoldout: qualificationHoldout, onePassHoldout,
        controlled: qualificationControls, browserPilot, hostedPilot,
      },
    },
    historicalEvidence: {
      ...Object.fromEntries(historical),
      browserChecks: Object.fromEntries(browser),
      publicRuns: {
        source: publicRuns,
        data: {
          pricing: publicLedger.pricing,
          runs: publicLedger.runs.map(({ checks, ...run }) => ({
            ...run,
            checks: checks.map(({ outputRef: _captureId, ...check }) => check),
          })),
        },
      },
      plainPromptComparison: {
        source: plainComparison,
        data: {
          reviewer: plainScore.reviewer,
          gradingBasis: plainScore.grading_basis,
          run: plainScore.run,
          observations: plainScore.observations.map(({ output_ref: _captureId, ...observation }) => observation),
          score: plainScore.score,
        },
      },
    },
  }, null, 2) + '\n';
}

export function benchmarkArchive(): Plugin {
  let root: string;
  return {
    name: 'briefready-benchmark-archive',
    configResolved(config) { root = config.root; },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        let url: URL;
        let pathname: string;
        try {
          url = new URL(request.url ?? '/', 'http://localhost');
          pathname = decodeURIComponent(url.pathname).replaceAll('\\', '/');
        } catch {
          response.writeHead(400).end('Invalid URL');
          return;
        }
        if (pathname === '/benchmarks' || pathname === '/benchmarks/') {
          request.url = `/benchmarks.html${url.search}`;
          return next();
        }
        if (pathname !== benchmarkArchivePath) {
          const sourceModule = benchmarkModulePaths.has(pathname) && url.searchParams.has('import');
          const rawSource = pathname.startsWith('/benchmarks/') || (pathname.startsWith('/@fs/') && pathname.includes('/benchmarks/'));
          if (rawSource && !sourceModule) {
            response.writeHead(404).end();
            return;
          }
          return next();
        }
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          response.writeHead(405, { Allow: 'GET, HEAD' }).end();
          return;
        }
        try {
          const archive = await serializeBenchmarkArchive(root);
          response.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': Buffer.byteLength(archive),
            'Cache-Control': 'no-store',
          }).end(request.method === 'HEAD' ? undefined : archive);
        } catch (error) {
          next(error);
        }
      });
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: benchmarkArchivePath.slice(1), source: await serializeBenchmarkArchive(root) });
    },
  };
}
