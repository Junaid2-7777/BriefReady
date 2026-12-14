import { normalize, sentences, withoutQuotedContent } from './evidence.ts';
import { isScopeClosure, modality } from './meaning.ts';
import type { CandidateRecord, Review, Source } from './model.ts';
import { VerificationError, verify } from './verify.ts';

const action = 'build|create|deliver|design|draw|export|install|make|prepare|print|produce|publish|send|translate|write';
const task = new RegExp(`^(?:please )?(?:${action})\\s+\\S`, 'u');
const secondAction = new RegExp(`\\b(?:and|then|but|also) (?:please )?(?:${action}|add|omit|remove|keep|leave|exclude)\\b`, 'u');
const productionDetail = /\b(?:pdf|tsv|csv|json|xlsx|svg|png|webp|jpeg|a[345]|\d+\s*(?:mm|cm|copies|pages)|room \d+|\d+:\d+)\b/u;
const clientInput = /^(?:we(?:'ll| will| have| already)?|i(?:'ll| will| have| already)?|(?:the )?client(?: will| has| already)?) (?:provided?|suppl(?:y|ied)|sent|send|attach(?:ed)?|shared?|upload(?:ed)?|lend|lent|loan(?:ed)?)\b/u;
const material = /^(?:please )?(?:use|reuse|apply)\b.{1,100}\b(?:supplied|provided|approved|issued|existing)\b/u;
const exclusion = /^(?:no\s+\S|do not\s+\S|(?:leave|keep)\b.{1,100}\b(?:unchanged|as is|as it is)\b)/u;
const unresolved = /\b(?:approx(?:imately)?|at some point|good enough|as needed|as appropriate|if possible|may need|anything else|the usual|whatever works|soon|tbd|rough|professional|polished|modern|similar|unconfirmed|either)\b/u;

function classify(quote: string): Pick<CandidateRecord, 'type' | 'commitment'> | null {
  const text = normalize(withoutQuotedContent(quote));
  if (secondAction.test(text) || unresolved.test(text)) return null;
  if (isScopeClosure(quote)) return { type: 'constraint', commitment: 'required' };
  const force = modality(quote);
  if (force === 'excluded' && exclusion.test(text)) return { type: 'exclusion', commitment: 'excluded' };
  if (force !== null) return null;
  if (clientInput.test(text)) return { type: 'responsibility', commitment: 'required' };
  if (material.test(text)) return { type: 'constraint', commitment: 'required' };
  if (task.test(text) && productionDetail.test(text)) return { type: 'deliverable', commitment: 'required' };
  return null;
}

/** Closed jobs can bypass extraction when every passage has a recognized role and checks verbatim. */
export function closedProjectIntake(source: Source): Review | null {
  if (source.text.length > 680) return null;
  const quotes = sentences(source.text).map(span => source.text.slice(span.start, span.end));
  if (quotes.length < 2 || quotes.length > 6 || !isScopeClosure(quotes.at(-1)!)) return null;
  const records: CandidateRecord[] = [];
  for (const [index, quote] of quotes.entries()) {
    if (index < quotes.length - 1 && isScopeClosure(quote)) return null;
    const role = classify(quote);
    if (!role) return null;
    records.push({ ...role, id: `closed-${index + 1}`, statement: quote, quote, context: null, actor: null,
      quantity: null, phase: null, guard: null, field: null, reason: 'The exact clause sets the scope of the closed request.',
      question: null, affects: [], alternatives: [] });
  }
  if (!records.some(record => record.type === 'deliverable')) return null;
  try {
    const review = verify(source, { records });
    const exact = review.records.length === records.length && review.records.every((record, index) =>
      record.status === 'confirmed' && !record.decision && record.type === records[index].type &&
      record.statement === records[index].quote && record.evidence?.quote === records[index].quote &&
      (record.type !== 'responsibility' || record.actor === 'client'));
    return exact ? review : null;
  } catch (error) {
    if (!(error instanceof VerificationError)) throw error;
    return null;
  }
}
