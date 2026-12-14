import assert from 'node:assert/strict';
import { test } from 'node:test';
import { candidate } from '../../tests/fixtures/candidates.ts';
import { createApiHandler } from './api.ts';
import { extractAdaption, INTAKE_FORMAT, INTAKE_PROMPT, parseCandidates, parseIntake } from './extract.ts';
import { parseReviewResponse } from '../ui/reviewRequest.ts';

const env = { ADAPTION_API_KEY: 'synthetic-test-key', BRIEFREADY_INTAKE: 'v1' };
const job = 'Build a dealership booking site.';
const side = 'Should I buy a new car for my commute?';
const assignment = { role: 'project_ask', quote: job, context: null } as const;
const personal = { role: 'unrelated_ask', quote: side, context: null } as const;
const task = candidate({ id: 'site', type: 'deliverable', quote: job, statement: job });
const model = 'glm-5.3-flash';

function request(text: string, intake: string | null = 'v1') {
  return new Request('https://briefready.example/api/reviews', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, revision: 7, ...(intake !== null && { intake }) }) });
}

test('the complete quoted copy edit works without provider access and leaves full briefs on the usual path', async () => {
  const api = createApiHandler({ env: { BRIEFREADY_INTAKE: 'v1' } });
  for (const text of [
    'Please change “Autum menu” to “Autumn menu” in the specials-page headline by Wednesday. Keep the rest of the page as it is.',
    'In the page headline, replace "today" with "tomorrow" today. Leave the rest unchanged.',
  ]) {
    const result = await api(request(text));
    assert.equal(result.status, 200);
    const body = await result.json();
    assert.equal(body.outcome, 'reviewed');
    assert.deepEqual(body.intake, { kind: 'project', excluded: [] });
    assert.equal(body.review.source.text, text);
    assert.equal(body.meta.attempts, 0);
    assert(body.review.records.every((item: { status: string; decision: unknown }) => item.status === 'confirmed' && !item.decision));
    assert(body.review.records.some((item: { type: string }) => item.type === 'date'));
    assert(body.review.records.some((item: { type: string }) => item.type === 'exclusion'));
    assert.equal((await api(request(text + ' Add a store tab.'))).status, 503);
    assert.equal((await api(request(text + ' Should I adopt a cat?'))).status, 503);
  }
  for (const other of [
    'Change "old" to "new" in the no payment title today.',
    'Change "old" to "new" in the heading and add new button today.',
  ]) assert.equal((await api(request(other))).status, 503);
});

test('the bundled format is versioned, bounded and preserves legacy parsing', () => {
  const value = { relevance: [assignment], records: [task] };
  assert.throws(() => parseCandidates(JSON.stringify(value)));
  assert.deepEqual(parseCandidates(JSON.stringify({ records: [task] })), { records: [task] });
  assert.deepEqual(parseIntake(JSON.stringify(value)), { relevance: [assignment], candidates: { records: [task] } });
  for (const invalid of [
    { records: [task] }, { ...value, unknown: true }, { ...value, records: [task, task] },
    { ...value, records: [{ ...task, affects: ['unknown'] }] }, { ...value, relevance: Array(9).fill(assignment) },
    ...[{ role: 'unrelated' }, { quote: '🚙'.repeat(121) }, { quote: ' ' }, { context: 'x'.repeat(601) }, { start: 0 }]
      .map(invalid => ({ ...value, relevance: [{ ...assignment, ...invalid }] })),
  ]) assert.throws(() => parseIntake(JSON.stringify(invalid)), TypeError);
});

