import { enclosingSpan, normalize, narrowClause, quoteMatches, sentences, withoutQuotedContent } from './evidence.ts';
import { actionOf, actorInClause, canonicalActor, canonicalPhase, isDirectClientQuestion, isScopeClosure, mainClause, mentionedLanguages, modality, numericValues, overlap, phaseOf, terms } from './meaning.ts';
import type { Alternative, CandidateRecord, CheckedRecord, Decision, Evidence, Source } from './model.ts';
import { WEBSITE_PURPOSE } from './website-intake.ts';

const boundedEdit = /^(?:the )?only change is\s+[^.!?]+[.!]*$/u;
const namedPages = /^(?:(?:the|our|its|website) )?pages(?: are\s+|:\s*)[^.!?]+(?:,| and )[^.!?]+[.!]*$/u;
const unresolvedInput = /\b(?:missing|left blank|haven't included|will send later|need to (?:choose|specify|provide)|waiting (?:on|for))\b/u;
const inputDimension = /\b(?:quantity|owner|location|length|size|format|metric|criterion|contact|address)\b/u;
const dateValue = /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?|\d{1,4}[-/]\d{1,2}(?:[-/]\d{1,4})?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|next week|end of (?:this|next) (?:week|month)|q[1-4])\b/u;
const namedDatedDelivery = new RegExp(String.raw`^(?:please )?(?:(?:you|the (?:builder|designer|developer|installer)) (?:must|will|shall|need to) )?(?:deliver|forward|hand off|hand over|return|send|share|ship|submit|transfer|upload) (?<object>[^;?!]{2,160}?) (?<deadline>(?:(?:by|on|no later than) ${dateValue.source}|today|tomorrow)(?: at \d{1,2}(?::\d{2})?(?: [ap]m)?)?)[.!;]*$`, 'u');
const releaseProduct = String.raw`(?:web ?site|site|storefront|portal|app(?:lication)?)`;
const publicRelease = String.raw`(?:the|our|this) (?:new |public )?${releaseProduct} (?:goes live|will go live|launches|will launch)`;
const launchTiming = new RegExp([
  String.raw`\b(?:launch(?: date)?|rollout(?: date)?|go[- ]live|(?:publish|launch) (?:the |our |this )?${releaseProduct})\s*(?::\s*|(?:(?:is(?: (?:set|scheduled|planned) for)?|will be|due|on|by|no later than)\s+){0,2})${dateValue.source}`,
  String.raw`^(?:${publicRelease} (?:(?:on|by) )?${dateValue.source}|(?:on|by) ${dateValue.source},? ${publicRelease}\b)`,
].join('|'), 'u');
const launchQuestion = /(?:^|[,:]\s*)(?:when\b|what (?:date|day|time)\b|what (?:is|will be) (?:the )?(?:(?:target|planned|public) )?(?:launch|rollout|go[- ]live) (?:date|day|time)\b)/u;
const launchQuestionTarget = /\b(?:(?:launch|rollout|go[- ]live) (?:date|day|time)|(?:launch(?:es|ing)?|rollout)(?: (?:start|begin|happen|take place|due))?|go(?:es|ing)?[- ]live)\s*(?:(?:at|for|in|on) [^!?]{1,55})?\?$/u;
const launchReference = /\b(?:before|after|since|following|prior to) (?:the )?(?:launch|rollout|go[- ]live)\b/u;
const preliminaryMilestone = /\b(?:preview|pilot|draft|prototype|proof|teaser|staging|beta)\b/u;
const launchProducts = [/\b(?:web ?site|site)\b/u, /\bapp(?:lication)?\b/u, /\bportal\b/u, /\bstorefront\b/u];
const pastedListMarkers = /^(?:(?:[-*•◦▪‣–—]|\d{1,3}[.)])\s+|[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200D\uFE0F]+\s*)+/u;
const websiteProject = /\b(?:build|create|design|develop|make|need|want|like|redesign)\s+(?:(?:me|us|a|an|the|our|my)\s+){0,2}(?:(?!(?:to|on|in|of|for|the|an?|our|my)\b)[\p{L}-]+\s+){0,3}(?:web ?site|site)(?=\s*(?:[.;!?]|$)|\s+(?:for|to|so|with|where|that|which|quickly|soon|asap)\b)/iu;
const websiteProjectNote = /^(?:a |an )?(?:new )?web ?site (?:for|to|with)\b/iu;
const websiteGoal = /\b(?:purpose|goal|objective|main aim)\s*(?:is|will be|should be|:)\s*|\b(?:web ?site|site)\b[^.;!?]{0,65}\b(?:so (?:that )?(?:people|visitors|users|customers|clients) can|to\s+(?!be ready\b|be live\b|go live\b|launch\b)\p{L})|\b(?:let|allow|enable) (?:our |the )?(?:visitors|users|customers|guests|clients)\b|\b(?:visitors|users|customers|guests|clients) (?:can|need to|should be able to|must be able to)\b/iu;
const websiteAudience = /\b(?:audience|intended visitors)\s*(?:is|are|will be|:)\s*|\b(?:web ?site|site)\s+for\s+(?:our\s+)?(?:[\p{L}-]+\s+){0,3}(?:customers|visitors|members|students|parents|staff|clients|patients|guests|tenants|subscribers|carers|managers)\b/iu;
const inlineDeadline = new RegExp('\\b(?:by|due|no later than)\\s+' + dateValue.source + '|\\b(?:today|tomorrow)\\b(?=[.!?]*\\s*$)', 'giu');
const inlineReviewDate = new RegExp('\\bfor\\s+' + dateValue.source, 'giu');
const shortWebsiteProject = new RegExp([
  String.raw`^(?:(?:please )?(?:build|create|design|develop|make)(?: me| us)?|(?:(?:our|my)(?: +[\p{L}\p{M}-]+){1,3}|i|we) (?:needs?|wants?))`,
  String.raw` (?:a|an) (?:new )?(?:(?:good|great|nice|decent|modern|stylish|clean|beautiful|professional|simple|polished|[\p{L}\p{M}-]+'s) )?web ?site`,
  '(?: (?:by|before) ' + dateValue.source + ')?[.!]*$',
].join(''), 'iu');
const reviewMilestone = /\b(?:proofs?|previews?|review|drafts?|wireframes?|mockups?)\b/iu;
export const vagueDeadline = /\b(quickly|as soon as possible|asap|soon)[.!]?\s*$/iu;

