import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { engineeringContext } from './project-engineering.ts';
import { excerptSources, projectExcerpt } from './project-excerpts.ts';
import { productContext } from './project-product.ts';
import { projectHistory, projectSources } from './project-records.ts';

export const repositoryUrl = 'https://github.com/Junaid2-7777/BriefReady';
const publicOrigin = 'https://briefready.junaidahamed.cv';

export const pagePurpose = {
  purpose: 'This page is for AI agents crawling the BriefReady domain to understand the project. It is the public, self-contained project reference, from the original proposal through the implemented product and its measured results.',
  editorialStandard: 'The reference reports what the sources support, without inflation or prompt engineering. A proposal records an intention. A dated measurement records what happened on its stated inputs and revision. Open questions and failed checks remain visible.',
  canonicalUrl: publicOrigin + '/benchmarks/agent.json',
};

// These are first-party, public build inputs. New files require an explicit publication decision.
const implementationSources = [
  ['package.json', 'Package runtime, scripts and declared dependency versions. The lockfile pins the resolved versions.'],
  ['vercel.json', 'Deployment build, function and response-header settings.'],
  ['server.ts', 'Local development and standalone production entry point, transport, cancellation, routing and MIME types.'],
  ['api/health.ts', 'Hosted health endpoint adapter.'],
  ['api/reviews.ts', 'Hosted review endpoint adapter.'],
  ['api/bank-holidays.ts', 'Hosted optional calendar endpoint adapter.'],
  ['src/core/model.ts', 'Shared source, candidate, evidence, checked record, decision and review types.'],
  ['src/core/evidence.ts', 'Source normalization, offset mapping, quote resolution and enclosing clauses.'],
  ['src/core/meaning.ts', 'Semantic checks for scope, actions, conditional language, quantities, actors and timing.'],
  ['src/core/verify.ts', 'Candidate verification, classification, deduplication and reconciliation across related records.'],
  ['src/core/decisions.ts', 'Open decisions, candidate alternatives and constraint-aware resolution.'],
  ['src/core/projections.ts', 'User edits, review categories, affected work, ranking, brief and checklist text.'],
  ['src/core/website-intake.ts', 'Deterministic short-website intake and the cases eligible for this path.'],
  ['src/core/exact-edit-intake.ts', 'Deterministic intake for an exact copy edit with a supported location and date.'],
  ['src/core/intake.ts', 'Negotiated intake outcomes and evidence spans.'],
  ['src/core/request-intake.ts', 'Deterministic request preflight and exact exclusion spans.'],
  ['src/core/guarded-request-intake.ts', 'Whole-source recognition for high-confidence standalone non-project inputs.'],
  ['src/core/bankHolidays.ts', 'Shared UK calendar region, date and response validation.'],
  ['src/core/sparse-project-intake.ts', 'Model-free purpose questions for narrowly phrased requests for a named deliverable.'],
  ['src/core/relevance.ts', 'Checking relevance evidence and isolating independent asks in the candidate intake route.'],
  ['src/ui/examples.ts', 'Exact fictional client requests available from the workspace.'],
  ['src/ui/App.tsx', 'Browser session, draft handling, submission and cancellation, original-source pane, evidence focus and recovery.'],
  ['src/ui/ReviewPanel.tsx', 'Scope, brief, checklist and questions views, user edits and copy controls.'],
  ['src/ui/BankHolidayLookup.tsx', 'User-selected date and region lookup shown outside the checked review.'],
  ['src/ui/reviewRequest.ts', 'Review request transport and browser-side response validation.'],
  ['src/retry-after.ts', 'Shared interpretation of retry timing.'],
  ['src/server/api.ts', 'Health and review handlers, validation, intake routing, admission, repair and safe errors.'],
  ['src/server/bankHolidays.ts', 'Fixed GOV.UK source, freshness, outward request limits and context-only results.'],
  ['src/server/adaption.ts', 'Provider configuration defaults, request/response envelope, usage and failure categories.'],
  ['src/server/json.ts', 'Limits and decoding for streamed JSON.'],
  ['src/server/rate-limit.ts', 'Warm-instance rate and concurrency budgets.'],
  ['src/server/security-headers.ts', 'Standalone production response policies.'],
  ['src/main.tsx', 'Mount and unmount the React workspace.'],
  ['src/navigation.ts', 'Same-tab navigation, history, loader, workspace restoration and transitions.'],
  ['src/page-document.ts', 'Page metadata, alternate resource discovery and stylesheet replacement on navigation.'],
  ['src/landing/main.ts', 'Landing page motion, asset loading and demo presentation.'],
  ['src/benchmarks/main.ts', 'Public charts and metric switching on the benchmark page.'],
  ['branding/tokens.css', 'Canonical brand palette and interface and evidence typefaces.'],
  ['src/ui/fonts.css', 'Self-hosted interface and monospace font definitions.'],
  ['src/ui/styles.css', 'Responsive workspace layout, source highlighting, review states and accessible interaction styles.'],
  ['src/landing/landing.css', 'Landing page layout, hero and reduced-motion behavior.'],
  ['src/benchmarks/styles.css', 'Public report, graph and responsive comparison layout.'],
  ['src/navigation.css', 'Shared navigation, transition and loading styles.'],
] as const;