test('assist screens standalone questions and gets aside agreement within one extraction', async () => {
  const work = 'Import the signed contracts into the archive.';
  const question = 'Should I take the train to my hotel?';
  const original = `${work}\r\n${question}`;
  const inputs: string[] = [];
  const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'assist' }, extract: (text, config, options) =>
    extractAdaption(text, config, { ...options, fetchImpl: async (_url, init) => {
      const { messages, response_format } = JSON.parse(String(init?.body));
      const { clientRequest, possibleAsides } = JSON.parse(messages[1].content);
      inputs.push(clientRequest);
      assert.equal(response_format.json_schema.name, 'briefready_scoped_assist');
      assert.deepEqual(possibleAsides, [{ id: 'a1', text: question }]);
      const content = JSON.stringify({ reviewKind: 'work', records: [candidate({ id: 'archive', quote: work, statement: work })], asideIds: ['a1', 'a2'] });
      return Response.json({ model, choices: [{ finish_reason: 'stop', message: { content } }] });
    } }) });
  for (const text of [question, 'In a classroom quiz, suppose a client asks a designer to print a poster. What kind of work is this?']) {
    const response = await api(request(text));
    assert.equal(response.status, 200);
    const result = parseReviewResponse(await response.json(), text, 7);
    assert.equal(result.outcome, 'held');
    if (result.outcome === 'held') assert.equal(result.source.text, text);
  }
  assert.deepEqual(inputs, []);
  const response = await api(request(original));
  assert.equal(response.status, 200);
  const body = await response.json();
  const result = parseReviewResponse(body, original, 7);
  assert.equal(result.outcome, 'reviewed');
  if (result.outcome === 'reviewed') {
    assert.equal(result.intake.kind, 'mixed');
    assert.equal(result.intake.excluded[0].quote, question);
    assert.equal(result.review.records[0].evidence?.quote, work);
    assert.equal(result.review.source.text, original);
  }
  assert.deepEqual(inputs, [original]);
  assert.equal(body.meta.attempts, 1);
});

test('a confirmed conversational hold needs both a local cue and an empty model review', async () => {
  const conversation = 'I recently read about streetlights. Would old bulbs make a humming sound?';
  const work = 'Move paper invoices to a searchable archive.';
  const checked: string[] = [];
  const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'assist' }, extract: (text, config, options) =>
    extractAdaption(text, config, { ...options, fetchImpl: async (_url, init) => {
      const { messages, response_format } = JSON.parse(String(init?.body));
      const { clientRequest, possibleAsides } = JSON.parse(messages[1].content);
      const tagged = clientRequest === conversation;
      checked.push(clientRequest);
      assert.equal(response_format.json_schema.name, tagged ? 'briefready_scoped_assist' : 'briefready_candidates');
      assert.deepEqual(possibleAsides, tagged ? [] : undefined);
      const content = JSON.stringify(tagged ? { reviewKind: 'unrelated', records: [], asideIds: [] }
        : { records: [candidate({ id: 'move', quote: work, statement: work })] });
      return Response.json({ model, choices: [{ finish_reason: 'stop', message: { content } }] });
    } }) });
  const held = await (await api(request(conversation))).json();
  assert.equal(held.outcome, 'held');
  assert.equal(held.intake.reason, 'unrelated_ask');
  assert.equal(held.meta.attempts, 1);
  assert.equal((await (await api(request(work))).json()).outcome, 'reviewed');
  assert.deepEqual(checked, [conversation, work]);
});

test('guarded conversation screening does not add a second normal call or filter mixed scope', async () => {
  const unrelated = 'I read about echoes yesterday. Would a tunnel make a humming sound louder?';
  const scoped = 'Prepare the release notes for our review.';
  const mixed = `${scoped} Unrelated, ${unrelated}`;
  const calls: { text: string; screen?: boolean; asides?: string[] }[] = [];
  const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'guarded', BRIEFREADY_CONVERSATIONAL_HOLDS: '1' },
    extract: async (text, _config, options) => {
      calls.push({ text, screen: options?.screenConversation, asides: options?.possibleAsides });
      return { model, usage: null, unrelated: true, candidates: { records: text === unrelated ? [] : [
        candidate({ id: 'release-notes', quote: scoped, statement: scoped }),
      ] } };
    } });
  const hold = await (await api(request(unrelated))).json();
  assert.equal(hold.outcome, 'held');
  assert.equal(hold.intake.reason, 'unrelated_ask');
  assert.equal(hold.meta.attempts, 1);
  const review = await (await api(request(mixed))).json();
  assert.equal(review.outcome, 'reviewed');
  assert.equal(review.review.source.text, mixed);
  assert.deepEqual(review.intake, { kind: 'project', excluded: [] });
  assert.equal(review.meta.attempts, 1);
  assert.deepEqual(calls, [{ text: unrelated, screen: true, asides: [] }, { text: mixed, screen: undefined, asides: undefined }]);
});

