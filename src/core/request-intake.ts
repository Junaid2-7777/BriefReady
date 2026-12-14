import { indexEvidence, normalize, withoutQuotedContent } from './evidence.ts';
import type { HoldReason, IntakeResult, IntakeSpan } from './intake.ts';
import type { Review, Source } from './model.ts';
import { VerificationError } from './verify.ts';

const aside = /^(?:(?:unrelated|off[- ]topic)(?: (?:personal|side))?(?: (?:question|ask|note|aside))?|(?:separate|personal|side|random) (?:question|ask|note|aside)|separately|by the way|btw|on (?:another|a personal|an unrelated) note|p\.?s\.?)(?:[\s:.,!–—-]+|$)/u;
const decoration = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D\s]+/u;
const courtesy = /^(?:(?:hi|hey|hello|hiya|thanks?|thank you|good (?:morning|afternoon|evening)|goodbye|how are you|hope you(?:'re| are) well)(?: (?:team|there|everyone|so much))?[\s.,!?]+)*(?:hi|hey|hello|hiya|thanks?|thank you|good (?:morning|afternoon|evening)|goodbye|how are you|hope you(?:'re| are) well)(?: (?:team|there|everyone|so much))?[\s.,!?]*$/u;
const action = 'add|analyse|analyze|audit|automate|build|change|configure|convert|create|deploy|design|develop|document|draw|edit|enable|fix|implement|inspect|install|integrate|inventory|launch|make|migrate|monitor|plan|prepare|print|produce|proofread|prototype|publish|record|redesign|refactor|remove|render|replace|report|research|review|rewrite|run|set up|shortlist|summari[sz]e|test|translate|update|validate|write';
const recipientAction = new RegExp(String.raw`\b(?:can|could|would|will|please) you (?:please )?(?:${action})\b|\b(?:you (?:can|could|must|need to|should)|(?:i|we) (?:need|want) you to) (?:${action})\b|(?:^|[.?!:;]|\b(?:and|then)\b)\s*(?:please )?(?:${action})\s+(?:the |an? |our |my |one |two |\d|["']|[^?]{1,160}\b(?:for|into|from|by)\b)`, 'u');
const artifactAsk = /^(?:i|we) (?:want|need|would like) (?:a|an) (?:api|app|mobile app|web app|dashboard|data pipeline|floor plan|site plan|logo|brochure|report|spreadsheet)\b/u;
const projectContext = /\b(?:the client|for (?:a|an|the|our|my) (?:client|project|team|product|deliverable|ticket|site|app|presentation|report|deck|release|design|document|review|specification|renovation|extension|build|sprint|handover)|(?:our|the|this) (?:project|brief|scope|sprint|release|deliverable|contract|current implementation)|figma|acceptance criteria|user stor(?:y|ies))\b/u;
const boundContext = /\b(?:the (?:date|deadline|budget|scope|requirements)|(?:can|should|will|must) (?:our|the) (?:site|website|portal|app|form|system|builder|contractor)|(?:this|our|the) (?:design|drawing|site|website|app|implementation|code|repo|layout|prototype|dashboard|portal|form|deadline|approval|booking))\b/u;
const personalThing = String.raw`(?:(?:a |an |the )?(?:(?:new|used|second[- ]hand|electric|hybrid|compact|cheap|family|better|good|reliable|small|big) )?(?:car|vehicle|truck|suv|sedan|hatchback|motorbike|motorcycle|van|bike|bicycle|boat|phone|laptop|headphones|house|flat|apartment|cat|dog|pet|holiday|vacation|coffee|pizza))(?:\b|$)`;
const personalWish = new RegExp(String.raw`^(?:(?:i|we) (?:want|need|would like|am (?:buying|looking for)|are (?:buying|looking for))|(?:i'm|we're) (?:buying|looking for|shopping for)|(?:i|we)'d like) (?:to (?:buy|rent|lease|adopt|get|find) )?${personalThing}(?: (?:for (?:my|our) (?:own |daily |personal )?(?:commute|family|trips?|weekend|home|self|personal use)|for myself|for personal use|(?:under|below|within) [£$€₹]?\d[\d,.]*(?:\s*(?:k|usd|gbp|eur|inr))?))?[.!?]*$`, 'u');
const choice = /\b(?:buy(?:ing)?|bought|shopping|purchase|purchasing|rent(?:ing)?|lease|choos(?:e|ing)|pick|adopt|recommend|worth it|cost|price|budget|commute|mileage|trade[- ]in|insurance|dealership|offer|holiday|vacation|weekend|watch|eat|dinner|breakfast|lunch|restaurant|visit|buying advice|my own)\b/u;
const personalAsk = /^(?:(?:what|which|where|when|how|why)\b.{0,85}\b(?:should|could|can|would|do|will|did) (?:i|we)\b|(?:should|could|can|would|do|will|did) (?:i|we)\b|(?:can|could|would) you (?:recommend|suggest)\b|(?:recommend|suggest)\b|help me (?:decide|choose|pick)\b|is\b.{1,85}\b(?:worth (?:it|buying)|a good buy|better for me)\b|(?:i|we) (?:can't|cannot) decide\b)/u;
const generalAsk = /^(?:(?:what|who|where|when|why)(?:'s| (?:is|are|was|were|do|does|did|won|invented|wrote|discovered))|how (?:many|much|far|long|old|tall|fast|high|big|does|do|is|are)|how to|(?:is|are|does|do|did) (?:there|it|an?|\w+)|will it|(?:can|could) you (?:tell me|explain|recommend|suggest)|tell me|explain|define|what if|what time|what day|which (?:one|is|has|.{1,65}\b(?:is|would be|works?))|give me (?:a (?:funny )?joke|tips|advice)|compare\b.+\b(?:pros|cons|better|differences))\b/u;
const generalPersonalContext = /^(?:i(?:'m| am| have| drive| own| live| commute| travel| was| just)|my (?:current|old|existing|personal)|we(?:'re| are| have| own))\b/u;
const math = /^(?:(?:what(?:'s| is)|calculate|compute|solve|evaluate|how much is|work out)\s+)?-?\d+(?:[.,]\d+)?(?:\s*(?:[+*/×÷−-]|plus|minus|times|divided by)\s*-?\d+(?:[.,]\d+)?)+\s*(?:=\s*)?[.?!]*$/u;
const bareUnknown = /^(?:help(?: me)?|please help(?: me)?|can you help(?: me)?|not sure|any thoughts|any ideas|a project|what about (?:the |our )?[\p{L}\p{M} -]{1,40})[.?!]*$/u;
const unreadable = /^(?:[^\p{L}\p{N}]+|(?:asdfghjkl|asdf|qwertyuiop|qwerty|zxcvbnm|zxcv|hjkl|jkl|aaaa|test)(?:\s*(?:asdf|qwerty|zxcv|hjkl|jkl|aaaa|test))*[.?!]*|([a-z])\1{5,}[.?!]*)$/u;

function clean(text: string): string {
  return normalize(text).replace(decoration, '');
}

function projectSignal(text: string): boolean {
  return recipientAction.test(text) || projectContext.test(text) || artifactAsk.test(text);
}

function outsideReason(raw: string): HoldReason | null {
  const text = clean(raw);
  if (courtesy.test(text)) return 'social_only';
  if (math.test(text)) return 'arithmetic_question';
  const visible = normalize(withoutQuotedContent(raw)).replace(decoration, '');
  if (!visible || projectSignal(visible) || boundContext.test(visible)) return null;
  const artifact = /\b(?:app|website|portal|platform|page|service|system|tool|calculator|dashboard|portfolio|brochure|poster|api|plugin|extension|report|shortlist|guide|catalogue|catalog|signage|render|floor plan|layout)\b/u;
  if (personalWish.test(visible) && !artifact.test(visible) || personalAsk.test(visible) && choice.test(visible)) return 'personal_request';
  return generalAsk.test(visible) ? 'general_question' : null;
}

function couldGovern(previous: string, current: string, next: string): boolean {
  const literalIntro = /\b(?:title|headline|caption|subject line|slogan|tagline|label|copy|wording|example|literal|faq)\b.{0,45}\b(?:is|should (?:be|read)|reads?|below|following|exact|verbatim)\b|\b(?:use|insert|include|quote|translate|answer|replace|title|call|label|caption)\b.{0,45}\b(?:this|these|the following|below|wording|question|exact|verbatim)\b/u;
  const reference = /^(?:(?:please )?(?:use|include|put|insert|answer|quote) (?:it|this|that)|(?:this|that|the above|the preceding) (?:question|line|wording|example|text|requirement)|only (?:if|when|after|once)\b|unless\b|provided\b|but\b|if\b)/u;
  return (!!previous && /[:,]\s*$/u.test(previous)) || literalIntro.test(previous)
    || reference.test(next) || /\b(?:for the (?:project|deliverable)|the (?:job|client|scope|task|deliverable)|(?:same|above|below|preceding) (?:project|request|brief|job))\b/u.test(current);
}

type Held = Extract<IntakeResult, { outcome: 'held' }>;
export type RequestIntake = Held | { excluded: IntakeSpan[] };

export function supportedByGuardedIntake(result: Held): boolean {
  return result.intake.reason === 'arithmetic_question' || result.intake.reason === 'unreadable_input' ||
    result.intake.reason === 'social_only' || result.intake.reason === 'needs_context' ||
    (result.intake.reason === 'personal_request' && personalWish.test(normalize(result.source.text)));
}

export function assessRequest(source: Source, filterMixed = true): RequestIntake {
  const { text } = source;
  const original = normalize(text);
  const { passages } = indexEvidence(text);
  const spans = passages.map(({ start, end }): IntakeSpan => ({
    sourceId: source.id, start, end, clauseStart: start, clauseEnd: end, quote: text.slice(start, end),
  }));
  const hold = (reason: HoldReason, evidence = spans): Held => ({ outcome: 'held', source, intake: { reason, evidence } });
  if (original.length <= 80 && (unreadable.test(original) || /^[\p{Cc}\p{Cf}\p{Z}\p{S}\p{P}]+$/u.test(original))) {
    return hold('unreadable_input', spans.slice(0, 8));
  }
  if (bareUnknown.test(original)) return hold('needs_context', []);
  const parts = spans.map(span => clean(span.quote));
  const reasons = parts.map((part, i) => spans[i].quote.length <= 240 ? outsideReason(part.replace(aside, '')) : null);
  const covered = reasons.filter((reason) => reason !== null);
  const substantive = covered.filter(reason => reason !== 'social_only');
  const markerAt = (i: number) => aside.test(parts[i] ?? '') && !parts[i].replace(aside, '');
  if (spans.length && spans.length <= 8 && parts.every((_, i) => reasons[i] || markerAt(i)) && covered.length) {
    return hold(substantive[0] ?? 'social_only');
  }
  // A short setup to a clearly personal question still belongs to that question.
  if (substantive.includes('personal_request') && spans.length <= 4 &&
    parts.every((part, i) => reasons[i] || spans[i].quote.length <= 240 && generalPersonalContext.test(part) && !projectSignal(part) && !boundContext.test(part))) {
    return hold('personal_request');
  }
  if (!filterMixed || !parts.some((part, i) => !reasons[i] && projectSignal(normalize(withoutQuotedContent(part))))) return { excluded: [] };
  const excluded = spans.filter((span, i) => {
    const marker = markerAt(i);
    if (marker) return reasons[i + 1] !== null && reasons[i + 1] !== undefined && reasons[i + 1] !== 'social_only' && !couldGovern(parts[i - 1] ?? '', parts[i + 1], parts[i + 2] ?? '');
    const explicit = aside.test(parts[i]) || markerAt(i - 1);
    if (span.quote.length > 240 || !reasons[i] || reasons[i] === 'social_only') return false;
    if (!explicit && reasons[i] !== 'arithmetic_question' && !(reasons[i] === 'personal_request' &&
      (parts[i].endsWith('?') || personalAsk.test(parts[i])))) return false;
    return !couldGovern(parts[i - (markerAt(i - 1) ? 2 : 1)] ?? '', parts[i], parts[i + 1] ?? '');
  });
  return { excluded: excluded.length < spans.length && excluded.length <= 8 ? excluded : [] };
}

export function maskExcluded(source: Source, excluded: IntakeSpan[]): Source {
  if (!excluded.length) return source;
  let text = source.text;
  for (const span of excluded) text = text.slice(0, span.start) + text.slice(span.start, span.end).replace(/[^\r\n]/gu,
    (unit) => ' '.repeat(unit.length)) + text.slice(span.end);
  return { ...source, text };
}

export function restoreProjectSource(review: Review, source: Source, excluded: IntakeSpan[]): Review {
  if (excluded.length && !review.records.some(record => record.evidence && record.status !== 'context')) {
    throw new VerificationError('no-checkable-records');
  }
  for (const record of review.records) {
    for (const ref of [record.evidence, ...(record.decision?.excludedAlternatives.map(item => item.evidence) ?? [])]) {
      if (ref && (source.text.slice(ref.start, ref.end) !== ref.quote ||
        excluded.some(span => span.start < ref.clauseEnd && ref.clauseStart < span.end))) {
        throw new VerificationError('overlapping-intake-evidence');
      }
    }
  }
  return { ...review, source };
}
