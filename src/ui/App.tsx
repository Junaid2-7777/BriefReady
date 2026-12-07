import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpLeft, ArrowUpRight, CircleAlert, ClipboardCopy, CodeXml, FileText, Link2, LockKeyhole, RotateCcw, ScanText, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import primaryLogo from '../../branding/logos/briefready-primary.svg?url';
import reverseLogo from '../../branding/logos/briefready-reverse.svg?url';
import brandMark from '../../branding/logos/briefready-mark.svg?url';
import reverseMark from '../../branding/logos/briefready-mark-reverse.svg?url';
import { MAX_SOURCE_LENGTH } from '../core/model.ts';
import type { Evidence, Review, ReviewError } from '../core/model.ts';
import { examples } from './examples.ts';
import { ReviewPanel, Status } from './ReviewPanel.tsx';
import { requestReview, ReviewRequestError } from './reviewRequest.ts';

type Phase = 'draft' | 'submitting' | 'ready' | 'failed';
const repository = 'https://github.com/Junaid2-7777/BriefReady';
const clientDeadlineMs = 55_000;
const darkForcedColors = '(forced-colors: active) and (prefers-color-scheme: dark)';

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
  const [inputOverflow, setInputOverflow] = useState<'paste' | 'drop' | null>(null);
  const [previousDraft, setPreviousDraft] = useState<string | null>(null);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [clock, setClock] = useState(Date.now);
  const [review, setReview] = useState<Review | null>(null);
  const [selection, setSelection] = useState<{ id: string; evidence: Evidence; fromSource: boolean } | null>(null);
  const [recordJump, setRecordJump] = useState<{ id: string; nonce: number } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [clipboard, setClipboard] = useState<{ text: string; label: string } | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const draggingFromDraft = useRef(false);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const sourceHeading = useRef<HTMLHeadingElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const sourceCard = useRef<HTMLElement>(null);
  const sourcePaper = useRef<HTMLDivElement>(null);
  const copyTrigger = useRef<HTMLElement | null>(null);
  const copySequence = useRef(0);
  const revision = useRef(0);
  const pending = useRef<AbortController | null>(null);
  const jumpCount = useRef(0);
  const retrySeconds = retryAt ? Math.max(0, Math.ceil((retryAt - clock) / 1_000)) : 0;

  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setClock(now);
      if (now >= retryAt) setRetryAt(null);
    }, 250);
    return () => window.clearInterval(timer);
  }, [retryAt]);

  useEffect(() => {
    if (!announcement.endsWith('copied.')) return;
    const timer = window.setTimeout(() => setAnnouncement(''), 3_500);
    return () => window.clearTimeout(timer);
  }, [announcement]);

  function changeDraft(value: string) {
    pending.current?.abort();
    pending.current = null;
    revision.current += 1;
    copySequence.current += 1;
    setText(value);
    setError(null);
    setInputOverflow(null);
    setReview(null);
    setSelection(null);
    setRecordJump(null);
    setClipboard(null);
    setAnnouncement('');
    setPhase('draft');
  }

  function focusSource() {
    requestAnimationFrame(() => {
      const narrow = window.matchMedia('(max-width: 820px)').matches;
      sourceCard.current?.scrollIntoView({ block: narrow ? 'start' : 'nearest' });
      sourceHeading.current?.focus({ preventScroll: true });
      const paper = sourcePaper.current;
      const mark = paper?.querySelector('mark');
      if (paper && mark) {
        paper.scrollTop += mark.getBoundingClientRect().top - paper.getBoundingClientRect().top - 18;
      }
    });
  }

  function editSource() {
    changeDraft(text);
    requestAnimationFrame(() => textarea.current?.focus());
  }

  function loadExample(value: string) {
    const draft = textarea.current?.value ?? text;
    if (draft.trim() && !examples.some((example) => example.text === draft)) setPreviousDraft(draft);
    changeDraft(value);
    textarea.current?.focus();
  }

  function restorePreviousDraft() {
    if (previousDraft === null) return;
    changeDraft(previousDraft);
    setPreviousDraft(null);
    textarea.current?.focus({ preventScroll: true });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || pending.current || (retryAt && retryAt > Date.now())
      || (phase === 'failed' && error?.retryable === false)) return;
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
    requestAnimationFrame(() => {
      if (pending.current === controller) cancelButton.current?.focus({ preventScroll: true });
    });

    const cancelled = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true });
    });
    const timer = window.setTimeout(() => {
      controller.abort(new ReviewRequestError({ code: 'timeout', message: 'The review took too long. Your request is ready to retry.', retryable: true }));
    }, clientDeadlineMs);

    try {
      const result = await Promise.race([requestReview(snapshot, sentRevision, controller.signal), cancelled]);
      if (revision.current !== sentRevision) return;
      setReview(result);
      setPhase('ready');
      setAnnouncement('Review ready.');
      requestAnimationFrame(() => reviewHeading.current?.focus());
    } catch (failure) {
      if (revision.current !== sentRevision) return;
      if (failure instanceof ReviewRequestError) {
        setClock(Date.now());
        setRetryAt(failure.retryAt);
        setError(failure.detail);
      } else {
        setError({ code: 'connection', message: 'The connection was interrupted. Your request is ready to retry.', retryable: true });
      }
      setAnnouncement('');
      setPhase('failed');
      requestAnimationFrame(() => reviewHeading.current?.focus());
    } finally {
      window.clearTimeout(timer);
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

  async function copy(value: string, label: string, trigger: HTMLButtonElement) {
    copyTrigger.current = trigger;
    setAnnouncement('');
    const activeRevision = revision.current;
    const sequence = ++copySequence.current;
    try {
      await navigator.clipboard.writeText(value);
      if (revision.current === activeRevision && sequence === copySequence.current) {
        setClipboard(null);
        setAnnouncement(`${label} copied.`);
      }
    } catch {
      if (revision.current !== activeRevision || sequence !== copySequence.current) return;
      setClipboard({ text: value, label });
      setAnnouncement('Clipboard access is unavailable. The text is ready to select.');
      requestAnimationFrame(() => {
        const field = document.getElementById('manual-copy');
        field?.scrollIntoView({ block: 'nearest' });
        field?.focus({ preventScroll: true });
      });
    }
  }

  const current = selection?.evidence;
  const original = review?.source.text ?? '';
  const related = review?.records.filter(({ evidence }) => evidence && current &&
    evidence.sourceId === current.sourceId && evidence.start < current.clauseEnd && evidence.end > current.clauseStart) ?? [];

  return <>
    <a className="skip-link" href="#workbench" onClick={(event) => {
      event.preventDefault();
      if (review) focusSource();
      else textarea.current?.focus();
    }}>Skip to review workspace</a>
    <header className="site-header">
      <div className="site-width header-inner">
        <a className="brand" href="/" aria-label="BriefReady home"><picture>
          <source media={darkForcedColors} srcSet={reverseLogo} />
          <img src={primaryLogo} alt="" width="362" height="64" />
        </picture></a>
        <a className="header-link" href={repository} target="_blank" rel="noreferrer"><CodeXml size={17} aria-hidden="true" /><span>GitHub</span><ArrowUpRight size={13} aria-hidden="true" /></a>
      </div>
    </header>

    <main className={`site-width${review ? ' workspace-ready' : ''}`}>
      {review ? <h1 className="sr-only">Review client scope</h1> : <section className="intro" aria-labelledby="main-heading">
        <h1 id="main-heading">Scope you<br /> <em>can trace.</em></h1>
        <p>Paste a client request to get a brief and checklist backed by their words, plus the questions to settle before you quote.</p>
      </section>}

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
            : <span id="request-length" className={`char-count${text.length === MAX_SOURCE_LENGTH ? ' at-limit' : ''}`}>
              {text.length.toLocaleString('en-US')} / {MAX_SOURCE_LENGTH.toLocaleString('en-US')}<span className="sr-only"> characters</span>
            </span>}</div>
          {review ? <div className="source-review">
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
            <div className="paper-head" id="source-label">Original message</div>
            <div className="source-paper" ref={sourcePaper} role="region" aria-labelledby="source-label" tabIndex={0}>
              {current ? <>{original.slice(0, current.clauseStart)}<span className="source-clause">{original.slice(current.clauseStart, current.start)}<mark>{original.slice(current.start, current.end)}</mark>{original.slice(current.end, current.clauseEnd)}</span>{original.slice(current.clauseEnd)}</>
                : <LinkedSource review={review} select={(id) => onEvidence(id, undefined, true)} />}
            </div>
          </div> : <form className="intake" onSubmit={submit}>
            <label className="sr-only" htmlFor="client-message">Paste your client’s message</label>
            <textarea id="client-message" className="input-paper" ref={textarea} value={text}
              onChange={(event) => changeDraft(event.target.value)} maxLength={MAX_SOURCE_LENGTH}
              placeholder="Paste an email, chat message, or project request here…"
              aria-describedby={`processor-note request-length${inputOverflow || text.length === MAX_SOURCE_LENGTH ? ' input-limit' : ''}`}
              onPaste={(event) => {
                const field = event.currentTarget;
                const inserted = event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
                if (field.value.length - (field.selectionEnd - field.selectionStart) + inserted.length > MAX_SOURCE_LENGTH) {
                  event.preventDefault();
                  setInputOverflow('paste');
                }
              }}
              onDragStart={() => { draggingFromDraft.current = true; }}
              onDragEnd={() => { draggingFromDraft.current = false; }}
              onDrop={(event) => {
                const transfer = event.dataTransfer;
                const movingWithinDraft = draggingFromDraft.current && transfer.dropEffect === 'move';
                draggingFromDraft.current = false;
                const inserted = transfer.getData('text/plain').replace(/\r\n?/g, '\n');
                if (!movingWithinDraft && event.currentTarget.value.length + inserted.length > MAX_SOURCE_LENGTH) {
                  event.preventDefault();
                  setInputOverflow('drop');
                }
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || (!event.ctrlKey && !event.metaKey) || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }} autoComplete="off" spellCheck={false} />
            {(inputOverflow || text.length === MAX_SOURCE_LENGTH) && <p className="input-limit" id="input-limit" role="status">
              {inputOverflow === 'paste' ? 'That paste is over the character limit. Shorten the text and paste it again.'
                : inputOverflow === 'drop' ? 'That dropped text is over the character limit. Shorten it and try again.'
                : 'The request has reached the character limit.'}
            </p>}
            <p className="processor" id="processor-note"><LockKeyhole size={15} aria-hidden="true" />
              <span>Reviews send this message to Adaption AI. Use text you’re allowed to share. BriefReady keeps your review in this tab.</span>
            </p>
            <div className="examples"><span>Try an example</span><div className="example-list">
              {examples.map((example) => <button className="example" type="button" key={example.name}
                onClick={() => loadExample(example.text)}>{example.name}<ArrowUpLeft size={12} aria-hidden="true" /></button>)}
            </div></div>
            <div className="intake-footer">
              <button className="button primary analyze" type="submit" aria-keyshortcuts="Control+Enter Meta+Enter" disabled={!text.trim() || phase === 'submitting' || retrySeconds > 0 || (phase === 'failed' && error?.retryable === false)}>
                {retrySeconds > 0 ? <>Retry in {retrySeconds}s</>
                  : phase === 'submitting' ? <>Reviewing request<span aria-hidden="true">…</span></>
                  : phase === 'failed' ? <><RotateCcw size={16} aria-hidden="true" /> Retry review</>
                  : <>Review request <ArrowRight size={18} aria-hidden="true" /></>}
              </button>
              {phase === 'submitting' && <button className="button outlined" type="button" ref={cancelButton} onClick={editSource}>Cancel</button>}
            </div>
            {previousDraft !== null && <button className="text-button" type="button" onClick={restorePreviousDraft}>
              <RotateCcw size={13} aria-hidden="true" /> Restore previous draft
            </button>}
          </form>}
        </section>

        <section className="panel output-panel" aria-labelledby="output-title" aria-busy={phase === 'submitting'}>
          <div className="panel-heading"><div className="panel-title">
            <span className="panel-icon output-icon"><ScanText size={20} aria-hidden="true" /></span>
            <h2 id="output-title" tabIndex={-1} ref={reviewHeading}>Scope review</h2>
          </div>{phase === 'ready' && <span className="ready-indicator"><span /> Review ready</span>}</div>
          {review && <ReviewPanel key={review.source.id} review={review} selectedId={selection?.id ?? null}
            onEvidence={onEvidence} copy={(value, label, trigger) => void copy(value, label, trigger)} requestedRecord={recordJump} />}
          {phase === 'draft' && <EmptyReview />}
          {phase === 'submitting' && <div className="loading" role="status"><p>Reading the request and checking its evidence…</p>
            <div className="skeleton" aria-hidden="true"><span /><span /><span /></div>
          </div>}
          {phase === 'failed' && error && <div className="failure" role="alert">
            <span className="failure-icon"><CircleAlert size={25} aria-hidden="true" /></span>
            <h3>{error.code === 'review_rate_limited' ? 'Reviews paused briefly' : 'Review interrupted'}</h3><p>{error.message}</p>
            <button className="button outlined small" type="button" onClick={() => textarea.current?.focus()}><ArrowLeft size={15} aria-hidden="true" /> Back to request</button>
          </div>}
        </section>
      </div>

      {clipboard && <section className="clipboard" aria-label="Manual copy">
        <div className="subheading"><h3>{clipboard.label} · Select to copy</h3><button type="button" className="icon-button" aria-label="Close manual copy"
          onClick={() => {
            setClipboard(null);
            requestAnimationFrame(() => {
              const trigger = copyTrigger.current;
              if (trigger?.isConnected) trigger.focus();
              else reviewHeading.current?.focus();
            });
          }}><X size={19} aria-hidden="true" /></button></div>
        <textarea aria-label={clipboard.label} id="manual-copy" readOnly value={clipboard.text} onFocus={(event) => event.target.select()} />
      </section>}

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      {announcement.endsWith('copied.') && <div className="toast" aria-hidden="true"><ClipboardCopy size={17} />{announcement}</div>}
    </main>

    <footer className="site-width site-footer">
      <span><picture>
        <source media={darkForcedColors} srcSet={reverseMark} />
        <img src={brandMark} width="28" height="21" alt="" />
      </picture>BriefReady · Team Crashout</span>
      <a href={`${repository}#readme`} target="_blank" rel="noreferrer">How it works <ArrowUpRight size={13} aria-hidden="true" /></a>
    </footer>
  </>;
}

function EmptyReview() {
  return <div className="empty-review">
    <figure className="annotation" aria-label="Example of a verified constraint">
      <div className="annotation-source"><FileText size={15} aria-hidden="true" /><span>Client message</span></div>
      <blockquote>“Each class has <mark>12 places</mark>.”</blockquote>
      <div className="annotation-result"><Link2 size={16} aria-hidden="true" /><span>Class capacity</span><Status value="confirmed" /></div>
    </figure>
    <div className="empty-copy"><h3>Your review will appear here</h3>
      <p>Get scope linked to the original message, an editable brief, a builder checklist, and questions for your client.</p></div>
  </div>;
}
