import type { CandidateRecord } from './model.ts';

const literal = String.raw`(?:"[^"\r\n]{1,160}"|“[^”\r\n]{1,160}”)`;
const location = String.raw`(?:the|our|my) (?:(?:homepage|home page|[\p{L}\p{N}]{1,28}-page|page|header|footer|menu|hero|login|checkout|settings|product|main) )?(?:heading|headline|label|title|caption|button)`;
const replacement = `(?:change|replace) ${literal} (?:to|with) ${literal}`;
const exactEdit = new RegExp(`^(?<task>(?:please )?(?:in ${location}, ${replacement}|${replacement} in ${location}) (?<due>by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|today|tomorrow)\\.)(?:\\s+(?<boundary>(?:keep|leave) the rest (?:of the (?:page|site|document) )?(?:unchanged|as it is)\\.))?$`, 'iu');

export function exactEditIntake(text: string): CandidateRecord[] | null {
  const source = text.trim();
  if (source.length > 520) return null;
  const edit = exactEdit.exec(source)?.groups;
  if (!edit) return null;
  const { task, due, boundary } = edit;
  const record = (id: string, type: CandidateRecord['type'], quote: string, field: string | null): CandidateRecord => ({
    id, type, statement: quote, quote, field, commitment: type === 'exclusion' ? 'excluded' : 'required',
    context: type === 'date' ? task : quote,
    actor: null, quantity: null, phase: null, guard: null, question: null, affects: [], alternatives: [],
    reason: 'The client specifies the exact wording change and its scope.',
  });
  const records = [record('exact-edit', 'deliverable', task, null),
    { ...record('exact-edit-due', 'date', task, 'schedule.delivery'), statement: due }];
  if (boundary) records.push(record('exact-edit-boundary', 'exclusion', boundary, null));
  return records;
}