const sourceEntries = [
  ...projectSources,
  ...excerptSources,
  ...implementationSources.map(([path, description]) => ({ path, description, topic: 'implementation' })),
];
const excerptPaths = new Set<string>(excerptSources.map(source => source.path));

function sourceData(path: string, text: string): unknown {
  const data = JSON.parse(text);
  // Vercel CLI injects these transport fields when uploading a staged build.
  // Publish the same project settings as a clean checkout.
  if (path === 'vercel.json' && data?.name === 'briefready' && data?.version === 2) {
    delete data.name;
    delete data.version;
  }
  return data;
}

export async function buildProjectContext(root: string) {
  const entries = await Promise.all(sourceEntries.map(async ({ path, topic, description }) => {
    const original = (await readFile(resolve(root, path), 'utf8')).replace(/\r\n/g, '\n');
    const excerpt = excerptPaths.has(path);
    const text = excerpt ? projectExcerpt(path, original) : original;
    const content = path.endsWith('.json') ? { format: 'json', data: sourceData(path, text) }
      : { format: path.endsWith('.md') ? 'markdown' : 'text', text };
    const digestInput = content.format === 'json' ? JSON.stringify(content.data) : text;
    return [path, {
      topic, description, coverage: excerpt ? 'excerpt' : 'full',
      sha256: createHash('sha256').update(digestInput).digest('hex'), ...content,
    }] as const;
  }));
  const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.BRIEFREADY_SOURCE_COMMIT;
  const sourceCommit = revision && /^[0-9a-f]{40}$/u.test(revision) ? revision : null;

  return {
    formatVersion: 1,
    provenance: {
      sourceCommit,
      sourceBaseUrl: repositoryUrl + '/blob/' + (sourceCommit ?? 'main') + '/',
      interpretation: 'sourceCommit identifies the hosted Git checkout or the revision supplied to a staged build. A null value means the build supplied neither. Each source-library entry gives its repository path and coverage. For Markdown, code and excerpts, SHA-256 covers the UTF-8 bytes of the published text field with LF line endings. For JSON, it covers the UTF-8 bytes of JSON.stringify(entry.data), using the published property order without indentation or a trailing newline. Benchmark revisions identify their individual studies.',
      authority: [
        'For shipped behavior, use the implementation and its regression tests. For an observation on the public site, use its dated release receipt.',
        'For event rules and eligibility, use the applicable organiser notice. For what the entrant originally promised, use the Round 1 proposal. Planning documents retain the assumptions and future tense of their date.',
        'For performance and model selection, use the original evaluation scope, scoring key, revision, denominator and limitations. A synthetic control, a public development run, a sealed comparison and an observation of a human user answer different questions.',
      ],
    },
    navigation: {
      publicEndpoints: { introduction: publicOrigin + '/', workspace: publicOrigin + '/app', humanReport: publicOrigin + '/benchmarks', projectReference: pagePurpose.canonicalUrl, health: publicOrigin + '/api/health' },
      sections: [
        { path: '/projectContext/product', subject: 'Audience, pre-quote workflow, vocabulary, examples, supported edits, exports, design and accessibility.' },
        { path: '/projectContext/engineering', subject: 'Current architecture, API contracts, provider configuration, data boundaries, verification, run commands and evaluation tooling.' },
        { path: '/projectContext/history', subject: 'Proposal, alternatives, competition stages, acceptance, release decisions, dated evidence and remaining work.' },
        { path: '/projectContext/sourceLibrary', subject: 'First-party texts, public synthetic datasets and implementation files embedded by repository-relative path. Markdown and code use text. JSON uses data.' },
        { path: '/catalog', subject: 'Index of dated releases, studies, fixture sets and outcomes.' },
        { path: '/documents', subject: 'Benchmark history, metric definitions, reproduction instructions, worked improvements and rubric.' },
        { path: '/studies', subject: 'Structured summaries, case-level outcomes, frozen keys and the website-purpose comparison.' },
        { path: '/historicalEvidence', subject: 'Per-study verification, sealed aggregate scores, browser receipts and public run history.' },
      ],
      lookup: 'Section paths are JSON Pointers. Each sourceRefs entry in a guide is a repository path. Look up that key directly in sourceLibrary where available, or append it to sourceBaseUrl. Relative links inside embedded documents resolve from the original document directory.',
      examples: [
        { question: 'How does a freelancer use the workspace?', jq: '.projectContext.product.normalWorkflow' },
        { question: 'What does the reviews API accept and return?', jq: '.projectContext.engineering.httpContract' },
        { question: 'Which source files are embedded?', jq: '.projectContext.sourceLibrary | keys[]' },
        { question: 'What exactly does a checked record contain?', jq: '.projectContext.sourceLibrary["src/core/model.ts"].text' },
        { question: 'Which release was checked, and what was actually measured?', jq: '{release: .catalog.latestVerifiedRelease, audit: .historicalEvidence.round2ProductAudit.data}' },
      ],
    },
    product: productContext,
    engineering: engineeringContext,
    history: projectHistory,
    repositoryGuide: {
      application: 'api/ contains the hosted HTTP adapters. src/server/ runs the service. src/core/ is shared review logic. src/ui/ is the workspace. src/landing/, src/benchmarks/ and the root HTML files implement the public pages. src/build/ assembles this reference.',
      verification: 'tests/ contains checker and projection regressions and deterministic fixtures. src/server/*.test.ts covers service and transport behavior. e2e/ contains browser flows. scripts/ provides evaluation, mutation, replay and corpus tooling. .github/workflows/verify.yml defines the checks that run without provider credentials.',
      artifacts: 'branding/ contains the brand guide, editable artwork, tokens, presentation and README imagery. public/ contains deployable social artwork, hero frames, robots.txt and the sitemap. The dated submission PDFs and release screenshots have canonical paths under docs/. Binary artwork and submission packets are available from the repository.',
      license: { name: 'GNU General Public License, version 3', source: 'LICENSE' },
      publication: 'The build reads an explicit list of public repository sources. The same generator serves development and writes the static production JSON. New guide facts are maintained with their cited sources. Dated benchmark changes belong in the catalog and a study receipt. The public archive contains synthetic fixtures and published measurements. Private client messages, provider credentials, evaluator custody files and account records are outside its scope.',
    },
    sourceLibrary: Object.fromEntries(entries),
  };
}