export function isCalendarDate(value: string): boolean {
  return dateValue.exec(normalize(value))?.[0] === normalize(value);
}

export function namedDeliveryDeadline(clause: string, dateQuote: string): string | null {
  const delivery = namedDatedDelivery.exec(normalize(withoutQuotedContent(clause)))?.groups;
  const date = dateValue.exec(normalize(withoutQuotedContent(dateQuote)))?.[0];
  if (!delivery || !date || dateValue.exec(delivery.deadline)?.[0] !== date ||
    /^(?:it|them|this|that)(?:$| (?:to|for|through|via|with)\b)/u.test(delivery.object)) return null;
  const matches = quoteMatches(withoutQuotedContent(clause), delivery.deadline);
  return matches.length === 1 ? clause.slice(matches[0].start, matches[0].end) : null;
}

export function retainsDates(source: string, proposed: string): boolean {
  const dates = (text: string) => normalize(withoutQuotedContent(text)).match(new RegExp(dateValue.source, 'gu')) ?? [];
  return JSON.stringify(dates(source)) === JSON.stringify(dates(proposed));
}

export function inlineDateLabel(phrase: string, clause: string): string | null {
  const wording = withoutQuotedContent(phrase);
  // Keep the clause for ranges, multiple milestones, and qualifiers after the date.
  const visibleClause = withoutQuotedContent(clause);
  const dates = [...normalize(visibleClause).matchAll(new RegExp(dateValue.source, 'gu'))];
  if (dates.length !== 1) return null;
  const deadlines = [...wording.matchAll(inlineDeadline)];
  const milestone = /\b(?:(?:first|initial|final|client|design) )?(?:proofs?|previews?|review|drafts?|wireframes?|mockups?|launch|event|delivery|handoff)\b/iu.exec(visibleClause);
  const reviewDates = [...wording.matchAll(inlineReviewDate)];
  const reviewDate = reviewDates.length === 1 && milestone ? reviewDates[0][0] : null;
  const date = deadlines.length === 1 ? deadlines[0][0] : reviewDate;
  if (!date) return null;
  const match = quoteMatches(visibleClause, date);
  if (match.length !== 1 || !/^[\s.!?]*$/u.test(clause.slice(match[0].end))) return null;
  if (!milestone && /\b(?:is|are)\s*$/iu.test(visibleClause.slice(0, match[0].start))) return clause;
  // A standalone milestone label may omit which artifact the date governs.
  const namedArtifact = milestone && visibleClause.slice(0, milestone.index).trim()
    .replace(/^(?:the|a|an)\b/iu, '').trim();
  if (namedArtifact && /\p{L}/u.test(namedArtifact) &&
    !/^(?:please )?(?:send|provide|prepare|deliver|share|submit|show)\b/iu.test(namedArtifact)) return clause;
  if (milestone && !/^\s*(?:is\s+)?$/iu.test(visibleClause.slice(milestone.index + milestone[0].length, match[0].start))) return null;
  const label = milestone ? milestone[0] + ' ' + date : date;
  return label.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
}

export function canonicalField(value: string): string {
  const field = normalize(value).replace(/[._-]+/gu, ' ');
  if (/^(?:website|site) (?:purpose|goal|objective|visitor action|visitor outcome)$/u.test(field)) return WEBSITE_PURPOSE;
  if (/^(?:website|site) (?:audience|target audience|intended visitors)$/u.test(field)) return 'website audience';
  if (/\bbooking\b/u.test(field) && /\b(?:feedback|response message|customer facing|customer experience|what customers see)\b/u.test(field)) return 'booking feedback';
  if (/\b(?:after book|confirm(?:ation)?|booking (?:behavior|behaviour|flow|workflow)|request vs reservation)\b/u.test(field)) return 'confirmation';
  if (/\b(?:payments?|pay (?:online|ment)|payment scope)\b/u.test(field)) return 'payment';
  if (/\b(?:date|deadline|timing|schedule|pace)\b/u.test(field)) {
    if (/\b(?:launch|go live|rollout)\b/u.test(field)) return 'launch date';
    if (/\b(?:proof|draft|wireframe|review)\b/u.test(field)) return 'review date';
    if (/\b(?:final|delivery|due)\b/u.test(field)) return 'delivery date';
    return 'date';
  }
  if (/\b(?:pages|page (?:count|list|scope|inventory)|sitemap)\b/u.test(field)) return 'pages';
  if (/\b(?:functionalities|functions?|website features?)\b/u.test(field)) return 'functions';
  if (/\b(?:content|assets?|photography|photos?|copy|logo)\b/u.test(field) && /\b(?:owner\w*|responsib\w*|suppl\w*|provid\w*|handoff)\b/u.test(field)) return 'content owner';
  if (/\b(?:attachment|referenced layout|layout reference|source file)\b/u.test(field)) return 'reference material';
  return field;
}

export function fieldFor(candidate: CandidateRecord): string {
  return canonicalField(candidate.field ?? candidate.statement);
}

