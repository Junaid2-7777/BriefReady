import { normalize, withoutQuotedContent } from './evidence.ts';

const actorAliases: Record<string, string> = {
  'i': 'client', 'we': 'client', 'our': 'client', 'the client': 'client', 'client': 'client',
  'you': 'builder', 'your': 'builder', 'the builder': 'builder', 'builder': 'builder', 'designer': 'builder', 'developer': 'builder',
  'staff': 'staff', 'a staff member': 'staff', 'the staff': 'staff', 'employees': 'staff', 'team members': 'staff',
  'system': 'system', 'the system': 'system', 'automatic': 'system', 'automatically': 'system', 'website': 'system',
  'customer': 'customer', 'customers': 'customer', 'users': 'customer', 'user': 'customer', 'clients': 'customer',
};

export function canonicalActor(value: string): string {
  const actor = normalize(value);
  return actorAliases[actor] ?? actor.replace(/^the /u, '');
}

export function actorInClause(clause: string): string | null {
  const text = normalize(withoutQuotedContent(clause));
  if (/\b(?:only\s+)?staff\s+(?:to|will|can|must|should|may|confirm\w*|approve\w*|send\w*|publish\w*|provide\w*|handle\w*)\b/u.test(text) ||
    /\b(?:confirmed|approved|sent|published|provided|handled) by (?:the )?staff\b/u.test(text)) return 'staff';
  if (/\b(?:the )?system\s+(?:to|will|can|must|should|may|confirms?|approves?|sends?|publish\w*|provides?)\b/u.test(text) ||
    /\b(?:confirmed|approved|sent|published|provided) (?:automatically|by (?:the )?system)\b/u.test(text)) return 'system';
  if (/\b(?:we|i)(?:'ll|\s+(?:will|can|have|are|am|shall))?\s+(?:be\s+)?(?:provid|suppl|send|writ|upload|deliver|written|sent|giv(?:e|en)\b|share|submit|prepar|collect|lend(?:s|ing)?\b|lent\b|loan(?:s|ed|ing)?\b)/u.test(text) ||
    /\b(?:client[- ](?:provided|supplied)|(?:provided|supplied) by (?:us|the client)|our (?:supplied|provided))\b/u.test(text) ||
    /\b(?:the )?client\s+(?:(?:will|can|must|should|may)\s+)?(?:provid|suppl|send|writ|upload|deliver|giv(?:e|en)\b|shar|prepar|collect|lend(?:s|ing)?\b|lent\b|loan(?:s|ed|ing)?\b)/u.test(text)) return 'client';
  if (/\b(?:you(?:'ll|\s+(?:will|can|must|should|shall))?|\b(?:the )?(?:builder|designer|developer)(?:\s+(?:will|must|should|can))?)\s+(?:provid|suppl|send|writ|upload|deliver|giv(?:e|en)\b|shar|choos|pick|decid|select|prepar|collect|lend(?:s|ing)?\b|lent\b|loan(?:s|ed|ing)?\b)/u.test(text)) return 'builder';
  if (/\b(?:customers?|users?|clients)\s+(?:can|may|must|will|should|could|might|cannot)\b/u.test(text) ||
    /\blet (?:customers?|users?|clients)\b/u.test(text)) return 'customer';
  return null;
}

const actionPatterns: [string, RegExp][] = [
  ['confirmation', /\b(?:confirm\w*|reserv\w*|approv\w*)\s+(?:\w+\s+){0,4}(?:book\w*|reserv\w*|place\w*|seat\w*|slot\w*|appointment\w*)\b|\b(?:book\w*|reserv\w*|place\w*|seat\w*|slot\w*|appointment\w*)\s+(?:\w+\s+){0,4}(?:confirm\w*|approv\w*)\b/u],
  ['payment', /\b(?:payments?|pay(?: online)?|billing|checkout payments?|paying|card charges?)\b/u],
  ['receipt', /\breceipts?\b/u],
  ['publishing', /\b(?:publish(?:es|ing|ed)?|publication)\b/u],
  ['report-export', /\b(?:export\w*\s+reports?|reports?\s+export\w*)\b/u],
];

export function actionOf(value: string): string | null {
  const clause = normalize(withoutQuotedContent(value));
  return actionPatterns.find(([, pattern]) => pattern.test(clause))?.[0] ?? null;
}

const relativePhases = /\b(?:pre[- ]launch|post[- ]launch|after (?:the )?launch|at launch|for launch|on launch|in (?:the )?launch|out of (?:the )?launch|launch only|for (?:the )?(?:first|initial|wider|public) release|(?:first|initial|wider|public) release|for this release|this release|during (?:the )?pilot|for (?:the )?pilot|in (?:the )?pilot|after (?:the )?pilot|at (?:the )?pilot|pilot only|wider launch|general availability|phase (?:one|two|three|1|2|3)|v[1-9])\b/gu;

export function phaseOf(value: string): string | null {
  return normalize(withoutQuotedContent(value)).match(relativePhases)?.[0] ?? null;
}

export function canonicalPhase(value: string): string {
  const phase = normalize(value).replace(/^(?:during|at|for|in|out of|on) (?:the )?/u, '').replace(/ only$/u, '');
  return phase === 'this release' ? 'release' : phase;
}

const uncertainty = /\b(?:(?:haven't|hasn't|have not|has not|never) (?:yet )?(?:decided|specified|chosen|picked|selected|settled|confirmed|determined|agreed)|(?:have|has) yet to (?:decide|specify|choose|pick|select|settle|confirm|determine|agree)|(?:still |currently )?(?:discussing|debating|considering|deciding|figuring out) (?:if|whether|how|when|which)|(?:not sure|not certain|uncertain|unsure|don't know|do not know|need to (?:know|decide|confirm)) (?:if|whether|how|when|which|what|who)|(?:undecided|unresolved|tbd|not yet (?:known|decided|agreed)|to be (?:confirmed|determined|decided|agreed)|to follow|up in the air|jury (?:is|'s) still out|still (?:open|unknown|unclear)|remains (?:open|unknown|unclear)|maybe|perhaps|possibly|potentially|tentatively|might|could discuss|can discuss|may go|may want|would like to (?:consider|explore)))\b/u;
const sourceQuestion = /\?[\s"'”’)]*$/u;
const questionLead = /^(?:(?:also|and|but|please)[\s,]+|(?:for|about|regarding) (?!context\b|background\b|reference\b|example\b|(?:my|our) (?:own )?curiosity\b)[^,;?!]{1,100},\s*|(?:one|a|another) (?:question|detail)[:,]\s*)*(?:what|which|who|whom|whose|when|where|why|how|can|could|would|should|may|will|do|does|did|is|are|was|were|has|have|must)\b[^?]*\?$/u;
const scopeClosure = /^(?:(?:this|that|it)(?: is|'s) (?:the )?(?:(?:entire|whole|complete) (?:job|scope|request|specification)|only change)|(?:the|this) (?:brief|specification) is complete|(?:this|that) covers everything(?: (?:for|in) this (?:request|job|brief|scope))?|nothing else (?:is (?:needed|required)|changes|should change)|no (?:other|additional|further) (?:work|changes)(?: is needed| are needed| is required| are required| is in scope| are in scope)?|only this change is in scope|(?:keep|leave) (?:everything else|the rest(?: of the [\p{L}-]+){0,2}) (?:unchanged|the same|as is|as it is))[.!]*$/u;
const directWorkRequest = /^(?:could|can|would|will) you\s+(?:please\s+)?(?:be able to\s+)?(?:add|build|create|design|deliver|develop|draft|enable|include|install|make|publish|replace|send|set up|ship|supply|translate|update|write)\b/u;
const qualifiedDelivery = /^(?:,\s*)?(?:please\s+|(?:you|the (?:builder|designer|developer|installer))\s+(?:must|will|shall|should|need to)\s+)?(?:export|install|print|publish|send|translate)\b/u;
const grantDirective = /^(?:please )?(?:you (?:must|will|shall|should) )?(?:allow|enable|give|grant|let|permit|provide)\s+\S/u;
const inlineGrantLimit = /\b(?:without|with no|excluding|except for)\b/u;
const hypothetical = /\b(?:for example|for instance|as an example|such as)\b/u;
const exerciseFrame = /^(?:(?:in|for) (?:an? |the |this )?(?:[\p{L}-]+ ){0,3}(?:quiz|exercise|scenario|case study|thought experiment)[,:]? )?(?:suppose|imagine|pretend|assume)(?: that)? /u;
const assignmentActors = '(?:client|customer|company|designer|developer|builder)';
const assignmentVerbs = '(?:ask(?:s|ed)?|request(?:s|ed)?|want(?:s|ed)?|hire[sd]?|need(?:s|ed)?)';
const reportedAssignment = new RegExp('^(?:an?|the) (?:fictional |hypothetical |imaginary )?' + assignmentActors + ' ' + assignmentVerbs + '\\b', 'u');
const fictionalAssignment = new RegExp('^(?:an?|the) (?:fictional|hypothetical|imaginary) ' + assignmentActors + ' ' + assignmentVerbs + '\\b', 'u');

export function reportedHypotheticalAssignment(clause: string): boolean {
  return fictionalAssignment.test(clause) ||
    (exerciseFrame.test(clause) && reportedAssignment.test(clause.replace(exerciseFrame, '')));
}

const historic = /^(?:historically\b|previously\b|an example\b|example:|(?:in )?(?:our|the|we used an?) (?:old|previous|original)\b|at (?:our|the) (?:last|previous) (?:launch|release|event)\b|(?:our|the) (?:existing|current) [^,.;!?]{1,65}?\s+(?:has|used|uses|had|runs|ran|shows|showed|supports|offers)\b)|\b(?:currently|at present|right now)\b.*\b(?:have|use[sd]?|run|show[sn]?)\b/u;
const optional = /^(?:please )?consider\s+(?:whether|if|how|when|which|add\w*|allow\w*|us(?:e|ing)|let\w*|includ\w*|build\w*|offer\w*)\b|\b(?:is|are|would be) optional\b/u;
const optionalDeliveryPermission = /^(?:you|the (?:builder|designer|developer|installer)) (?:may|(?:is|are) allowed to) (?:export|install|print|publish|send|translate) (?:(?:an?|the|our|your) )?optional\b/u;
const placementExclusion = /^(?:please )?(?:keep|leave) [^,.;!?]{1,80} off (?:the|our|your|my) (?:(?!\b(?:and|or|but|then)\b)[\p{L}\p{N} -]){1,55}[.!]?$/u;
const exclusion = /\b(?:(?:with )?no (?!later than|more than|fewer than|less than|sooner than|earlier than|longer than|other than|matter)|(?:must|should|do|will|can) not (?!only|yet|have decided|include more than)|(?:don't|won't|can't) (?!know|include more than|have [^ ]+ yet|have decided)|cannot|exclude|excluding|omit|skip|rule out|out of (?:scope|(?:the )?(?:pilot|launch|release))|out of (?:the )?launch|leave (?:[^,.;!?]{1,90}) out|(?:leave|keep) [^,.;!?]{1,90} (?:unchanged|as is|as it is)|without|except for|only outside)\b/u;
const conditionMarker = /\b(?:but only (?:if|once|when|after)|only (?:if|once|when|after)|as long as|unless|provided that|depending on|subject to|conditional on|contingent on|if|once|when|until|on condition that)\b/u;
const indirectQuestion = /\b(?:not sure|not certain|uncertain|unsure|don't know|do not know|need to (?:know|decide|confirm)|discussing|debating|considering|deciding|figuring out|consider)\s*$/u;
export function clauseParts(raw: string): { main: string; guard: string | null } {
  const text = normalize(withoutQuotedContent(raw));
  const match = conditionMarker.exec(text);
  if (!match) return { main: raw, guard: null };
  if (/^(?:if|when)$/u.test(match[0]) && indirectQuestion.test(text.slice(0, match.index))) return { main: raw, guard: null };
  const rawMarker = new RegExp('\\b' + match[0].replace(/\s+/gu, '\\s+') + '\\b', 'iu').exec(withoutQuotedContent(raw));
  if (!rawMarker) return { main: raw, guard: null };
  const before = raw.slice(0, rawMarker.index).trim();
  const tail = raw.slice(rawMarker.index).trimEnd().replace(/[.;!?]+$/u, '');
  if (before) return { main: before, guard: tail.trim() || null };

  const separator = /,\s+/u.exec(withoutQuotedContent(tail));
  if (!separator) return { main: '', guard: tail.trim() || null };
  return { main: tail.slice(separator.index + separator[0].length), guard: tail.slice(0, separator.index).trim() };
}

export function guardOf(raw: string): string | null {
  return clauseParts(raw).guard;
}

export function mainClause(raw: string): string {
  return clauseParts(raw).main;
}

export function hasQualifiedGrant(clause: string): boolean {
  const text = normalize(withoutQuotedContent(clause));
  const qualifier = inlineGrantLimit.exec(text);
  if (!qualifier || !/\p{L}|\p{N}/u.test(text.slice(qualifier.index + qualifier[0].length))) return false;
  const action = text.slice(0, qualifier.index);
  return grantDirective.test(action) && !/\b(?:no|not|never|nothing|cannot|instead of|rather than)\b/u.test(action);
}

export function modality(raw: string): 'undecided' | 'conditional' | 'excluded' | 'context' | null {
  const clause = normalize(withoutQuotedContent(raw));
  if (historic.test(clause) || reportedHypotheticalAssignment(clause) ||
    /^(?:as a |for )?(?:reference|example|inspiration)\b|^(?:for example|for instance|such as)\b|^e\.g\./u.test(clause) ||
    /\bfor background only[.!]*$/u.test(clause) && !/^(?:please )?(?:include|use|add|insert|show|print|place)\b/u.test(clause)) return 'context';
  const { main, guard } = clauseParts(raw);
  const directive = guard ? normalize(withoutQuotedContent(main)) : clause;
  const politeCommand = directWorkRequest.test(directive) && !/\b(?:or|versus)\b/u.test(directive);
  if (!guard && optionalDeliveryPermission.test(directive)) return 'context';
  if (uncertainty.test(directive) || optional.test(directive) || (sourceQuestion.test(clause) && !politeCommand)) return 'undecided';
  if (guard) return 'conditional';
  if (placementExclusion.test(clause)) return 'excluded';
  const exclusionMatch = exclusion.exec(clause);
  if (exclusionMatch) {
    const prefix = clause.slice(0, exclusionMatch.index);
    const qualifier = /^(?:without|excluding|except for|with no)$/u.test(exclusionMatch[0].trimEnd());
    const positive = /\b(?:build|create|add|implement|develop|deliver|make|design|replace|include|enable|support|should work|must work|works)\b/u.test(prefix) ||
      qualifiedDelivery.test(prefix) || politeCommand || hasQualifiedGrant(raw);
    if (!qualifier || !positive) return 'excluded';
  }
  return null;
}

export function looksLikeIllustration(raw: string): boolean {
  return hypothetical.test(normalize(raw));
}

export function isDirectClientQuestion(raw: string): boolean {
  return questionLead.test(normalize(withoutQuotedContent(raw))) && modality(raw) === 'undecided';
}

export function isScopeClosure(raw: string): boolean {
  return scopeClosure.test(normalize(withoutQuotedContent(raw)));
}

const numbers: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8',
  nine: '9', ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15',
  sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19', twenty: '20', thirty: '30',
  forty: '40', fifty: '50', sixty: '60', seventy: '70', eighty: '80', ninety: '90',
};

const languageNames = /\b(?:arabic|bengali|chinese|dutch|english|french|german|gujarati|hindi|italian|japanese|kannada|korean|malayalam|mandarin|marathi|portuguese|punjabi|spanish|tamil|telugu|urdu)\b/gu;

/** Distinct named languages that actually appear in the project's wording. */
export function mentionedLanguages(value: string): string[] {
  return [...new Set(normalize(value).match(languageNames) ?? [])];
}

export function numericValues(value: string): Set<string> {
  const pattern = /\d+(?:[.,]\d+)*(?:%|st\b|nd\b|rd\b|th\b)?|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/gu;
  return new Set(Array.from(normalize(value).matchAll(pattern), ([number]) => numbers[number] ?? number.replace(/,/gu, '').replace(/(?:st|nd|rd|th)$/u, '')));
}

const genericWords = new Set([
  'and', 'as', 'at', 'be', 'by', 'can', 'could', 'each', 'for', 'from', 'has', 'have', 'here', 'if', 'in',
  'is', 'it', 'its', 'may', 'must', 'no', 'not', 'of', 'on', 'only', 'or', 'our', 'part', 'should', 'that',
  'the', 'their', 'them', 'there', 'these', 'they', 'this', 'those', 'to', 'up', 'use', 'we', 'what',
  'whether', 'which', 'will', 'with', 'would', 'you', 'your', 'scope', 'project', 'work', 'change', 'include',
]);

const aliases: Record<string, string> = {
  add: 'create', build: 'create', create: 'create', develop: 'create', implement: 'create', make: 'create',
  provide: 'supply', send: 'supply', give: 'supply', furnished: 'supply', provided: 'supply', supplied: 'supply',
  photo: 'image', pictures: 'image', picture: 'image', photos: 'image', images: 'image',
  booking: 'book', bookings: 'book', reservation: 'book', reservations: 'book', reserve: 'book',
  seats: 'place', spaces: 'place', spots: 'place', capacity: 'place',
  payment: 'pay', payments: 'pay', paying: 'pay', sign: 'signin',
  prototype: 'wireframe', site: 'website', webpages: 'page', pages: 'page',
  decide: 'decision', chose: 'choose', chosen: 'choose', selected: 'choose',
  deadline: 'date', timing: 'date', schedule: 'date', ownership: 'owner', client: 'owner',
};

export function terms(value: string): Set<string> {
  const raw = normalize(value).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return new Set(raw.filter((term) => term.length > 1 && !genericWords.has(term))
    .map((term) => aliases[term] ?? term.replace(/(?:ing|ed|s)$/u, '')));
}

export function overlap(left: string, right: string): number {
  const rightTerms = terms(right);
  return [...terms(left)].filter((term) => rightTerms.has(term)).length;
}
