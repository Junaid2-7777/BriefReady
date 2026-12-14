import { normalize, quotedWording, sentences, withoutQuotedContent } from './evidence.ts';
import type { HoldReason, IntakeResult, IntakeSpan } from './intake.ts';
import { modality, terms } from './meaning.ts';
import type { Review, Source } from './model.ts';
import { VerificationError } from './verify.ts';

const aside = /^(?:(?:unrelated|off[- ]topic)(?: (?:personal|side))?(?: (?:question|ask|note|aside))?|(?:separate|personal|side|random) (?:question|ask|note|aside)|separately|by the way|btw|on (?:another|a personal|an unrelated) note|p\.?s\.?)(?:[\s:.,!–—-]+|$)/u;
const explicitDisconnection = /^(?:(?:unrelated|off[- ]topic|random|personal)\b|on an unrelated note\b)/u;
const scopeSwitch = /^(?:(?:switching|changing) (?:topics|subjects)|on (?:a completely different|a different|an entirely different) (?:topic|subject|note)|(?:this is |something )?(?:completely |entirely )?unrelated to (?:this|the|our) (?:work|job|project|brief|request)|(?:this has |something with )?nothing to do with (?:this|the|our) (?:work|job|project|brief|request))(?:[\s:.,!–—-]+|$)/u;
const generalTrivia = /^(?:(?:who|what person) (?:invented|discovered|wrote|won)\b|define\b|give me (?:an?|some) (?:joke|riddle|recipe|trivia)\b|tell me (?:a|an|some) (?:joke|riddle|fun facts?|trivia)\b)/u;
const namedFact = /^(?:when (?:was|were|did)\b.{1,100}\b(?:invented|founded|discovered|first published|first recorded)\b|(?:what|where) (?:is|was) the (?:capital|population|geographic centre|currency|chemical symbol|scientific name)\b|what(?:'s| is) the (?:difference|distinction) between\b)/u;
const standaloneFact = /^(?:who (?:invented|discovered|wrote)|(?:what|where) (?:is|was) the (?:capital(?: city)?|population|currency|geographic centre) of|what is the (?:chemical symbol for|scientific name of)) (?:[\p{L}\p{M}\p{N}'-]+\s+){0,11}[\p{L}\p{M}\p{N}'-]+\?$/u;
const activeWorkReferent = /\b(?:this|that|my|your|our|their|above|below|preceding|earlier|old|latest|previous|current|project|deliverable|policy|draft|specification|requirements?|proposal|contract|checklist|worksheet|answer key|sprint|release|ticket|the (?:source )?(?:code|copy|design|mockup|diagram|dashboard|report|plan|guide|manual|brief|spec))\b/u;
const generalInformation = /^(?:for my (?:own )?curiosity|out of curiosity|just curious|in general|just wondering)[\s:.,]+/u;
const decoration = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D\s]+/u;
const courtesy = /^(?:(?:hi|hey|hello|hiya|thanks?|thank you|good (?:morning|afternoon|evening)|goodbye|how are you|hope you(?:'re| are) well)(?: (?:team|there|everyone|so much))?[\s.,!?]+)*(?:hi|hey|hello|hiya|thanks?|thank you|good (?:morning|afternoon|evening)|goodbye|how are you|hope you(?:'re| are) well)(?: (?:team|there|everyone|so much))?[\s.,!?]*$/u;
const action = 'add|analyse|analyze|audit|automate|build|change|configure|convert|create|deploy|design|develop|document|draw|edit|enable|fix|implement|inspect|install|integrate|inventory|launch|make|migrate|monitor|plan|prepare|print|produce|proofread|prototype|publish|record|redesign|refactor|remove|render|replace|report|research|review|rewrite|run|set up|shortlist|summari[sz]e|test|translate|update|validate|write';
const recipientAction = new RegExp(String.raw`\b(?:can|could|would|will|please) you (?:please )?(?:${action})\b|\b(?:you (?:can|could|must|need to|should)|(?:i|we) (?:need|want) you to) (?:${action})\b|(?:^|[.?!:;]|\b(?:and|then)\b)\s*(?:please )?(?:${action})\s+(?:the |an? |our |my |one |two |\d|["']|[^?]{1,160}\b(?:for|into|from|by)\b)`, 'u');
const directAssignment = new RegExp(String.raw`^(?:(?:in|on|within) (?:an?|the|our|this) [^,.?!:;]{1,70},\s+)?(?:please )?(?:${action}|adapt|amend|archive|attach|correct|export|format|import|measure|model|move|order|rebuild|reconcile|retry|revise|score|send|show|source|trim)\b`, 'u');
const artifactAsk = /^(?:i|we) (?:want|need|would like) (?:a|an) (?:api|app|mobile app|web app|dashboard|data pipeline|floor plan|site plan|logo|brochure|report|spreadsheet)\b/u;
const projectContext = /\b(?:the client|for (?:a|an|the|our|my) (?:client|project|team|product|deliverable|ticket|site|app|presentation|report|deck|release|design|document|review|specification|renovation|extension|build|sprint|handover)|(?:our|the|this) (?:project|brief|scope|sprint|release|deliverable|contract|current implementation)|figma|acceptance criteria|user stor(?:y|ies))\b/u;
const boundContext = /\b(?:the (?:date|deadline|budget|scope|requirements)|(?:can|should|will|must) (?:our|the) (?:site|website|portal|app|form|system|builder|contractor)|(?:this|our|the) (?:design|drawing|site|website|app|implementation|code|repo|layout|prototype|dashboard|portal|form|deadline|approval|booking))\b/u;
const personalThing = String.raw`(?:(?:a |an |the )?(?:(?:new|used|second[- ]hand|electric|hybrid|compact|cheap|family|better|good|reliable|small|big) )?(?:car|vehicle|truck|suv|sedan|hatchback|motorbike|motorcycle|van|bike|bicycle|boat|phone|laptop|headphones|house|flat|apartment|cat|dog|pet|holiday|vacation|coffee|pizza))(?:\b|$)`;
const personalWish = new RegExp(String.raw`^(?:(?:i|we) (?:want|need|would like|am (?:buying|looking for)|are (?:buying|looking for))|(?:i'm|we're) (?:buying|looking for|shopping for)|(?:i|we)'d like) (?:to (?:buy|rent|lease|adopt|get|find) )?${personalThing}(?: (?:for (?:my|our) (?:own |daily |personal )?(?:commute|family|trips?|weekend|home|self|personal use)|for myself|for personal use|(?:under|below|within) [£$€₹]?\d[\d,.]*(?:\s*(?:k|usd|gbp|eur|inr))?))?[.!?]*$`, 'u');
const choice = /\b(?:buy(?:ing)?|bought|shopping|purchase|purchasing|rent(?:ing)?|lease|choos(?:e|ing)|pick|adopt|recommend|worth it|cost|price|budget|commute|mileage|trade[- ]in|insurance|dealership|offer|holiday|vacation|weekend|watch|eat|dinner|breakfast|lunch|restaurant|visit|buying advice|my own)\b/u;
const personalAsk = /^(?:(?:what|which|where|when|how|why)\b.{0,85}\b(?:should|could|can|would|do|will|did) (?:i|we)\b|(?:should|could|can|would|do|will|did) (?:i|we)\b|(?:can|could|would) you (?:recommend|suggest)\b|(?:recommend|suggest)\b|help me (?:decide|choose|pick)\b|is\b.{1,85}\b(?:worth (?:it|buying)|a good buy|better for me)\b|(?:i|we) (?:can't|cannot) decide\b)/u;
const generalAsk = /^(?:(?:what|who|where|when|why)(?:'s| (?:is|are|was|were|do|does|did|won|invented|wrote|discovered))|how (?:many|much|far|long|old|tall|fast|high|big|does|do|is|are)|how to|(?:is|are|does|do|did) (?:there|it|an?|\w+)|will it|(?:can|could) you (?:tell me|explain|recommend|suggest)|tell me|explain|define|what if|what time|what day|which (?:one|is|has|.{1,65}\b(?:is|would be|works?))|give me (?:a (?:funny )?joke|tips|advice)|compare\b.+\b(?:pros|cons|better|differences))\b/u;
const generalPersonalContext = /^(?:i(?:'m| am| have| drive| own| live| commute| travel| was| just)|my (?:current|old|existing|personal)|we(?:'re| are| have| own))\b/u;
const generalKnowledge = /^(?:any (?:idea|reason) (?:why|how|where)|(?:just |i was )?wondering (?:why|how|where|what)|(?:who|why|where)\b|what (?:kind|temperature|size|makes?|causes?)\b|how (?:cold|hot|heavy|deep|common|actually|exactly)\b|give me (?:a|an|some) (?:joke|riddle|fact|recipe|trivia)\b)/u;
const personalConsult = /^(?:(?:(?:what|which|where|how|when)\b.{0,70}\b)?(?:should|can|could|would|do) i\b|(?:what|which)\b.{0,70}\b(?:would suit|is best for) me\b|is\b.{1,80}\bworth (?:learning|trying|visiting|taking|reading|watching)\b)/u;
const personalSetting = /\b(?:for my (?:own|family|commute|hobby|personal|home|day trip|lesson)|on my (?:own|holiday|weekend|home|kitchen|break|laptop)|my (?:own|personal|home|old|commute|hotel|kitchen|family|weekend|holiday|hobby|travel)|myself)\b/u;
const personalActivity = /\b(?:my (?:[\p{L}-]+ ){0,2}(?:holidays?|vacations?|breaks?|lessons?|bedroom|lunch|dinner|trips?|day off)|for (?:breakfast|lunch|dinner|the school run)|me as an? (?:beginner|novice)|(?:take|get|ride) (?:an?|the|which) (?:bus|train|ferry|tram|shuttle) to (?:visit |see )?the (?:museum|zoo|park|pier|beach))\b/u;
const decisionObject = /\b(?:requirement|deadline|budget|capacity|acceptance|stakeholder|approval|deliverable|scope|authorization|permission|sign[- ]off|prototyp\w+|milestone|validity|expir\w+)\b/u;
const hypotheticalFrame = /^(?:(?:in|for) (?:a|an|the) (?:class(?:room)?(?: quiz)?|quiz|exercise|exam|training (?:exercise|example)|case study|hypothetical (?:scenario|example))[, :]+)?(?:suppose|imagine|let's say|in a hypothetical scenario)\b/u;
const hypotheticalQuestion = /^(?:what (?:kind|type|sort|would|is|does|should)|which (?:category|type|kind|would)|who (?:would|is)|why |how (?:would|does|should))\b/u;
const projectPointer = /\b(?:for (?:us|this|that|it)|(?:in|on|at) (?:our|this|that|the same)|(?:its|our|above|below|same|existing) [\p{L}-]+|(?:can|will|does|should|would) (?:it|this|that|they|we)\b|(?:it|this|that) (?:work|support|need|apply|cost|take)\b|(?:the|this|that|our) (?:delivery|handover|proof|approval|budget|scope|deadline|launch|deposit)\b|who (?:will|must|can|should|is meant to) (?:supply|provide|approve|deliver|own|send|confirm)|how many\b.{0,70}\b(?:are needed|should be|will be available))\b/u;
const connective = /^(?:also|and|but|however|before|after|once|if|when|unless|only|until|as (?:long|soon) as|provided)\b/u;
const conversationalLead = /^(?:(?:quick|random|personal) question[:, ]+|(?:who|what|when|where|why|how|which)\b|(?:can|could|would) you (?:tell|explain|suggest|recommend)\b|(?:does|is|are|would|should)\b.{1,100}\?|(?:explain|define|recommend|suggest|tell me|i(?:'m| am) curious|i wonder|i just read|fun fact|any idea)\b)/u;
const boundedQuestion = /^(?:who|what|when|where|why|how|which|whose|is|are|can|could|should|would|will|do|does|did|was|were|has|have)\b.{1,220}\?$/u;
const informationRequest = /^(?:(?:please )?(?:tell me|explain|define|recommend|suggest|give me (?:some |a )?(?:tips|advice|examples?|ideas?|recipes?|jokes?)|help me (?:understand|decide|choose))\b|(?:anyone|anybody) (?:know|got|have)\b|(?:i(?:'d| would) (?:like|love)|i (?:want|need)) to (?:know|understand|learn|find out|hear)\b)/u;
const conversationalPassage = /^(?:(?:any (?:thoughts|tips|advice|recommendations|idea)|thoughts on|worth (?:it|trying|buying)|(?:best|better) (?:way|time|place|option) (?:to|for))\b|(?:i|we)(?:'m|'re|'ve| am| are| have)? (?:just |also )?(?:curious|wonder(?:ed|ing)?|heard|read|saw|struggling|thinking|trying to (?:decide|choose|figure out)|(?:can'?t|cannot) decide)\b|(?:my|our) (?:own|family|friend|partner|neighbou?r|kids?|weekend|hobby|commute)\b)/u;
const usesAnswer = /\b(?:answer(?:s|ed)?|question|wording|result|response)\b.{0,60}\b(?:determine[sd]?|decide[sd]?|drive[sd]?|feed[sd]?|inform[sd]?|govern[sd]?|go(?:es)? (?:in|into)|apply|applies|use[sd]? (?:as|for|in))\b/u;
const scopeCondition = /^(?:and|but only|if|unless|before|after|once|only|until|provided|as (?:long|soon) as)\b/u;
const statedConstraint = /^(?:no|never|without|exclude|omit|leave|keep|must|do(?: not|n't)|only)\b|\b(?:must|shall|won't|cannot|will not|will need|will supply|will provide|we'll|you'll|required|prohibited|limited to|depends on|subject to|no more than)\b/u;
const explicitFragmentScope = /^(?:(?:please )?(?:use|apply|supply|provide|allow|cap|limit|omit)|maximum|minimum|at least|up to)\b/u;
const additionalDisconnection = /^(?:(?:outside|apart from) (?:this|the|our) (?:work|job|project|brief|request)|(?:a |one |another )?(?:separate|purely personal) question (?:unrelated to|outside) (?:this|the|our) (?:work|job|project|brief|request))[\s:.,!–—-]+/u;
const bindsQuestion = /\b(?:the (?:answer|question|wording|example|prompt) (?:above|below|before|after|from|as|goes|belongs|determines|sets|will)|(?:use|include|put|insert|quote|translate|address|answer|incorporate) (?:the (?:answer|question|prompt|wording)|(?:this|that) (?:answer|question|prompt|wording))|(?:base|build|design|set|decide)\b.{0,65}\b(?:on|using|from) the (?:answer|question|wording)|(?:the|our|this) (?:answer|question|prompt|wording) (?:is|will be) (?:for|the|used|shown))\b/u;
const realWorkContext = /\b(?:client message|client request|work request|scope of work|project brief|acceptance criteria|paid assignment)\b|\b(?:deliverables?|requirements?)\s*[:–-]/u;
const workHeading = /^(?:deliverables?|requirements?|work request|project brief|scope of work|ticket)\s*[:–-]/u;
const math = /^(?:(?:what(?:'s| is)|calculate|compute|solve|evaluate|how much is|work out)\s+)?-?\d+(?:[.,]\d+)?(?:\s*(?:[+*/×÷−-]|plus|minus|times|divided by)\s*-?\d+(?:[.,]\d+)?)+\s*(?:=\s*)?[.?!]*$/u;
const bareUnknown = /^(?:help(?: me)?|please help(?: me)?|can you help(?: me)?|not sure|any thoughts|any ideas|a project|what about (?:the |our )?[\p{L}\p{M} -]{1,40})[.?!]*$/u;
const unreadable = /^(?:[^\p{L}\p{N}]+|(?:asdfghjkl|asdf|qwertyuiop|qwerty|zxcvbnm|zxcv|hjkl|jkl|aaaa|test)(?:\s*(?:asdf|qwerty|zxcv|hjkl|jkl|aaaa|test))*[.?!]*|([a-z])\1{5,}[.?!]*)$/u;

function clean(text: string): string {
  return normalize(text).replace(decoration, '');
}

function afterAside(part: string, assist: boolean): string {
  return (assist ? part.replace(scopeSwitch, '') : part).replace(aside, '');
}

function commissioned(text: string, assist = false): boolean {
  const content = assist ? text.replace(/^(?:[-*•]\s+|\d{1,2}[.)]\s+)/u, '') : text;
  return recipientAction.test(content) || artifactAsk.test(content) ||
    assist && (directAssignment.test(content) || workHeading.test(content));
}

function projectSignal(text: string, assist = false): boolean {
  return commissioned(text, assist) || projectContext.test(text);
}

function outsideReason(raw: string, assist = false): HoldReason | null {
  const text = clean(raw);
  if (courtesy.test(text)) return 'social_only';
  if (math.test(text)) return 'arithmetic_question';
  const visible = normalize(withoutQuotedContent(raw)).replace(decoration, '');
  if (!visible || projectSignal(visible, assist) || boundContext.test(visible) || assist && projectPointer.test(visible)) return null;
  const artifact = /\b(?:app|website|portal|platform|page|service|system|tool|calculator|dashboard|portfolio|brochure|poster|api|plugin|extension|report|shortlist|guide|catalogue|catalog|signage|render|floor plan|layout)\b/u;
  if (personalWish.test(visible) && !artifact.test(visible) || personalAsk.test(visible) && choice.test(visible) ||
    assist && personalConsult.test(visible) && !projectPointer.test(visible) && (visible.endsWith('?') || personalSetting.test(visible))) return 'personal_request';
  return generalAsk.test(visible) || assist && generalKnowledge.test(visible) ? 'general_question' : null;
}

function couldGovern(previous: string, current: string, next: string): boolean {
  const literalIntro = /\b(?:title|headline|caption|subject line|slogan|tagline|label|copy|wording|example|literal|faq)\b.{0,45}\b(?:is|should (?:be|read)|reads?|below|following|exact|verbatim)\b|\b(?:use|insert|include|quote|translate|answer|replace|title|call|label|caption)\b.{0,45}\b(?:this|these|the following|below|wording|question|exact|verbatim)\b/u;
  const reference = /^(?:(?:please )?(?:use|include|put|insert|answer|quote) (?:it|this|that)|(?:this|that|the above|the preceding) (?:question|line|wording|example|text|requirement)|(?:(?:this|that)(?:'s| is) (?:the|our)|the (?:same|exact|selected)) (?:question|prompt|heading|title|label|wording|text|copy)\b|only (?:if|when|after|once)\b|unless\b|provided\b|but\b|if\b)/u;
  const closedScope = /\b(?:is|was|are) (?:the )?(?:entire|whole|only) (?:job|work|scope|task|change)[.?!]*$/u;
  return (!!previous && /[:,]\s*$/u.test(previous)) || literalIntro.test(previous) && !closedScope.test(previous)
    || reference.test(next) || /\b(?:for the (?:project|deliverable)|the (?:job|client|scope|task|deliverable)|(?:same|above|below|preceding) (?:project|request|brief|job))\b/u.test(current);
}

function sourcePassages(source: Source): IntakeSpan[] {
  return sentences(source.text).map(({ start, end }) => ({
    sourceId: source.id, start, end, clauseStart: start, clauseEnd: end, quote: source.text.slice(start, end),
  }));
}

type Held = Extract<IntakeResult, { outcome: 'held' }>;
export type RequestIntake = Held | { excluded: IntakeSpan[] };

export function supportedByGuardedIntake(result: Held): boolean {
  const text = clean(result.source.text);
  const fact = result.intake.reason === 'general_question' && result.intake.evidence.length === 1 &&
    standaloneFact.test(text) && !activeWorkReferent.test(text);
  return result.intake.reason === 'arithmetic_question' || result.intake.reason === 'unreadable_input' ||
    result.intake.reason === 'social_only' || result.intake.reason === 'needs_context' ||
    (result.intake.reason === 'personal_request' && personalWish.test(normalize(result.source.text))) || fact;
}

/** A model may confirm a hold only for a bounded conversational paste without local assignment cues. */
export function possibleConversationalHold(source: Source): Held | null {
  const evidence = sourcePassages(source);
  if (!evidence.length || evidence.length > 8 || evidence.some(span => span.quote.length > 240)) return null;
  const parts = evidence.map(span => afterAside(clean(withoutQuotedContent(span.quote)), true));
  if (!parts.some(part => conversationalLead.test(part.replace(generalInformation, '')) ||
      generalPersonalContext.test(part) || namedFact.test(part))) return null;
  if (parts.some(part => {
    const question = part.replace(generalInformation, '');
    if (commissioned(question, true) || projectPointer.test(question) || workHeading.test(part)) return true;
    const informational = namedFact.test(question) || question !== part && conversationalLead.test(question);
    return !informational && (projectContext.test(part) || realWorkContext.test(part));
  })) return null;
  return { outcome: 'held', source, intake: { reason: 'unrelated_ask', evidence } };
}

function hasSubstantiveWords(text: string): boolean {
  const firstWord = text.search(/[\p{L}\p{N}]/u);
  if (firstWord === -1) return false;

  // Starting at the first word, match two later word starts. The global search
  // advances past the first letter, so the second match must be another word.
  const laterWord = /\s\p{L}/gu;
  laterWord.lastIndex = firstWord;
  return laterWord.test(text) && laterWord.test(text);
}

/** Suggest whole passages for same-call classification. The original stays intact until evidence is checked. */
export function guardedRelevance(source: Source, broaden = false, screenFragments = false): {
  hold: Held | null; asides: IntakeSpan[]; supplemental: IntakeSpan[];
} {
  const spans = sourcePassages(source);
  const visible = spans.map(span => clean(withoutQuotedContent(span.quote)));
  const content = visible.map(part => afterAside(part.replace(additionalDisconnection, ''), true).replace(generalInformation, ''));
  const work = content.map(part => projectSignal(part, true) || realWorkContext.test(part));
  const asks = content.map(part => boundedQuestion.test(part) || informationRequest.test(part) || standaloneFact.test(part));
  const conversational = content.map((part, i) => broaden && (asks[i] || conversationalPassage.test(part) ||
    part.endsWith('?') && (generalAsk.test(part) || personalAsk.test(part)) ||
    generalPersonalContext.test(part) && (personalSetting.test(part) || personalActivity.test(part))));
  const hasWork = work.includes(true);
  const boundedReview = spans.length <= 8 && spans.every(span => span.quote.length <= 240) &&
    !visible.some((part, i) => !part && quotedWording(spans[i].quote).length > 0);
  // Brief fragments without a clear project signal can still be an indirect ask. Keep explicit constraints on the work path.
  const unclearFragment = !hasWork && screenFragments && boundedReview && spans.length <= 3 &&
    content.some(part => /\p{L}[^\s]*\s+\p{L}/u.test(part)) &&
    !content.some((part, i) => statedConstraint.test(part) || explicitFragmentScope.test(part) ||
      boundContext.test(part) || bindsQuestion.test(visible[i]) ||
      couldGovern(visible[i - 1] ?? '', visible[i], visible[i + 1] ?? ''));
  const plausibleQuestion = !hasWork && boundedReview && (asks.includes(true) || conversational.includes(true) || unclearFragment);
  const hold = plausibleQuestion ? { outcome: 'held' as const, source, intake: { reason: 'unrelated_ask' as const, evidence: spans } } : null;
  const unmarkedWork = broaden && content.some((part, i) => !conversational[i] && !courtesy.test(part) && hasSubstantiveWords(part));
  if (!hasWork && !unmarkedWork) return { hold, asides: [], supplemental: [] };

  // If the brief uses another passage as copy or an answer as an input, keep the text together.
  if (visible.some(part => bindsQuestion.test(part))) return { hold: null, asides: [], supplemental: [] };
  const mayUseAside = broaden && visible.some(part => usesAnswer.test(part));
  const workText = content.filter((_, i) => work[i]).join(' ');
  const scopeTerms = terms(workText);
  const marker = (i: number) => Boolean(visible[i] && !content[i]);
  const asides: IntakeSpan[] = [];
  const supplemental: IntakeSpan[] = [];
  for (const [i, span] of spans.entries()) {
    const part = content[i];
    const priorMarker = marker(i - 1);
    const lead = priorMarker ? visible[i - 1] : visible[i];
    const detached = explicitDisconnection.test(lead) || scopeSwitch.test(lead) || additionalDisconnection.test(lead);
    if (!part || quotedWording(span.quote).length ||
        couldGovern(visible[i - (priorMarker ? 2 : 1)] ?? '', visible[i], visible[i + 1] ?? '')) continue;
    const start = priorMarker ? spans[i - 1].start : span.start;
    if (span.end - start > 240) continue;
    const passage = { ...span, start, clauseStart: start, quote: source.text.slice(start, span.end) };
    const direct = detached || asks[i] || math.test(part) || personalWish.test(part);
    const pointsToWork = projectPointer.test(part) || boundContext.test(part) || decisionObject.test(part);
    if (hasWork && !work[i] && !connective.test(part) && direct && !pointsToWork &&
        (detached || ![...terms(part)].some(word => scopeTerms.has(word)))) {
      asides.push(passage);
    } else if (broaden && !mayUseAside && !commissioned(part, true) && !scopeCondition.test(part) &&
        (conversational[i] || hasWork && !work[i] && !pointsToWork && !statedConstraint.test(part) &&
          !courtesy.test(part) && hasSubstantiveWords(part))) {
      supplemental.push(passage);
    }
  }
  if (asides.length > 8) return { hold: null, asides: [], supplemental: [] };
  return { hold, asides, supplemental: supplemental.slice(0, 8 - asides.length) };
}

export function assessRequest(source: Source, filterMixed = true, assist = false): RequestIntake {
  const { text } = source;
  const original = normalize(text);
  const spans = sourcePassages(source);
  const hold = (reason: HoldReason, evidence = spans): Held => ({ outcome: 'held', source, intake: { reason, evidence } });
  if (original.length <= 80 && (unreadable.test(original) || /^[\p{Cc}\p{Cf}\p{Z}\p{S}\p{P}]+$/u.test(original))) {
    return hold('unreadable_input', spans.slice(0, 8));
  }
  if (bareUnknown.test(original)) return hold('needs_context', []);
  const parts = spans.map(span => clean(span.quote));
  const content = parts.map(part => afterAside(part, assist));
  const reasons = content.map((part, i) => spans[i].quote.length <= 240 ? outsideReason(part, assist) : null);
  const covered = reasons.filter((reason) => reason !== null);
  const substantive = covered.filter(reason => reason !== 'social_only');
  const markerAt = (i: number) => !!parts[i] && !content[i];
  if (assist && parts.length > 1 && parts.length <= 3 && spans.every(span => span.quote.length <= 240) &&
    hypotheticalFrame.test(parts[0]) && modality(parts[0]) === 'context' &&
    parts.slice(1).every(part => hypotheticalQuestion.test(part) && part.endsWith('?')) &&
    !parts.slice(1).some(part => recipientAction.test(part))) return hold('general_question');
  if (spans.length && spans.length <= 8 && parts.every((_, i) => reasons[i] || markerAt(i)) && covered.length) {
    return hold(substantive[0] ?? 'social_only');
  }
  // A short setup to a clearly personal question still belongs to that question.
  if (substantive.includes('personal_request') && spans.length <= 4 &&
    parts.every((part, i) => reasons[i] || spans[i].quote.length <= 240 && generalPersonalContext.test(part) && !projectSignal(part, assist) && !boundContext.test(part))) {
    return hold('personal_request');
  }
  const projectParts = content.filter((part, i) => !reasons[i] && projectSignal(normalize(withoutQuotedContent(part)), assist));
  if (!filterMixed || !projectParts.length) return { excluded: [] };
  const projectTerms = assist ? terms(projectParts.join(' ')) : new Set<string>();
  const removable = spans.map((span, i) => {
    const marker = markerAt(i);
    if (marker) return false;
    const explicit = content[i] !== parts[i] || markerAt(i - 1);
    const text = content[i];
    if (span.quote.length > 240 || reasons[i] === 'social_only') return false;
    if (assist) {
      const marker = markerAt(i - 1) ? parts[i - 1] : parts[i];
      const disclaimed = explicitDisconnection.test(marker) || scopeSwitch.test(marker);
      const independentlyPersonal = reasons[i] === 'personal_request' && (personalSetting.test(text) ||
        personalWish.test(text) || personalActivity.test(text));
      const independentlyFactual = namedFact.test(text) && !decisionObject.test(text) &&
        ![...terms(text)].some(word => projectTerms.has(word));
      const independent = reasons[i] === 'arithmetic_question' || generalTrivia.test(text) || independentlyPersonal ||
        independentlyFactual || disclaimed && conversationalLead.test(text) && !decisionObject.test(text);
      if (!independent || connective.test(text) || projectPointer.test(text) || projectSignal(text, true) ||
        quotedWording(span.quote).length > 0) return false;
    } else if (!reasons[i] || !explicit && reasons[i] !== 'arithmetic_question' &&
      !(reasons[i] === 'personal_request' && (text.endsWith('?') || personalAsk.test(text)))) return false;
    return !couldGovern(parts[i - (markerAt(i - 1) ? 2 : 1)] ?? '', parts[i], parts[i + 1] ?? '');
  });
  const excluded: IntakeSpan[] = [];
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    if (markerAt(i) && removable[i + 1] || assist && reasons[i] === 'personal_request' && personalWish.test(parts[i]) &&
      removable[i + 1] && reasons[i + 1] === 'personal_request' && !couldGovern(parts[i - 1] ?? '', parts[i], parts[i + 2] ?? '')) {
      const end = spans[i + 1].end;
      if (end - span.start <= 240) {
        excluded.push({ ...span, end, clauseEnd: end, quote: text.slice(span.start, end) });
        i++;
        continue;
      }
    }
    if (removable[i]) excluded.push(span);
  }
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
