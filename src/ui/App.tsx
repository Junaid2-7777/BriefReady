import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, CircleAlert, ClipboardCopy, CodeXml, FileCheck2, FileText, LockKeyhole, RotateCcw, ScanText, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { MAX_SOURCE_LENGTH } from '../core/model.ts';
import type { Evidence, Review, ReviewError } from '../core/model.ts';
import { examples } from './examples.ts';
import { ReviewPanel, Status } from './ReviewPanel.tsx';

type Phase = 'draft' | 'submitting' | 'ready' | 'failed';
const repository = 'https://github.com/Junaid2-7777/BriefReady';

function LinkedSource({ review, select }: { review: Review; select: (id: string) => void }) {
  const links = review.records.flatMap(({ id, evidence }) => evidence ? [{ id, evidence }] : [])
    .sort((a, b) => a.evidence.start - b.evidence.start || b.evidence.end - a.evidence.end);
  let end = 0;
  const portions = links.flatMap(({ id, evidence }) => {
    if (evidence.start < end) return [];
    const before = review.source.text.slice(end, evidence.start);
    end = evidence.end;
    return [<span key={id}>{before}<button className="source-link" type="button" onClick={() => select(id)}
      aria-label={`Inspect evidence: ${evidence.quote}`}>{evidence.quote}</button></span>];
  });
  return <>{portions}{review.source.text.slice(end)}</>;
}

