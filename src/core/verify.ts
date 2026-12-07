import { buildDecision, canonicalField, confirmationSettled, fieldFor, languageAllocationGap, launchMilestoneGap, missingLabel, missingMatters, referenceMaterialGap, reservationMethodGap, staffApprovalFeedback } from './decisions.ts';
import { enclosingSpan, indexEvidence, narrowClause, normalize, quoteMatches, sentences, withoutQuotedContent } from './evidence.ts';
import { actorInClause, canonicalPhase, clauseParts, guardOf, looksLikeIllustration, mainClause, mentionedLanguages, modality, numericValues, overlap, phaseOf, terms } from './meaning.ts';
import type { CandidateBatch, CandidateRecord, CheckedRecord, Commitment, Evidence, RecordStatus, RecordType, Review, Source } from './model.ts';

export class VerificationError extends Error {
  readonly code = 'UNVERIFIED_EXTRACTION';

  constructor(reason: string) {
    super(reason);
    this.name = 'VerificationError';
  }
}

function compareWithRole(proposedActor: string | null, proposedPhase: string | null, clause: string) {
  const source = mainClause(clause);
  const actor = actorInClause(source);
  const sourcePhase = phaseOf(source);
  return (actor !== null && actor === proposedActor ? 3 : 0) +
    (proposedPhase !== null && sourcePhase !== null && canonicalPhase(proposedPhase) === canonicalPhase(sourcePhase) ? 2 : 0);
}

function locate(source: Source, candidate: CandidateRecord, index: ReturnType<typeof indexEvidence>): { evidence: Evidence; focused: string; wide: string } {
  let matches = index.find(candidate.quote ?? '');
  if (matches.length === 0) throw new VerificationError('quote-not-found');

  const contexts = candidate.context ? index.find(candidate.context) : [];
  if (matches.length > 64 && contexts.length === 1) {
    const window = contexts[0];
    matches = matches.filter((quote) => window.start <= quote.start && quote.end <= window.end);
  }
  if (matches.length === 0 || matches.length > 64) throw new VerificationError('quote-occurrence-ambiguous');
  const proposed = mainClause(candidate.statement);
  const proposedActor = actorInClause(proposed);
  const proposedPhase = phaseOf(proposed);
  const candidates = matches.map((quote) => {
    const sentence = enclosingSpan(source.text, quote, index.passages);
    const context = contexts.find((span) => span.start <= quote.start && quote.end <= span.end);
    const scoped = narrowClause(source.text, sentence, quote);
    const focused = source.text.slice(scoped.start, scoped.end);
    const governing = context && (context.start < sentence.start || context.end > sentence.end) ? {
      start: Math.min(sentence.start, context.start),
      end: Math.max(sentence.end, context.end),
    } : sentence;
    const exact = source.text.slice(quote.start, quote.end);
    const score = (context ? 10 : 0) + compareWithRole(proposedActor, proposedPhase, focused);
    return { quote, governing, exact, focused, score };
  });
  candidates.sort((a, b) => b.score - a.score);
  const match = candidates[0];
  if (candidates[1]?.score === match.score) throw new VerificationError('quote-occurrence-ambiguous');

  return {
    evidence: {
      sourceId: source.id, start: match.quote.start, end: match.quote.end,
      clauseStart: match.governing.start, clauseEnd: match.governing.end,
      quote: match.exact, reason: 'Located in the original request with the governing wording.',
    },
    focused: match.focused,
    wide: source.text.slice(match.governing.start, match.governing.end),
  };
}

function inferredPhase(candidate: CandidateRecord, focused: string, wide: string): string | null {
  const phase = phaseOf(focused);
  if (phase) return canonicalPhase(phase);
  if (!candidate.phase) return null;
  const literal = quoteMatches(withoutQuotedContent(focused), candidate.phase);
  if (literal.length === 1) return focused.slice(literal[0].start, literal[0].end);

  const linked = phaseOf(wide);
  const focusedActor = actorInClause(focused);
  if (focusedActor && linked && canonicalPhase(linked) === canonicalPhase(candidate.phase) &&
    new RegExp('\\b(?:keep|retain|leave|continue)\\s+(?:the\\s+)?' + focusedActor + '\\b', 'iu').test(wide)) {
    return canonicalPhase(candidate.phase);
  }
  return null;
}

