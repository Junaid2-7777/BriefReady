import { enclosingSpan, indexEvidence, normalize, quotedWording, withoutQuotedContent } from './evidence.ts';
import type { HoldReason, IntakeSpan } from './intake.ts';
import type { Source } from './model.ts';
import type { RequestIntake } from './request-intake.ts';

export const passageRoles = ['work', 'context', 'aside', 'aside_context', 'social', 'unclear'] as const;
export type PassageRole = typeof passageRoles[number];

const sideMarker = /^(?:(?:separate(?:ly)?|unrelated|off[- ]topic|random|personal|side)(?: (?:personal|side|quick))?(?: (?:question|ask|note|aside))?|by the way|btw|p\.?s\.?|on (?:another|a personal) note)(?:[ :,!.–—-]+|$)/u;
const labelPrefix = /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]+\s*|(?:[-*•]|\d+[.)])\s+)*/u;
const assignmentVerb = 'adapt|add|analyse|analyze|audit|automate|book|build|change|check|compare|configure|convert|create|deploy|design|develop|document|draft|draw|edit|enable|evaluate|export|extract|fix|format|implement|import|inspect|install|integrate|inventory|launch|make|map|measure|migrate|model|monitor|move|order|outline|paint|photograph|plan|prepare|print|produce|proofread|publish|rebuild|reconcile|record|redesign|refactor|remove|render|replace|report|research|review|rewrite|run|schedule|score|send|set up|shortlist|source|summari[sz]e|test|translate|update|validate|wire|write';
const commissioning = new RegExp(
  String.raw`^(?:please )?(?:${assignmentVerb})\b|\b(?:(?:can|could|would|will) you (?:please )?|(?:you (?:will|must|need to|should)|(?:i|we) (?:need|want) you to) )(?:${assignmentVerb})\b`,
  'u',
);
const requestedArtifact = /^(?:i|we) (?:want|need|would like) (?:you to |(?:a|an|our|my|the) (?:api|app|audit|brief|brochure|calculator|checklist|dashboard|deck|diagram|drawing|flyer|floor plan|integration|landing page|logo|model|pipeline|plan|portal|poster|proposal|render|report|script|site|spreadsheet|template|website)\b)/u;
const explicitTask = /\b(?:for (?:a|the|our|my) (?:client|release|project|product|proposal|sprint|ticket|team|scope|job|brochure|deck)|deliverable|acceptance criteria|client wants|client needs|we will supply|the builder will)\b/u;
const forwardContext = /^(?:(?:this|that|the (?:above|preceding)) (?:question|wording|line|requirement|example|task|sentence)|(?:use|include|print|show|translate|quote|answer|replace|insert) (?:it|this|that|the (?:preceding|above))|only (?:if|when|once|after)|unless|provided that|but|if)\b/u;
const literalLead = /\b(?:title|headline|subject line|prompt|label|copy|literal|question|example|faq)\b.{0,45}\b(?:is|as|reads?|says?|following|below|verbatim)[.:]?\s*$|^(?:use|include|print|show|ask|translate|quote|insert)\b.{0,60}\b(?:following|below)\b/u;
const dependentStart = /^(?:when (?:you|we|it|is this)|what (?:did we|should this|about (?:the|our))|(?:can|could|would|should|will|does|is|are) (?:we|it|this|that|our|the (?:work|job|app|site|client|team|project|print|copy))|the (?:date|deadline|scope)|(?:if|as long as|only when|unless|until)\b)/u;
const projectQuestion = /\b(?:our (?:users?|site|customers?|staff|client|billing|approval|event|team|project|layout|app)|(?:same|above|below|previous|current|proposed) (?:job|request|work|plan|copy|item|feature|system)|(?:the|our) (?:deadline|proof|handoff|deliverable|scope|launch|sprint|release)\b|cms|payment provider|hosting provider|custom domain|acceptance criteria)\b/u;
const embeddedDirective = /^(?:in|on|for|within) (?:the|our|an?|this|my) [^,.?!:;]{1,85},\s+/u;
const outsideShape = /(?:\?\s*$|^(?:who|what|why|where|when|which|how|is|are|can|do|does|did|would|should|will|tell me|explain|define|calculate|solve|recommend|suggest|fun fact|i (?:want|need|wish|am|just|have|heard|read)|i'm|my |today |last |give me (?:some advice|a joke|a recipe))\b)/u;
const courtesy = /^(?:hi|hey|hello|thank(?:s| you)|bye|good (?:morning|afternoon|evening)|hope you)(?:\b|$)/u;

export type Passage = IntakeSpan & { id: string; role?: PassageRole };

export function scopePassages(source: Source): Passage[] {
  return indexEvidence(source.text).passages.map(({ start, end }, index) => ({
    id: String(index + 1), sourceId: source.id, start, end,
    clauseStart: start, clauseEnd: end, quote: source.text.slice(start, end),
  }));
}

const styleFree = (text: string) => normalize(text).replace(labelPrefix, '');
const visible = (text: string) => styleFree(withoutQuotedContent(text));
const stripAside = (text: string) => text.replace(sideMarker, '');
const asksForWork = (text: string) => commissioning.test(text.replace(embeddedDirective, '')) || requestedArtifact.test(text) || explicitTask.test(text);
const isMarker = (text: string) => sideMarker.test(text) && !stripAside(text);

function wouldLoseContext(unit: Passage, i: number, units: Passage[], source: Source): boolean {
  const before = styleFree(units[i - 1]?.quote ?? '');
  const after = visible(units[i + 1]?.quote ?? '');
  const text = visible(unit.quote);
  const explicit = sideMarker.test(text) || isMarker(before);
  const question = stripAside(text);
  const enclosed = enclosingSpan(source.text, unit, units);
  return !question || quotedWording(unit.quote).length > 0 ||
    enclosed.start < unit.start || enclosed.end > unit.end ||
    (!isMarker(before) && /[:,]\s*$/u.test(before)) || literalLead.test(before) || forwardContext.test(after) ||
    dependentStart.test(question) || projectQuestion.test(question) ||
    (!explicit && !outsideShape.test(question));
}

function holdReason(units: Passage[], roles: readonly PassageRole[]): HoldReason {
  if (roles.every(role => role === 'social') && units.every(unit => courtesy.test(visible(unit.quote)))) return 'social_only';
  return 'unrelated_ask';
}

/** The model labels numbered passages. The caller owns text, coverage and the boundary. */
export function checkScopeRouting(source: Source, units: Passage[], roles: readonly PassageRole[]): RequestIntake | null {
  if (!units.length || roles.length !== units.length) return null;
  const kinds = units.map((unit, i) => ({ unit, role: roles[i], text: visible(unit.quote) }));
  const allCovered = kinds.every(({ unit, role, text }) =>
    unit.quote.length <= 240 && (role === 'aside' || role === 'aside_context' || role === 'social') &&
    !asksForWork(stripAside(text)) && Boolean(stripAside(text) || isMarker(text)));
  const supportedOutside = kinds.some(({ role, text }) => role === 'aside' &&
    (sideMarker.test(text) || outsideShape.test(text)));
  const social = kinds.every(({ role, text }) => role === 'social' && courtesy.test(text));
  if (allCovered && units.length <= 8 && (supportedOutside || social)) {
    return { outcome: 'held', source, intake: { reason: holdReason(units, roles), evidence: units.map(asSpan) } };
  }

  if (!kinds.some(({ role, text }) => role === 'work' && asksForWork(text))) return { excluded: [] };
  const asideRows = new Set<number>();
  for (const [i, { unit, role, text }] of kinds.entries()) {
    if (role !== 'aside' || unit.quote.length > 240 || asksForWork(stripAside(text)) || wouldLoseContext(unit, i, units, source)) continue;
    asideRows.add(i);
    const previous = kinds[i - 1];
    if (previous?.role === 'aside_context' && isMarker(previous.text) && previous.unit.quote.length <= 240) asideRows.add(i - 1);
  }
  const excluded: IntakeSpan[] = [];
  for (const i of Array.from(asideRows).sort((a, b) => a - b)) {
    const unit = units[i];
    const last = excluded.at(-1);
    if (last && unit.end - last.start <= 240 && !source.text.slice(last.end, unit.start).trim()) {
      last.end = unit.end;
      last.clauseEnd = unit.end;
      last.quote = source.text.slice(last.start, last.end);
    } else excluded.push(asSpan(unit));
  }
  return { excluded: excluded.length <= 8 ? excluded : [] };
}

function asSpan({ sourceId, start, end, clauseStart, clauseEnd, quote }: Passage): IntakeSpan {
  return { sourceId, start, end, clauseStart, clauseEnd, quote };
}
