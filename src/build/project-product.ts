import { commitments, MAX_SOURCE_LENGTH, recordTypes } from '../core/model.ts';
import { categories } from '../core/projections.ts';
import { examples } from '../ui/examples.ts';

export const productContext = {
  identity: {
    name: 'BriefReady',
    tagline: 'Scope you can trace.',
    team: 'Crashout',
    entrant: 'Junaid Ahamed',
    audience: [
      { user: 'Freelancer preparing a quote', decision: 'Which work can I price now, which details constrain it, and what should I ask the client first?' },
      { user: 'Agency handing a job from sales to delivery', decision: 'Which promises did the client actually request and who owns each prerequisite?' },
      { user: 'Client answering the freelancer', decision: 'What should happen in my project? The question leaves room for an answer beyond the illustrated builds.' },
    ],
    purpose: 'Turn one client message into an editable scope review, a project brief, a builder checklist and ranked questions. A named feature can still leave a choice that changes the price or the customer experience.',
    completion: 'The freelancer inspects the evidence, corrects the working scope and copies plain text into their own quote or conversation. The freelancer owns the final decision and sends any client communication.',
    limits: 'The Round 2 workspace handles one request in tab memory. Accounts, saved project histories, inbox connections, multi-message threads and automatic client contact are outside its delivered workflow.',
    sourceRefs: ['README.md', 'docs/03-product/README.md', 'docs/07-execution/build-contract.md', 'docs/08-release/README.md'],
  },
  entryPoints: {
    landing: { path: '/', purpose: 'The public introduction illustrates the booking example, displays the three outputs and links to the workspace.' },
    workspace: { path: '/app', purpose: 'Signed-out intake and review. Visiting an example link fills the draft. The user still chooses when to submit it.' },
    report: { path: '/benchmarks', purpose: 'The human-readable report links dated measurements to their underlying studies and to this archive.' },
    navigation: 'The in-tab navigator can restore the most recent workspace when the user returns with browser Back or Forward. A fresh page load starts from the draft or public example identified by its URL.',
    sourceRefs: ['index.html', 'app.html', 'benchmarks.html', 'src/navigation.ts', 'src/ui/App.tsx', 'e2e/navigation.spec.ts', 'e2e/benchmarks.spec.ts'],
  },
  normalWorkflow: [
    {
      step: 'Enter a request',
      detail: 'Paste or type one email, chat message or project request. The textarea counts JavaScript UTF-16 code units. A paste or external text drop that exceeds the limit is rejected as a whole so the end of the scope cannot disappear silently. Blank or whitespace-only drafts cannot be submitted.',
      inputLimitCodeUnits: MAX_SOURCE_LENGTH,
      examples: 'Selecting a built-in example fills the same textarea. If it replaces a nonempty user draft, Restore previous draft brings that draft back. Example links contain only a public example identifier.',
      sourceRefs: ['src/ui/App.tsx', 'src/ui/examples.ts', 'src/core/model.ts', 'e2e/polish.spec.ts'],
    },
    {
      step: 'Submit the draft',
      detail: 'Review request and Ctrl+Enter or Command+Enter submit the current textarea value as a new revision. The processing notice identifies Adaption AI before submission. The interface shows progress, offers Cancel and prevents a second concurrent submission from the same draft.',
      transport: 'The review endpoint first checks for a narrow short-website pattern it can review locally. Otherwise it asks the configured provider for candidate records. The server checks candidates against the submitted text and the browser validates the returned source and record structure before presenting the review.',
      sourceRefs: ['src/ui/App.tsx', 'src/ui/reviewRequest.ts', 'src/server/api.ts', 'src/server/extract.ts', 'src/core/website-intake.ts', 'src/core/verify.ts'],
    },
    {
      step: 'Inspect the review',
      detail: 'Scope opens with Ask first when there is an open question. Each record shows a statement, a type and a written status. View source opens the exact quoted wording with its enclosing clause and verification reason. Multiple records can refer to the same clause. The user can move from an annotated span to its record and back again.',
      absentFact: 'A Missing item gives the reason the gap matters to this request. It has no source quote or link to fabricated evidence.',
      sourceRefs: ['src/ui/App.tsx', 'src/ui/ReviewPanel.tsx', 'src/core/evidence.ts', 'e2e/review.spec.ts'],
    },
    {
      step: 'Resolve the working wording',
      detail: 'The Scope tab edits individual records. Each edit belongs to one record and source revision. Saving derives the new brief, checklist and questions locally. Original review wording remains inspectable when text changes and Restore wording removes the override. Edit request returns to the original draft and clears the previous review before a new submission.',
      sourceRefs: ['src/ui/ReviewPanel.tsx', 'src/ui/App.tsx', 'src/core/projections.ts', 'tests/projections.test.ts'],
    },
    {
      step: 'Copy and continue the conversation',
      detail: 'Brief and Checklist show grouped plain-text output. Questions shows the ranked list and a Why this is open explanation. Four copy actions cover the project brief, builder checklist, all questions in displayed order and one question. A complete request can yield zero questions.',
      fallback: 'If clipboard access fails, the workspace focuses and selects a read-only plain-text field for manual copying. Closing it returns focus to the trigger. Edits invalidate stale manual-copy text and superseded clipboard completions.',
      sourceRefs: ['src/ui/ReviewPanel.tsx', 'src/ui/App.tsx', 'src/core/projections.ts', 'e2e/review.spec.ts', 'e2e/polish.spec.ts'],
    },
    {
      step: 'Recover or start another review',
      detail: 'Draft, submitting, ready and failed are distinct states. Cancel aborts an in-flight review. A connection failure, timeout, invalid response or failed verification preserves the input and clears the output. A retryable failure enables Retry review when any cooldown expires. A changed draft invalidates outstanding results. A later response from a previous revision cannot replace the current review.',
      sourceRefs: ['src/ui/App.tsx', 'src/ui/reviewRequest.ts', 'src/retry-after.ts', 'src/server/recovery.test.ts', 'e2e/polish.spec.ts'],
    },
  ],
  reviewVocabulary: {
    source: 'Each checked review holds the immutable submitted text, a source ID, revision and kind. A textarea normalizes browser line endings. Direct API evidence refers to the string supplied in JSON. Offsets are half-open JavaScript UTF-16 intervals, so source.text.slice(start, end) reproduces the displayed quote even after an emoji or a line break.',
    record: 'A checked record identifies one scope point. Its type and commitment describe what it is and what the client expressed. Optional actor, quantity, phase, guard and field retain who owns it, how much, when, under which condition and what aspect of the job is involved.',
    recordTypes,
    commitments,
    statuses: {
      confirmed: 'The verifier found wording that supports the statement in context. A confirmed exclusion, deadline, client input or limit keeps its own category.',
      unclear: 'The topic is present and has a locatable quote. Its meaning, level of commitment or implementation still needs clarification.',
      missing: 'A consequential fact is absent. The record names the gap and its effect on the job. Evidence is null.',
      context: 'Background, examples and existing practices can help interpret the request. The brief can include them under Context.',
    },
    evidence: 'A source ID, quote boundaries, enclosing-clause boundaries, the original quote and a reason tie a record to inspectable language. Search may normalize case, spacing and typography. Returned coordinates refer to the original string. Context disambiguates repeated wording and preserves the words governing a promise.',
    decision: 'An open decision carries a question, references to affected work and, where supported, alternative experiences with their effects. A ruled-out interpretation can carry the conflicting constraint and its source.',
    sourceRefs: ['src/core/model.ts', 'src/core/evidence.ts', 'src/core/meaning.ts', 'src/core/verify.ts', 'src/core/decisions.ts', 'src/ui/reviewRequest.ts', 'tests/evidence.test.ts'],
  },
  decisionsAndExports: {
    groupingOrder: categories,
    eligibility: 'Confirmed deliverables and features can appear in Builder tasks. Preserve the governing guard. Export other supported facts as Constraints, Client inputs, Exclusions or Dates. Unclear and Missing records appear under To be confirmed. The brief also includes Context and User notes. The checklist omits those last two groups.',
    edits: 'A narrow equivalence check permits cosmetic changes such as ordinary spacing or a leading “please” while preserving quoted copy. Substantively changed text enters User notes and opens a confirmation item. A user may explicitly hold confirmed work for clarification. When the only change is an identifiable quantity override, the task can stay active while its new quantity requires confirmation. Restore wording reinstates the checked version.',
    quantityExample: 'For a supported task to build up to 12 catalogue pages, changing the amount to 20 can leave the page-building task in the checklist, move its quantity to To be confirmed and put the user’s new amount in the brief under User notes.',
    ordering: 'Rank questions by the number of distinct, still-active builder tasks they directly affect. Among tied questions with affected work, website purpose takes priority. Next use the earliest available evidence offset. A missing span sorts after a sourced span on that tie. The first result receives Ask first.',
    twoPossibleBuilds: 'The question comes first. A card can show two distinct compatible outcomes in words, with the client free to propose a third. The verifier checks proposed effects against supported constraints. A contradiction can be explained under Why this is open. The illustration appears only when at least two alternatives survive. Examples stay outside committed tasks.',
    projection: 'Brief, checklist and questions derive from the same checked records and current edits. Editing can change affected work and remove obsolete illustrations. Plain-text serialization groups lines, indents multiline continuations and numbers the full question list.',
    sourceRefs: ['src/core/decisions.ts', 'src/core/projections.ts', 'src/ui/ReviewPanel.tsx', 'tests/projections.test.ts', 'tests/scoped-world.test.ts'],
  },
  workedExamples: {
    provenance: 'Public demonstration inputs from the workspace. These illustrate intended interpretation and can be retried through the ordinary signed-out interface. They are developer-visible examples.',
    workspaceDrafts: examples.map(({ id, name, text }) => ({ id, label: name, path: `/app#${id}`, text })),
    classBooking: {
      supported: ['Online class booking is the requested capability.', 'Twelve places per class is a capacity limit.', 'The client supplies the photos.', 'Payments are excluded at launch.'],
      open: 'Booking alone leaves the immediate customer outcome open. A request awaiting staff confirmation and an immediate reservation are different experiences. A missing launch date affects scheduling.',
      counterfactual: 'Append “Only staff can confirm a place.” The added constraint rules out an immediate confirmed reservation. The customer-facing message can still be open. Capacity, photos and the launch exclusion keep their original evidence.',
    },
    website: '“Build a modern website quickly.” requests a website. “Modern” needs a design interpretation and “quickly” supplies no deadline. For a sparse request such as “I want a good website”, the local review asks “What should the website help visitors do?” first. The checklist keeps the design preference outside builder tasks.',
    microjob: 'The public headline correction specifies the old and new strings, location, deadline and unchanged remainder. Preserve replacement direction, punctuation and deadline. A complete copy change can return a usable brief and zero questions.',
    hedge: 'In “We haven’t decided whether customers can pay online”, the words “pay online” lie inside an undecided clause. Preserve the uncertainty and ask about the decision before putting payments in the build.',
    sourceRefs: ['src/ui/examples.ts', 'docs/03-product/worked-cases.md', 'src/core/website-intake.ts', 'e2e/live.spec.ts', 'tests/evidence.test.ts'],
  },
  interfaceAndBrand: {
    visualIdentity: 'The mark is an open margin with a short rising line. The outlined wordmark uses custom-spaced Manrope. Mona Sans provides interface and headline text. Geist Mono is used for labels and evidence references. The brand guide identifies Signal Blue for interaction and Citation Lime for selected source words.',
    responsiveReview: 'The wide workspace pairs the source with review records. At narrow widths the Review and Original request controls switch panels. The original remains available throughout. A scrollable source panel keeps distant evidence within reach.',
    accessibleInteraction: 'Scope, Brief, Checklist and Questions form a keyboard tablist with Left, Right, Home and End navigation. Each status uses both a word and a symbol. Source selection brings the quote into view and offers a return to the record. Live status messages announce progress and copy outcomes. The site includes skip navigation, reduced-motion styling and forced-colors support.',
    landing: 'The public landing page uses a rendered sequence of WebP frames, a static worked booking example and direct links to the draft. Approved identity files include the primary and reverse logo, standalone mark, app icons, social image and design guides.',
    sourceRefs: ['branding/README.md', 'branding/tokens.css', 'src/ui/fonts.css', 'src/ui/styles.css', 'src/ui/ReviewPanel.tsx', 'src/ui/App.tsx', 'index.html', 'src/landing/main.ts', 'e2e/polish.spec.ts', 'e2e/landing.spec.ts'],
  },
  productBoundaries: {
    implemented: 'The released Round 2 path covers single-message intake, clause-backed review, manual edits, direct impact ranking, conditional illustrations and the four copy actions. The Round 1 proposal supplies the design history. The checked-out implementation and dated release evidence establish which behavior shipped.',
    proposedRound3: [
      { change: 'Conflicting stakeholder instructions', intendedBehavior: 'Keep competing source passages and speakers visible and ask who can resolve them when authority is unclear.' },
      { change: 'Rank several ambiguities by dependent work', intendedBehavior: 'Follow dependencies beyond directly affected deliverables, respect prerequisites and expose the basis for prioritization.' },
      { change: 'Attach a reply to a selected decision', intendedBehavior: 'Tie the reply to its own source and target, recheck dependent output and preserve unrelated decisions and the original wording.' },
    ],
    future: 'Persistent revision history and mixed-language processing are later possibilities in the proposal. Round 3 work and admission depend on the organiser’s round-specific conditions.',
    evidenceLimits: 'A located quote supports traceability. Independent evaluation is needed to establish semantic accuracy, completeness or a time saving. Consult the dated benchmark studies for measured results and their denominators.',
    sourceRefs: ['docs/02-round-1-proposal/BriefReady_Round1_Crashout.md', 'docs/07-execution/build-contract.md', 'docs/07-execution/README.md', 'docs/08-release/README.md', 'benchmarks/README.md'],
  },
} as const;
