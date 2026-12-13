import { ArrowDownLeft, Check, ChevronDown, CircleHelp, ClipboardCopy, FileText, ListChecks, PencilLine, RotateCcw, ScanText } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { CheckedRecord, Evidence, Review } from '../core/model.ts';
import { assessEdit, derive, outputGroups, serializeOutput, serializeQuestions } from '../core/projections.ts';
import type { Edit, RankedQuestion } from '../core/projections.ts';

const views = [
  { id: 'scope', title: 'Scope', icon: ScanText },
  { id: 'brief', title: 'Brief', icon: FileText },
  { id: 'checklist', title: 'Checklist', icon: ListChecks },
  { id: 'questions', title: 'Questions', icon: CircleHelp },
] as const;

type View = (typeof views)[number]['id'];

const typeLabels = {
  deliverable: 'Deliverable', feature: 'Feature', constraint: 'Constraint', responsibility: 'Responsibility',
  exclusion: 'Exclusion', date: 'Date', quality: 'Quality', workflow: 'Workflow', context: 'Context',
};

export function Status({ value }: { value: CheckedRecord['status'] }) {
  const label = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing', context: 'Context' }[value];
  const symbol = { confirmed: '✓', unclear: '?', missing: '–', context: '·' }[value];
  return <span className={`status ${value}`}><span aria-hidden="true">{symbol}</span>{label}</span>;
}

interface PanelProps {
  review: Review;
  selectedId: string | null;
  onEvidence: (id: string, evidence?: Evidence) => void;
  onEdit: (pendingId: string | null, hasChanges: boolean) => void;
  copy: (text: string, label: string, trigger: HTMLButtonElement) => void;
  requestedRecord: { id: string; nonce: number } | null;
}

