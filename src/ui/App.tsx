import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleAlert, ClipboardCopy, FileText, LockKeyhole, RotateCcw, ScanText, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { flushSync } from 'react-dom';
import primaryLogo from '../../branding/logos/briefready-primary.svg?url';
import reverseLogo from '../../branding/logos/briefready-reverse.svg?url';
import { MAX_SOURCE_LENGTH } from '../core/model.ts';
import type { HoldReason, IntakeSpan } from '../core/intake.ts';
import type { Evidence, Review, ReviewError } from '../core/model.ts';
import { examples } from './examples.ts';
import { ReviewPanel, Status } from './ReviewPanel.tsx';
import { requestReview, ReviewRequestError, type WorkspaceResult } from './reviewRequest.ts';
import { BankHolidayLookup } from './BankHolidayLookup.tsx';

type Phase = 'draft' | 'submitting' | 'ready' | 'held' | 'failed';
const guidance: Record<HoldReason, { title: string; message: string }> = {
  arithmetic_question: {
    title: 'This is a maths question.',
    message: 'BriefReady reviews client project requests. Standalone calculations are outside its scope. For a project, try “Add a calculator that totals the order.”',
  },
  personal_request: {
    title: 'What work would you like someone to do?',
    message: 'Describe the help you want with this personal goal. For example, “Shortlist three used cars under ₹5 lakh for my commute.”',
  },
  general_question: {
    title: 'This looks like a general question.',
    message: 'If the question is part of the work, say how to use it. For example, “Write an FAQ that answers this question.”',
  },
  unreadable_input: {
    title: 'We couldn’t read a request here.',
    message: 'Check the pasted text or describe the work in a short sentence. Your message is still here to edit.',
  },
  unrelated_ask: {
    title: 'This looks like a separate question.',
    message: 'BriefReady reviews project work. Add the client’s request or describe what someone needs you to make or change.',
  },
  social_only: {
    title: 'This looks like a greeting.',
    message: 'Add the work someone wants you to deliver, even if the details are rough.',
  },
  needs_context: {
    title: 'What work are you reviewing?',
    message: 'Your message is still here. Add what the client wants to achieve, even if the details are rough.',
  },
};

function failureTitle(code: string) {
  switch (code.toLowerCase()) {
    case 'needs_project_details': return 'What should this project deliver?';
    case 'verification_failed': return 'We couldn’t verify the proposed scope';
    case 'invalid_request': return 'Check the request text';
    case 'request_too_large': return 'The request is too long';
    case 'invalid_intake':
    case 'unsupported_media_type':
    case 'unsupported_content_encoding': return 'Unsupported request format';
    case 'invalid_result':
    case 'provider_invalid_output': return 'We couldn’t read the review';
    case 'source': return 'The review didn’t match your request';
    case 'request_body_timeout': return 'The upload timed out';
    case 'timeout': return 'The review timed out';
    case 'review_rate_limited':
    case 'service_busy':
    case 'provider_busy': return 'Reviews paused briefly';
    case 'provider_quota':
    case 'not_configured': return 'Reviews are temporarily unavailable';
    case 'cross_site': return 'Open BriefReady to start a review';
    default: return 'Review interrupted';
  }
}

const repository = 'https://github.com/Junaid2-7777/BriefReady';
const mixedNotice = 'We left unrelated text out of the project scope.';
const clientDeadlineMs = 55_000;
const lightForcedColors = '(forced-colors: active) and (prefers-color-scheme: light)';

function LinkedSource({ review, select }: { review: Review; select: (id: string) => void }) {
  const links = review.records.flatMap(({ id, evidence }) => evidence ? [{ id, evidence }] : [])
    .sort((a, b) => a.evidence.start - b.evidence.start || b.evidence.end - a.evidence.end);
  let end = 0;
  const portions = links.flatMap(({ id, evidence }) => {
    if (evidence.start < end) return [];
    const before = review.source.text.slice(end, evidence.start);
    end = evidence.end;
    return [<span key={id}>{before}<button className="source-link" id={`evidence-link-${id}`} type="button" onClick={() => select(id)}
      aria-label={`Inspect evidence: ${evidence.quote}`}>{evidence.quote}</button></span>];
  });
  return <>{portions}{review.source.text.slice(end)}</>;
}