const gapLabels: Record<string, string> = {
  [WEBSITE_PURPOSE]: 'Website goal',
  'website audience': 'Intended website visitors',
  'launch date': 'Target launch date',
  'delivery date': 'Final delivery deadline',
  'review date': 'Review or proof date',
  'date': 'Target deadline',
  'pages': 'Pages and page count',
  'functions': 'Website functionality',
  'content owner': 'Website content owner',
  'reference material': 'Referenced layout or material',
};

export function missingLabel(candidate: CandidateRecord): string {
  const field = fieldFor(candidate);
  if (gapLabels[field]) return gapLabels[field];
  const statement = candidate.statement.trim();
  if (/\p{L}/u.test(statement) && !/^[\s.:;'"()[\]{}_-]*(?:null|none|n\/a|nil|undefined|unknown|placeholder|tbd)[\s.:;'"()[\]{}_-]*$/iu.test(statement)) return statement;
  return field ? field.charAt(0).toUpperCase() + field.slice(1) : 'Open scope detail';
}

export function settledDate(source: string, field: string): boolean {
  return sentences(source).some(({ start, end }) => {
    const clause = source.slice(start, end);
    const text = normalize(withoutQuotedContent(clause));
    const commitment = modality(clause);
    if (!dateValue.test(text) || commitment === 'undecided' || commitment === 'context' || commitment === 'excluded') return false;
    if (field === 'launch date') return launchTiming.test(text);
    if (field === 'review date') return reviewMilestone.test(text);
    if (field === 'delivery date') return /\b(?:deadline|deliver\w*|final|due|complete|need .*by|finish)\b/u.test(text) &&
      (/\b(?:delivery|final|deliver the (?:project|site|website))\b/u.test(text) || !/\b(?:proof|review|draft|wireframe|mockup)\b/u.test(text));
    return !/\b(?:proof|review|draft|wireframe|mockup|event)\b/u.test(text) || /\b(?:deliver\w*|launch|final)\b/u.test(text);
  });
}

export function scheduleField(clause: string): string {
  if (/\b(?:launch|go live|rollout)\b/iu.test(clause)) return 'schedule.launch';
  return reviewMilestone.test(clause) ? 'schedule.review' : 'schedule.delivery';
}

function closesScope(source: string, passages = sentences(source)): boolean {
  return passages.some(({ start, end }) => {
    const passage = source.slice(start, end);
    return (isScopeClosure(passage) || boundedEdit.test(normalize(withoutQuotedContent(passage)))) &&
      !['context', 'conditional', 'undecided'].includes(modality(passage) ?? '');
  });
}

export function directQuestionFromSource(source: string, evidence: Pick<Evidence, 'start' | 'end'>,
  passages = sentences(source)): string | null {
  const passage = passages.find(({ start, end }) => start <= evidence.start && end >= evidence.end);
  if (!passage) return null;
  const question = source.slice(passage.start, passage.end).replace(pastedListMarkers, '');
  return isDirectClientQuestion(question) ? question : null;
}

function asksForLaunch(source: string, passages: ReturnType<typeof sentences>, records: CheckedRecord[], candidate: CandidateRecord): boolean {
  const linked = records.filter(record => record.status === 'confirmed' && candidate.affects.includes(record.id));
  const expected = normalize([candidate.question, candidate.statement, candidate.phase, ...linked.map(record => record.statement)].join(' '));
  const expectedProducts = launchProducts.filter(product => product.test(expected));
  return records.some(record => {
    const evidence = record.evidence;
    if (record.status !== 'unclear' || !evidence) return false;
    const question = directQuestionFromSource(source, evidence, passages);
    if (!question) return false;
    const text = normalize(withoutQuotedContent(question));
    if (!launchQuestion.test(text) || !launchQuestionTarget.test(text) || launchReference.test(text)) return false;
    const milestone = preliminaryMilestone.exec(text)?.[0];
    if (milestone && preliminaryMilestone.exec(expected)?.[0] !== milestone) return false;
    const askedProducts = launchProducts.filter(product => product.test(text));
    return askedProducts.length === 0 || expectedProducts.length === 0 ||
      expectedProducts.every(product => askedProducts.includes(product));
  });
}

export function missingMatters(candidate: CandidateRecord, source: string, records: CheckedRecord[]): boolean {
  const field = fieldFor(candidate);
  const text = normalize(withoutQuotedContent(source));
  const confirmed = records.filter((record) => record.status === 'confirmed');
  if (!candidate.question || !candidate.field || records.some((record) => record.field !== null && canonicalField(record.field) === field &&
    (record.status === 'unclear' || (record.status === 'confirmed' && field !== 'reference material' && field !== WEBSITE_PURPOSE)) &&
    !field.endsWith('date'))) return false;

  const passages = sentences(source);
  const closed = closesScope(source, passages);
  if (/\b(?:date|deadline)\b/u.test(field)) {
    if (field === 'launch date' && asksForLaunch(source, passages, records, candidate)) return false;
    if (settledDate(source, field) || records.some((record) => record.field !== null && canonicalField(record.field) === field &&
      (record.status === 'unclear' || record.status === 'missing' || (record.status === 'confirmed' && record.type === 'date')))) return false;
    if (/\b(?:website|web site|launch|landing page|book a (?:class|place|seat)|migration|redesign|application|storefront|ecommerce)\b/u.test(text)) {
      return !closed;
    }
    return false;
  }
  if (closed) return false;
  if (/\b(?:count|quantity)\b/u.test(field) && /^how many\b/iu.test(candidate.question)) {
    const linked = confirmed.filter((record) => candidate.affects.includes(record.id) && /^print\b/iu.test(record.statement));
    if (linked.length === 1 && overlap(candidate.question, linked[0].statement) > 0 &&
      !linked[0].quantity && numericValues(linked[0].statement).size === 0 &&
      !/\b(?:each|every|all|single|one per|copies|quantity|count|total)\b/u.test(text.replace(normalize(linked[0].statement), ''))) {
      const item = linked[0].statement.split(/\b(?:for|on|from|using)\b/iu, 1)[0];
      return !sentences(source).some(({ start, end }) => {
        const clause = source.slice(start, end);
        if (modality(clause) !== null) return false;
        const wording = normalize(withoutQuotedContent(clause)).replace(new RegExp(dateValue.source, 'gu'), '');
        return [...wording.matchAll(/\b(\d+(?:,\d+)*|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\s+([\p{L}\p{M}-]+(?: [\p{L}\p{M}-]+)?)/gu)]
          .some((match) => overlap(match[2], item) > 0);
      });
    }
  }
  if (/\b(?:author|owner|suppl\w*|provid\w*)\b/u.test(field) &&
    /^who\b[^?]*\b(?:quiz )?(?:questions|answers)\b/iu.test(candidate.question) &&
    confirmed.some((record) => candidate.affects.includes(record.id) && /\bquiz\b/iu.test(record.statement)) &&
    !/\b(?:questions?|answers?|question bank)\b/iu.test(text)) return true;
  if ([WEBSITE_PURPOSE, 'website audience', 'pages', 'functions', 'content owner'].includes(field)) {
    const wholeSite = confirmed.some((record) => {
      if (record.type !== 'deliverable' || !record.evidence) return false;
      const clause = normalize(withoutQuotedContent(source.slice(record.evidence.clauseStart, record.evidence.clauseEnd)));
      return websiteProject.test(clause) || websiteProjectNote.test(clause) ||
        (field === WEBSITE_PURPOSE && shortWebsiteProject.test(clause));
    });
    if (!wholeSite) return false;
  }
  if (field === WEBSITE_PURPOSE || field === 'website audience' || field === 'functions') {
    if (field === 'functions' && confirmed.some((record) => record.type === 'feature')) return false;
    const filled = field === 'website audience' ? websiteAudience : websiteGoal;
    return !sentences(source).some(({ start, end }) => {
      const clause = source.slice(start, end);
      const visibleClause = normalize(withoutQuotedContent(clause));
      const intendedOutcome = field === WEBSITE_PURPOSE && /\bso (?:that )?(?:the|our|my) (?:web ?site|site) (?:can|will|should) (?!be ready\b|be live\b|go live\b|launch\b)\p{L}/u.test(visibleClause);
      return modality(clause) === null && (filled.test(visibleClause) || intendedOutcome);
    });
  }
  if (field === 'reference material') {
    return /\b(?:attachment|attached|reference|file|asset|mockup)\b/u.test(text) &&
      !/\b(?:i|we) (?:have )?(?:provi\w*|attached|sent|supplied|included)\b[^.]{0,40}\b(?:sheet|layout|reference|file|mockup|attachment)\b/u.test(text);
  }
  if (field === 'pages') {
    return !/\b(?:one|two|three|four|five|single|\d+) (?:new )?pages?\b|\b(?:home|contact|about) and (?:home|contact|about)\b/u.test(text) &&
      !passages.some(({ start, end }) => {
        const passage = source.slice(start, end);
        return modality(passage) === null && namedPages.test(normalize(passage)) &&
          !/\b(?:at least|and more|other pages|to be decided|more to follow)\b/u.test(normalize(withoutQuotedContent(passage)));
      });
  }
  if (field === 'content owner') {
    return !confirmed.some((record) => record.type === 'responsibility' && record.actor !== null &&
        /\b(?:copy|text|content|images?|logos?|photographs?|photos?|video|assets?)\b/iu.test(record.statement));
  }

  // A pending item elsewhere cannot prove that this particular unsourced detail is missing.
  const dimension = inputDimension.exec(field)?.[0] ?? field;
  return confirmed.some((record) => record.type === 'deliverable' || record.type === 'feature') &&
    sentences(source).some(({ start, end }) => {
      const clause = normalize(withoutQuotedContent(source.slice(start, end)));
      return unresolvedInput.test(clause) && modality(clause) !== 'context' &&
        overlap(clause, field) > 0 && overlap(clause, dimension) > 0;
    });
}

export function shortWebsitePurposeGap(source: Source, records: CheckedRecord[], usedIds: ReadonlySet<string>): CandidateRecord | null {
  const [request, ...qualifiers] = sentences(source.text);
  if (!request || !shortWebsiteProject.test(normalize(withoutQuotedContent(source.text.slice(request.start, request.end)))) ||
    records.some((record) => canonicalField(record.field ?? record.statement) === WEBSITE_PURPOSE &&
      (record.status === 'missing' || record.status === 'unclear'))) return null;

  const confirmed = records.filter((record) => record.status === 'confirmed');
  const task = confirmed.find(({ evidence, type, commitment }) => evidence && type === 'deliverable' && commitment === 'required' &&
    request.start <= evidence.start && evidence.end <= request.end);
  // Any other sentence must be accounted for before inferring that the purpose is open.
  if (!task || qualifiers.some(({ start, end }) => !confirmed.some(({ evidence, type }) =>
    evidence && (type === 'responsibility' || type === 'date') && evidence.start <= start &&
    (end <= evidence.end || /^[.!?\s]*$/u.test(source.text.slice(evidence.end, end)))))) return null;

  let id = 'website-purpose';
  while (usedIds.has(id)) id += '_';
  const candidate: CandidateRecord = {
    id, type: 'constraint', statement: 'Website goal', quote: null, context: null, commitment: 'missing',
    actor: null, quantity: null, phase: null, guard: null, field: WEBSITE_PURPOSE,
    reason: 'The goal determines which pages and visitor actions belong in scope.',
    question: 'What should the website help visitors do?', affects: [task.id], alternatives: [],
  };
  return missingMatters(candidate, source.text, records) ? candidate : null;
}

export function approvalTerms(guard: string): { approver: string; action: string } | null {
  const match = /\b(?:if|when|once|after)\s+([\p{L}\p{M} ]{2,60}?)\s+approves?\s+([^.,;!?]{1,100})/iu.exec(guard);
  return match ? { approver: match[1].trim(), action: match[2].trim() } : null;
}

export function launchMilestoneGap(source: string, records: CheckedRecord[], usedIds: ReadonlySet<string>): CandidateRecord | null {
  const hasLaunchScope = records.some((record) => record.status === 'confirmed' && record.phase === 'launch' &&
    (record.type === 'constraint' || record.type === 'exclusion'));
  const hasLaunchWork = records.some((record) => record.status === 'confirmed' && record.evidence !== null &&
    (record.type === 'feature' || record.type === 'deliverable') &&
    /\b(?:build|create|develop|deliver|redesign|migrate|implement|set up|ship|roll out|add|introduce|let|enable|support)\b/iu.test(record.evidence.quote) &&
    /\b(?:site|website|portal|page|application|app|system|tool|service|workflow|flow|dashboard|signup|checkout|book\w*|reserv\w*|storefront|store)\b/iu.test(record.evidence.quote));
  if (!hasLaunchScope || !hasLaunchWork) return null;
  const hasUnclearMilestone = sentences(source).some(({ start, end }) => {
    const text = source.slice(start, end);
    return /\b(?:launch|go live|release)\b/iu.test(text) &&
      /\b(?:when|date|timing|window|schedule)\b/iu.test(text) && modality(text) === 'undecided';
  });
  if (hasUnclearMilestone) return null;
  let id = 'launch-milestone';
  while (usedIds.has(id)) id += '_';
  const candidate: CandidateRecord = {
    id, type: 'date', statement: 'Target launch date', quote: null, context: null, commitment: 'missing',
    actor: null, quantity: null, phase: null, guard: null, field: 'schedule.launch',
    reason: 'The request defines launch scope. A date helps plan the launch.',
    question: 'What is the target launch date?', affects: [], alternatives: [],
  };
  return missingMatters(candidate, source, records) ? candidate : null;
}

export function referenceMaterialGap(source: Source, records: CheckedRecord[], usedIds: ReadonlySet<string>): CandidateRecord | null {
  if (records.some((record) => (record.status === 'missing' || record.status === 'unclear') &&
    canonicalField(record.field ?? record.statement) === 'reference material')) return null;
  const referenceUse = /\b(?:using|based on|follow(?:ing)?|according to|use)\s+[^.,;!?]{0,55}\b(?:attachment|attached (?:layout|mockup|file|sheet|brief)|referenced (?:layout|mockup|file|sheet|brief))\b/iu;
  const tasks = records.filter((record) => record.status === 'confirmed' && record.evidence !== null &&
    (record.type === 'feature' || record.type === 'deliverable') && referenceUse.test(withoutQuotedContent(record.statement)));
  if (tasks.length === 0) return null;

  let id = 'referenced-material';
  while (usedIds.has(id)) id += '_';
  const candidate: CandidateRecord = {
    id, type: 'constraint', statement: 'Referenced layout or material', quote: null, context: null, commitment: 'missing',
    actor: null, quantity: null, phase: null, guard: null, field: 'reference.material',
    reason: 'The requested work depends on a reference whose details are missing from the message.',
    question: 'Could you share the referenced material or describe the details it specifies?',
    affects: tasks.map((task) => task.id), alternatives: [],
  };
  return missingMatters(candidate, source.text, records) ? candidate : null;
}

export function languageAllocationGap(source: Source, records: CheckedRecord[], usedIds: ReadonlySet<string>): CandidateRecord | null {
  if (records.some((record) => record.status === 'unclear' && /\b(?:language\w*|translation|locali[sz]ation|versions|variants)\b/iu.test(record.field ?? ''))) return null;
  const sourceText = normalize(source.text);
  if (closesScope(source.text) || /\b(?:bilingual|multilingual|per language|for each language|in both languages on each)\b/u.test(sourceText)) return null;

  const count = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty)';
  const deliverable = '(?:posters?|flyers?|cards?|pages?|signs?|brochures?|labels?|documents?|versions?|files?)';
  const countedDeliverable = new RegExp(`\\b${count}\\s+${deliverable}\\b`, 'u');
  const task = records.find((record) => record.status === 'confirmed' && record.evidence !== null &&
    (record.type === 'feature' || record.type === 'deliverable') && countedDeliverable.test(normalize(record.statement)) &&
    mentionedLanguages(source.text.slice(record.evidence.clauseStart, record.evidence.clauseEnd)).length === 2);
  if (!task?.evidence) return null;

  const clause = source.text.slice(task.evidence.clauseStart, task.evidence.clauseEnd);
  const languages = mentionedLanguages(clause);
  const [first, second] = languages;
  const pair = `(?:${first}\\s+(?:and|or|&)\\s+${second}|${second}\\s+(?:and|or|&)\\s+${first})`;
  const languageUse = new RegExp(`\\b(?:in\\s+${pair}\\b|${pair}\\s+(?:languages?|translations?|versions?|copy|campaign)\\b)`, 'u');
  if (!languageUse.test(normalize(withoutQuotedContent(clause)))) return null;
  const explicitlyAllocated = languages.every((language) => {
    const assignment = new RegExp(`\\b(?:${count}\\s+(?:${deliverable}\\s+)?(?:in\\s+|for\\s+)?${language}|${language}\\s*[:=]\\s*${count})\\b`, 'u');
    return assignment.test(sourceText);
  });
  if (explicitlyAllocated || quoteMatches(source.text, clause).length !== 1 || numericValues(clause).size !== 1) return null;

  let id = 'language-allocation';
  while (usedIds.has(id)) id += '_';
  return {
    id, type: 'quality', statement: 'How the requested quantity is counted across the languages is unspecified.',
    quote: clause, context: clause, commitment: 'undecided', actor: null, quantity: null, phase: task.phase, guard: null,
    field: 'language.allocation', reason: 'The request names a quantity and two languages without specifying how they fit together.',
    question: 'How should the requested quantity be counted across the languages?', affects: [task.id], alternatives: [],
  };
}

function readableField(value: string): string {
  return value.replace(/[._-]+/gu, ' ').replace(/[?!.,;:"'“”‘’]+$/gu, '').trim();
}

function questionFor(candidate: CandidateRecord, field: string, clause: string, quote: string): string {
  if (field === 'reservation method') return 'How should people reserve a spot?';
  if (field === 'confirmation' && /\b(?:book|class|place|seat)\b/u.test(normalize(clause))) {
    return 'What should happen immediately after someone presses Book?';
  }
  if (field === 'performance speed') return 'How should we measure whether the site is fast enough?';
  if (/^(?:(?:a|an|the) )?modern(?: (?:website|site|page|design|layout|look|style|interface|experience))?$/u.test(normalize(quote))) {
    return 'What should a modern look mean for this project?';
  }
  if (/\b(?:approval|permission|prerequisite)\b/u.test(field)) {
    const approval = approvalTerms(quote) ?? approvalTerms(clause);
    if (approval) return `Has ${approval.approver} approved ${approval.action}?`;
  }
  if (field === 'payment' && modality(clause) === 'undecided') {
    if (/\bdeposits?\b/iu.test(clause) && /\bonline\b/iu.test(clause)) return 'Should customers pay a deposit online?';
    return 'Will customers be able to pay online?';
  }
  if (field === 'launch date') return 'What is the target launch date?';
  if (field === 'delivery date') return 'What is the final delivery deadline?';
  if (field === 'review date') return 'When is the review or proof due?';
  if (candidate.type === 'date' && vagueDeadline.test(quote)) return 'What is the target delivery deadline?';
  if (field === WEBSITE_PURPOSE && candidate.commitment === 'missing') return 'What should the website help visitors do?';
  if (field === 'website audience' && candidate.commitment === 'missing') return 'Who is the website for?';
  if (field === 'date' && candidate.commitment === 'missing') return 'What is the target deadline?';
  if (field === 'pages' && candidate.commitment === 'missing') return 'Which pages are needed, and how many?';
  if (field === 'functions' && candidate.commitment === 'missing') return 'What should visitors be able to do on the website?';
  if (field === 'content owner' && candidate.commitment === 'missing') return 'Who will supply the website content?';
  if (field === 'reference material' && candidate.commitment === 'missing') return 'Could you share the referenced material or describe the details it specifies?';

  const proposed = candidate.question?.trim();
  if (proposed && /^(?:what|which|who|when|where|whether|why|how|should|could|can|will|is|are|do|does|has|have)\b/iu.test(proposed) &&
    proposed.endsWith('?') && !/[\r\n]/u.test(proposed) &&
    !/\b(?:confirm that|agree that|surely|obviously|don't you|which of these (?:two|options))\b/iu.test(proposed) &&
    overlap(proposed, field + ' ' + clause + ' ' + candidate.statement) > 0) return proposed;

  const name = readableField(candidate.field ?? '');
  return name ? 'What should we confirm about ' + name + '?' : 'How should we interpret this part of the request?';
}

function matchingConstraint(source: Source, records: CheckedRecord[], effect: { field: string; value: string }, phase: string | null): Evidence | null {
  const [scope, dimension] = normalize(effect.field).split('.');
  const value = normalize(effect.value);
  for (const span of sentences(source.text)) {
    const clause = source.text.slice(span.start, span.end);
    const normalized = normalize(clause);
    const matchesScope = scope === 'payments' ? actionOf(clause) === 'payment' : actionOf(clause) === scope;
    if (!matchesScope || modality(clause) === 'undecided' || modality(clause) === 'context') continue;
    const limit = phaseOf(clause);
    if (limit && phase && canonicalPhase(limit) !== canonicalPhase(phase)) continue;

    const actor = actorInClause(mainClause(clause));
    const actorConflict = dimension === 'actor' && actor !== null && canonicalActor(value) !== actor &&
      /\bonly\b|^(?:the )?(?:staff|system) (?:must|will|shall)\b/u.test(normalized) && modality(clause) !== 'excluded';
    const timingConflict = scope === 'confirmation' && dimension === 'timing' && /^(?:immediate|instant|automatic|right away)$/u.test(value) &&
      (/\bonly (?:the )?staff\b|\b(?:staff|manual) (?:approval|confirmation)\b|\bafter (?:the )?staff (?:approve|confirm)\w*\b/u.test(normalized));
    const exclusionConflict = (dimension === 'enabled' || dimension === 'state') && /^(?:true|on|enabled|yes|included|required)$/u.test(value) &&
      modality(clause) === 'excluded';
    const forbiddenActor = dimension === 'actor' && actor !== null && canonicalActor(value) === actor && modality(clause) === 'excluded';
    if (!actorConflict && !timingConflict && !exclusionConflict && !forbiddenActor) continue;

    const existing = records.find((record) => record.status === 'confirmed' && record.evidence &&
      record.evidence.start >= span.start && record.evidence.end <= span.end)?.evidence;
    if (existing) return existing;
    const governing = enclosingSpan(source.text, span);
    const exact = narrowClause(source.text, governing, span);
    return {
      sourceId: source.id, start: exact.start, end: exact.end, clauseStart: governing.start, clauseEnd: governing.end,
      quote: source.text.slice(exact.start, exact.end), reason: 'An explicit constraint rules out this effect.',
    };
  }
  return null;
}

export function confirmationSettled(source: Source, phase: string | null): boolean {
  return sentences(source.text).some(({ start, end }) => {
    const text = source.text.slice(start, end);
    const limit = phaseOf(text);
    if (limit && (!phase || canonicalPhase(limit) !== canonicalPhase(phase))) return false;
    return actionOf(text) === 'confirmation' && !modality(text) &&
      /\bonly (?:the )?(?:staff|system)\b|\b(?:automatically|immediately) confirm\w*\b|\b(?:staff|manual) approval (?:is )?required\b/u.test(normalize(text));
  });
}

export function reservationMethodGap(source: Source, records: CheckedRecord[], usedIds: ReadonlySet<string>): CandidateRecord | null {
  const capability = /\b(?:(?:let|allow|enable) (?:customers|visitors|users|participants|guests)(?: to)?|(?:customers|visitors|users|participants|guests) (?:can|should be able to|must be able to)) (?:book|reserve)\b/iu;
  const task = records.find((record) => record.status === 'confirmed' && record.evidence &&
    (record.type === 'feature' || record.type === 'deliverable') && capability.test(record.evidence.quote));
  if (!task?.evidence || confirmationSettled(source, task.phase) || records.some((record) => record.status === 'unclear' &&
    /\b(?:confirmation|booking|reservation)\b/iu.test(canonicalField(record.field ?? record.statement)) &&
    (record.type === 'workflow' || canonicalField(record.field ?? record.statement) === 'confirmation'))) return null;

  const settledMechanism = sentences(source.text).some(({ start, end }) => {
    const part = source.text.slice(start, end);
    return /\b(?:booking|book|reserve|reservation)\b/iu.test(part) &&
      /\b(?:(?:using|through|via)\b|(?:embed|link to)\b.{0,50}\b(?:form|widget|tool|calendar)|request (?:form|notice)|pending|automatic(?:ally)?|instant(?:ly)?)\b/iu.test(part) &&
      modality(part) !== 'undecided';
  });
  if (settledMechanism) return null;

  let id = 'reservation-method';
  while (usedIds.has(id)) id += '_';
  const evidence = task.evidence;
  const context = source.text.slice(evidence.clauseStart, evidence.clauseEnd);
  if (/\bonline\b/iu.test(withoutQuotedContent(context))) {
    return {
      id, type: 'workflow', statement: 'What happens after an online booking', quote: evidence.quote, context,
      commitment: 'undecided', actor: null, quantity: null, phase: task.phase, guard: null, field: 'confirmation.workflow',
      reason: 'The request specifies online booking and leaves confirmation open.',
      question: 'What should happen immediately after someone presses Book?', affects: [task.id],
      alternatives: [
        { title: 'Request pending approval', description: 'The customer submits a request and waits for staff to confirm the place.',
          effects: [{ field: 'confirmation.actor', value: 'staff' }, { field: 'confirmation.timing', value: 'after_approval' }] },
        { title: 'Instant reservation', description: 'The customer receives confirmation immediately after pressing Book.',
          effects: [{ field: 'confirmation.actor', value: 'system' }, { field: 'confirmation.timing', value: 'immediate' }] },
      ],
    };
  }
  return { id, type: 'workflow', statement: 'How visitors reserve a spot is unspecified.',
    quote: evidence.quote, context, commitment: 'undecided',
    actor: null, quantity: null, phase: task.phase, guard: null, field: 'reservation.method',
    reason: 'The request asks for reservations and leaves the process open.', question: 'How should people reserve a spot?',
    affects: [task.id], alternatives: [] };
}

export function staffApprovalFeedback(source: Source, records: CheckedRecord[], usedIds: ReadonlySet<string>): CandidateRecord | null {
  const task = records.find((record) => record.status === 'confirmed' && record.evidence &&
    (record.type === 'feature' || record.type === 'deliverable') &&
    /\b(?:book\w*|reserv\w*|appointment\w*)\b/iu.test(record.evidence.quote) &&
    /\b(?:online|website|portal|app|customers?|users?|visitors?)\b/iu.test(record.evidence.quote));
  if (!task?.evidence || records.some((record) => record.status === 'unclear' && record.field && canonicalField(record.field) === 'booking feedback')) return null;
  const authority = records.find((record) => record.status === 'confirmed' && record.actor === 'staff' && record.evidence &&
    (!record.phase || (task.phase && canonicalPhase(record.phase) === canonicalPhase(task.phase))) &&
    /\bonly (?:the )?staff\b/iu.test(record.evidence.quote) &&
    actionOf(source.text.slice(record.evidence.clauseStart, record.evidence.clauseEnd)) === 'confirmation');
  if (!authority) return null;

  const hasOutcome = sentences(source.text).some(({ start, end }) => {
    const clause = source.text.slice(start, end);
    const signal = modality(clause);
    if (signal !== null && signal !== 'conditional') return false;
    const norm = normalize(clause);
    return /\b(?:customers?|users?|visitors?|they)\s+(?:see|receive|get|will see|will receive|are shown)\b/u.test(norm) ||
      /\b(?:press\w* book|book\w*|reserv\w*|appointments?|request)\b/u.test(norm) &&
      /\b(?:confirmation message|acknowledg\w*|pending|request received|show\w*|notif\w*|email\w*|text message|on[- ]screen|receipt)\b/u.test(norm);
  });
  if (hasOutcome) return null;

  let id = 'booking-feedback';
  while (usedIds.has(id)) id += '_';
  return {
    id, type: 'workflow', statement: 'What customers see after they try to book online', quote: task.evidence.quote,
    context: source.text.slice(task.evidence.clauseStart, task.evidence.clauseEnd), commitment: 'undecided',
    actor: task.actor, quantity: null, phase: task.phase, guard: null, field: 'booking.feedback',
    reason: 'Staff confirmation is specified. The customer-facing result is still open.',
    question: 'What should customers see after they try to book online?', affects: [task.id], alternatives: [],
  };
}

const standardEffects: Record<string, readonly string[]> = {
  'confirmation.actor': ['staff', 'system'],
  'confirmation.timing': ['after_approval', 'immediate'],
  'confirmation.state': ['pending', 'confirmed'],
  'payment.enabled': ['true', 'false', 'yes', 'no', 'on', 'off', 'disabled', 'enabled', 'included', 'excluded'],
  'payment.state': ['true', 'false', 'yes', 'no', 'on', 'off', 'disabled', 'enabled', 'included', 'excluded'],
};

function scopedEffect(effect: { field: string; value: string }, field: string, source: Source, phase: string | null): boolean {
  if (field === 'confirmation' || field === 'payment') {
    const key = effect.field.replace(/^payments\./u, 'payment.');
    return key.startsWith(field + '.') &&
      (key.endsWith('.phase') ? phase !== null && canonicalPhase(phase) === canonicalPhase(effect.value) && quoteMatches(source.text, effect.value).length > 0
        : standardEffects[key]?.includes(normalize(effect.value)) === true);
  }
  return overlap(effect.field, field) > 0 && quoteMatches(source.text, effect.value).length > 0;
}

function compatibleAlternatives(candidate: CandidateRecord, field: string, source: Source, records: CheckedRecord[], phase: string | null) {
  const distinct = new Set<string>();
  const alternatives: Alternative[] = [];
  const excludedAlternatives: Decision['excludedAlternatives'] = [];
  for (const alternative of candidate.alternatives) {
    if (alternative.effects.length === 0 || !alternative.title.trim() || !alternative.description.trim()) continue;
    const encoding = alternative.effects.map(({ field: key, value }) => normalize(key) + '=' + normalize(value)).sort().join('&');
    if (distinct.has(encoding)) continue;
    distinct.add(encoding);
    const explicit = alternative.effects.map((effect) => matchingConstraint(source, records, effect, phase)).find(Boolean);
    const description = normalize(alternative.title + ' ' + alternative.description);
    const implied = field === 'confirmation' && /\b(?:confirmed? (?:immediately|instantly|automatically)|instant (?:reservation|confirmation)|immediately (?:reserv|confirm)\w*|you(?:'re| are) booked)\b/u.test(description) ?
      { field: 'confirmation.timing', value: 'immediate' } : null;
    const conflict = explicit || (implied && matchingConstraint(source, records, implied, phase));
    if (conflict) {
      excludedAlternatives.push({ title: alternative.title, reason: 'This example conflicts with a requirement in the request.', evidence: conflict });
      continue;
    }
    const effectFields = new Set<string>();
    const scoped = alternative.effects.every((effect) => {
      if (effectFields.has(effect.field)) return false;
      effectFields.add(effect.field);
      return scopedEffect(effect, field, source, phase);
    });
    if (scoped && terms(alternative.description).size > 0) alternatives.push(alternative);
  }
  return { alternatives: alternatives.length >= 2 ? alternatives.slice(0, 2) : [], excludedAlternatives };
}

export function buildDecision(
  candidate: CandidateRecord, record: CheckedRecord, source: Source, records: CheckedRecord[],
  candidateIds: ReadonlyMap<string, string>,
): Decision {
  const field = record.field === null ? fieldFor(candidate) : canonicalField(record.field);
  const clause = record.evidence ? source.text.slice(record.evidence.clauseStart, record.evidence.clauseEnd) : '';
  const tasks = records.filter((item) => item.status === 'confirmed' && (item.type === 'deliverable' || item.type === 'feature') &&
    (!record.phase || !item.phase || canonicalPhase(record.phase) === canonicalPhase(item.phase)));
  const affects = new Set(candidate.affects.map((id) => candidateIds.get(id) ?? id)
    .filter((id) => tasks.some((task) => task.id === id)));
  if (field === 'confirmation') {
    tasks.filter((task) => /\b(?:book\w*|reserv\w*|appointment\w*)\b/u.test(normalize(task.statement)))
      .forEach((task) => affects.add(task.id));
  }
  if (affects.size === 0 && field !== 'date' && !field.endsWith('date')) {
    tasks.filter((task) => overlap(task.statement, clause || field) > 0 &&
      (overlap(task.statement, clause || field) >= 2 || tasks.length === 1)).forEach((task) => affects.add(task.id));
  }

  const evidence = record.evidence;
  const direct = evidence && directQuestionFromSource(source.text, evidence);
  const question = direct &&
    !/\b(?:confirm that|agree that|surely|obviously|don't you)\b/u.test(normalize(withoutQuotedContent(direct)))
    ? direct : questionFor(candidate, field, clause, evidence?.quote ?? '');
  return { question, affects: [...affects], ...compatibleAlternatives(candidate, field, source, records, record.phase) };
}
