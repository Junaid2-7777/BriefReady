import { enclosingSpan, indexEvidence, normalize, withoutQuotedContent } from './evidence.ts';
import type { IntakeMode, IntakeResult, IntakeSpan, RelevanceRef } from './intake.ts';
import type { CandidateBatch, Evidence, Review, Source } from './model.ts';
import { locate, VerificationError, verify } from './verify.ts';

type Span = { start: number; end: number };
type Index = ReturnType<typeof indexEvidence>;
const intersects = (a: Span, b: Span) => a.start < b.end && b.start < a.end;
const contains = (a: Span, b: Span) => a.start <= b.start && b.end <= a.end;

function bind(index: Index, ref: RelevanceRef) {
  let hits = index.find(ref.quote);
  if (ref.context) {
    const contexts = index.find(ref.context);
    if (contexts.length !== 1) return null;
    hits = hits.filter(hit => contains(contexts[0], hit));
  }
  return hits.length === 1 ? { ...hits[0], role: ref.role } : null;
}

// The model can point at a direct question. It cannot decide that it is safe to remove it.
const aside = /^(?:(?:unrelated|separate|personal|random|quick|off[- ]topic)(?: personal)? (?:question|ask|note|aside)|separately|unrelated|by the way|btw|on (?:another|a personal|an unrelated) note|off[- ]topic|p\.?s\.?)(?:[\s:.,!-]+|$)/u;
// Strip decorative prefixes only from the intent check, never from the quoted span.
const leadIn = /^(?:[\p{Extended_Pictographic}\uFE0F\u200D\p{Emoji_Modifier}]+\s*)+/u;
const greeting = /^(?:(?:hi|hello|hey|hiya|greetings|good (?:morning|evening|afternoon|night)|thanks?|thank you|cheers|bye|goodbye|how are you|how's it going|hope you're (?:doing )?well)(?: there| team| everyone| so much| today| again)?[\s!,?.…👋🙂😊😀]*)+$/u;
const work = /\b(?:create|build|install|redesign|design|implement|prepare|develop|edit|change|update|rewrite|add|remove|replace|fix|write|draft|translate|deliver|publish|send|print|record|produce|proofread|schedule|launch|supply|approve|include|exclude|make|set up|set this|configure|research|revise|summari[sz]e|review|automate|manage|attach|organise|organize|format|provide|track|report|compare and|i need you|we need|we want|for (?:our|the) (?:team|client|project)|if|unless|only after|provided that)\b/u;
const projectReferent = /\b(?:we|our|us|the client|client's|project|brief|copy|content|artwork|headline|deadline|delivery|logo|flyer|brochure|poster|layout|proof|site|website|page|dashboard|form|booking|app|spreadsheet|proposal|presentation|postcard|print|file|staff|visitors?|customers?|users?)\b/u;
const advice = /^(?:(?:what|which|where|when|how|why) (?:\S+ ){0,4})?(?:should|could|can|would|do|am|will|did) i\b|^(?:do|would) you (?:think|say) i (?:should|could|can|need to)\b/u;
const personalChoice = /^(?:(?:is|are|would)\b.{1,80}\b(?:worth|better|right|good|suitable)\b|(?:which|what)\b.{1,55}\b(?:is|would be|works?)\b).{0,80}\bfor (?:me|my|myself)\b/u;
const pointer = /\b(?:this(?! (?:weekend|week|month|year|summer|winter|morning|afternoon|evening)\b)|that|it|these|those|them|same|above|below)\b/u;
const personal = /\b(?:i|my|mine|myself|me|personal(?:ly)?|commute)\b/u;
const purchase = /\b(?:buy(?:ing)?|bought|shopping|purchase|purchasing|rent|lease|choos(?:e|ing)|pick|adopt|recommend)\b/u;
const information = /^(?:(?:what|who|where|when|why)(?:'s| (?:is|are|was|were|do|does|did|won|invented|wrote|discovered))|how (?:many|much|far|long|old|tall|fast|high|big|does|do|is|are)|is (?:there|it)|will it|can you (?:tell me|recommend|explain|suggest)|tell me|explain|recommend|suggest|give me (?:a joke|tips|advice)|what if|what time|what day|which (?:one|is|has))\b/u;

function independentAsk(raw: string, mixed: boolean): boolean {
  const unit = normalize(withoutQuotedContent(raw)).replace(leadIn, '');
  const text = unit.replace(aside, '').replace(/^(?:please|also|hi|hey|hello)[\s,]+/u, '');
  // A noun following a determiner ("a record") is distinct from a request to record something.
  const directive = text.replace(/^what if /u, '').replace(/\b(?:a|my|the) record\b/gu, '');
  if (!text || work.test(directive) || /\b(?:can|could|may) i have\b|\b(?:you (?:need to|must|should)|i need (?:a|an|the))\b/u.test(text)) return false;
  // Product vocabulary in personal shopping advice does not commission the work.
  if (projectReferent.test(text) && !(personal.test(text) && purchase.test(text) && !mixed)) return false;
  if (mixed && pointer.test(text) && !aside.test(unit)) return false;
  return advice.test(text) || personalChoice.test(text) || information.test(text)
    || (personal.test(text) && purchase.test(text))
    || /^help me (?:decide|choose|pick)\b/u.test(text)
    || /^\d+(?:\s*[-+*/×÷]\s*\d+)+[?!.]*$/u.test(text);
}

function governed(previous: string, next: string): boolean {
  return /[:,]\s*$/u.test(previous)
    || /\b(?:title|headline|caption|subject line|slogan|tagline|copy|wording|quote|text|literal|example|include|insert|use|answer|translate|replace|reads?|following|faq|label|verbatim)\b/u.test(previous)
    || /^(?:only (?:if|when|after|once)|unless|provided|but|if|use (?:this|that)|include (?:it|this|that)|put (?:it|this|that)|that (?:question|line)|this (?:question|line))\b/u.test(next);
}

function inspect(source: Source, index: Index, refs: RelevanceRef[]) {
  if (!refs.length || refs.length > 8) return null;
  const bound = refs.map(ref => bind(index, ref)).filter(ref => ref !== null);
  if (bound.length !== refs.length) return null;
  const { text } = source;
  const { passages } = index;
  const value = (pos: number) => passages[pos] ? text.slice(passages[pos].start, passages[pos].end) : '';
  const covered: IntakeSpan[] = [];
  const excluded: IntakeSpan[] = [];
  let direct = false;
  const whole = bound.every(ref => ref.role === 'social' || ref.role === 'unrelated_ask');
  for (let i = 0; i < passages.length; i++) {
    const span = passages[i];
    const quote = value(i);
    const evidence = { sourceId: source.id, ...span, clauseStart: span.start, clauseEnd: span.end, quote };
    const roles = new Set(bound.filter(ref => intersects(span, ref)).map(ref => ref.role));
    if (quote.length > 240 || roles.size > 1) continue;
    if (greeting.test(normalize(quote)) && (roles.has('social') || roles.has('unrelated_ask'))) {
      covered.push(evidence);
      continue;
    }
    if (!roles.has('unrelated_ask')) continue;
    const marker = aside.test(normalize(quote)) && !normalize(quote).replace(aside, '');
    if (marker) {
      covered.push(evidence);
      continue;
    }
    if (!independentAsk(quote, false)) continue;
    direct = true;
    covered.push(evidence);
    if (governed(normalize(value(i - 1)), normalize(value(i + 1))) || !independentAsk(quote, true)) continue;
    if (!contains(span, enclosingSpan(text, span, passages))) continue;
    excluded.push(evidence);
  }
  if (whole && covered.length && covered.length === passages.length && covered.length <= 8) {
    const social = covered.every(span => greeting.test(normalize(span.quote)));
    if (direct || social) return { reason: social ? 'social_only' as const : 'unrelated_ask' as const, evidence: covered };
  }
  return { excluded: excluded.length <= 8 ? excluded : [] };
}

function conflict(evidence: Evidence, excluded: IntakeSpan[]) {
  return excluded.some(span => intersects(span, { start: evidence.clauseStart, end: evidence.clauseEnd }));
}

function projectReview(source: Source, index: Index, batch: CandidateBatch, excluded: IntakeSpan[], assist = false,
  retainSourceDetails = assist): Review | null {
  const removed = new Set<string>();
  for (const candidate of batch.records) {
    if (candidate.commitment === 'missing') continue;
    const { evidence } = locate(source, candidate, index);
    if (!conflict(evidence, excluded)) continue;
    if (assist && candidate.commitment !== 'context') return null;
    if (!excluded.some(span => contains(span, { start: evidence.clauseStart, end: evidence.clauseEnd }))) return null;
    removed.add(candidate.id);
  }

  // Resolve against the full original first. Mask only whole, checked sentences
  // for global date, dependency and alternative lookups. A sentence boundary
  // prevents joining words on opposite sides of an excluded passage.
  let text = source.text;
  for (const { start, end } of excluded) text = text.slice(0, start) + '.' + ' '.repeat(end - start - 1) + text.slice(end);
  const records = batch.records.filter(candidate => !removed.has(candidate.id)
    && !(candidate.commitment === 'missing' && candidate.affects.length && candidate.affects.every(id => removed.has(id))))
    .map(candidate => ({ ...candidate, affects: candidate.affects.filter(id => !removed.has(id)) }));
  const review = verify({ ...source, text }, { records }, { retainSourceDetails });
  if (!review.records.some(record => record.evidence && record.status !== 'context')) throw new VerificationError('no-checkable-records');
  for (const record of review.records) {
    const evidence = [record.evidence, ...(record.decision?.excludedAlternatives.map(item => item.evidence) ?? [])];
    if (evidence.some(item => item && (conflict(item, excluded) || source.text.slice(item.start, item.end) !== item.quote))) {
      throw new VerificationError('overlapping-intake-evidence');
    }
  }
  return { source, records: review.records };
}

export function reviewWithAssistedAsides(source: Source, candidates: CandidateBatch, excluded: IntakeSpan[],
  { guarded = false, fallback }: { guarded?: boolean; fallback?: IntakeSpan[] } = {}): IntakeResult {
  const index = excluded.length ? indexEvidence(source.text) : null;
  const checkedMask = (spans: IntakeSpan[]): Review | null => {
    if (!index || !spans.length) return null;
    try {
      return projectReview(source, index, candidates, spans, true, !guarded);
    } catch (error) {
      if (!guarded || !(error instanceof VerificationError)) throw error;
      // A proposed mask must never turn an otherwise verifiable brief into an interrupted review.
      return null;
    }
  };
  const mixed = (review: Review, spans: IntakeSpan[]): IntakeResult =>
    ({ outcome: 'reviewed', review, intake: { kind: 'mixed', excluded: spans } });
  const filtered = checkedMask(excluded);
  if (filtered && !fallback) return mixed(filtered, excluded);

  const ordinaryMask = fallback ? checkedMask(fallback) : null;
  const ordinary = ordinaryMask ?? verify(source, candidates, { retainSourceDetails: !guarded });
  if (filtered && fallback) {
    const additional = excluded.filter(span => !fallback.includes(span));
    const retained = ordinary.records.filter(({ status, evidence }) =>
      status !== 'context' || !evidence || !additional.some(span =>
        contains(span, { start: evidence.clauseStart, end: evidence.clauseEnd })));
    // A broader nomination may remove context within its span, but cannot change checked project records.
    if (JSON.stringify(retained) === JSON.stringify(filtered.records)) return mixed(filtered, excluded);
  }
  return ordinaryMask && fallback ? mixed(ordinaryMask, fallback) :
    { outcome: 'reviewed', review: ordinary, intake: { kind: 'project', excluded: [] } };
}

const vague = /^(?:please(?: help(?: me)?)?|help(?: me)?|can you help(?: me)?|what about (?:the |our )?[\p{L}\p{M} -]{1,45}|(?:our|my|the) (?:site|app|website) is (?:still )?(?:slow|broken)|faq|not sure|[?!]+)[.!?…]*$/u;

/** One decision for API responses, controlled replay and the interactive workspace. */
export function reviewIntake(
  source: Source, candidates: CandidateBatch, relevance: RelevanceRef[], mode: Extract<IntakeMode, 'v1' | 'mixed' | 'review'> = 'v1',
): IntakeResult {
  const index = indexEvidence(source.text);
  const checked = inspect(source, index, relevance);
  if (mode === 'v1' && checked?.reason) {
    // A structural or quote error is never recovered by manufacturing a hold.
    for (const candidate of candidates.records) if (candidate.commitment !== 'missing') locate(source, candidate, index);
    return { outcome: 'held', source, intake: { reason: checked.reason, evidence: checked.evidence } };
  }
  if (mode !== 'review' && checked?.excluded?.length) {
    const review = projectReview(source, index, candidates, checked.excluded);
    if (review) return { outcome: 'reviewed', review, intake: { kind: 'mixed', excluded: checked.excluded } };
  }
  const uncertain = mode === 'v1' && vague.test(normalize(source.text));
  let review: Review;
  try {
    review = verify(source, candidates);
  } catch (error) {
    if (!uncertain || !(error instanceof VerificationError) || error.message !== 'no-checkable-records') throw error;
    return { outcome: 'held', source, intake: { reason: 'needs_context', evidence: [] } };
  }
  if (uncertain && review.records.every(record => record.status === 'context')) {
    return { outcome: 'held', source, intake: { reason: 'needs_context', evidence: [] } };
  }
  const project = checked && relevance.some(ref => ref.role === 'project_ask') &&
    !relevance.some(ref => ref.role === 'unrelated_ask' || ref.role === 'uncertain');
  return { outcome: 'reviewed', review, intake: { kind: project ? 'project' : 'unclassified', excluded: [] } };
}