test('contextual guarded intake agrees on broader asides in the ordinary extraction call', async () => {
  const work = 'Reconcile the gate-entry worksheet against the entry log.';
  const asides = [
    'How deep can emperor penguins dive?',
    'Apart from this request, how do sundials show the hour?',
    'Switching subjects:\r\nIs pottery difficult to learn?',
    'Unrelated to this job, I am comparing sleeping bags for the weekend.',
    'Recommend a board game for my weekend.',
  ];
  for (const aside of asides) {
    const source = `${work}\r\n${aside}`;
    let calls = 0;
    const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'guarded', BRIEFREADY_CONTEXTUAL_INTAKE: '1' },
      extract: (text, config, options) => extractAdaption(text, config, { ...options, fetchImpl: async (_url, init) => {
        calls++;
        const { messages, response_format } = JSON.parse(String(init?.body));
        assert.equal(response_format.json_schema.name, 'briefready_scoped_assist');
        assert.match(messages[0].content, /^You are BriefReady's scope extractor/);
        assert.deepEqual(JSON.parse(messages[1].content), { clientRequest: source, possibleAsides: [{ id: 'a1', text: aside }] });
        const content = JSON.stringify({ reviewKind: 'work', asideIds: ['a1', 'other'], records: [
          candidate({ id: 'reconcile', statement: work, quote: work }),
        ] });
        return Response.json({ model, choices: [{ finish_reason: 'stop', message: { content } }] });
      } }),
    });
    const response = await api(request(source));
    assert.equal(response.status, 200, aside);
    const body = await response.json();
    const result = parseReviewResponse(body, source, 7);
    assert.equal(result.outcome, 'reviewed');
    if (result.outcome !== 'reviewed') continue;
    assert.equal(result.intake.kind, 'mixed');
    assert.equal(result.intake.excluded[0].quote, aside);
    assert.equal(result.review.source.text, source);
    assert.equal(result.review.records[0].evidence?.quote, work);
    assert.equal(body.meta.attempts, 1);
    assert.equal(calls, 1);
  }
});

test('closed guarded microjobs need no provider and preserve every exact clause', async () => {
  const cases = [
    ['Prepare an A5 handout using our supplied icon pack.', 'Deliver the print PDF on Monday.', 'This is the whole job.'],
    ['Export the gate ledger as TSV with no vendor emails.', 'We will provide the approved columns.', 'No PDF copy.', 'This is the complete request.'],
    ['Draw the reception plan at 1:50 using the issued measurements.', 'This is the whole job.'],
    ['Install the replacement panel in room 24.', 'Leave the ventilation system unchanged.', 'This is the whole job.'],
    ['Print 200 A5 flyers from the supplied template.', 'This is the whole job.'],
    ['Write a Python script that converts the inventory CSV to JSON.', 'This is the complete request'],
  ];
  let attempts = 0;
  const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'guarded' }, extract: async () => {
    attempts++;
    throw new Error('This fixture must run without the provider.');
  } });
  for (const clauses of cases) {
    const text = clauses.join('\r\n');
    const response = await api(request(text));
    assert.equal(response.status, 200, text);
    const body = await response.json();
    assert.equal(body.meta.attempts, 0);
    const result = parseReviewResponse(body, text, 7);
    assert.equal(result.outcome, 'reviewed');
    if (result.outcome !== 'reviewed') continue;
    assert.deepEqual(result.review.records.map(record => record.evidence?.quote), clauses);
    assert(result.review.records.every(record => record.status === 'confirmed' && !record.decision));
  }
  assert.equal(attempts, 0);
});

