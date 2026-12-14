import {
  approvalTerms, buildDecision, canonicalField, confirmationSettled, fieldFor, inlineDateLabel, isCalendarDate, languageAllocationGap,
  launchMilestoneGap, missingLabel, missingMatters, referenceMaterialGap, reservationMethodGap, retainsDates, scheduleField, settledDate,
  namedDeliveryDeadline, shortWebsitePurposeGap, staffApprovalFeedback, vagueDeadline,
} from './decisions.ts';
import { enclosingSpan, indexEvidence, narrowClause, normalize, quotedWording, quoteMatches, sentences, withoutQuotedContent } from './evidence.ts';
import { actorInClause, canonicalPhase, clauseParts, guardOf, hasQualifiedGrant, isScopeClosure, looksLikeIllustration, mainClause, mentionedLanguages, modality, numericValues, overlap, phaseOf, reportedHypotheticalAssignment, terms } from './meaning.ts';
import type { CandidateBatch, CandidateRecord, CheckedRecord, Commitment, Evidence, RecordStatus, RecordType, Review, Source } from './model.ts';
import { sparseWebsiteIntake, WEBSITE_PURPOSE } from './website-intake.ts';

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

function countedTask(clause: string, proposed: string): string | null {
  const list = /^(?<verb>(?:build|create|deliver|design|make|prepare|print) )(?<first>[^,;.!?]+) and (?<second>[^,;.!?]+)[.!]?$/iu.exec(clause)?.groups;
  if (!list) return null;
  const items = [list.first, list.second];
  const simpleCount = /^(\d+|[a-z]+) (?:[\p{L}\p{M}-]+ ){0,2}(?:pages?|posters?|flyers?|slides?|signs?|brochures?|forms?|cards?|labels?|prints?|copies|files?)$/iu;
  if (!items.every((item) => {
    const value = simpleCount.exec(item)?.[1];
    return value && numericValues(value).size === 1 && !/\b(?:if|unless|only|except|before|after|by|with|without|for|per|each|total|combined|altogether|overall|more|less|additional|extra)\b/iu.test(item);
  })) return null;
  const wording = normalize(proposed).replace(/[.!]$/u, '');
  const selected = items.find((item) => normalize(list.verb + item) === wording);
  return selected ? list.verb + selected + (clause.match(/[.!]$/u)?.[0] ?? '') : null;
}

const continuedTaskActions: Record<string, string> = {
  designing: 'design', printing: 'print', publishing: 'publish',
  delivering: 'deliver', shipping: 'ship', installing: 'install',
};

function adjacentTaskCondition(source: string, clause: string, end: number, index: ReturnType<typeof indexEvidence>) {
  if (modality(clause) !== null) return null;
  const next = index.passages.find((span) => span.start >= end);
  if (!next || !/^ *(?:\r?\n *)?$/u.test(source.slice(end, next.start))) return null;
  const wording = source.slice(next.start, next.end);
  const continuation = /^(\p{L}+) (?:the )?([\p{L}\p{M}-]+(?: [\p{L}\p{M}-]+){0,4}) is ((?:conditional on|contingent on|subject to) [^.!?;]+)[.!]?$/iu.exec(wording);
  if (!continuation) return null;
  const action = continuedTaskActions[continuation[1].toLowerCase()];
  const task = /^(?:please )?(\p{L}+) (?:the |an? )?(?:(?:up to |at most |at least |exactly )?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty|forty) )?([\p{L}\p{M}-]+(?: [\p{L}\p{M}-]+){0,4})[.!]?$/iu.exec(clause);
  if (!action || !task || normalize(task[1]) !== action || normalize(task[2]) !== normalize(continuation[2])) return null;
  const guard = continuation[3].trim();
  return { end: next.end, focused: clause.replace(/[.!]$/u, '') + ', ' + guard };
}

function sameClauseWording(left: string, right: string): boolean {
  const wording = (value: string) => normalize(value).replace(/[.!?;]+$/u, '');
  return wording(left) === wording(right);
}

function exactScopedQuotation(source: string, quote: { start: number; end: number }, statement: string,
  index: ReturnType<typeof indexEvidence>) {
  // A broad quote can cover both builders and clients or both a task and an exclusion.
  // Realign it only when the statement is itself the exact wording of one source clause.
  const wording = statement.trim().replace(/[.!?;]+$/u, '');
  if (terms(wording).size < 2 || sameClauseWording(source.slice(quote.start, quote.end), wording)) return quote;
  const inside = index.find(wording).filter(span => quote.start <= span.start && span.end <= quote.end);
  if (inside.length !== 1) return quote;
  const selected = inside[0];
  const sentence = enclosingSpan(source, selected, index.passages);
  const clause = narrowClause(source, sentence, selected);
  return sameClauseWording(source.slice(clause.start, clause.end), wording) ? selected : quote;
}