function inferredQuantity(candidate: CandidateRecord, focused: string): string | null {
  if (!candidate.quantity || candidate.commitment === 'missing') return null;
  const exact = quoteMatches(focused, candidate.quantity);
  if (exact.length === 1) return focused.slice(exact[0].start, exact[0].end);

  const proposed = numericValues(candidate.quantity);
  const source = numericValues(focused);
  if (proposed.size && ![...proposed].every((value) => source.has(value))) return null;
  // A number landing in a different slot cannot certify an arbitrary quantity phrase.
  const expression = /(?:\b(?:up to|at most|at least|exactly|no more than|no fewer than|a maximum of|a minimum of)\s+)?(?:\d+(?:[.,]\d+)*(?:%|\b)|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b)(?:\s+\p{L}+)/giu;
  const choices = [...focused.matchAll(expression)].filter(([phrase]) =>
    [...numericValues(phrase)].some((value) => proposed.has(value)) && overlap(phrase, candidate.quantity ?? '') > 0);
  const quantity = choices.length === 1 ? choices[0][0] : null;
  if (!quantity || overlap(candidate.quantity, quantity) < terms(candidate.quantity).size - 1) return null;
  return quantity;
}

const vagueQualifier = /\b(?:modern|stylish|clean|beautiful|professional|user[- ]friendly|soon|quickly|asap|reasonable|simple|better|fast(?:er)?|good|top|enough|various|some)\b/iu;
const vagueAttribute = /^(?:modern|stylish|clean|beautiful|professional|user[- ]friendly|soon|quickly|asap|as soon as possible|reasonable|simple|better|fast(?:er)?|good|top)[.!]*$/u;
const vagueStylePhrase = /^(?:(?:a|an|the) )?(?:modern|stylish|clean|beautiful|professional|user[- ]friendly|simple) (?:website|site|page|design|layout|look|style|interface|experience)$/u;
const approvalCue = /\b(?:approv\w*|consent\w*|authori[sz]\w*|grant\w*|signs? off|permission)\b/iu;
const openValue = /\b(?:which|whether|when|who|how|what|undefined|unclear|unspecified|to be confirmed|not specified|not decided)\b/iu;
const planning = /\b(?:versions?|variant|languages?|locali[sz]ation|metric|definition|approval|permission|acceptance|date|scope|workflow|confirmation|pace|quality|style|timing)\b/u;

function separableDecision(candidate: CandidateRecord, evidence: Evidence, focused: string, guard: string | null): boolean {
  const field = fieldFor(candidate);
  if (['confirmation', 'booking feedback', 'reservation method'].includes(field) && /\b(?:book\w*|reserv\w*|appointment\w*)\b/u.test(normalize(focused))) return true;
  if (guard && overlap(evidence.quote, guard) > 0 && /\b(?:approval|permission|prerequisite|condition|council|consent)\b/u.test(field)) return true;
  return vagueQualifier.test(evidence.quote) ||
    (/\b(?:allocation|languages?|locali[sz]ation|versions?|variants?)\b/u.test(field) &&
      Boolean(candidate.question) && mentionedLanguages(evidence.quote).length >= 2) ||
    (planning.test(field) && Boolean(candidate.question) && openValue.test(candidate.statement) &&
      /\b(?:english|marathi|both languages|campaign|top|reference|goal|similar to)\b/iu.test(evidence.quote));
}

function approvalIsSettled(source: Source, guard: string): boolean {
  return sentences(source.text).some(({ start, end }) => {
    const clause = source.text.slice(start, end);
    return modality(clause) === null && overlap(clause, guard) >= 2 &&
      /\b(?:has|have|already)\s+approved\b|\b(?:approval|permission|consent)\s+(?:is|was|has been)\s+(?:granted|received|given)\b|\b(?:has|have) signed off\b/iu.test(clause);
  });
}

function checkedType(candidate: CandidateRecord, commitment: Commitment, actor: string | null, sourceClause: string): RecordType {
  if (commitment === 'excluded') return 'exclusion';
  if (commitment === 'context') return 'context';
  const guard = commitment === 'conditional' ? guardOf(sourceClause) : null;
  if (guard && modality(sourceClause.replace(guard, ' ')) === 'excluded') return 'exclusion';
  if (actor === 'client' && /\b(?:provid\w*|suppl\w*|send|sent|writ\w*|upload|share|giv\w*)\b/iu.test(sourceClause) &&
    candidate.type !== 'date' && candidate.type !== 'constraint') return 'responsibility';
  if (commitment === 'required' && /\b(?:only\s+(?:the )?(?:staff|system|client|builder|customer|owner|admin)\s+(?:can|may|will|must)|(?:keep|leave)\b.{0,80}\b(?:unchanged|as is|as it is)|(?:each|every) \w+\s+has\s+\d+|the entire job|the whole job)\b/iu.test(sourceClause)) return 'constraint';
  if (actor === 'builder' && candidate.type === 'responsibility' &&
    /\b(?:writ\w*|design|build|create|produce|install|publish|draw|compose|shoot|edit|supply)\b/iu.test(sourceClause)) return 'deliverable';
  if (candidate.type === 'exclusion') return commitment === 'undecided' ? 'feature' : 'constraint';
  return candidate.type;
}