test('questions, unresolved qualifiers and unmatched details stay with the ordinary extractor', async () => {
  const cases = [
    'Build a dashboard. This is the whole job.',
    'Export the gate ledger as TSV. How long should it be kept? This is the whole job.',
    'Draw the reception plan at 1:50 if the client approves the measurements. This is the whole job.',
    'Print 200 A5 flyers and publish them online. This is the whole job.',
    'Create a modern A5 handout. This is the whole job.',
    'Install the replacement panel in room 24. Any special access conditions remain open. This is the whole job.',
    'Print four A5 flyers. Actually, print two instead. This is the whole job.',
  ];
  const seen: string[] = [];
  const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'guarded' }, extract: async (text) => {
    seen.push(text);
    const quote = text.slice(0, text.indexOf('.') + 1);
    return { model, usage: null, candidates: { records: [candidate({ id: 'task', statement: quote, quote })] } };
  } });
  for (const text of cases) {
    const response = await api(request(text));
    assert.equal(response.status, 200, text);
    assert.equal((await response.json()).meta.attempts, 1);
  }
  assert.deepEqual(seen, cases);
});

test('contextual guarded intake keeps sourced work even when a tagged model approves the question', async () => {
  const work = 'Build a luggage returns form.';
  const question = 'How long can a bag be collected after a flight?';
  const unrelated = 'Give me advice about my first pottery lesson.';
  const letModelDecide = new Map([
    [unrelated, { records: [], unrelated: true }],
    [`${work}\n${question}`, { records: [candidate({ id: 'form', statement: work, quote: work }), candidate({
      id: 'collection', type: 'workflow', commitment: 'undecided', statement: question, quote: question,
      question, field: 'returns.window', affects: ['form'],
    })], approvedAsides: [0] }],
    [`${work}\n${question}\nBase the instructions on the answer.`, { records: [candidate({ id: 'form', statement: work, quote: work })] }],
  ]);
  const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'guarded', BRIEFREADY_CONTEXTUAL_INTAKE: '1' },
    extract: async (text, _config, options) => {
      const chosen = letModelDecide.get(text);
      assert(chosen);
      if (text === unrelated) {
        assert.equal(options?.screenConversation, true);
      } else if (chosen.approvedAsides) {
        assert.deepEqual(options?.possibleAsides, [question]);
      } else {
        assert.equal(options?.guardedRelevance, undefined);
      }
      return { model, usage: null, candidates: { records: chosen.records }, unrelated: chosen.unrelated, approvedAsides: chosen.approvedAsides };
    },
  });
  for (const [text, chosen] of letModelDecide) {
    const response = await api(request(text));
    assert.equal(response.status, 200, text);
    const body = await response.json();
    assert.equal(body.meta.attempts, 1);
    const parsed = parseReviewResponse(body, text, 7);
    if (chosen.unrelated) {
      assert.equal(parsed.outcome, 'held');
      continue;
    }
    assert.equal(parsed.outcome, 'reviewed');
    if (parsed.outcome === 'reviewed') {
      assert.deepEqual(parsed.intake, { kind: 'project', excluded: [] });
      if (chosen.approvedAsides) assert(parsed.review.records.some(record => record.evidence?.quote === question));
    }
  }
});