export function ReviewPanel({ review, onEvidence, onEdit, selectedId, copy, requestedRecord }: PanelProps) {
  const [view, setView] = useState<View>('scope');
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [editing, setEditing] = useState<{ id: string; text: string; hold: boolean } | null>(null);
  const [editReminder, setEditReminder] = useState(false);
  const [lastJump, setLastJump] = useState(0);
  const { lines, questions } = useMemo(() => derive(review, edits), [review, edits]);
  const recordById = useMemo(() => new Map(review.records.map((record) => [record.id, record])), [review]);
  const tabs = useRef<HTMLButtonElement[]>([]);
  const tools = useRef<HTMLDivElement>(null);
  const viewBody = useRef<HTMLDivElement>(null);

  if (requestedRecord && lastJump !== requestedRecord.nonce) {
    setLastJump(requestedRecord.nonce);
    setView('scope');
  }

  function keepEditVisible() {
    if (!editing) return false;
    setEditReminder(true);
    document.getElementById(`edit-${editing.id}`)?.focus();
    return true;
  }

  function selectView(nextView: View) {
    if (nextView === view) return;
    if (keepEditVisible()) return;
    setView(nextView);
    const body = viewBody.current;
    const toolbar = tools.current;
    if (body && toolbar && body.getBoundingClientRect().top < toolbar.getBoundingClientRect().bottom) {
      body.scrollIntoView({ block: 'start' });
    }
  }

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = { ArrowRight: (index + 1) % views.length, ArrowLeft: (index + views.length - 1) % views.length,
      Home: 0, End: views.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (next !== index && keepEditVisible()) return;
    selectView(views[next].id);
    tabs.current[next]?.focus({ preventScroll: true });
  }

  function focusRecord(id: string) {
    requestAnimationFrame(() => document.getElementById(`record-${id}`)?.focus());
  }

  function applyEdit(id: string, edit?: Edit) {
    const next = { ...edits };
    if (edit) next[id] = edit;
    else delete next[id];
    setEdits(next);
    onEdit(null, Object.keys(next).length > 0);
    setEditing(null);
    setEditReminder(false);
    focusRecord(id);
  }

  const first = questions[0];
  const groups = view === 'brief' || view === 'checklist' ? outputGroups(lines, view) : [];
  const onCopy = view === 'brief' || view === 'checklist'
    ? (trigger: HTMLButtonElement) => copy(serializeOutput(lines, view), view === 'brief' ? 'Project brief' : 'Builder checklist', trigger)
    : (trigger: HTMLButtonElement) => copy(serializeQuestions(questions), 'All questions', trigger);

  return <>
    <div className="review-tools" ref={tools}>
      <div className="tabs" role="tablist" aria-label="Review views">
        {views.map(({ id, icon: Icon, title }, index) => <button key={id} type="button" role="tab"
          id={`tab-${id}`} aria-controls="review-view" aria-selected={view === id} tabIndex={view === id ? 0 : -1}
          ref={(node) => { if (node) tabs.current[index] = node; }}
          onKeyDown={(event) => navigateTabs(event, index)} onClick={() => selectView(id)}>
          <Icon size={15} aria-hidden="true" /><span>{title}</span>
        </button>)}
      </div>
    </div>
    <div className="review-body" id="review-view" role="tabpanel" aria-labelledby={`tab-${view}`} tabIndex={0} ref={viewBody}>
      {view === 'scope' && <>
        {first && <QuestionCard primary scopeLead item={first} copy={(...args) => { if (!keepEditVisible()) copy(...args); }} onEvidence={onEvidence} />}
        <div className="subheading">
          <h3>Scope records</h3><span>{review.records.length} {review.records.length === 1 ? 'record' : 'records'}</span>
        </div>
        {review.records.length === 0 && <p className="quiet">This message contains no project scope to check. Edit the source to add the request.</p>}
        <div className="records">
          {review.records.map((record) => {
            const assessed = assessEdit(record, edits[record.id], review.source.revision);
            const draft = editing?.id === record.id ? editing : null;
            const selected = selectedId === record.id;
            const needsConfirmation = assessed.state === 'note' || assessed.state === 'held';
            return <article className={`record${selected ? ' selected' : ''}`} key={record.id} aria-label={assessed.text}>
              <div className="record-heading">
                <div className="record-meta"><Status value={needsConfirmation && record.status === 'confirmed' ? 'unclear' : record.status} />
                  <span>{typeLabels[record.type]}</span>{assessed.state !== 'original' && <span className="edited-label">Edited</span>}</div>
              </div>
              {draft ? <form className="edit-form" onSubmit={(event) => {
                event.preventDefault();
                const text = draft.text.trim();
                if (!text) return;
                applyEdit(record.id, text === record.statement && !draft.hold ? undefined
                  : { recordId: record.id, sourceRevision: review.source.revision, text, ...(draft.hold && { status: 'unclear' }) });
              }}>
                <label htmlFor={`edit-${record.id}`}>Working wording</label>
                <textarea id={`edit-${record.id}`} value={draft.text} autoFocus maxLength={500}
                  onChange={(event) => setEditing({ ...draft, text: event.target.value })} />
                {record.status === 'confirmed' && <label className="hold-label"><input type="checkbox" checked={draft.hold}
                  onChange={(event) => setEditing({ ...draft, hold: event.target.checked })} /> Mark scope to be confirmed</label>}
                {editReminder && <p className="edit-note" role="status">Save or cancel this edit to continue.</p>}
                <div className="button-row">
                  <button className="button small primary" type="submit" disabled={!draft.text.trim()}>Save edit</button>
                  <button className="button small outlined" type="button" onClick={() => {
                    setEditing(null);
                    setEditReminder(false);
                    onEdit(null, Object.keys(edits).length > 0);
                    focusRecord(record.id);
                  }}>Cancel</button>
                </div>
              </form> : <>
                <h4 id={`record-${record.id}`} tabIndex={-1}>{assessed.text}</h4>
                {needsConfirmation && <p className="edit-note">User edit · Scope to be confirmed</p>}
                {assessed.text !== record.statement && <details className="record-reason">
                  <summary>Original review wording</summary><p>{record.statement}</p>
                </details>}
                {record.status === 'missing' && <p className="record-reason">{record.reason}</p>}
                <div className="record-actions">
                  {record.evidence && <button className="text-button evidence-link" type="button"
                    onClick={() => onEvidence(record.id)}><ArrowDownLeft size={15} aria-hidden="true" /> View source</button>}
                  <button className="text-button edit-button" type="button" aria-label={`Edit ${assessed.text}`}
                    onClick={() => {
                      if (keepEditVisible()) return;
                      onEdit(record.id, Object.keys(edits).length > 0);
                      setEditing({ id: record.id, text: assessed.text, hold: assessed.state === 'held' });
                    }}>
                    <PencilLine size={15} aria-hidden="true" /> Edit
                  </button>
                  {assessed.state !== 'original' && <button className="text-button" type="button" onClick={() => { if (!keepEditVisible()) applyEdit(record.id); }}>
                    <RotateCcw size={13} aria-hidden="true" /> Restore wording</button>}
                </div>
              </>}
            </article>;
          })}
        </div>
      </>}
      {(view === 'brief' || view === 'checklist') && <>
        <div className="subheading export-heading">
          <h3>{view === 'brief' ? 'Project brief' : 'Builder checklist'}</h3>
          <button className="button small primary" type="button" onClick={(event) => onCopy(event.currentTarget)}><ClipboardCopy size={15} aria-hidden="true" />
            Copy {view === 'brief' ? 'brief' : 'checklist'}
          </button>
        </div>
        {groups.map(({ category, lines: items }) => <section className="export-group" key={category}>
          <h4>{category}</h4>
          <ul>{items.map((line, index) => <li key={`${line.recordId}-${index}`}>
            <span className="export-line-copy">{line.text}
              {line.provenance === 'edited-source' && <span className="export-edited">Edited</span>}
            </span>
            {line.provenance !== 'user' && recordById.get(line.recordId)?.evidence &&
              <button className="icon-button line-evidence" type="button" aria-label={`View source for ${line.text}`}
                title="View source" onClick={() => onEvidence(line.recordId)}><ScanText size={15} aria-hidden="true" /></button>}
          </li>)}</ul>
        </section>)}
        {groups.length === 0 && <p className="quiet">No source-backed scope yet.</p>}
      </>}
      {view === 'questions' && <>
        <div className="subheading export-heading"><h3>Client questions</h3>{questions.length > 0 &&
          <button className="button small primary" type="button" onClick={(event) => onCopy(event.currentTarget)}><ClipboardCopy size={15} aria-hidden="true" /> Copy all</button>}
        </div>
        {questions.length ? <div className="question-list">{questions.map((item, index) =>
          <QuestionCard key={item.record.id} primary={index === 0} item={item} copy={copy} onEvidence={onEvidence} />)}</div>
          : <p className="no-questions"><Check size={19} aria-hidden="true" /> No open questions for this request.</p>}
      </>}
    </div>
  </>;
}