const quantityMarker = /\b(?:up to|at most|at least|exactly|no more than|no fewer than|a maximum of|a minimum of)\s+\S/iu;
const semanticMarker = /\b(?:only|without|except|excluding|must|not|cannot|never|after|before|per|using|existing|unchanged|entire job|this release)\b/iu;
const orderMarker = /\b(?:before|after|first|then|followed by|in (?:that|this|the specified|the given) order|respectively)\b/iu;
const strengthWords = new Set(['always', 'never', 'automatically', 'immediately', 'unlimited', 'free', 'guarantee', 'only', 'all', 'every', 'before', 'after']);

function reason(commitment: Commitment, evidence: Evidence, proposed: CandidateRecord, recovered: boolean): string {
  if (commitment === 'conditional') return 'The request makes this conditional. The prerequisite stays attached.';
  if (commitment === 'excluded') return 'The request rules this out within the scope shown.';
  if (commitment === 'undecided') return proposed.commitment === 'required' ?
    'The surrounding words leave this decision open.' : 'The quoted wording leaves the exact scope open.';
  if (commitment === 'context') return 'The wording supplies background or an example of the request.';
  if (recovered) return 'The statement follows the original wording and its qualifications.';
  return evidence.reason;
}

function statementFor(candidate: CandidateRecord, commitment: Commitment, focused: string, evidence: Evidence, actor: string | null,
  phase: string | null, guard: string | null): { statement: string; recovered: boolean } {
  const proposed = candidate.statement.trim();
  if (commitment === 'undecided' && candidate.commitment === 'undecided' && openValue.test(proposed) &&
    overlap(proposed, focused) > 0 && [...numericValues(proposed)].every((number) => numericValues(focused).has(number))) {
    return { statement: proposed, recovered: false };
  }
  if (commitment === 'undecided') return { statement: evidence.quote, recovered: true };

  const statementTerms = terms(proposed);
  const sourceTerms = terms(focused);
  const normalized = normalize(proposed);
  const allowedRole = actor === 'builder' ? ['builder', 'designer', 'developer'] : actor === 'client' ? ['owner'] : actor ? [actor] : [];
  const addsContent = [...statementTerms].some((term) => !sourceTerms.has(term) && !allowedRole.includes(term));
  const numbers = numericValues(focused);
  const proposedNumbers = numericValues(proposed);
  const losesQuantity = [...numbers].some((number) => !proposedNumbers.has(number)) ||
    (quantityMarker.test(focused) && !quantityMarker.test(proposed));
  const addsNumbers = [...proposedNumbers].some((number) => !numbers.has(number));
  const addsForce = [...strengthWords].some((word) => normalized.split(/\s+/u).includes(word) &&
    !normalize(focused).split(/\s+/u).includes(word));
  const sourcePhase = phase ? canonicalPhase(phase) : null;
  const keepsPhase = sourcePhase === null || normalize(proposed).includes(sourcePhase);
  const explicitActor = actorInClause(mainClause(proposed)) ??
    (/^(?:the )?(?:client|we|i)\b/iu.test(proposed) ? 'client' : /^(?:the )?(?:builder|designer|developer|you)\b/iu.test(proposed) ? 'builder' : null);
  const compatibleActor = explicitActor === null || explicitActor === actor;
  const keepsGuard = guard === null || normalize(proposed).includes(normalize(guard));
  const sameForce = commitment === 'excluded' ? modality(proposed) === 'excluded' :
    commitment === 'conditional' ? modality(proposed) === 'conditional' : modality(proposed) !== 'excluded';
  const preservesOrder = !orderMarker.test(focused) || normalized.replace(/[.!?]+$/u, '') === normalize(focused).replace(/[.!?]+$/u, '');
  const keepsSpecificity = !semanticMarker.test(focused) ||
    (normalized === normalize(focused) || (!losesQuantity && [...sourceTerms].every((term) => statementTerms.has(term))));
  if (proposed && !addsContent && !losesQuantity && !addsNumbers && !addsForce && keepsPhase && compatibleActor &&
    keepsGuard && sameForce && keepsSpecificity && preservesOrder) return { statement: proposed, recovered: false };

  return { statement: focused, recovered: true };
}