test('broad nominations can filter overlapping asides while preserving checked project questions and source', async () => {
  const work = 'Build a car maintenance tracker.';
  const personal = 'What maintenance can I do on my old car?';
  const governing = 'Who should approve maintenance reminders?';
  const boundary = 'Print the question as the tracker heading.';
  const api = createApiHandler({
    env: { ...env, BRIEFREADY_INTAKE: 'guarded', BRIEFREADY_CONTEXTUAL_INTAKE: '1', BRIEFREADY_BROAD_RELEVANCE: '1' },
    extract: async (text, _config, options) => {
      const passage = text.split('\n')[1];
      const literal = text.endsWith(boundary);
      assert.deepEqual(options?.possibleAsides, literal ? undefined : [passage]);
      assert.equal(options?.broaderAsides, literal ? undefined : true);
      const records = [candidate({ id: 'tracker', statement: work, quote: work })];
      if (!literal && passage === governing) records.push(candidate({
        id: 'owner', type: 'workflow', commitment: 'undecided', statement: governing, quote: governing,
        question: governing, field: 'reminders.approval', affects: ['tracker'],
      }));
      return { model, usage: null, candidates: { records }, approvedAsides: [0] };
    },
  });
  for (const [suffix, mixed] of [[personal, true], [governing, false], [`${personal}\n${boundary}`, false]] as const) {
    const text = `${work}\n${suffix}`;
    const response = await api(request(text));
    assert.equal(response.status, 200, text);
    const body = await response.json();
    assert.equal(body.meta.attempts, 1);
    const parsed = parseReviewResponse(body, text, 7);
    assert.equal(parsed.outcome, 'reviewed');
    if (parsed.outcome !== 'reviewed') continue;
    assert.equal(parsed.review.source.text, text);
    assert.equal(parsed.intake?.kind, mixed ? 'mixed' : 'project');
    assert.deepEqual(parsed.intake?.excluded.map(span => span.quote), mixed ? [personal] : []);
    if (suffix === governing) assert(parsed.review.records.some(record => record.evidence?.quote === governing));
  }
});

test('broad intake checks remarks and project fragments without inferring scope from a topical match', async () => {
  const cases = [
    ['Build an archive for the garden club.', 'A garden club opened near my station last month.'],
    ['Night-shift export, weekly TSV to the dispatch inbox.', 'When did paper dispatch slips first appear?'],
  ] as const;
  const api = createApiHandler({
    env: { ...env, BRIEFREADY_INTAKE: 'guarded', BRIEFREADY_CONTEXTUAL_INTAKE: '1', BRIEFREADY_BROAD_RELEVANCE: '1' },
    extract: async (text, _config, options) => {
      const [work, aside] = text.split('\n');
      assert.deepEqual(options?.possibleAsides, [aside]);
      assert.equal(options?.broaderAsides, true);
      return { model, usage: null, candidates: { records: [candidate({ id: 'job', statement: work, quote: work })] },
        approvedAsides: [0] };
    },
  });
  for (const [work, aside] of cases) {
    const text = `${work}\n${aside}`;
    const response = await api(request(text));
    assert.equal(response.status, 200, text);
    const parsed = parseReviewResponse(await response.json(), text, 7);
    assert.equal(parsed.outcome, 'reviewed');
    if (parsed.outcome !== 'reviewed') continue;
    assert.equal(parsed.review.source.text, text);
    assert.equal(parsed.intake?.kind, 'mixed');
    assert.deepEqual(parsed.intake?.excluded.map(span => span.quote), [aside]);
  }
});