function alignCoveredClauses(source: Source, candidates: CandidateRecord[], index: ReturnType<typeof indexEvidence>) {
  const located = candidates.flatMap(candidate => {
    if (!candidate.quote) return [];
    const matches = index.find(candidate.quote);
    if (matches.length !== 1) return [];
    const broad = matches[0];
    const exact = exactScopedQuotation(source.text, broad, candidate.statement, index);
    return sameClauseWording(source.text.slice(exact.start, exact.end), candidate.statement) ? [{ candidate, broad, exact }] : [];
  });
  const replacements = new Map<CandidateRecord, CandidateRecord>();
  const separatorOnly = (value: string) => /^[\s,.!?;:]*$/u.test(value.replace(/\b(?:and|but|however|whereas)\b/giu, ''));
  for (const { candidate, broad, exact } of located) {
    if (broad === exact) continue;
    const siblings = located.map(item => item.exact).filter(span => span.start >= broad.start && span.end <= broad.end)
      .sort((left, right) => left.start - right.start);
    let covered = broad.start;
    for (const span of siblings) {
      if (!separatorOnly(source.text.slice(covered, span.start))) throw new VerificationError('claim-does-not-match-clause');
      covered = Math.max(covered, span.end);
    }
    if (!separatorOnly(source.text.slice(covered, broad.end))) throw new VerificationError('claim-does-not-match-clause');
    replacements.set(candidate, { ...candidate, quote: source.text.slice(exact.start, exact.end) });
  }
  return candidates.map(candidate => replacements.get(candidate) ?? candidate);
}