export function verifyRecord(source: Source, candidate: CandidateRecord): CheckedRecord | null {
  return verifyIndexedRecord(source, candidate, indexEvidence(source.text));
}

function verifyIndexedRecord(source: Source, candidate: CandidateRecord, index: ReturnType<typeof indexEvidence>): CheckedRecord | null {
  if (candidate.commitment === 'missing') return null;

  const { evidence, focused, wide } = locate(source, candidate, index);
  const { main, guard } = clauseParts(focused);
  const actor = actorInClause(main);
  const phase = inferredPhase(candidate, main, wide);
  const signal = modality(focused);
  const selectedPhrase = normalize(evidence.quote).replace(/[.!?,;]+$/u, '');
  const approval = Boolean(guard && approvalCue.test(guard) && signal === 'conditional' &&
    normalize(focused).replace(/[.!?,;]+$/u, '') !== selectedPhrase &&
    (candidate.type === 'responsibility' || candidate.type === 'workflow' || candidate.commitment === 'undecided') &&
    (normalize(guard).replace(/[.!?,;]+$/u, '') === selectedPhrase ||
      (quoteMatches(guard, evidence.quote).length === 1 && approvalCue.test(evidence.quote))));
  if (approval && guard && approvalIsSettled(source, guard)) return null;
  const styleField = candidate.type === 'quality' || /\b(?:style|look|appearance|visual)\b/iu.test(candidate.field ?? '');
  const namedDesign = /\b(?:named|called|theme|template)\b/iu.test(focused);
  const vague = (['quality', 'date', 'constraint', 'workflow'] as RecordType[]).includes(candidate.type) &&
    (vagueAttribute.test(selectedPhrase) || (styleField && !namedDesign && vagueStylePhrase.test(selectedPhrase)));
  const related = overlap(candidate.statement, focused) > 0 || Boolean(candidate.field && overlap(candidate.field, focused));
  if (!related && !(candidate.commitment === 'undecided' && separableDecision(candidate, evidence, focused, guard))) {
    throw new VerificationError('claim-does-not-match-clause');
  }
  const proposed = candidate.commitment;
  let commitment: Commitment = signal ?? proposed;
  if (vague || approval || (proposed === 'undecided' && separableDecision(candidate, evidence, focused, guard))) commitment = 'undecided';
  if (proposed === 'undecided' && !signal && commitment === proposed &&
    !separableDecision(candidate, evidence, focused, guard)) return null;
  if (proposed === 'excluded' && signal === null) {
    throw new VerificationError('exclusion-not-supported');
  }
  if (proposed === 'conditional' && signal === null) {
    throw new VerificationError('prerequisite-not-supported');
  }
  if (proposed === 'context' && signal === null && !looksLikeIllustration(focused)) return null;

  const status: RecordStatus = commitment === 'undecided' ? 'unclear' : commitment === 'context' ? 'context' : 'confirmed';
  const type = approval ? 'workflow' : checkedType(candidate, commitment, actor, focused);
  const { statement, recovered } = statementFor(candidate, commitment, focused, evidence, actor, phase, guard);
  const explanation = reason(commitment, evidence, candidate, recovered);
  return {
    id: candidate.id, type, statement, status, commitment,
    actor, quantity: inferredQuantity(candidate, focused), phase, guard: commitment === 'conditional' ? guard : null,
    field: approval ? candidate.field ?? 'prerequisite.approval' : candidate.field,
    reason: explanation, evidence: { ...evidence, reason: explanation }, decision: null,
  };
}

function gap(candidate: CandidateRecord): CheckedRecord {
  const date = fieldFor(candidate).endsWith('date');
  const reason = date ? 'The timing affects the delivery plan.' : 'This affects the scope or materials needed for the requested work.';
  return {
    id: candidate.id, type: candidate.type, statement: missingLabel(candidate), status: 'missing', commitment: 'missing',
    actor: null, quantity: null, phase: null, guard: null, field: candidate.field, reason, evidence: null, decision: null,
  };
}

