import type { CheckedRecord, Review } from './model.ts';

export const categories = [
  'Builder tasks', 'Constraints', 'Client inputs', 'Exclusions',
  'Dates', 'To be confirmed', 'Context', 'User notes',
] as const;

type Category = typeof categories[number];

export interface Edit {
  recordId: string;
  sourceRevision: number;
  text: string;
  status?: 'unclear';
}

export interface OutputLine {
  recordId: string;
  category: Category;
  text: string;
  provenance: 'source' | 'edited-source' | 'user' | 'open';
}

export interface RankedQuestion {
  record: CheckedRecord;
  text: string;
  affected: CheckedRecord[];
}

function comparableWording(text: string) {
  // Preserve word order, punctuation inside the statement, and case-sensitive details.
  return text.trim().replace(/^please\s+/i, '').replace(/[.!]$/, '').replace(/\s+/g, ' ')
    .replace(/^([A-Z])(?=[a-z])/, (first) => first.toLowerCase());
}

function categoryOf(record: CheckedRecord): Category {
  if (record.status === 'unclear' || record.status === 'missing') return 'To be confirmed';
  if (record.status === 'context') return 'Context';
  if (record.type === 'exclusion' || record.commitment === 'excluded') return 'Exclusions';
  if (record.type === 'date') return 'Dates';
  if (record.type === 'responsibility' && /\b(client|customer|studio|requester|we|i)\b/i.test(record.actor ?? '')) return 'Client inputs';
  if (record.type === 'deliverable' || record.type === 'feature') return 'Builder tasks';
  return 'Constraints';
}

function withGuard(record: CheckedRecord, text: string) {
  if (!record.guard) return text;
  const guard = record.guard.trim();
  return text.toLowerCase().includes(guard.toLowerCase()) ? text : `${text.replace(/\.$/, '')} | Condition: ${guard}`;
}

function withoutQuantity(record: CheckedRecord): string | null {
  const quantity = record.quantity?.trim();
  if (!quantity || !/\d/.test(quantity)) return null;
  const number = quantity.match(/\b\d[\d,.]*\b/)?.[0];
  if (!number) return null;
  const escaped = number.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mention = new RegExp(`\\b(?:(?:up to|at most|at least|exactly|a maximum of|a minimum of)\\s+)?${escaped}\\b(?:\\s+to\\s+\\d+)?`, 'i');
  const base = record.statement.replace(mention, '').replace(/\s{2,}/g, ' ').replace(/\s+([.!?,;])/g, '$1');
  if (base === record.statement || !/\b\p{L}{3,}\b/u.test(base) || /[\d]/.test(base)) return null;
  return base;
}

export function assessEdit(record: CheckedRecord, edit: Edit | undefined, revision: number) {
  if (!edit || edit.sourceRevision !== revision) return { text: record.statement, state: 'original' } as const;
  return {
    text: edit.text,
    state: edit.status === 'unclear' ? 'held'
      : comparableWording(edit.text) === comparableWording(record.statement) ? 'source' : 'note',
  } as const;
}

export function derive(review: Review, edits: Readonly<Record<string, Edit>>) {
  const lines: OutputLine[] = [];
  const active = new Map<string, CheckedRecord>();

  for (const record of review.records) {
    const edit = assessEdit(record, edits[record.id], review.source.revision);
    const category = categoryOf(record);
    const append = (lineCategory: Category, text: string, provenance: OutputLine['provenance']) =>
      lines.push({ recordId: record.id, category: lineCategory, text, provenance });

    if (edit.state === 'held') {
      append('To be confirmed', record.statement, 'open');
      if (edit.text !== record.statement) append('User notes', edit.text, 'user');
      continue;
    }

    if (edit.state === 'note') {
      append('User notes', edit.text, 'user');
      const base = category === 'Builder tasks' ? withoutQuantity(record) : null;
      const sourceNumbers = record.statement.match(/\b\d[\d,.]*\b/g);
      const editedNumbers = edit.text.match(/\b\d[\d,.]*\b/g);
      const shape = (text: string) => comparableWording(text).replace(/\b\d[\d,.]*\b/g, '#');
      const quantityOnly = base && sourceNumbers?.length === 1 && editedNumbers?.length === 1
        && shape(record.statement) === shape(edit.text);
      if (quantityOnly && base) {
        append('Builder tasks', withGuard(record, base), 'source');
        append('To be confirmed', `Quantity for ${base.replace(/[.!]$/, '')}`, 'open');
        active.set(record.id, { ...record, statement: base, quantity: null });
      } else {
        append('To be confirmed', `Edited ${record.type} scope`, 'open');
      }
      continue;
    }

    if (record.status === 'confirmed') active.set(record.id, { ...record, statement: edit.text });
    const provenance = category === 'To be confirmed' ? 'open' : edit.state === 'source' ? 'edited-source' : 'source';
    append(category, withGuard(record, edit.text), provenance);
  }

  const questions = review.records.flatMap((record): RankedQuestion[] => {
    const edit = assessEdit(record, edits[record.id], review.source.revision);
    if ((edit.state === 'note' || edit.state === 'held') && record.status === 'confirmed') {
      const retained = active.get(record.id);
      return [{ record, text: retained ? `What quantity should the brief specify for this ${record.type}?`
        : `What wording should we confirm for this ${record.type}?`, affected: retained ? [retained] : [] }];
    }
    if (!record.decision) return [];
    const affected = [...new Set(record.decision.affects)].flatMap((id) => {
      const target = active.get(id);
      return target && categoryOf(target) === 'Builder tasks' ? [target] : [];
    });
    return [{ record, text: record.decision.question, affected }];
  });

  questions.sort((a, b) => b.affected.length - a.affected.length
    || (a.record.evidence?.start ?? Infinity) - (b.record.evidence?.start ?? Infinity));

  return { lines, questions };
}

export function outputGroups(lines: OutputLine[], view: 'brief' | 'checklist') {
  return categories.flatMap((category) => {
    if (view === 'checklist' && (category === 'Context' || category === 'User notes')) return [];
    const group = lines.filter((line) => line.category === category);
    return group.length ? [{ category, lines: group }] : [];
  });
}

export function serializeOutput(lines: OutputLine[], view: 'brief' | 'checklist') {
  const groups = outputGroups(lines, view).map(({ category, lines }) => [category, ...lines.map((line) => `- ${line.text}`)].join('\n'));
  const heading = view === 'brief' ? 'Project brief' : 'Builder checklist';
  return [heading, ...(groups.length ? groups : ['No source-backed scope yet.'])].join('\n\n');
}

export function serializeQuestions(questions: RankedQuestion[]) {
  return questions.map(({ text }, index) => `${index + 1}. ${text}`).join('\n');
}
