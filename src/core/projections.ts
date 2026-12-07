import type { CheckedRecord, Review } from './model.ts';
import { normalize, quotedWording, withoutQuotedContent } from './evidence.ts';
import { WEBSITE_PURPOSE } from './website-intake.ts';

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
  // The surrounding sentence can change formatting, while quoted copy must remain exact.
  const wording = text.trim().replace(/^please\s+/i, '').replace(/[.!]$/, '').replace(/\s+/g, ' ')
    .replace(/^([A-Z])(?=[a-z])/, (first) => first.toLowerCase());
  return [wording, ...quotedWording(text)].join('\0');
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
  return normalize(text).includes(normalize(guard)) ? text : `${text.replace(/\.$/, '')} | Condition: ${guard}`;
}

function withoutQuantity(record: CheckedRecord): string | null {
  const quantity = record.quantity?.trim();
  if (!quantity || !/\d/.test(quantity)) return null;
  const number = quantity.match(/\b\d[\d,.]*\b/)?.[0];
  if (!number) return null;
  const escaped = number.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mention = new RegExp(`\\b(?:(?:up to|at most|at least|exactly|no (?:more|less|fewer) than|a maximum of|a minimum of|a total of)\\s+)?${escaped}\\b\\s+(?=\\p{L})`, 'iu');
  const match = mention.exec(withoutQuotedContent(record.statement));
  if (!match) return null;
  const before = record.statement.slice(0, match.index);
  const after = record.statement.slice(match.index + match[0].length);
  if (/(?:[$€£₹]|\b(?:at|by|on|in|within|to|than|between|from))\s*$/iu.test(before) ||
    /^(?:to|am|pm|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/iu.test(after)) return null;
  const base = before + after;
  if (!/\b\p{L}{3,}\b/u.test(base) || /[\d]/.test(base)) return null;
  return base;
}

export function assessEdit(record: CheckedRecord, edit: Edit | undefined, revision: number) {
  if (!edit || edit.recordId !== record.id || edit.sourceRevision !== revision) return { text: record.statement, state: 'original' } as const;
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
    || (a.affected.length ? Number(b.record.field === WEBSITE_PURPOSE) - Number(a.record.field === WEBSITE_PURPOSE) : 0)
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

function listItem(prefix: string, text: string): string {
  // Indent every continuation so working notes and source text keep their assigned category.
  return prefix + text.replace(/\r\n|[\r\n\u2028\u2029]/gu, '\n' + ' '.repeat(prefix.length));
}

export function serializeOutput(lines: OutputLine[], view: 'brief' | 'checklist') {
  const groups = outputGroups(lines, view).map(({ category, lines }) => [category, ...lines.map((line) => listItem('- ', line.text))].join('\n'));
  const heading = view === 'brief' ? 'Project brief' : 'Builder checklist';
  return [heading, ...(groups.length ? groups : ['No source-backed scope yet.'])].join('\n\n');
}

export function serializeQuestions(questions: RankedQuestion[]) {
  return questions.map(({ text }, index) => listItem(`${index + 1}. `, text)).join('\n');
}