export function App() {
  const [text, setText] = useState(() => examples.find(({ id }) => `#${id}` === window.location.hash)?.text ?? '');
  const [phase, setPhase] = useState<Phase>('draft');
  const [error, setError] = useState<ReviewError | null>(null);
  const [inputOverflow, setInputOverflow] = useState<'paste' | 'drop' | null>(null);
  const [previousDraft, setPreviousDraft] = useState<string | null>(null);
  const [pendingEdit, setPendingEdit] = useState<string | null>(null);
  const [hasEdits, setHasEdits] = useState(false);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [clock, setClock] = useState(Date.now);
  const [result, setResult] = useState<WorkspaceResult | null>(null);
  const review = result?.outcome === 'reviewed' ? result.review : null;
  const excluded = result?.outcome === 'reviewed' ? result.intake.excluded : [];
  const hold = result?.outcome === 'held' ? guidance[result.intake.reason] : null;
  const [pane, setPane] = useState<'review' | 'source'>('review');
  const [selection, setSelection] = useState<{ id: string | null; evidence: Evidence; fromSource: boolean } | null>(null);
  const [recordJump, setRecordJump] = useState<{ id: string; nonce: number } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [clipboard, setClipboard] = useState<{ text: string; label: string } | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const draggingFromDraft = useRef(false);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const sourceHeading = useRef<HTMLHeadingElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const heldHeading = useRef<HTMLHeadingElement>(null);
  const separateTrigger = useRef<HTMLButtonElement>(null);
  const sourceCard = useRef<HTMLElement>(null);
  const sourcePaper = useRef<HTMLDivElement>(null);
  const copyTrigger = useRef<HTMLElement | null>(null);
  const manualCopyField = useRef<HTMLTextAreaElement>(null);
  const copySequence = useRef(0);
  const revision = useRef(0);
  const pending = useRef<AbortController | null>(null);
  const jumpCount = useRef(0);
  const retrySeconds = retryAt ? Math.max(0, Math.ceil((retryAt - clock) / 1_000)) : 0;

  useEffect(() => () => {
    copySequence.current += 1;
    if (pending.current) {
      revision.current += 1;
      pending.current.abort();
      pending.current = null;
    }
  }, []);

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

  useLayoutEffect(() => {
    const field = manualCopyField.current;
    if (!clipboard || !field) return;
    field.scrollIntoView({ block: 'nearest' });
    field.focus({ preventScroll: true });
  }, [clipboard]);

  useLayoutEffect(() => {
    if (review || error) reviewHeading.current?.focus();
    if (hold) heldHeading.current?.focus();
  }, [review, hold, error]);

  function clearCopy() {
    copySequence.current += 1;
    copyTrigger.current = null;
    setClipboard(null);
    setAnnouncement('');
  }

  function changeDraft(value: string) {
    pending.current?.abort();
    pending.current = null;
    revision.current += 1;
    clearCopy();
    setText(value);
    setError(null);
    setInputOverflow(null);
    setResult(null);
    setPendingEdit(null);
    setHasEdits(false);
    separateTrigger.current = null;
    setPane('review');
    setSelection(null);
    setRecordJump(null);
    setPhase('draft');
  }

  function focusSource() {
    const narrow = window.matchMedia('(max-width: 820px)').matches;
    sourceCard.current?.scrollIntoView({ block: narrow ? 'start' : 'nearest' });
    sourceHeading.current?.focus({ preventScroll: true });
    const paper = sourcePaper.current;
    const mark = paper?.querySelector('mark');
    if (paper && mark) {
      paper.scrollTop += mark.getBoundingClientRect().top - paper.getBoundingClientRect().top - 18;
    }
  }

  function focusReview() {
    setPane('review');
    reviewHeading.current?.focus();
  }

  function editSource() {
    if (pendingEdit) {
      flushSync(() => setPane('review'));
      document.getElementById(`edit-${pendingEdit}`)?.focus();
      setAnnouncement('Save or cancel this edit to continue.');
      return;
    }
    changeDraft(text);
    requestAnimationFrame(() => textarea.current?.focus());
  }

  function startNewRequest() {
    if (!window.confirm('Clear the current request, edits and any previous draft from this workspace?')) return;
    setPreviousDraft(null);
    changeDraft('');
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
    if (hold) {
      textarea.current?.focus();
      return;
    }
    if (!text.trim() || pending.current || (retryAt && retryAt > Date.now())
      || (phase === 'failed' && error?.retryable === false)) return;
    // Read the DOM value to preserve the exact submitted textarea snapshot.
    const snapshot = textarea.current?.value ?? text;
    const sentRevision = ++revision.current;
    const controller = new AbortController();
    pending.current = controller;
    setResult(null);
    clearCopy();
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
      setResult(result);
      setPhase(result.outcome === 'held' ? 'held' : 'ready');
      setAnnouncement(result.outcome === 'held' ? '' : result.intake.kind === 'mixed'
        ? `Review ready. ${mixedNotice}` : 'Review ready.');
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
    } finally {
      window.clearTimeout(timer);
      if (pending.current === controller) pending.current = null;
    }
  }

  function onEvidence(recordId: string, explicit?: Evidence, fromSource = false) {
    const evidence = explicit ?? review?.records.find(({ id }) => id === recordId)?.evidence;
    if (!evidence || evidence.sourceId !== review?.source.id) return;
    flushSync(() => {
      setSelection({ id: recordId, evidence, fromSource });
      setPane('source');
    });
    focusSource();
  }

  function returnToRecord(id: string) {
    flushSync(() => {
      setPane('review');
      setRecordJump({ id, nonce: ++jumpCount.current });
    });
    (document.getElementById(`record-${id}`) ?? document.getElementById(`edit-${id}`) ?? reviewHeading.current)?.focus();
  }

  function showSeparate(span: IntakeSpan, trigger: HTMLButtonElement) {
    separateTrigger.current = trigger;
    flushSync(() => {
      setSelection({ id: null, fromSource: false, evidence: {
        ...span, reason: 'This text was left out of the brief, checklist and client questions.',
      } });
      setPane('source');
    });
    focusSource();
  }

  function returnToReview() {
    flushSync(() => {
      setSelection(null);
      setPane('review');
    });
    separateTrigger.current?.focus();
  }

  async function copy(value: string, label: string, trigger: HTMLButtonElement) {
    setClipboard(null);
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
    }
  }

  const current = selection?.evidence;
  const original = review?.source.text ?? '';
  const related = review?.records.filter(({ evidence }) => evidence && current &&
    evidence.sourceId === current.sourceId && evidence.start < current.clauseEnd && evidence.end > current.clauseStart) ?? [];

  return <>
    <a className="skip-link" href="#workbench" onClick={(event) => {
      event.preventDefault();
      if (review) focusReview();
      else textarea.current?.focus();
    }}>Skip to review workspace</a>
    <header className="site-header">
      <div className="site-width header-inner">
        <a className="brand" href="/" aria-label="BriefReady home"><picture>
          <source media={lightForcedColors} srcSet={primaryLogo} />
          <img src={reverseLogo} alt="" width="362" height="64" />
        </picture></a>
        <nav className="header-nav" aria-label="Primary">
          <a className="header-link" href="/benchmarks">Benchmarks</a>
          <a className="header-link" href={repository} target="_blank" rel="noreferrer"><span>GitHub</span><ArrowUpRight size={13} aria-hidden="true" /></a>
        </nav>
      </div>
    </header>

    <main className={`site-width${review ? ' workspace-ready' : ''}`} data-pane={review ? pane : undefined}>
      {review ? <div className="intro review-intro">
        <h1 id="output-title" tabIndex={-1} ref={reviewHeading}>Scope review</h1>
        <span className="ready-indicator"><Check size={15} aria-hidden="true" /> Review ready</span>
      </div> : <div className="intro">
        <h1 id="main-heading">Review a client request</h1>
        <p>Get a project brief, builder checklist and questions tied to the original request.</p>
      </div>}

      {review && <nav className="mobile-workbar" aria-label="Review workspace">
        <button type="button" aria-controls="output-panel" aria-pressed={pane === 'review'} onClick={focusReview}>
          <ScanText size={17} aria-hidden="true" /> Review
        </button>
        <button type="button" aria-controls="source-panel" aria-pressed={pane === 'source'} onClick={() => {
          flushSync(() => setPane('source'));
          focusSource();
        }}>
          <FileText size={17} aria-hidden="true" /> Original request
        </button>
      </nav>}

      <div className={`workbench${phase === 'draft' ? ' workbench-draft' : ''}`} id="workbench">
        <section className="panel source-panel" id="source-panel" ref={sourceCard} aria-labelledby="source-title">
          <div className="panel-heading"><div className="panel-title">
            <h2 id="source-title" tabIndex={-1} ref={sourceHeading}>Client request</h2>
          </div>{review ? <button type="button" className="button small outlined" onClick={editSource}
            aria-describedby={pendingEdit || hasEdits ? 'edit-warning' : undefined}>Edit request</button>
            : <span id="request-length" className={`char-count${text.length === MAX_SOURCE_LENGTH ? ' at-limit' : ''}`}>
              {text.length.toLocaleString('en-US')} / {MAX_SOURCE_LENGTH.toLocaleString('en-US')}<span className="sr-only"> characters</span>
            </span>}</div>
          {review ? <div className="source-review">
            {(pendingEdit || hasEdits) && <p id="edit-warning" className="edit-note">
              {pendingEdit ? 'Save or cancel the open edit before changing the request.' : 'Editing the request clears your changes to this review.'}
            </p>}
            {current && <div className="evidence-details">
              <div className="evidence-heading"><h3>{selection?.id === null ? 'Outside the project' : 'Selected evidence'}</h3></div>
              <blockquote>“{current.quote}”</blockquote>
              <p>{current.reason}</p>
              {related.length > 1 && <details open={selection?.fromSource || undefined}><summary>Scope linked to this clause ({related.length})</summary>
                <ul>{related.map((record) => <li key={record.id}>
                  <button className="text-button" type="button" onClick={() => returnToRecord(record.id)}>{record.statement}</button>
                </li>)}</ul>
              </details>}
              <div className="button-row">
                {selection && <button className="text-button" type="button" onClick={() => selection.id === null ? returnToReview() : returnToRecord(selection.id)}><ArrowLeft size={15} aria-hidden="true" />
                  {selection.id === null ? 'Back to review' : selection.fromSource ? 'View record' : 'Back to record'}</button>}
                <button className="text-button" type="button" onClick={() => {
                  setSelection(null);
                  requestAnimationFrame(() => {
                    const link = selection?.id ? document.getElementById(`evidence-link-${selection.id}`) : null;
                    (link ?? sourcePaper.current)?.focus();
                  });
                }}>Show all evidence</button>
              </div>
            </div>}
            <div className="paper-head" id="source-label">Original message</div>
            <div className="source-paper" ref={sourcePaper} role="region" aria-labelledby="source-label" tabIndex={0}>
              {current ? <>{original.slice(0, current.clauseStart)}<span className="source-clause">{original.slice(current.clauseStart, current.start)}<mark>{original.slice(current.start, current.end)}</mark>{original.slice(current.end, current.clauseEnd)}</span>{original.slice(current.clauseEnd)}</>
                : <LinkedSource review={review} select={(id) => onEvidence(id, undefined, true)} />}
            </div>
            <button className="text-button start-new" type="button" onClick={startNewRequest}>Start new request</button>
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
            <div className="intake-footer">
              <button className="button primary analyze" type="submit" aria-keyshortcuts="Control+Enter Meta+Enter" disabled={!text.trim() || phase === 'held' || phase === 'submitting' || retrySeconds > 0 || (phase === 'failed' && error?.retryable === false)}>
                {retrySeconds > 0 ? <>Retry in {retrySeconds}s</>
                  : phase === 'submitting' ? <>Reviewing request<span aria-hidden="true">…</span></>
                  : phase === 'failed' && error?.retryable ? <><RotateCcw size={16} aria-hidden="true" /> Retry review</>
                  : <>Review request <ArrowRight size={18} aria-hidden="true" /></>}
              </button>
              {phase === 'submitting' && <button className="button outlined" type="button" ref={cancelButton} onClick={editSource}>Cancel</button>}
            </div>
            <p className="processor" id="processor-note"><LockKeyhole size={15} aria-hidden="true" />
              <span>A review may send this message to Adaption AI. Use text you’re allowed to share. BriefReady keeps your review in this tab.</span>
            </p>
            <div className="examples"><span>Try an example</span><div className="example-list">
              {examples.map((example) => <button className="example" type="button" key={example.name}
                onClick={() => loadExample(example.text)}>{example.name}</button>)}
            </div></div>
            {previousDraft !== null && <button className="text-button" type="button" onClick={restorePreviousDraft}>
              <RotateCcw size={13} aria-hidden="true" /> Restore previous draft
            </button>}
            {(text || previousDraft) && <button className="text-button start-new" type="button" onClick={startNewRequest}>Start new request</button>}
          </form>}
        </section>

        <section className="panel output-panel" id="output-panel" aria-labelledby="output-title" aria-busy={phase === 'submitting'}>
          {!review && <div className="panel-heading"><div className="panel-title">
            <h2 id="output-title" tabIndex={-1} ref={reviewHeading}>Scope review</h2>
          </div></div>}
          {excluded.length > 0 && <div className="mixed-notice">
            <p>{mixedNotice}</p>
            {excluded.map((span, index) => <button key={span.start} className="text-button" type="button"
              onClick={event => showSeparate(span, event.currentTarget)}>
              <ArrowUpRight size={15} aria-hidden="true" />Show separate ask{excluded.length > 1 ? ` ${index + 1}` : ''}
            </button>)}
          </div>}
          {review && <ReviewPanel key={review.source.id} review={review} selectedId={selection?.id ?? null}
            onEvidence={onEvidence} onEdit={(id, changed) => {
              setPendingEdit(id);
              setHasEdits(changed);
              clearCopy();
            }} copy={copy} requestedRecord={recordJump} />}
          {review && result?.bankHolidays && !pendingEdit && <BankHolidayLookup key={review.source.id + '-calendar'} />}
          {phase === 'draft' && <EmptyReview />}
          {hold && <div className="held-review">
            <ScanText className="held-icon" size={28} aria-hidden="true" />
            <h3 tabIndex={-1} ref={heldHeading} aria-describedby="hold-message">{hold.title}</h3>
            <p id="hold-message">{hold.message}</p>
            <button className="button outlined small" type="button" onClick={() => textarea.current?.focus()}>
              <ArrowLeft size={15} aria-hidden="true" /> Edit request
            </button>
          </div>}
          {phase === 'submitting' && <div className="loading" role="status"><p>Reading the request and checking its evidence…</p>
            <div className="skeleton" aria-hidden="true"><span /><span /><span /></div>
          </div>}
          {phase === 'failed' && error && <div className="failure" role="alert">
            {error.code === 'needs_project_details' ? <ScanText className="held-icon" size={28} aria-hidden="true" />
              : <span className="failure-icon"><CircleAlert size={25} aria-hidden="true" /></span>}
            <h3>{failureTitle(error.code)}</h3><p>{error.message}</p>
            <button className="button outlined small" type="button" onClick={() => textarea.current?.focus()}>
              <ArrowLeft size={15} aria-hidden="true" /> {error.code === 'needs_project_details' ? 'Edit request' : 'Back to request'}
            </button>
          </div>}
        </section>
      </div>

      {clipboard && <section className="clipboard" aria-label="Manual copy">
        <div className="subheading"><h3>{clipboard.label} · Select to copy</h3><button type="button" className="icon-button" aria-label="Close manual copy"
          onClick={() => {
            setClipboard(null);
            setPane('review');
            requestAnimationFrame(() => {
              const trigger = copyTrigger.current;
              if (trigger?.isConnected) trigger.focus();
              else reviewHeading.current?.focus();
            });
          }}><X size={19} aria-hidden="true" /></button></div>
        <textarea ref={manualCopyField} aria-label={clipboard.label} id="manual-copy" readOnly value={clipboard.text} onFocus={(event) => event.target.select()} />
      </section>}

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      {announcement.endsWith('copied.') && <div className="toast" aria-hidden="true"><ClipboardCopy size={17} />{announcement}</div>}
    </main>

  </>;
}

function EmptyReview() {
  return <div className="empty-review">
    <div className="empty-copy"><h3>Your review will appear here</h3>
      <p>Each confirmed scope item links to the client’s original wording.</p></div>
    <figure className="annotation" aria-label="Example of a verified constraint">
      <div className="annotation-source"><span>Client message</span></div>
      <blockquote>“Each class has <mark>12 places</mark>.”</blockquote>
      <div className="annotation-result"><span>Class capacity</span><Status value="confirmed" /></div>
    </figure>
  </div>;
}