function QuestionCard({ primary, scopeLead, item, copy, onEvidence }: {
  primary: boolean; scopeLead?: boolean; item: RankedQuestion;
  copy: PanelProps['copy']; onEvidence: PanelProps['onEvidence'];
}) {
  const { record, text, affected } = item;
  const decision = record.decision;
  const Heading = scopeLead ? 'h3' : 'h4';
  return <section className={`question${primary ? ' first-question' : ''}`}>
    <div className="question-main">
      {primary && <span className="question-label"><CircleHelp size={15} aria-hidden="true" /> Ask first</span>}
      <Heading className="question-heading">{text}</Heading>
      <button className="icon-button copy-question" type="button" aria-label={`Copy question: ${text}`} title="Copy question"
        onClick={(event) => copy(text, 'Question', event.currentTarget)}><ClipboardCopy size={17} aria-hidden="true" /></button>
    </div>
    <details className="question-detail">
      <summary>Why this is open <ChevronDown size={14} aria-hidden="true" /></summary>
      <p>{decision ? record.reason : 'The revised wording needs confirmation before it can enter committed scope.'}</p>
      {affected.length > 0 && <p><strong>Affects</strong> {affected.map((entry) => entry.statement).join(' · ')}</p>}
      {record.evidence && <button className="text-button evidence-link" type="button" onClick={() => onEvidence(record.id)}>
        <ArrowDownLeft size={15} aria-hidden="true" /> View source
      </button>}
      {decision?.excludedAlternatives.map((alternative) => <div className="rejected" key={alternative.title}>
        <p><strong>{alternative.title} ruled out.</strong> {alternative.reason}</p>
        {alternative.evidence && <button className="text-button evidence-link" type="button"
          onClick={() => onEvidence(record.id, alternative.evidence!)}>View constraint</button>}
      </div>)}
    </details>
    {decision && decision.alternatives.length >= 2 && <details className="question-detail fork">
      <summary>Two possible builds <ChevronDown size={14} aria-hidden="true" /></summary>
      <p>These examples are hypothetical. The client can describe a different outcome.</p>
      <div className="alternatives">{decision.alternatives.map((alternative) => <div key={alternative.title}>
        <h5>{alternative.title}</h5><p>{alternative.description}</p>
      </div>)}</div>
    </details>}
  </section>;
}