export function App() {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('draft');
  const [error, setError] = useState<ReviewError | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [selection, setSelection] = useState<{ id: string; evidence: Evidence; fromSource: boolean } | null>(null);
  const [recordJump, setRecordJump] = useState<{ id: string; nonce: number } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [clipboard, setClipboard] = useState<{ text: string; label: string } | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const sourceHeading = useRef<HTMLHeadingElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const sourceCard = useRef<HTMLElement>(null);
  const copyTrigger = useRef<HTMLElement | null>(null);
  const revision = useRef(0);
  const pending = useRef<AbortController | null>(null);
  const jumpCount = useRef(0);

  function changeDraft(value: string) {
    pending.current?.abort();
    pending.current = null;
    revision.current += 1;
    setText(value);
    setError(null);
    setReview(null);
    setSelection(null);
    setRecordJump(null);
    setClipboard(null);
    setAnnouncement('');
    setPhase('draft');
  }

  function focusSource() {
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 820px)').matches) sourceCard.current?.scrollIntoView({ block: 'start' });
      sourceHeading.current?.focus({ preventScroll: true });
      sourceCard.current?.querySelector('.source-clause mark')?.scrollIntoView({ block: 'nearest' });
    });
  }

  function editSource() {
    changeDraft(text);
    requestAnimationFrame(() => textarea.current?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || pending.current) return;
    // Read the DOM value to preserve the exact submitted textarea snapshot.
    const snapshot = textarea.current?.value ?? text;
    const sentRevision = ++revision.current;
    const controller = new AbortController();
    pending.current = controller;
    setReview(null);
    setSelection(null);
    setError(null);
    setAnnouncement('Review started.');
    setPhase('submitting');

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: snapshot, revision: sentRevision }),
        signal: controller.signal,
      });
      const payload = await response.json() as { review?: Review; error?: ReviewError };
      if (revision.current !== sentRevision) return;
      if (!response.ok || !payload.review) {
        setError(payload.error ?? { code: 'response', message: 'The service couldn’t finish this review. Try again.', retryable: true });
        setPhase('failed');
        return;
      }
      if (payload.review.source.text !== snapshot || payload.review.source.revision !== sentRevision) {
        setError({ code: 'source', message: 'This result didn’t match the submitted message. Try again.', retryable: true });
        setPhase('failed');
        return;
      }
      setReview(payload.review);
      setPhase('ready');
      setAnnouncement('Review ready.');
      requestAnimationFrame(() => reviewHeading.current?.focus());
    } catch {
      if (revision.current !== sentRevision) return;
      setError({ code: 'connection', message: 'The connection was interrupted. Your message is ready to retry.', retryable: true });
      setPhase('failed');
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function onEvidence(recordId: string, explicit?: Evidence, fromSource = false) {
    const evidence = explicit ?? review?.records.find(({ id }) => id === recordId)?.evidence;
    if (!evidence || evidence.sourceId !== review?.source.id) return;
    setSelection({ id: recordId, evidence, fromSource });
    focusSource();
  }

  function returnToRecord(id: string) {
    setRecordJump({ id, nonce: ++jumpCount.current });
    requestAnimationFrame(() => document.getElementById(`record-${id}`)?.focus());
  }

  async function copy(value: string, label: string) {
    copyTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setAnnouncement('');
    const activeRevision = revision.current;
    try {
      await navigator.clipboard.writeText(value);
      if (revision.current === activeRevision) setAnnouncement(`${label} copied.`);
    } catch {
      if (revision.current !== activeRevision) return;
      setClipboard({ text: value, label });
      setAnnouncement('Clipboard access is unavailable. The text is ready to select.');
      requestAnimationFrame(() => document.getElementById('manual-copy')?.focus());
    }
  }

  const current = selection?.evidence;
  const original = review?.source.text ?? '';
  const related = review?.records.filter(({ evidence }) => evidence && current &&
    evidence.sourceId === current.sourceId && evidence.start < current.clauseEnd && evidence.end > current.clauseStart) ?? [];

  return <>
    <a className="skip-link" href="#workbench">Skip to review workspace</a>
    <header className="site-header">
      <div className="site-width header-inner">
        <a className="brand" href="/" aria-label="BriefReady home"><span className="brand-mark"><FileCheck2 size={21} strokeWidth={1.85} aria-hidden="true" /></span> BriefReady</a>
        <a className="header-link" href={repository} target="_blank" rel="noreferrer"><CodeXml size={17} aria-hidden="true" /><span>GitHub</span><ArrowUpRight size={13} aria-hidden="true" /></a>
      </div>
    </header>

    <main className="site-width">
      <section className="intro" aria-labelledby="main-heading">
        <h1 id="main-heading">Turn client messages<br className="title-break" /> into <em>clear scope.</em></h1>
        <p>Paste the request as you received it. Get a brief you can trace to the client’s words and the first question to ask before you quote.</p>
      </section>

      {review && <div className="mobile-workbar"><button type="button" className="button small outlined" onClick={focusSource}>
        <FileText size={15} aria-hidden="true" /> Original request
      </button><button type="button" className="button small outlined" onClick={() => reviewHeading.current?.focus()}>
        Review <ArrowDown size={14} aria-hidden="true" />
      </button></div>}

      <div className={`workbench${phase === 'draft' ? ' workbench-draft' : ''}`} id="workbench">
        <section className="panel source-panel" ref={sourceCard} aria-labelledby="source-title">
          <div className="panel-heading"><div className="panel-title">
            <span className="panel-icon"><FileText size={19} aria-hidden="true" /></span>
            <h2 id="source-title" tabIndex={-1} ref={sourceHeading}>Client request</h2>
          </div>{review ? <button type="button" className="button small outlined" onClick={editSource}>Edit request</button>
            : <span className="char-count">{text.length.toLocaleString('en-US')} / {MAX_SOURCE_LENGTH.toLocaleString('en-US')}</span>}</div>
          {review ? <div className="source-review">
            <div className="paper-head">Original message</div>
            <div className="source-paper">
              {current ? <>{original.slice(0, current.clauseStart)}<span className="source-clause">{original.slice(current.clauseStart, current.start)}<mark>{original.slice(current.start, current.end)}</mark>{original.slice(current.end, current.clauseEnd)}</span>{original.slice(current.clauseEnd)}</>
                : <LinkedSource review={review} select={(id) => onEvidence(id, undefined, true)} />}
            </div>
            {current && <div className="evidence-details">
              <div className="evidence-heading"><ScanText size={17} aria-hidden="true" /><h3>Selected evidence</h3></div>
              <blockquote>“{current.quote}”</blockquote>
              <p>{current.reason}</p>
              {related.length > 1 && <details open={selection?.fromSource || undefined}><summary>Scope linked to this clause ({related.length})</summary>
                <ul>{related.map((record) => <li key={record.id}>
                  <button className="text-button" type="button" onClick={() => returnToRecord(record.id)}>{record.statement}</button>
                </li>)}</ul>
              </details>}
              <div className="button-row">
                {selection && <button className="text-button" type="button" onClick={() => returnToRecord(selection.id)}><ArrowLeft size={15} aria-hidden="true" />
                  {selection.fromSource ? 'View record' : 'Back to record'}</button>}
                <button className="text-button" type="button" onClick={() => {
                  setSelection(null);
                  requestAnimationFrame(() => sourceCard.current?.querySelector<HTMLElement>('.source-link')?.focus());
                }}>Show all evidence</button>
              </div>
            </div>}
          </div> : <form className="intake" onSubmit={submit}>
            <label className="sr-only" htmlFor="client-message">Paste your client’s message</label>
            <textarea id="client-message" className="input-paper" ref={textarea} value={text}
              onChange={(event) => changeDraft(event.target.value)} maxLength={MAX_SOURCE_LENGTH}
              placeholder="Paste an email, chat message, or project request here…" aria-describedby="processor-note"
              spellCheck={false} />
            <div className="examples"><span>Try an example</span><div className="example-list">
              {examples.map((example) => <button className="example" type="button" key={example.name} onClick={() => {
                changeDraft(example.text);
                textarea.current?.focus();
              }}>{example.name}<ArrowUpRight size={12} aria-hidden="true" /></button>)}
            </div></div>
            <div className="intake-footer">
              <button className="button primary analyze" type="submit" disabled={!text.trim() || phase === 'submitting' || (phase === 'failed' && error?.retryable === false)}>
                {phase === 'submitting' ? <>Reviewing request<span className="loading-dots" aria-hidden="true">…</span></>
                  : phase === 'failed' ? <><RotateCcw size={16} aria-hidden="true" /> Retry review</>
                  : <>Review request <ArrowRight size={18} aria-hidden="true" /></>}
              </button>
              {phase === 'submitting' && <button className="button small outlined" type="button" onClick={() => changeDraft(text)}>Cancel</button>}
            </div>
            <p className="processor" id="processor-note"><LockKeyhole size={15} aria-hidden="true" />
              <span>Reviews send this message to Adaption AI. Use text you’re allowed to share. BriefReady keeps your review in this tab.</span>
            </p>
          </form>}
        </section>

        <section className="panel output-panel" aria-labelledby="output-title" aria-busy={phase === 'submitting'}>
          <div className="panel-heading"><div className="panel-title">
            <span className="panel-icon output-icon"><ScanText size={20} aria-hidden="true" /></span>
            <h2 id="output-title" tabIndex={-1} ref={reviewHeading}>Scope review</h2>
          </div>{phase === 'ready' && <span className="ready-indicator"><span /> Review ready</span>}</div>
          {review && <ReviewPanel key={review.source.id} review={review} selectedId={selection?.id ?? null}
            onEvidence={onEvidence} copy={(value, label) => void copy(value, label)} requestedRecord={recordJump} />}
          {phase === 'draft' && <EmptyReview />}
          {phase === 'submitting' && <div className="loading" role="status"><p>Reading the request and checking its evidence…</p>
            <div className="skeleton" aria-hidden="true"><span /><span /><span /></div>
          </div>}
          {phase === 'failed' && error && <div className="failure" role="alert">
            <span className="failure-icon"><CircleAlert size={25} aria-hidden="true" /></span>
            <h3>Review interrupted</h3><p>{error.message}</p>
          </div>}
        </section>
      </div>

      {clipboard && <section className="clipboard" aria-label="Manual copy">
        <div className="subheading"><h3>{clipboard.label} · Select to copy</h3><button type="button" className="icon-button" aria-label="Close manual copy"
          onClick={() => { setClipboard(null); requestAnimationFrame(() => copyTrigger.current?.focus()); }}><X size={19} aria-hidden="true" /></button></div>
        <textarea aria-label={clipboard.label} id="manual-copy" readOnly value={clipboard.text} onFocus={(event) => event.target.select()} />
      </section>}

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      {announcement.endsWith('copied.') && <div className="toast"><ClipboardCopy size={17} aria-hidden="true" /><span aria-hidden="true">{announcement}</span><button type="button" className="icon-button" aria-label="Dismiss copied message" onClick={() => setAnnouncement('')}><X size={16} aria-hidden="true" /></button></div>}
    </main>

    <footer className="site-width site-footer"><span>BriefReady · Team Crashout</span><a href={`${repository}#readme`} target="_blank" rel="noreferrer">How it works <ArrowUpRight size={13} aria-hidden="true" /></a></footer>
  </>;
}

function EmptyReview() {
  return <div className="empty-review">
    <figure className="annotation" aria-label="Example of a verified constraint">
      <div className="annotation-source"><FileText size={15} aria-hidden="true" /><span>Client message</span></div>
      <blockquote>“Each class has <mark>12 places</mark>.”</blockquote>
      <div className="annotation-result"><Status value="confirmed" /><span>Class capacity</span></div>
    </figure>
    <div className="empty-copy"><h3>Your review will appear here</h3>
      <p>Get scope linked to the original message, an editable brief, a builder checklist, and questions for your client.</p></div>
  </div>;
}