test('fragment screening sends indirect asks in the ordinary call and requires an empty unrelated verdict', async () => {
  const enquiry = 'Stainless steel pans have been leaving rainbow marks\nCurious whether that happens with all brands';
  const work = 'Two assembly drawings in PDF.';
  const constrained = 'Use a clear coating for both shelves. Maximum drying time is four hours.';
  const commonEnv = { ...env, BRIEFREADY_INTAKE: 'guarded', BRIEFREADY_CONTEXTUAL_INTAKE: '1',
    BRIEFREADY_BROAD_RELEVANCE: '1' };
  for (const enabled of [false, true]) {
    const screened: boolean[] = [];
    const api = createApiHandler({
      env: { ...commonEnv, BRIEFREADY_SCREEN_FRAGMENTS: enabled ? '1' : '0' },
      extract: async (text, _config, options) => {
        screened.push(Boolean(options?.screenConversation));
        const quote = text === constrained ? 'Use a clear coating for both shelves.' : text;
        const records = text === enquiry ? [] : [candidate({ id: 'job', statement: quote, quote })];
        return { model, usage: null, candidates: { records }, unrelated: true };
      },
    });
    const response = await api(request(enquiry));
    assert.equal(response.status, enabled ? 200 : 422);
    const body = await response.json();
    assert.equal(body.meta.attempts, enabled ? 1 : 2);
    if (enabled) {
      const parsed = parseReviewResponse(body, enquiry, 7);
      assert.equal(parsed.outcome, 'held');
      if (parsed.outcome === 'held') {
        assert.equal(parsed.intake.reason, 'unrelated_ask');
        assert.equal(parsed.source.text, enquiry);
        assert.equal(parsed.intake.evidence.length, 2);
      }
    }
    for (const sourceText of [work, constrained]) {
      const reviewed = await api(request(sourceText));
      assert.equal(reviewed.status, 200, sourceText);
      assert.equal((await reviewed.json()).outcome, 'reviewed');
    }
    assert.deepEqual(screened, enabled ? [true, true, false] : [false, false, false, false]);
  }
});

test('assist preserves questions, conditions and literal wording that can govern the project', async () => {
  const work = 'Create the booking page.';
  const received: string[] = [];
  const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'assist' }, extract: async (text) => {
    received.push(text);
    return { model, usage: null, candidates: { records: [candidate({ id: 'page', quote: work, statement: work })] } };
  } });
  for (const context of [
    'Who will supply the images?',
    'How many seats should be available?',
    'Use the following heading:\nWhich phone should I buy?',
    'Separately:\nWhat is the target date?\nUse that question in the booking form.',
  ]) {
    const text = `${work}\n${context}`;
    const response = await api(request(text));
    assert.equal(response.status, 200, context);
    assert.deepEqual((await response.json()).intake, { kind: 'project', excluded: [] }, context);
    assert.equal(received.at(-1), text);
  }
});

test('a project question stays available despite different terms or a soft discourse marker', async () => {
  const work = 'Build a password reset flow.';
  for (const question of ['How long does a recovery link stay valid?', 'By the way, how long does a recovery link stay valid?']) {
    const original = `${work} ${question}`;
    const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: 'assist' }, extract: async (text, _config, options) => {
      assert.equal(text, original);
      assert.deepEqual(options?.possibleAsides, []);
      return { model, usage: null, approvedAsides: [0], candidates: { records: [
        candidate({ id: 'reset', quote: work, statement: work }),
        candidate({ id: 'lifetime', type: 'workflow', commitment: 'undecided', quote: question, statement: question,
          field: 'reset.expiry', question, affects: ['reset'] }),
      ] } };
    } });
    const response = await api(request(original));
    assert.equal(response.status, 200);
    const result = parseReviewResponse(await response.json(), original, 7);
    assert.equal(result.outcome, 'reviewed');
    if (result.outcome === 'reviewed') {
      assert.deepEqual(result.intake, { kind: 'project', excluded: [] });
      assert.equal(result.review.records.find(record => record.id === 'lifetime')?.evidence?.quote, question);
    }
  }
});

test('negotiation rejects unknown formats, keeps the exact legacy body and fast-paths the complete website message', async () => {
  const calls: (string | undefined)[] = [];
  const api = createApiHandler({ env, extract: async (_text, _config, options) => {
    calls.push(options?.intake);
    return { model, usage: null, candidates: { records: [task] }, relevance: [assignment] };
  } });
  assert.equal((await api(request(job, 'v2'))).status, 400);
  const local = await (await api(request('I want a good website'))).json();
  assert.equal(local.outcome, 'reviewed');
  assert.deepEqual(local.intake, { kind: 'project', excluded: [] });
  assert.equal(local.meta.attempts, 0);
  assert.deepEqual(calls, []);
  const legacy = await (await api(request(job, null))).json();
  assert.deepEqual(Object.keys(legacy).sort(), ['meta', 'review']);
  assert.equal(parseReviewResponse(legacy, job, 7).outcome, 'reviewed');
  const modern = await (await api(request(job))).json();
  assert.deepEqual(modern.intake, { kind: 'project', excluded: [] });
  assert.deepEqual(calls, [undefined, 'v1']);
});

