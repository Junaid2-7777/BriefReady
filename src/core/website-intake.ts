import { normalize } from './evidence.ts';
import type { CandidateRecord } from './model.ts';

export const WEBSITE_PURPOSE = 'website.purpose';
const websiteTask = 'website-request';
const verbs = 'build|create|design|develop|make';
const addressee = '(?:(?:me|us)\\s+)?';
const directives = [
  `(?<action>${verbs})\\s+${addressee}`,
  '(?:(?:i|we)\\s+)?(?:want|need)\\s+',
  "(?:i|we)(?:\\s+would|['’]d)\\s+like\\s+",
  `(?:can|could|would|will)\\s+you\\s+(?:please\\s+)?(?<politeAction>${verbs})\\s+${addressee}`,
];
const qualities = 'good|great|nice|decent|modern|stylish|clean|beautiful|professional|simple|polished|user[-\\s]friendly|high[-\\s]quality';
const sparseWebsite = new RegExp([
  `^(?:(?:please\\s+)?(?<lead>${directives.join('|')}))?`,
  `(?:(?<article>a|an|the)\\s+)?(?:(?<fresh>new)\\s+)?(?:(?<quality>${qualities})\\s+)?(?<artifact>web\\s*site|site)`,
  '(?:\\s+(?<pace>soon|quickly|asap|as\\s+soon\\s+as\\s+possible))?(?:,?\\s+please)?[.!?]*$',
].join(''), 'iu');

export function sparseWebsiteIntake(source: string): CandidateRecord[] | null {
  const context = source.trim();
  if (context.length > 200) return null;
  const match = sparseWebsite.exec(context);
  if (!match?.groups) return null;
  const { action, politeAction, lead, article, fresh, artifact, quality, pace } = match.groups;
  if (context.includes('?') && !politeAction) return null;
  if ((normalize(article ?? '') === 'the' && !action && !politeAction) || (!lead && normalize(artifact) === 'site')) return null;

  const verb = normalize(action ?? politeAction ?? 'build');
  const taskStatement = `${verb} a ${fresh ? 'new ' : ''}website.`.replace(/^\w/u, (letter) => letter.toUpperCase());
  const record = (details: Pick<CandidateRecord, 'id' | 'type' | 'statement' | 'quote' | 'commitment' | 'field' | 'reason' | 'question'>): CandidateRecord => ({
    ...details, context: details.quote ? context : null, actor: null, quantity: null, phase: null, guard: null,
    affects: details.id === websiteTask ? [] : [websiteTask], alternatives: [],
  });
  const records = [record({
    id: websiteTask, type: 'deliverable', statement: taskStatement, quote: context, commitment: 'required',
    field: 'website.deliverable', reason: 'The client requests a website.', question: null,
  }), record({
    id: 'website-purpose', type: 'constraint', statement: 'Website goal', quote: null, commitment: 'missing',
    field: WEBSITE_PURPOSE, reason: 'The goal determines which pages and visitor actions belong in scope.',
    question: 'What should the website help visitors do?',
  }), record({
    id: 'website-pages', type: 'constraint', statement: 'Pages and page count', quote: null, commitment: 'missing',
    field: 'pages', reason: 'The page list determines the amount of design and build work.',
    question: 'Which pages are needed, and how many?',
  }), record({
    id: 'website-content-owner', type: 'responsibility', statement: 'Website content owner', quote: null, commitment: 'missing',
    field: 'content owner', reason: 'Content ownership affects the quote and who prepares the site materials.',
    question: 'Who will supply the website content?',
  })];
  if (quality) {
    const visual = /^(?:modern|stylish|clean|beautiful|professional|polished)$/u.test(normalize(quality));
    records.push(record({ id: 'website-quality', type: 'quality', statement: `What “${quality}” means is unspecified.`,
      quote: quality, commitment: 'undecided', field: visual ? 'website.style' : 'website.quality',
      reason: 'The request states a preference without defining it.',
      question: visual ? 'What should the website look and feel like?' : `What would make the website feel “${quality}” to you?` }));
  }
  if (pace) {
    records.push(record({ id: 'website-pace', type: 'date', statement: `The delivery deadline behind “${pace}” is unspecified.`,
      quote: pace, commitment: 'undecided', field: 'schedule.delivery', reason: 'The request expresses urgency without a date.',
      question: 'What is the target delivery deadline?' }));
  }
  return records;
}