function fingerprint(record: CheckedRecord) {
  const type = record.status === 'confirmed' && (record.type === 'feature' || record.type === 'deliverable') ? 'builder task' : record.type;
  return record.status === 'missing' || record.status === 'unclear' ?
    [record.status, canonicalField(record.field ?? record.statement), record.actor ?? '', record.phase ? canonicalPhase(record.phase) : ''].join(':') :
    [record.status, type, normalize(record.statement).replace(/[.!?]+$/u, ''), record.commitment, record.actor ?? '',
      record.phase ? canonicalPhase(record.phase) : '', normalize(record.guard ?? '')].join(':');
}

function collapseRepeatedConstraints(records: CheckedRecord[], candidateIds: Map<string, string>): CheckedRecord[] {
  // A task can already say its whole constraint verbatim. Keep independent constraints and proofs.
  const taskByProof = new Map<string, string>();
  const sameProof = (record: CheckedRecord) => JSON.stringify([
    normalize(record.statement).replace(/[.!?]+$/u, ''), record.commitment, record.actor, record.phase, record.guard,
    record.evidence?.sourceId, record.evidence?.clauseStart, record.evidence?.clauseEnd,
  ]);
  for (const record of records) {
    if (record.status === 'confirmed' && record.evidence && (record.type === 'deliverable' || record.type === 'feature')) {
      taskByProof.set(sameProof(record), record.id);
    }
  }

  const removed = new Map<string, string>();
  const retained = records.filter((record) => {
    if (record.status !== 'confirmed' || record.type !== 'constraint' || !record.evidence) return true;
    const task = taskByProof.get(sameProof(record));
    if (!task) return true;
    removed.set(record.id, task);
    return false;
  });
  if (removed.size === 0) return records;
  for (const [candidate, checked] of candidateIds) {
    const task = removed.get(checked);
    if (task) candidateIds.set(candidate, task);
  }
  return retained;
}

export function verify(source: Source, candidates: CandidateBatch): Review {
  const index = indexEvidence(source.text);
  const duplicateIds = new Set<string>();
  const seen = new Map<string, string>();
  const candidateIds = new Map<string, string>();
  const candidateById = new Map<string, CandidateRecord>();
  const records: CheckedRecord[] = [];

  const add = (record: CheckedRecord) => {
    const key = fingerprint(record);
    const previous = seen.get(key);
    if (previous) {
      candidateIds.set(record.id, previous);
      return;
    }
    seen.set(key, record.id);
    candidateIds.set(record.id, record.id);
    records.push(record);
  };

  for (const candidate of candidates.records) {
    if (duplicateIds.has(candidate.id)) throw new VerificationError('duplicate-candidate-id');
    duplicateIds.add(candidate.id);
    candidateById.set(candidate.id, candidate);
    const record = verifyIndexedRecord(source, candidate, index);
    if (record && !(record.status === 'unclear' && fieldFor(candidate) === 'confirmation' && confirmationSettled(source, record.phase))) add(record);
  }
  for (const candidate of candidates.records) {
    if (candidate.commitment === 'missing' && missingMatters(candidate, source.text, records)) add(gap(candidate));
  }
  const inferredDecision = staffApprovalFeedback(source, records, duplicateIds) ?? reservationMethodGap(source, records, duplicateIds);
  if (inferredDecision) {
    const checked = verifyIndexedRecord(source, inferredDecision, index);
    if (checked) {
      candidateById.set(inferredDecision.id, inferredDecision);
      duplicateIds.add(inferredDecision.id);
      add(checked);
    }
  }
  const languageAllocation = languageAllocationGap(source, records, duplicateIds);
  if (languageAllocation) {
    const checked = verifyIndexedRecord(source, languageAllocation, index);
    if (checked) {
      candidateById.set(languageAllocation.id, languageAllocation);
      duplicateIds.add(languageAllocation.id);
      add(checked);
    }
  }
  const referenceMaterial = referenceMaterialGap(source, records, duplicateIds);
  if (referenceMaterial) {
    candidateById.set(referenceMaterial.id, referenceMaterial);
    duplicateIds.add(referenceMaterial.id);
    add(gap(referenceMaterial));
  }
  const schedule = launchMilestoneGap(source.text, records, duplicateIds);
  if (schedule) {
    candidateById.set(schedule.id, schedule);
    add(gap(schedule));
  }
  if (records.length === 0) throw new VerificationError('no-checkable-records');

  const retained = collapseRepeatedConstraints(records, candidateIds);
  return {
    source,
    records: retained.map((record) => {
      const candidate = candidateById.get(record.id);
      if (!candidate || (record.status !== 'unclear' && record.status !== 'missing')) return record;
      return { ...record, decision: buildDecision(candidate, record, source, retained, candidateIds) };
    }),
  };
}