test('one ordinary provider call returns an explicit hold or a mixed review with the complete input', async () => {
  for (const mixed of [false, true]) {
    const text = mixed ? job + '\r\n' + side : side;
    let calls = 0;
    const api = createApiHandler({ env, extract: (source, config, options) => extractAdaption(source, config, {
      ...options, fetchImpl: async (_url, init) => {
        calls++;
        const payload = JSON.parse(String(init?.body));
        assert.equal(payload.store, false);
        assert.equal(payload.messages[0].content, INTAKE_PROMPT);
        assert.deepEqual(payload.response_format, INTAKE_FORMAT);
        assert.deepEqual(JSON.parse(payload.messages[1].content), { clientRequest: text });
        const content = JSON.stringify(mixed ? { records: [task], relevance: [assignment, personal] }
          : { records: [], relevance: [personal] });
        return Response.json({ model, choices: [{ finish_reason: 'stop', message: { content } }] });
      },
    }) });
    const response = await api(request(text));
    assert.equal(response.status, 200);
    assert.equal(calls, 1);
    const body = await response.json();
    assert.equal(body.meta.attempts, 1);
    assert.equal(body.meta.sourceCodeUnits, text.length);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const result = parseReviewResponse(body, text, 7);
    if (mixed) {
      assert.equal(result.outcome, 'reviewed');
      assert.equal(result.intake.kind, 'mixed');
      assert.equal(result.intake.excluded[0].start, job.length + 2);
      assert.equal(result.review.source.text, text);
      assert.doesNotMatch(JSON.stringify(result.review.records), /commute/);
    } else {
      assert.equal(result.outcome, 'held');
      assert.equal(result.intake.reason, 'unrelated_ask');
      assert.equal(result.source.text, text);
      assert.ok(!('review' in body));
    }
  }
});

test('mode fallback keeps negotiated reviews distinct from disabled and invalid capabilities', async () => {
  for (const intake of ['off', 'unknown', 'review', 'mixed']) {
    const api = createApiHandler({ env: { ...env, BRIEFREADY_INTAKE: intake }, allowRepair: false,
      extract: async (text, _config, options) => {
        const active = intake === 'review' || intake === 'mixed';
        assert.equal(options?.intake, active ? 'v1' : undefined);
        return { model, usage: null, candidates: { records: text === side ? [] : [task] },
          relevance: text === side ? [personal] : [assignment, personal] };
      } });
    const result = await (await api(request(job + ' ' + side))).json();
    assert.equal(result.intake?.kind, intake === 'mixed' ? 'mixed' : intake === 'review' ? 'unclassified' : undefined);
    const failure = await api(request(side));
    assert.equal(failure.status, 422);
    assert.doesNotMatch(await failure.text(), /commute|held/);
  }
});

test('a malformed relevance envelope gets bounded repair, never a hold', async () => {
  let attempts = 0;
  const api = createApiHandler({ env, extract: (source, config, options) => extractAdaption(source, config, {
    ...options, fetchImpl: async () => {
      attempts++;
      const content = JSON.stringify({ records: [], relevance: [{ ...personal, role: 'unsafe-value' }] });
      return Response.json({ model, choices: [{ finish_reason: 'stop', message: { content } }] });
    },
  }) });
  const response = await api(request(side));
  const result = await response.json();
  assert.equal(attempts, 2);
  assert.equal(response.status, 502);
  assert.equal(result.error.code, 'provider_invalid_output');
  assert.equal(result.meta.firstFailure, 'provider_invalid_output');
  assert.doesNotMatch(JSON.stringify(result), /unsafe-value|commute|held/);
});
