import { normalize } from './evidence.ts';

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
  const text = normalize(clause);
  if (/\b(?:only\s+)?staff\s+(?:to|will|can|must|should|may|confirm\w*|approve\w*|send\w*|publish\w*|provide\w*|handle\w*)\b/u.test(text) ||
    /\b(?:confirmed|approved|sent|published|provided|handled) by (?:the )?staff\b/u.test(text)) return 'staff';
  if (/\b(?:the )?system\s+(?:to|will|can|must|should|may|confirms?|approves?|sends?|publish\w*|provides?)\b/u.test(text) ||
    /\b(?:confirmed|approved|sent|published|provided) (?:automatically|by (?:the )?system)\b/u.test(text)) return 'system';
  if (/\b(?:we|i)(?:'ll|\s+(?:will|can|have|are|am|shall))?\s+(?:be\s+)?(?:provid|suppl|send|writ|upload|deliver|written|sent|given|share|submit)/u.test(text) ||
    /\b(?:client[- ](?:provided|supplied)|(?:provided|supplied) by (?:us|the client)|our (?:supplied|provided))\b/u.test(text) ||
    /\b(?:the )?client\s+(?:(?:will|can|must|should|may)\s+)?(?:provid|suppl|send|writ|upload|deliver|shar)/u.test(text)) return 'client';
  if (/\b(?:you(?:'ll|\s+(?:will|can|must|should|shall))?|\b(?:the )?(?:builder|designer|developer)(?:\s+(?:will|must|should|can))?)\s+(?:provid|suppl|send|writ|upload|deliver|shar|choos|pick|decid|select)/u.test(text)) return 'builder';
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
  const clause = normalize(value);
  return actionPatterns.find(([, pattern]) => pattern.test(clause))?.[0] ?? null;
}

const relativePhases = /\b(?:pre[- ]launch|post[- ]launch|after (?:the )?launch|at launch|for launch|on launch|in (?:the )?launch|out of (?:the )?launch|launch only|for (?:the )?(?:first|initial|wider|public) release|(?:first|initial|wider|public) release|for this release|this release|during (?:the )?pilot|for (?:the )?pilot|in (?:the )?pilot|after (?:the )?pilot|at (?:the )?pilot|pilot only|wider launch|general availability|phase (?:one|two|three|1|2|3)|v[1-9])\b/gu;

export function phaseOf(value: string): string | null {
  return normalize(value).match(relativePhases)?.[0] ?? null;
}

export function canonicalPhase(value: string): string {
  const phase = normalize(value).replace(/^(?:during|at|for|in|out of|on) (?:the )?/u, '').replace(/ only$/u, '');
  return phase === 'this release' ? 'release' : phase;
}

const uncertainty = /\b(?:(?:haven't|hasn't|have not|has not|never) (?:yet )?(?:decided|specified|chosen|settled|confirmed|determined|agreed)|(?:have|has) yet to (?:decide|specify|choose|settle|confirm|determine|agree)|(?:still |currently )?(?:discussing|debating|considering|figuring out) (?:if|whether|how|when|which)|(?:not sure|not certain|uncertain|don't know|do not know|need to (?:know|decide|confirm)) (?:if|whether|how|when|which|what|who)|(?:undecided|unresolved|tbd|not yet (?:known|decided|agreed)|to be (?:confirmed|determined|decided|agreed)|to follow|up in the air|jury (?:is|'s) still out|still (?:open|unknown|unclear)|remains (?:open|unknown|unclear)|maybe|perhaps|possibly|potentially|tentatively|might|could discuss|can discuss|may go|may want|would like to (?:consider|explore)))\b/u;
const sourceQuestion = /\?[\s"'”’)]*$/u;
const hypothetical = /\b(?:for example|for instance|as an example|such as)\b/u;
const historic = /^(?:historically\b|previously\b|an example\b|example:|(?:in )?(?:our|the|we used an?) (?:old|previous|original)\b|at (?:our|the) (?:last|previous) (?:launch|release|event)\b)|\b(?:currently|at present|right now)\b.*\b(?:have|use[sd]?|run|show[sn]?)\b/u;
const exclusion = /\b(?:no (?!later than|more than|fewer than|less than|sooner than|earlier than|longer than|other than|matter)|(?:must|should|do|will|can) not (?!only|yet|have decided|include more than)|(?:don't|won't|can't) (?!know|include more than|have [^ ]+ yet|have decided)|cannot|exclude|excluding|omit|skip|rule out|out of (?:scope|(?:the )?(?:pilot|launch|release))|out of (?:the )?launch|leave (?:[^,.;!?]{1,90}) out|(?:leave|keep) [^,.;!?]{1,90} (?:unchanged|as is|as it is)|without|except for|only outside)\b/u;
const conditionMarker = /\b(?:but only (?:if|once|when|after)|only (?:if|once|when|after)|as long as|unless|provided that|depending on|subject to|if|once|when|until|on condition that)\b/u;

function withoutQuotedContent(value: string): string {
  return value.replace(/"[^"\r\n]*"|“[^”\r\n]*”|(?<![\p{L}\p{N}])['‘][^'’\r\n]+['’](?![\p{L}\p{N}])/gu,
    (quotation) => ' '.repeat(quotation.length));
}

export function guardOf(raw: string): string | null {
  const match = conditionMarker.exec(withoutQuotedContent(normalize(raw)));
  if (!match) return null;
  const rawMarker = new RegExp('\\b' + match[0].replace(/\s+/gu, '\\s+') + '\\b', 'iu').exec(withoutQuotedContent(raw));
  if (!rawMarker) return null;
  const tail = raw.slice(rawMarker.index).trim().replace(/[.;!?]+$/u, '');
  const withoutMainClause = rawMarker.index === 0 ? tail.split(/,\s+/u, 1)[0] : tail;
  return withoutMainClause.trim() || null;
}

export function modality(raw: string): 'undecided' | 'conditional' | 'excluded' | 'context' | null {
  const clause = withoutQuotedContent(normalize(raw)).trim();
  if (historic.test(clause) || /^(?:as a |for )?(?:reference|example|inspiration)\b|^(?:for example|for instance|such as)\b|^e\.g\./u.test(clause)) return 'context';
  if (uncertainty.test(clause) || sourceQuestion.test(clause)) return 'undecided';
  if (guardOf(raw)) return 'conditional';
  const exclusionMatch = exclusion.exec(clause);
  if (exclusionMatch) {
    const prefix = clause.slice(0, exclusionMatch.index);
    const qualifier = /^(?:without|excluding|except for)$/u.test(exclusionMatch[0]);
    if (!qualifier || !/\b(?:build|create|add|implement|develop|deliver|make|design|replace|include|enable|support|should work|must work|works)\b/u.test(prefix)) return 'excluded';
  }
  return null;
}

export function looksLikeIllustration(raw: string): boolean {
  return hypothetical.test(normalize(raw));
}

const numbers: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8',
  nine: '9', ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15',
  sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19', twenty: '20', thirty: '30',
  forty: '40', fifty: '50', sixty: '60', seventy: '70', eighty: '80', ninety: '90',
};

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