export function locate(source: Source, candidate: CandidateRecord, index: ReturnType<typeof indexEvidence>): { evidence: Evidence; focused: string; wide: string } {
  const quotation = candidate.quote?.trim() ?? '';
  let matches = index.find(quotation);
  if (matches.length === 0 && /[.!?]$/u.test(quotation)) {
    // Only recover a complete source passage. Matching an embedded phrase can
    // make an example or a report look like an independent assignment.
    const wording = quotation.replace(/[.!?]+$/u, '');
    if (terms(wording).size >= 2) {
      const passageByStart = new Map(index.passages.map((passage, position) => [passage.start, { passage, position }]));
      matches = index.find(wording).filter(({ start, end }) => {
        const match = passageByStart.get(start);
        if (!match || end > match.passage.end || !/^[.!?;]*$/u.test(source.text.slice(end, match.passage.end))) return false;
        const previous = index.passages[match.position - 1];
        return !previous || !/[:,]$/u.test(source.text.slice(previous.start, previous.end));
      });
    }
  }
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
  const candidates = matches.map(quote => {
    const sentence = enclosingSpan(source.text, quote, index.passages);
    const context = contexts.find((span) => span.start <= quote.start && quote.end <= span.end);
    const initial = narrowClause(source.text, sentence, quote);
    const limiterOnly = /^(?:without|with no|excluding|except for)\b/iu.test(source.text.slice(initial.start, initial.end));
    const attached = limiterOnly && candidate.commitment === 'excluded' && initial.start > sentence.start
      ? narrowClause(source.text, sentence, { start: initial.start - 1, end: quote.end }) : initial;
    const attachedText = source.text.slice(attached.start, attached.end);
    const scoped = attached !== initial && (hasQualifiedGrant(mainClause(attachedText)) || modality(attachedText) === 'context')
      ? attached : initial;
    let focused = source.text.slice(scoped.start, scoped.end);
    const prefix = source.text.slice(sentence.start, scoped.start);
    const visiblePrefix = normalize(withoutQuotedContent(prefix));
    // An additive clause can still belong to the reported exercise. An
    // explicit contrast or independent instruction establishes new scope.
    if (/\b(?:and|while)$/u.test(visiblePrefix) && reportedHypotheticalAssignment(visiblePrefix) &&
      !/\b(?:but|however|whereas|in reality|actual (?:job|task|request|project))\b/u.test(visiblePrefix) &&
      !/^(?:regardless|anyway|independently|separately|either way|in reality|actually)\b/iu.test(focused)) {
      focused = prefix + focused;
    }
    // A fronted condition governs coordinated promises with different subjects.
    // Preserve the qualifier while checking the actor of this promise on its own.
    if (/\band\s+$/iu.test(prefix) && !/\b(?:regardless|anyway|independently|either way)\b/iu.test(focused)) {
      const guard = guardOf(prefix);
      if (guard && prefix.startsWith(guard) && !/\b(?:but|however|whereas)\b/iu.test(withoutQuotedContent(prefix.slice(guard.length)))) {
        focused = guard + ', ' + focused;
      }
    }
    const continuation = scoped.start === sentence.start && scoped.end === sentence.end
      ? adjacentTaskCondition(source.text, focused, sentence.end, index) : null;
    focused = continuation?.focused ?? countedTask(focused, candidate.statement) ?? focused;
    const governing = {
      start: Math.min(sentence.start, context?.start ?? sentence.start),
      end: Math.max(continuation?.end ?? sentence.end, context?.end ?? sentence.end),
    };
    const evidenceSpan = scoped === initial ? quote : scoped;
    const exact = source.text.slice(evidenceSpan.start, evidenceSpan.end);
    const score = (context ? 10 : 0) + compareWithRole(proposedActor, proposedPhase, focused);
    return { quote: evidenceSpan, governing, exact, focused, score };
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
  if (!candidate.phase || isCalendarDate(candidate.phase)) return null;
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
  const proposed = numericValues(candidate.quantity);
  if (!proposed.size && !/\b(?:all|both|each|every|single|double|pair|dozen|half|quarter|hundred|thousand)\b/iu.test(candidate.quantity)) return null;
  const exact = quoteMatches(focused, candidate.quantity);
  if (exact.length === 1) return focused.slice(exact[0].start, exact[0].end);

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

const vagueQualifier = /\b(?:modern|stylish|clean|beautiful|professional|polished|user[- ]friendly|high[- ]quality|soon|quickly|asap|reasonable|simple|better|fast(?:er)?|good|great|nice|decent|top|enough|various|some)\b/iu;
const vagueAttribute = /^(?:modern|stylish|clean|beautiful|professional|polished|user[- ]friendly|high[- ]quality|soon|quickly|asap|as soon as possible|reasonable|simple|better|fast(?:er)?|good|great|nice|decent|top)[.!]*$/u;
const vagueStylePhrase = /^(?:(?:a|an|the) )?(?:modern|stylish|clean|beautiful|professional|polished|user[- ]friendly|high[- ]quality|simple|good|great|nice|decent|better) (?:website|site|page|design|layout|look|style|interface|experience)$/u;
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
  const approval = approvalTerms(guard);
  return sentences(source.text).some(({ start, end }) => {
    const clause = source.text.slice(start, end);
    if (modality(clause) !== null) return false;
    const settled = /^(.{2,60}?)\s+(?:has |have )?(?:already )?(?:approved|rejected|declined)\s+([^.,;!?]{1,100})[.!]?$/iu.exec(clause);
    if (approval && settled) return normalize(settled[1]) === normalize(approval.approver) &&
      normalize(settled[2]) === normalize(approval.action);
    return overlap(clause, guard) >= 2 &&
      /\b(?:has|have|already)\s+approved\b|\b(?:approval|permission|consent)\s+(?:is|was|has been)\s+(?:granted|received|given)\b|\b(?:has|have) signed off\b/iu.test(clause);
  });
}

const explicitFutureSupply = /\b(?:will|shall|must|should|is going to|are going to)\s+(?:provid\w*|suppl\w*|send\w*|upload\w*|shar\w*|giv\w*|lend|loan)\b|\b(?:we|i|you)'ll\s+(?:provid\w*|suppl\w*|send\w*|upload\w*|shar\w*|giv\w*|lend|loan)\b/u;
const completedSupply = /\b(?:i|we|the client)\s+(?:(?:has|have|already)\s+)*(?:provided|supplied|sent|uploaded|shared|given|lent|loaned)\b/u;

function usesExistingInput(value: string): boolean {
  const text = normalize(withoutQuotedContent(value));
  return /^(?:please )?(?:use|reuse|keep|apply|incorporate)\b/u.test(text) &&
    /\b(?:(?:our|the) (?:already )?(?:existing|current|supplied|provided)|client[- ](?:supplied|provided)|already (?:supplied|provided|sent)|(?:supplied|provided) by (?:us|the client))\b/u.test(text) &&
    !explicitFutureSupply.test(text);
}

function builderUsesClientAsset(clause: string): boolean {
  const text = normalize(withoutQuotedContent(clause));
  return affirmativeWork.test(text) &&
    /\b(?:using|with|from)\b[^.;!?]*\b(?:client[- ](?:provided|supplied)|(?:provided|supplied) by (?:us|the client)|(?:our|the client's) (?:already )?(?:supplied|provided|existing|current)|(?:we|the client) (?:will|must) (?:provide|supply|send))\b/u.test(text);
}

function checkedType(candidate: CandidateRecord, commitment: Commitment, actor: string | null, sourceClause: string): RecordType {
  if (commitment === 'excluded') return 'exclusion';
  if (commitment === 'context') return 'context';
  const guard = commitment === 'conditional' ? guardOf(sourceClause) : null;
  if (guard && modality(sourceClause.replace(guard, ' ')) === 'excluded') return 'exclusion';
  if (actor === 'builder' && usesExistingInput(mainClause(sourceClause))) return 'constraint';
  if (actor === 'client' && /\b(?:provid\w*|suppl\w*|send|sent|writ\w*|upload\w*|shar\w*|giv\w*|prepar\w*|collect\w*|lend(?:s|ing)?|lent|loan(?:s|ed|ing)?)\b/iu.test(sourceClause) &&
    candidate.type !== 'date' && (candidate.type !== 'constraint' || explicitFutureSupply.test(normalize(mainClause(sourceClause))))) return 'responsibility';
  if (commitment === 'required' && /\b(?:only\s+(?:the )?(?:staff|system|client|builder|customer|owner|admin)\s+(?:can|may|will|must)|(?:keep|leave)\b.{0,80}\b(?:unchanged|as is|as it is)|(?:each|every) \w+\s+has\s+\d+|the entire job|the whole job)\b/iu.test(sourceClause)) return 'constraint';
  if (actor === 'builder' && candidate.type === 'responsibility' && (builderUsesClientAsset(mainClause(sourceClause)) ||
    /\b(?:writ\w*|design|build|create|produce|install|publish|draw|compose|shoot|edit|supply|choose|pick|select|prepare|collect)\b/iu.test(sourceClause))) return 'deliverable';
  if (candidate.type === 'exclusion') return commitment === 'undecided' ? 'feature' : 'constraint';
  return candidate.type;
}

const quantityMarker = /\b(?:up to|at most|at least|exactly|no more than|no fewer than|a maximum of|a minimum of)\s+\S/iu;
const semanticMarker = /\b(?:only|without|except|excluding|must|not|cannot|never|after|before|per|using|existing|unchanged|entire job|this release)\b/iu;
const affirmativeWork = /^(?:please\s+|(?:you|the (?:builder|designer|developer|installer))\s+(?:must|will|shall|should|need to)\s+)?(?:add|build|convert|create|deliver|design|develop|draft|draw|edit|export|forward|hand off|hand over|implement|install|make|prepare|print|produce|publish|redesign|replace|return|send|set up|share|ship|submit|transfer|translate|update|upload|write)\s+\S/iu;
const deliveryDetail = /\b(?:as|for|from|in|into|through|to|via|with)\s+\S/iu;
const directedDeliveryDetail = /\b(?:as|by|for|from|in|into|on|through|to|via|with)\s+(?!(?:it|me|us|you|them)\b)\S/iu;
const tentativeAddition = /\b(?:optionally|(?:optional|possible|potential) (?:later )?(?:addition|extension|follow[- ]on)|(?:optional|possible|potential) (?:future|later) feature)\b/iu;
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
  phase: string | null, guard: string | null, retainSourceDetails: boolean): { statement: string; recovered: boolean } {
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
  const keepsTiming = !completedSupply.test(normalize(withoutQuotedContent(mainClause(focused)))) || !explicitFutureSupply.test(normalized);
  const keepsGuard = guard === null || normalize(proposed).includes(normalize(guard));
  const sameForce = commitment === 'excluded' ? modality(proposed) === 'excluded' :
    commitment === 'conditional' ? modality(proposed) === 'conditional' : modality(proposed) !== 'excluded';
  const literalsMatch = JSON.stringify(quotedWording(proposed)) === JSON.stringify(quotedWording(focused));
  const orderedSlots = numbers.size > 1 || /\b(?:replace|rename|swap|exchange|translate)\b|\bfrom\b.+\bto\b/iu.test(focused);
  const keepsExactWording = !(orderMarker.test(focused) || orderedSlots || /\bwith no\b/iu.test(focused)) ||
    normalized.replace(/[.!?]+$/u, '') === normalize(focused).replace(/[.!?]+$/u, '');
  const task = (candidate.type === 'deliverable' || candidate.type === 'feature') &&
    (commitment === 'required' || commitment === 'conditional');
  const directive = withoutQuotedContent(mainClause(focused));
  const includesDetails = task && !tentativeAddition.test(directive) && (affirmativeWork.test(directive) && directedDeliveryDetail.test(directive) ||
    namedDeliveryDeadline(focused, focused) || retainSourceDetails && deliveryDetail.test(focused) && !vagueQualifier.test(focused));
  const keepsSpecificity = (!semanticMarker.test(focused) && !includesDetails) ||
    (normalized === normalize(focused) || (!losesQuantity && [...sourceTerms].every((term) => statementTerms.has(term))));
  if (proposed && !addsContent && !losesQuantity && !addsNumbers && !addsForce && keepsPhase && compatibleActor &&
    keepsGuard && sameForce && keepsSpecificity && keepsExactWording && keepsTiming && literalsMatch && retainsDates(focused, proposed)) return { statement: proposed, recovered: false };

  return { statement: focused, recovered: true };
}

export function verifyRecord(source: Source, candidate: CandidateRecord): CheckedRecord | null {
  return verifyIndexedRecord(source, candidate, indexEvidence(source.text));
}

function verifyIndexedRecord(source: Source, candidate: CandidateRecord, index: ReturnType<typeof indexEvidence>,
  retainSourceDetails = false): CheckedRecord | null {
  if (candidate.commitment === 'missing') return null;

  const { evidence, focused, wide } = locate(source, candidate, index);
  const timing = candidate.type === 'date' ? vagueDeadline.exec(withoutQuotedContent(evidence.quote)) : null;
  if (timing) {
    evidence.start += timing.index;
    evidence.quote = source.text.slice(evidence.start, evidence.start + timing[1].length);
    evidence.end = evidence.start + evidence.quote.length;
    candidate = { ...candidate, field: scheduleField(focused) };
  }
  const { main, guard } = clauseParts(focused);
  const actor = usesExistingInput(main) || builderUsesClientAsset(main) ? 'builder'
    : completedSupply.test(normalize(withoutQuotedContent(main))) ? 'client' : actorInClause(main);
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
  const sourceWording = normalize(withoutQuotedContent(focused));
  const explicitScopeClosure = isScopeClosure(focused) && signal === null ||
    (selectedPhrase === "that's all" && /,\s+that's all[.!]*$/u.test(sourceWording));
  const related = overlap(candidate.statement, focused) > 0 || Boolean(candidate.field && overlap(candidate.field, focused));
  if (!related && !explicitScopeClosure && !(candidate.commitment === 'undecided' && separableDecision(candidate, evidence, focused, guard))) {
    throw new VerificationError('claim-does-not-match-clause');
  }
  const proposed = candidate.commitment;
  const restoredGrant = (candidate.type === 'exclusion' || proposed === 'excluded') &&
    (signal === null || signal === 'conditional') && hasQualifiedGrant(main);
  let commitment: Commitment = explicitScopeClosure ? 'required' : signal ?? proposed;
  if (vague || approval || (proposed === 'undecided' && separableDecision(candidate, evidence, focused, guard))) commitment = 'undecided';
  if (proposed === 'undecided' && !signal && commitment === proposed &&
    !separableDecision(candidate, evidence, focused, guard)) return null;
  const exactPositive = (proposed === 'excluded' || proposed === 'conditional') && signal === null &&
    affirmativeWork.test(focused) && sameClauseWording(candidate.statement, focused);
  if (exactPositive || restoredGrant && !signal) commitment = 'required';
  if (proposed === 'excluded' && signal === null && !explicitScopeClosure && !exactPositive && !restoredGrant) {
    throw new VerificationError('exclusion-not-supported');
  }
  if (proposed === 'conditional' && signal === null && !explicitScopeClosure && !exactPositive) {
    throw new VerificationError('prerequisite-not-supported');
  }
  if (proposed === 'context' && signal === null && !explicitScopeClosure && !looksLikeIllustration(focused)) return null;

  const status: RecordStatus = commitment === 'undecided' ? 'unclear' : commitment === 'context' ? 'context' : 'confirmed';
  const type = explicitScopeClosure ? 'constraint' : approval ? 'workflow' : restoredGrant || exactPositive && candidate.type === 'exclusion'
    ? 'deliverable' : checkedType(candidate, commitment, actor, focused);
  const inlineDate = commitment === 'required' && type === 'date' && !phase && inlineDateLabel(evidence.quote, focused);
  const sourcedLabel = restoredGrant ? focused : explicitScopeClosure ? evidence.quote :
    timing && commitment === 'undecided' ? missingLabel(candidate) : inlineDate;
  const { statement, recovered } = sourcedLabel
    ? { statement: sourcedLabel, recovered: false }
    : statementFor(candidate, commitment, focused, evidence, actor, phase, guard, retainSourceDetails);
  const explanation = reason(commitment, evidence, candidate, recovered);
  return {
    id: candidate.id, type, statement, status, commitment,
    actor, quantity: inferredQuantity(candidate, focused), phase, guard: commitment === 'conditional' ? guard : null,
    field: approval ? candidate.field ?? 'prerequisite.approval'
      : fieldFor(candidate) === WEBSITE_PURPOSE ? WEBSITE_PURPOSE : candidate.field,
    reason: explanation, evidence: { ...evidence, reason: explanation }, decision: null,
  };
}

function approvalGaps(source: Source, records: CheckedRecord[], usedIds: ReadonlySet<string>, index: ReturnType<typeof indexEvidence>): CandidateRecord[] {
  const gaps = new Map<string, CandidateRecord>();
  for (const task of records) {
    const { evidence, guard } = task;
    if (task.status !== 'confirmed' || !guard || !evidence || !['deliverable', 'feature'].includes(task.type)) continue;
    const approval = approvalTerms(guard);
    if (!approval || approvalIsSettled(source, guard)) continue;
    const context = source.text.slice(evidence.clauseStart, evidence.clauseEnd);
    if (quoteMatches(context, guard).length !== 1 || index.find(context).length !== 1) continue;
    if (records.some((record) => record.status === 'unclear' && record.evidence &&
      /\b(?:approval|permission|prerequisite)\b/u.test(canonicalField(record.field ?? '')) &&
      record.evidence.start >= evidence.clauseStart && record.evidence.end <= evidence.clauseEnd &&
      quoteMatches(guard, record.evidence.quote).length === 1)) continue;

    const key = normalize(`${approval.approver}: ${approval.action}: ${task.phase ?? ''}`);
    const duplicate = gaps.get(key);
    if (duplicate) {
      duplicate.affects.push(task.id);
      continue;
    }
    let id = `prerequisite-approval-${gaps.size + 1}`;
    while (usedIds.has(id)) id += '_';
    const field = `prerequisite.approval ${approval.approver} ${approval.action}`;
    gaps.set(key, {
      id, type: 'workflow', statement: `Approval from ${approval.approver} is unconfirmed.`, quote: guard, context,
      commitment: 'undecided', actor: null, quantity: null, phase: task.phase, guard: null, field,
      reason: 'The requested work depends on an explicit approval that the request has not confirmed.',
      question: `Has ${approval.approver} approved ${approval.action}?`, affects: [task.id], alternatives: [],
    });
  }
  return [...gaps.values()];
}

function gap(candidate: CandidateRecord): CheckedRecord {
  const field = fieldFor(candidate);
  const reason = field.endsWith('date') ? 'The timing affects the delivery plan.' : 'This affects the scope or materials needed for the requested work.';
  return {
    id: candidate.id, type: candidate.type, statement: missingLabel(candidate), status: 'missing', commitment: 'missing',
    actor: null, quantity: null, phase: null, guard: null, field: field === WEBSITE_PURPOSE ? field : candidate.field,
    reason, evidence: null, decision: null,
  };
}

function restoreDatedDeliveries(source: Source, records: CheckedRecord[], candidates: ReadonlyMap<string, CandidateRecord>,
  usedIds: Set<string>, index: ReturnType<typeof indexEvidence>, add: (record: CheckedRecord) => void): void {
  for (const record of records.slice()) {
    const { evidence } = record;
    const candidate = candidates.get(record.id);
    if (!candidate || !evidence || record.type !== 'date' || record.status !== 'confirmed' || record.commitment !== 'required') continue;
    const sentence = enclosingSpan(source.text, evidence, index.passages);
    const scope = narrowClause(source.text, sentence, evidence);
    const clause = source.text.slice(scope.start, scope.end);
    const deadline = namedDeliveryDeadline(clause, evidence.quote);
    if (!deadline || modality(clause) !== null ||
      records.some(task => task.status === 'confirmed' && task.commitment === 'required' && task.evidence &&
        (task.type === 'deliverable' || task.type === 'feature') && scope.start <= task.evidence.start && task.evidence.end <= scope.end)) continue;
    let id = `${record.id}-delivery`;
    while (usedIds.has(id)) id += '_';
    const restored = verifyIndexedRecord(source, { ...candidate, id, type: 'deliverable', field: null, statement: clause, quote: clause,
      context: source.text.slice(evidence.clauseStart, evidence.clauseEnd) }, index);
    if (restored?.status !== 'confirmed' || restored.commitment !== 'required' || restored.type !== 'deliverable') continue;
    if (sameClauseWording(record.statement, restored.statement)) {
      record.statement = deadline.replace(/^\p{L}/u, letter => letter.toUpperCase());
    }
    usedIds.add(id);
    add(restored);
  }
}

const openSitePerformance = /^(?:please )?(?:make|get) (?:our|the|my) (?:existing|current) (?:web ?site|site) (faster)[.!]?$/iu;
const measurablePerformance = /(?:\b(?:load\w*|render\w*|response time|speed|performance|lcp|ttfb)\b[^.!?]{0,70}\b\d+(?:\.\d+)?\s*(?:milliseconds?|seconds?|ms|%)\b)/iu;

function taskQualifierGaps(source: Source, records: CheckedRecord[], usedIds: ReadonlySet<string>): CandidateRecord[] {
  const gaps = new Map<string, CandidateRecord>();
  for (const task of records) {
    if (task.status !== 'confirmed' || task.commitment !== 'required' || !task.evidence ||
      (task.type !== 'deliverable' && task.type !== 'feature')) continue;
    const context = source.text.slice(task.evidence.clauseStart, task.evidence.clauseEnd);
    const wording = withoutQuotedContent(context);
    const pace = vagueDeadline.exec(wording)?.[1];
    const speed = openSitePerformance.exec(wording)?.[1];
    const field = pace ? scheduleField(wording) : 'performance.speed';
    const key = canonicalField(field);
    const quote = pace ?? speed;
    if (!quote || quoteMatches(context, quote).length !== 1 || gaps.has(key) ||
      records.some((item) => item.status === 'unclear' && item.field && canonicalField(item.field) === key) ||
      (pace ? settledDate(source.text, key) : measurablePerformance.test(withoutQuotedContent(source.text)))) continue;
    let id = pace ? 'task-pace' : 'site-performance';
    while (usedIds.has(id) || [...gaps.values()].some((candidate) => candidate.id === id)) id += '_';
    gaps.set(key, {
      id, type: pace ? 'date' : 'quality', statement: pace ? 'The requested timing is unspecified.' : 'The acceptance target for a faster site is unspecified.',
      quote, context, commitment: 'undecided', actor: null, quantity: null, phase: null, guard: null, field,
      reason: pace ? 'The request gives urgency without a date.' : 'The request asks for a faster site without a performance target.',
      question: pace ? 'When should this work be ready?' : 'How should we measure whether the site is fast enough?',
      affects: [task.id], alternatives: [],
    });
  }
  return [...gaps.values()];
}

function scopeProof(record: CheckedRecord) {
  return JSON.stringify([
    normalize(record.statement).replace(/[.!?]+$/u, ''), quotedWording(record.statement), record.commitment,
    record.actor, record.phase, normalize(record.guard ?? ''),
    record.evidence?.sourceId, record.evidence?.clauseStart, record.evidence?.clauseEnd,
  ]);
}

function fingerprint(record: CheckedRecord) {
  const type = record.status === 'confirmed' && (record.type === 'feature' || record.type === 'deliverable') ? 'builder task' : record.type;
  return record.status === 'missing' || record.status === 'unclear' ?
    [record.status, canonicalField(record.field ?? record.statement), record.actor ?? '', record.phase ? canonicalPhase(record.phase) : ''].join(':') :
    JSON.stringify([record.status, type, scopeProof(record), normalize(record.quantity ?? '')]);
}

function collapseRepeatedScope(records: CheckedRecord[], candidateIds: Map<string, string>): CheckedRecord[] {
  const byProof = new Map<string, CheckedRecord[]>();
  for (const record of records) {
    if (record.status !== 'confirmed' || !record.evidence) continue;
    const key = scopeProof(record);
    const same = byProof.get(key) ?? [];
    same.push(record);
    byProof.set(key, same);
  }

  // Retain the actionable record when it already states a secondary facet in full.
  const priority = { deliverable: 0, feature: 0, responsibility: 1, exclusion: 1, constraint: 2, quality: 2,
    workflow: 2, date: 3, context: 3 } satisfies Record<RecordType, number>;
  const removed = new Map<string, string>();
  for (const matching of byProof.values()) {
    if (matching.length < 2) continue;
    matching.sort((left, right) => priority[left.type] - priority[right.type] || Number(Boolean(right.quantity)) - Number(Boolean(left.quantity)));
    const [canonical, ...duplicates] = matching;
    // One source clause may give several counts. Keep them together in its
    // statement rather than claiming that a single count describes the whole task.
    const quantities = new Set(matching.map((record) => normalize(record.quantity ?? '')).filter(Boolean));
    if (quantities.size > 1) canonical.quantity = null;
    else if (!canonical.quantity) canonical.quantity = matching.find((record) => record.quantity)?.quantity ?? null;
    for (const record of duplicates) removed.set(record.id, canonical.id);
  }
  if (removed.size === 0) return records;
  for (const [candidate, checked] of candidateIds) {
    const canonical = removed.get(checked);
    if (canonical) candidateIds.set(candidate, canonical);
  }
  return records.filter((record) => !removed.has(record.id));
}

export function verifySparseWebsite(source: Source): Review | null {
  if (source.kind !== 'request') return null;
  const candidates = sparseWebsiteIntake(source.text);
  if (!candidates) return null;
  const index = indexEvidence(source.text);
  const records = candidates.map((candidate) => {
    if (candidate.commitment === 'missing') return { ...gap(candidate), reason: candidate.reason };
    const checked = verifyIndexedRecord(source, candidate, index);
    if (!checked || checked.commitment !== candidate.commitment) throw new VerificationError('inconsistent-website-intake');
    return { ...checked, statement: candidate.statement };
  });
  const candidateIds = new Map(candidates.map(({ id }) => [id, id]));
  return { source, records: records.map((record, index) => {
    if (record.status === 'confirmed') return record;
    return { ...record, decision: buildDecision(candidates[index], record, source, records, candidateIds) };
  }) };
}

export function verify(source: Source, candidates: CandidateBatch, { retainSourceDetails = false } = {}): Review {
  const sparseWebsite = verifySparseWebsite(source);
  if (sparseWebsite) return sparseWebsite;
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

  for (const candidate of alignCoveredClauses(source, candidates.records, index)) {
    if (duplicateIds.has(candidate.id)) throw new VerificationError('duplicate-candidate-id');
    duplicateIds.add(candidate.id);
    candidateById.set(candidate.id, candidate);
    const record = verifyIndexedRecord(source, candidate, index, retainSourceDetails);
    if (record && !(record.status === 'unclear' && fieldFor(candidate) === 'confirmation' && confirmationSettled(source, record.phase))) add(record);
  }
  restoreDatedDeliveries(source, records, candidateById, duplicateIds, index, add);
  for (const candidate of taskQualifierGaps(source, records, duplicateIds)) {
    const record = verifyIndexedRecord(source, candidate, index);
    if (!record) continue;
    candidateById.set(candidate.id, candidate);
    duplicateIds.add(candidate.id);
    add({ ...record, statement: candidate.statement });
  }
  for (const candidate of candidates.records) {
    if (candidate.commitment === 'missing' && missingMatters(candidate, source.text, records)) add(gap(candidate));
  }
  for (const candidate of approvalGaps(source, records, duplicateIds, index)) {
    const checked = verifyIndexedRecord(source, candidate, index);
    if (!checked) continue;
    candidateById.set(candidate.id, candidate);
    duplicateIds.add(candidate.id);
    add({ ...checked, statement: candidate.statement });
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
      add({ ...checked, statement: languageAllocation.statement });
    }
  }
  const referenceMaterial = referenceMaterialGap(source, records, duplicateIds);
  if (referenceMaterial) {
    candidateById.set(referenceMaterial.id, referenceMaterial);
    duplicateIds.add(referenceMaterial.id);
    add(gap(referenceMaterial));
  }
  const websitePurpose = shortWebsitePurposeGap(source, records, duplicateIds);
  if (websitePurpose) {
    candidateById.set(websitePurpose.id, websitePurpose);
    duplicateIds.add(websitePurpose.id);
    add(gap(websitePurpose));
  }
  const schedule = launchMilestoneGap(source.text, records, duplicateIds);
  if (schedule) {
    candidateById.set(schedule.id, schedule);
    add(gap(schedule));
  }
  if (records.length === 0) throw new VerificationError('no-checkable-records');

  const retained = collapseRepeatedScope(records, candidateIds);
  return {
    source,
    records: retained.map((record) => {
      const candidate = candidateById.get(record.id);
      if (!candidate || (record.status !== 'unclear' && record.status !== 'missing')) return record;
      return { ...record, decision: buildDecision(candidate, record, source, retained, candidateIds) };
    }),
  };
}
