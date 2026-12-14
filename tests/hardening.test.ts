import assert from 'node:assert/strict';
import test from 'node:test';
import type { CandidateRecord } from '../src/core/model.ts';
import { derive, serializeOutput } from '../src/core/projections.ts';
import { verify } from '../src/core/verify.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';

test('keeps a qualified affirmative grant as work even when its proposed record is an exclusion', () => {
  const cases = [
    ['Give inventory clerks a reconciliation file without account numbers.', 'account numbers', 'required', 'Builder tasks'],
    ['Let volunteers request a tour without a phone number.', 'a phone number', 'required', 'Builder tasks'],
    ['Allow shift leads to submit reports without personal email only if the venue approves the badge.', 'personal email', 'conditional', 'Builder tasks'],
    ['Provide the seminar team a template with no embedded logos.', 'embedded logos', 'required', 'Builder tasks'],
    ['Do not give volunteers access without approval.', 'access', 'excluded', 'Exclusions'],
    ['No direct access for external volunteers without approval.', 'direct access', 'excluded', 'Exclusions'],
    ['Previously, the service let readers sign in without a badge.', 'a badge', 'context', 'Context'],
  ] as const;
  for (const [text, quote, commitment, category] of cases) {
    const review = verify(sourceOf(text), { records: [candidate({ id: 'scope', quote, statement: `No ${quote}.`,
      type: 'exclusion', commitment: 'excluded' })] });
    const [line] = derive(review, {}).lines;
    assert.equal(review.records[0]?.commitment, commitment, text);
    assert.equal(line?.category, category, text);
    if (category === 'Builder tasks') assert.equal(line?.text, text);
    const evidence = review.records[0]?.evidence;
    assert(evidence);
    assert.equal(text.slice(evidence.start, evidence.end), evidence.quote, text);
  }
});

function read(source: string, change: Partial<CandidateRecord> & Pick<CandidateRecord, 'statement' | 'quote'>) {
  return verify(sourceOf(source), { records: [candidate({ id: 'focus', ...change })] }).records[0];
}

test('keeps a reported hypothetical assignment out of builder tasks without losing literal titles or real conditions', () => {
  const title = 'Create a worksheet titled “Suppose a client asks for posters”.';
  const cases = [
    ['In a classroom quiz, suppose a client asks a designer to print two posters for a festival.', 'print two posters for a festival', 'Print two posters for a festival.', 'context'],
    ['A fictional customer asks the builder to install a new screen.', 'install a new screen', 'Install a new screen.', 'context'],
    ['For a training scenario, imagine a company needs you to write an invoice template.', 'write an invoice template', 'Write an invoice template.', 'context'],
    [title, title, title, 'required'],
    ['Imagine you are the designer and build a label for our classroom kit.', 'build a label for our classroom kit', 'Build a label for our classroom kit.', 'required'],
    ['Install the screen if the venue approves the bracket.', 'Install the screen', 'Install the screen.', 'conditional'],
  ] as const;
  for (const [text, quote, statement, commitment] of cases) {
    const review = verify(sourceOf(text), { records: [candidate({ id: 'task', type: 'deliverable', statement, quote })] });
    assert.equal(review.records[0].commitment, commitment, text);
    assert.equal(derive(review, {}).lines.some(({ category }) => category === 'Builder tasks'), commitment !== 'context', text);
  }
});

test('keeps additive clauses in a reported exercise but confirms actual work after a contrast', () => {
  const cases = [
    ['In a classroom quiz, suppose a client asks a designer to print two posters and the designer must mail copies.',
      'the designer must mail copies', 'context'],
    ['For a training scenario, imagine a company needs you to write an invoice template and you must deliver the workbook.',
      'you must deliver the workbook', 'context'],
    ['A fictional customer asks the builder to install a screen while staff must collect the old unit.',
      'staff must collect the old unit', 'context'],
    ['Suppose a client asks you to produce two signs, but please create one poster for our event.',
      'create one poster for our event', 'required'],
    ['Suppose a client asks you to produce two signs, but please create one poster for our event and we will send the artwork.',
      'we will send the artwork', 'required'],
    ['Imagine you are the designer and you must create the name cards for our actual event.',
      'you must create the name cards for our actual event', 'required'],
  ] as const;
  for (const [text, quote, commitment] of cases) {
    const checked = read(text, { quote, statement: quote + '.', type: 'deliverable' });
    assert.equal(checked.commitment, commitment, text);
    assert.equal(checked.evidence?.quote, quote, text);
    assert.equal(text.slice(checked.evidence?.start, checked.evidence?.end), quote, text);
  }
});

test('locates source words when an exact candidate’s terminal punctuation was supplied by the model', () => {
  const cases = [
    ['Prepare an onboarding guide!', 'Prepare an onboarding guide', 'required'],
    ['Update the printed tax table', 'Update the printed tax table', 'required'],
    ['Send the signed booklet?', 'Send the signed booklet', 'undecided'],
    ['Export the quarterly balances;', 'Export the quarterly balances', 'required'],
  ] as const;
  for (const [text, words, commitment] of cases) {
    const source = '📎 Notes\r\n' + text;
    const checked = read(source, { statement: words + '.', quote: words + '.' });
    assert.equal(checked.commitment, commitment, text);
    assert.equal(checked.evidence?.quote, words, text);
    assert.equal(source.slice(checked.evidence?.start, checked.evidence?.end), words, text);
    assert.equal(source.slice(checked.evidence?.clauseStart, checked.evidence?.clauseEnd), text, text);
  }
  assert.throws(() => read(cases[0][0], { statement: 'Publish the speaker headshots.', quote: 'Publish the speaker headshots.' }),
    /quote-not-found/);
  assert.throws(() => read('Publish the speaker bios! Publish the speaker bios?', {
    statement: 'Publish the speaker bios.', quote: 'Publish the speaker bios.',
  }), /quote-occurrence-ambiguous/);
  for (const source of [
    'Fix the footer capitalization. The example screen shows how to change the invoice currency!',
    'Fix the footer capitalization. Support mentioned that they would normally change the invoice currency!',
    'Fix the footer capitalization. The example screen shows:\nChange the invoice currency!',
    'Change the invoice currency only in the sandbox!',
  ]) {
    assert.throws(() => read(source, { statement: 'Change the invoice currency.', quote: 'Change the invoice currency.' }),
      /quote-not-found/, source);
  }
});

test('assisted reviews keep requested formats, materials and destinations in copied builder tasks', () => {
  const cases = [
    ['Export the audit totals as a TSV for payroll.', 'Export the audit totals.', ['TSV', 'payroll']],
    ['Draw the curb plan in DXF for the south entrance.', 'Draw the curb plan.', ['DXF', 'south entrance']],
    ['Prepare the label proof with the approved icon set.', 'Prepare the label proof.', ['approved icon set']],
    ['Send the order sheet to the regional depot.', 'Send the order sheet.', ['regional depot']],
    ['Ship the display sample from the Leeds studio.', 'Ship the display sample.', ['Leeds studio']],
    ['Write an assembly guide for first-time installers.', 'Write an assembly guide.', ['first-time installers']],
    ['Export a PNG preview with a transparent background.', 'Export a PNG preview.', ['transparent background']],
    ['Deliver the final cabinet drawing as a CAD file.', 'Deliver the final cabinet drawing.', ['CAD file']],
  ] as const;
  for (const [text, statement, parts] of cases) {
    const batch = { records: [candidate({ id: 'task', type: 'deliverable', statement, quote: text })] };
    const review = verify(sourceOf(text), batch, { retainSourceDetails: true });
    const { lines } = derive(review, {});
    for (const view of ['brief', 'checklist'] as const) {
      assert(parts.every((part) => serializeOutput(lines, view).includes(part)), text);
    }
  }
});

test('guarded exports retain concrete qualifiers in required tasks and conditional work', () => {
  const cases = [
    ['Install the reading terminal from the blue kit.', 'Install the reading terminal.', 'from the blue kit'],
    ['Export the customer count as TSV for billing.', 'Export the customer count.', 'as TSV for billing'],
    ['Design a simple map in SVG for the south door.', 'Design a map.', 'in SVG for the south door'],
    ['Transfer the draft through the review portal.', 'Transfer the draft.', 'through the review portal'],
    ['Send the permit pack to the registrar only after the owner approves.', 'Send the permit pack only after the owner approves.', 'to the registrar'],
    ['Publish the ticket index on the members’ portal.', 'Publish the ticket index.', 'on the members’ portal'],
  ] as const;
  for (const [source, statement, detail] of cases) {
    const review = verify(sourceOf(source), { records: [candidate({ id: 'task', type: 'deliverable', statement, quote: source })] });
    const { lines } = derive(review, {});
    for (const view of ['brief', 'checklist'] as const) assert(serializeOutput(lines, view).includes(detail), source);
    assert(lines.some(({ category }) => category === 'Builder tasks'), source);
    assert.equal(review.records[0].evidence?.quote, source);
  }
});

test('building with a client-supplied asset stays builder work', () => {
  const cases = [
    ['Prepare an A5 handout using our supplied icon pack.', 'Builder tasks', 'builder'],
    ['Install the entry reader from our already provided kit.', 'Builder tasks', 'builder'],
    ['Convert the paper forms with our existing mapping sheet.', 'Builder tasks', 'builder'],
    ['We will supply the icon pack.', 'Client inputs', 'client'],
    ['Use our already provided icon pack.', 'Constraints', 'builder'],
  ] as const;
  for (const [text, category, actor] of cases) {
    for (const type of ['deliverable', 'responsibility'] as const) {
      const review = verify(sourceOf(text), { records: [candidate({ id: 'asset', type, statement: text, quote: text })] });
      assert.equal(review.records[0].actor, actor, text);
      assert.equal(derive(review, {}).lines[0]?.category, category, text);
      assert.equal(review.records[0].evidence?.quote, text);
    }
  }
});

test('retains the exact placement limit on an exclusion', () => {
  const quote = 'Keep answer keys off the back cover.';
  const record = read(quote, { statement: 'Omit all answer keys.', quote, type: 'exclusion', commitment: 'excluded' });
  assert.equal(record.commitment, 'excluded');
  assert.equal(record.statement, quote);
  const task = 'Keep the toggle on the right edge.';
  assert.equal(read(task, { statement: task, quote: task }).commitment, 'required');
});

test('delivery tasks remain positive when their exact clause limits materials or scope', () => {
  const tasks = [
    ['Send the volunteer pack without home addresses.', 'Send the volunteer pack.'],
    ['Print the direction cards without the sponsor logo.', 'Print the direction cards.'],
    ['Publish the site map excluding the service entrance.', 'Publish the site map.'],
    ['Translate the public guide except for the emergency contact card.', 'Translate the public guide.'],
    ['Install the route signs without adhesive.', 'Install the route signs.'],
    ['Export the donation totals without donor IDs.', 'Export the donation totals.'],
  ];
  for (const [text, shortened] of tasks) {
    const review = verify(sourceOf(text), { records: [candidate({ id: 'task', type: 'deliverable', statement: shortened, quote: text })] });
    assert.equal(review.records[0]?.commitment, 'required', text);
    assert.deepEqual(derive(review, {}).lines.map(line => [line.category, line.text]), [['Builder tasks', text]], text);
  }
  for (const text of ['Do not print the direction cards without approval.', 'No export without staff approval.',
    'You may publish the optional directory without the extended index.']) {
    const result = verify(sourceOf(text), { records: [candidate({ id: 'negative', statement: text, quote: text })] });
    assert.deepEqual(derive(result, {}).lines.filter(line => line.category === 'Builder tasks'), [], text);
  }
  const conditional = 'If the site lead approves, install the route signs without adhesive.';
  const review = verify(sourceOf(conditional), { records: [candidate({ id: 'task', type: 'deliverable', statement: conditional, quote: conditional })] });
  assert.equal(review.records[0].commitment, 'conditional');
  assert.equal(derive(review, {}).lines[0].category, 'Builder tasks');
  assert.match(derive(review, {}).lines[0].text, /without adhesive/u);
  const hypothetical = 'Imagine a developer asks you to export the donation totals without donor IDs.';
  assert.equal(read(hypothetical, { statement: hypothetical, quote: hypothetical }).commitment, 'context');
});

test('checks an exact statement in the correct clause when its quote covers independent obligations', () => {
  const cases = [
    ['Build an intake form and do not expose the customer ID.', 'Build an intake form.', 'Do not expose the customer ID.', 'exclusion', 'Exclusions'],
    ['Design an invitation, and we will provide the school crest.', 'Design an invitation.', 'We will provide the school crest.', 'responsibility', 'Client inputs'],
    ['Draw the pavilion site map, but exclude the caretaker apartment.', 'Draw the pavilion site map.', 'Exclude the caretaker apartment.', 'exclusion', 'Exclusions'],
    ['Publish a programme. Staff must approve the venue notes.', 'Publish a programme.', 'Staff must approve the venue notes.', 'responsibility', 'Constraints'],
  ] as const;
  for (const [source, task, second, type, category] of cases) {
    const review = verify(sourceOf(source), { records: [
      candidate({ id: 'task', statement: task, quote: source }),
      candidate({ id: 'second', statement: second, quote: source, type, commitment: type === 'exclusion' ? 'excluded' : 'required' }),
    ] });
    assert.deepEqual(derive(review, {}).lines.map(line => [line.category, line.text]), [['Builder tasks', task], [category, second]], source);
    if (second.startsWith('Staff')) assert.equal(review.records[1].actor, 'staff');
    for (const record of review.records) {
      const { start, end, quote } = record.evidence!;
      assert.equal(source.slice(start, end), quote, source);
      assert(quote.length < source.length, source);
    }
  }
});

test('never narrows a broad quote in a way that drops an unrepresented exclusion or order', () => {
  const task = 'Build an intake form.';
  const quote = 'Build an intake form and do not expose the customer ID.';
  assert.throws(() => verify(sourceOf(quote), { records: [candidate({ id: 'task', statement: task, quote })] }),
    /claim-does-not-match-clause/u);
  const ordered = 'Build an intake form and then publish the privacy notice.';
  assert.equal(read(ordered, { statement: task, quote: ordered }).statement, ordered);
  const exclusion = 'do not expose the customer ID.';
  const review = verify(sourceOf(quote), { records: [candidate({ id: 'task', statement: task, quote }),
    candidate({ id: 'exclusion', statement: exclusion, quote: exclusion, type: 'exclusion', commitment: 'excluded' })] });
  assert.deepEqual(derive(review, {}).lines.map(line => line.category), ['Builder tasks', 'Exclusions']);
});

test('recovers an exact positive directive mislabeled as excluded or conditional while retaining actual restrictions', () => {
  const task = 'Install the ticket scanner by Tuesday.';
  for (const commitment of ['excluded', 'conditional'] as const) {
    const record = read(task, { statement: task, quote: task, type: 'exclusion', commitment });
    assert.equal(record.commitment, 'required');
    assert.equal(record.type, 'deliverable');
    assert.equal(record.statement, task);
  }
  const conditional = 'Install the ticket scanner only after the safety officer signs off.';
  assert.equal(read(conditional, { statement: 'Install the ticket scanner.', quote: conditional }).guard, 'only after the safety officer signs off');
  const prohibited = 'Do not install the old ticket scanner before the venue reopens.';
  assert.equal(read(prohibited, { statement: 'Install the old ticket scanner.', quote: prohibited }).commitment, 'excluded');
  assert.throws(() => read(task, { statement: 'Do not install the ticket scanner by Tuesday.', quote: task,
    type: 'exclusion', commitment: 'excluded' }), /exclusion-not-supported/);
});

test('unsourced questions need a real gap and keep explicitly asked follow-ups', () => {
  const scenarios = [
    ['Build a landing page showing museum opening hours.', 'The brief is complete.', 'schedule.launch', 'When should it launch?', false],
    ['Replace the label on the landing page with “Visit”.', 'Keep everything else the same.', 'schedule.launch', 'When should it launch?', false],
    ['Design the poster.', 'We are waiting for tenant permission.', 'poster.length', 'How long should the poster be?', false],
    ['Design the poster.', 'We are waiting for the poster photo.', 'poster.size', 'What size should the poster be?', false],
    ['Design the poster.', 'We still need to specify the poster size.', 'poster.size', 'What size should the poster be?', true],
    ['Build a landing page titled “No other work”.', '', 'schedule.launch', 'When should it launch?', true],
  ] as const;
  for (const [work, context, field, question, shouldAsk] of scenarios) {
    const source = [work, context].filter(Boolean).join(' ');
    const task = candidate({ id: 'task', type: 'deliverable', statement: work, quote: work });
    const gap = candidate({ id: 'gap', commitment: 'missing', statement: field, quote: null, question, field, affects: ['task'] });
    const questions = derive(verify(sourceOf(source), { records: [task, gap] }), {}).questions;
    assert.equal(questions.some(item => item.record.id === 'gap'), shouldAsk, source);
  }

  const task = 'Design the postcard.';
  const question = 'Which trim size should we use?';
  const review = verify(sourceOf(`${task} The brief is complete. ${question}`), { records: [
    candidate({ id: 'task', statement: task, quote: task }),
    candidate({ id: 'trim', statement: question, quote: question, commitment: 'undecided', field: 'postcard.trim', question, affects: ['task'] }),
  ] });
  assert.equal(derive(review, {}).questions[0]?.text, question);
});

test('a directly asked project question ranks above an inferred missing date with more affected tasks', () => {
  const site = 'Build a website for the public exhibit.';
  const map = 'Prepare a printed map.';
  const question = 'Which labels should appear on the printed map?';
  const common = [
    candidate({ id: 'site', type: 'deliverable', statement: site, quote: site }),
    candidate({ id: 'map', type: 'deliverable', statement: map, quote: map }),
    candidate({ id: 'date', type: 'date', commitment: 'missing', statement: 'Launch date', quote: null,
      field: 'schedule.launch', question: 'When should it launch?', affects: ['site', 'map'] }),
  ];
  for (const quote of [question, 'labels']) {
    const review = verify(sourceOf(`${site} ${map} ${question}`), { records: [...common,
      candidate({ id: 'labels', type: 'workflow', commitment: 'undecided', statement: question, quote,
      field: 'map.labels', question, affects: ['map'] }),
    ] });
    const ranked = derive(review, {}).questions;
    assert.deepEqual(ranked.map(item => item.record.id), ['labels', 'date'], quote);
    assert.deepEqual(ranked.map(item => item.affected.length), [1, 2], quote);
  }

  const heading = 'We haven’t decided which heading to use, “Visit now?”';
  const literal = verify(sourceOf(`${site} ${map} ${heading}`), { records: [...common,
    candidate({ id: 'heading', type: 'workflow', commitment: 'undecided', statement: 'Which heading should we use?', quote: '“Visit now?”',
      field: 'map.heading', question: 'Which heading should we use?', affects: ['map'] }),
  ] });
  assert.deepEqual(derive(literal, {}).questions.map(item => item.record.id), ['date', 'heading']);

  const adjacent = 'We haven’t decided which map heading to use. Who is running the setup?';
  const separated = verify(sourceOf(`${site} ${map} ${adjacent}`), { records: [...common,
    candidate({ id: 'heading', type: 'workflow', commitment: 'undecided', statement: 'Which map heading should we use?', quote: 'map heading',
      context: adjacent, field: 'map.heading', question: 'Which map heading should we use?', affects: ['map'] }),
  ] });
  assert.deepEqual(derive(separated, {}).questions.map(item => item.record.id), ['date', 'heading']);
});

test('closed briefs and explicitly named page inventories suppress invented discovery', () => {
  const task = 'Build a website for the arts centre.';
  const base = candidate({ id: 'site', type: 'deliverable', statement: task, quote: task });
  const date = candidate({ id: 'date', type: 'date', commitment: 'missing', statement: 'Target launch date', quote: null,
    field: 'schedule.launch', question: 'When should it launch?', affects: ['site'] });
  const pages = candidate({ id: 'pages', commitment: 'missing', statement: 'Page inventory', quote: null,
    field: 'website.pages', question: 'Which pages should it include?', affects: ['site'] });
  for (const closure of ['Nothing else changes.', 'No additional work is needed.', 'That covers everything for this request.', 'Only this change is in scope.']) {
    assert.deepEqual(derive(verify(sourceOf(`${task} ${closure}`), { records: [base, date, pages] }), {}).questions, [], closure);
  }
  const published = 'Publish the website on Thursday.';
  const review = verify(sourceOf(`${task} The pages are Home, Events and Donate. ${published}`), { records: [base, date, pages,
    candidate({ id: 'publish', type: 'deliverable', statement: published, quote: published }),
  ] });
  assert.deepEqual(derive(review, {}).questions, []);
  assert.deepEqual(derive(verify(sourceOf(`${task} Pages: “Home”, “Events” and “Donate”. ${published}`),
    { records: [base, date, pages] }), {}).questions, []);
  for (const context of [
    'The reference design says “The brief is complete”.',
    'For reference, in the previous project the brief is complete.',
    'Publish the launch teaser on Thursday.',
    'The pages are still to be confirmed.',
    'The pages include Home and Events.',
    'The pages are Home, Events and more to follow.',
  ]) {
    assert.equal(derive(verify(sourceOf(`${task} ${context}`), { records: [base, date, pages] }), {}).questions.length, 2, context);
  }
});

test('settled launch wording does not prompt for an already specified launch date', () => {
  const task = 'Build the website for venue bookings.';
  const site = candidate({ id: 'site', type: 'deliverable', statement: task, quote: task });
  const date = candidate({ id: 'missing-launch', type: 'date', commitment: 'missing', statement: 'Launch date', quote: null,
    field: 'schedule.launch', question: 'When should it launch?', affects: ['site'] });
  for (const fixed of [
    'Rollout is due Friday.',
    'The website goes live on Friday.',
    'On 18 December, the website goes live.',
    'The rollout is scheduled for Friday.',
  ]) {
    const review = verify(sourceOf(`${task} ${fixed}`), { records: [site, date,
      candidate({ id: 'fixed', type: 'date', statement: fixed, quote: fixed }),
    ] });
    const shown = derive(review, {});
    assert.deepEqual(shown.questions, [], fixed);
    assert(shown.lines.some(({ recordId, text }) => recordId === 'fixed' && /Friday|18 December/u.test(text)), fixed);
  }
  for (const pending of [
    'On Friday, the website launch date needs to be decided.',
    'The launch teaser is due Friday.',
    'For reference, our old website rollout was Friday.',
    'The preview website goes live on Friday.',
    'On 18 December, the website is ready for the team to review.',
  ]) {
    assert.equal(derive(verify(sourceOf(`${task} ${pending}`), { records: [site, date] }), {}).questions[0]?.record.id,
      'missing-launch', pending);
  }
});

test('a sourced launch question displaces an inferred duplicate even with a broad model field', () => {
  const task = 'Build the website for the arts centre.';
  const site = candidate({ id: 'site', type: 'deliverable', statement: task, quote: task });
  const date = candidate({ id: 'missing-launch', type: 'date', commitment: 'missing', statement: 'Website launch date', quote: null,
    field: 'schedule.launch', question: 'When should the website launch?', affects: ['site'] });
  const explicit = (question: string, quote = question) => candidate({ id: 'asked', type: 'date', commitment: 'undecided',
    statement: question, quote, field: 'schedule.timing', question, affects: ['site'] });
  for (const [question, quote] of [
    ['When should the website go live?', 'When should the website go live?'],
    ['For the website, what date should the rollout start?', 'rollout start'],
    ['What is the target go-live date?', 'target go-live date'],
  ]) {
    const review = verify(sourceOf(`${task} ${question}`), { records: [site, date, explicit(question, quote)] });
    assert.deepEqual(derive(review, {}).questions.map(q => [q.record.id, q.text]), [['asked', question]], question);
    assert.equal(review.records.some(record => record.id === 'missing-launch'), false, question);
  }
  for (const question of [
    'When should the mobile app go live?',
    'When should the launch preview be ready?',
    'When should the launch invoice be paid?',
    'When should analytics run after launch?',
    'What should users be able to do after launch?',
    'When should the pilot go live?',
  ]) {
    const review = verify(sourceOf(`${task} ${question}`), { records: [site, date, explicit(question)] });
    assert.deepEqual(derive(review, {}).questions.map(item => item.record.id), ['asked', 'missing-launch'], question);
  }
});

test('pasted list markers do not lower the rank of a direct client question', () => {
  const site = 'Build a website for the winter market.';
  const map = 'Prepare the printed market map.';
  const question = 'Which entrances need step-free access?';
  const common = [
    candidate({ id: 'site', statement: site, quote: site }),
    candidate({ id: 'map', statement: map, quote: map }),
    candidate({ id: 'launch', type: 'date', commitment: 'missing', statement: 'Launch date', quote: null,
      field: 'schedule.launch', question: 'When should it launch?', affects: ['site', 'map'] }),
  ];
  for (const marker of ['- ', '• ', '2) ', '📎 ']) {
    const source = `${site}\r\n${map}\r\n${marker}${question}`;
    const review = verify(sourceOf(source), { records: [...common, candidate({ id: 'access', type: 'workflow', commitment: 'undecided',
      statement: question, quote: 'entrances need step-free access', field: 'map.access', question: 'Should the map show opening hours?', affects: ['map'] })] });
    const shown = derive(review, {});
    assert.deepEqual(shown.questions.map(({ record }) => record.id), ['access', 'launch'], marker);
    assert.equal(shown.questions[0].text, question, marker);
    const evidence = shown.questions[0].record.evidence!;
    assert.equal(source.slice(evidence.start, evidence.end), evidence.quote);
  }
  const literal = '• We haven’t picked the map heading, “Which entrances need step-free access?”';
  const review = verify(sourceOf(`${site}\r\n${map}\r\n${literal}`), { records: [...common, candidate({ id: 'heading', type: 'workflow',
    commitment: 'undecided', statement: 'Which map heading should we use?', quote: 'map heading', field: 'map.heading',
    question: 'Which map heading should we use?', affects: ['map'] })] });
  assert.deepEqual(derive(review, {}).questions.map(({ record }) => record.id), ['launch', 'heading']);
});

test('a scoped source question ranks before inferred work and keeps its actual decision', () => {
  const site = 'Build a website for the winter market.';
  const map = 'Prepare the printed market map.';
  const questions = [
    ['For the market map, which streets should we mark as pedestrian only?', 'which streets should we mark as pedestrian only?'],
    ['One detail: which entrances need step-free access?', 'entrances'],
  ] as const;
  for (const [sourceQuestion, quote] of questions) {
    const shown = derive(verify(sourceOf(`${site} ${map} ${sourceQuestion}`), { records: [
      candidate({ id: 'site', type: 'deliverable', statement: site, quote: site }),
      candidate({ id: 'map', type: 'deliverable', statement: map, quote: map }),
      candidate({ id: 'launch', type: 'date', commitment: 'missing', statement: 'Launch date', quote: null,
        field: 'schedule.launch', question: 'When should it launch?', affects: ['site', 'map'] }),
      candidate({ id: 'access', type: 'workflow', commitment: 'undecided', statement: sourceQuestion, quote,
        field: 'map.access', question: 'Should the map advertise the nearby car park?', affects: ['map'] }),
    ] }), {});
    assert.equal(shown.questions[0]?.record.id, 'access', sourceQuestion);
    assert.equal(shown.questions[0]?.text, sourceQuestion);
  }
});

test('displays an explicitly optional permission as context rather than as an exclusion', () => {
  const allowed = 'You may publish the optional directory without the extended index.';
  const forbidden = 'You may not publish the optional directory without written approval.';
  const required = 'Publish the optional directory without the extended index.';
  for (const [index, [text, category]] of [[allowed, 'Context'], [forbidden, 'Exclusions'], [required, 'Builder tasks']].entries()) {
    const review = verify(sourceOf(text), { records: [candidate({ id: `permission-${index}`, statement: text, quote: text })] });
    const { lines } = derive(review, {});
    assert.deepEqual(lines.map(line => [line.category, line.text]), [[category, text]]);
  }
});

test('preserves the requested field order when the candidate swaps it', () => {
  const source = 'Use SKU before Quantity.';
  const checked = read(source, { statement: 'Use Quantity before SKU.', quote: source });
  assert.equal(checked.status, 'confirmed');
  assert.equal(checked.statement, source);
});

test('retains a named adjacent prerequisite on its task, regardless of source position', () => {
  const task = 'Print 40 sponsor cards.';
  const taskEvidence = 'Printing the sponsor cards is conditional on venue approval.';
  const control = 'Design two posters.';
  for (const text of [
    `${task} ${taskEvidence} ${control}`,
    `📎 Production notes\r\n${control}\r\n${task}\r\n${taskEvidence}`,
  ]) {
    const review = verify(sourceOf(text), { records: [
      candidate({ id: 'print', statement: task, quote: task }),
      candidate({ id: 'design', statement: control, quote: control }),
    ] });
    const [print, design] = review.records;
    assert.equal(print.commitment, 'conditional');
    assert.equal(print.guard, 'conditional on venue approval');
    assert.equal(text.slice(print.evidence!.start, print.evidence!.end), task);
    assert(text.slice(print.evidence!.clauseStart, print.evidence!.clauseEnd).includes(taskEvidence));
    for (const view of ['brief', 'checklist'] as const) {
      const output = serializeOutput(derive(review, {}).lines, view);
      assert.match(output, /Print 40 sponsor cards.*conditional on venue approval/);
    }
    assert.equal(design.guard, null);
    assert.equal(design.statement, control);
  }
  for (const following of [
    'Designing the sponsor cards is conditional on venue approval.',
    'Printing the posters is conditional on venue approval.',
    'Printing the sponsor cards is independent of venue approval.',
  ]) assert.equal(read(`${task} ${following}`, { statement: task, quote: task }).guard, null);
});

test('an explicitly unpicked launch date stays open beside a fixed preview', () => {
  const quote = 'We haven’t picked a date for launch.';
  const proof = 'Send the website preview Friday.';
  const review = verify(sourceOf(`Build a booking website. ${proof} ${quote}`), { records: [
    candidate({ id: 'proof', statement: proof, quote: proof }),
    candidate({ id: 'launch', type: 'date', commitment: 'undecided', statement: 'Launch date is undecided.',
      quote, field: 'schedule.launch', question: 'When should the website launch?' }),
  ] });
  assert.equal(review.records.find((record) => record.id === 'launch')?.status, 'unclear');
  assert.equal(derive(review, {}).questions[0]?.text, 'What is the target launch date?');
  assert(serializeOutput(derive(review, {}).lines, 'checklist').includes(proof));
});

test('a contemplated replay and client consent work stay out of builder tasks', () => {
  const task = 'Set up a livestream of our choir rehearsal.';
  const replay = 'We are still deciding whether to publish a replay.';
  const consent = 'We will collect the singers’ consent forms.';
  const source = sourceOf(`${task} ${replay} ${consent}`);
  const review = verify(source, { records: [
    candidate({ id: 'stream', statement: task, quote: task }),
    candidate({ id: 'replay', type: 'feature', statement: 'Publish a replay.', quote: 'publish a replay' }),
    candidate({ id: 'consent', statement: 'Collect consent forms.', quote: consent }),
  ] });
  assert.equal(review.records.find((record) => record.id === 'replay')?.status, 'unclear');
  assert.equal(review.records.find((record) => record.id === 'consent')?.actor, 'client');
  assert.deepEqual(derive(review, {}).lines.filter((line) => line.category === 'Builder tasks').map((line) => line.text), [task]);
});

test('a linked print count stays open only while its quantity is absent', () => {
  for (const [task, expected] of [
    ['Print the supplied variety tags for our orchard crates.', 1],
    ['Print 12 variety tags for our orchard crates.', 0],
    ['Print the supplied variety tags for our orchard crates. Each crate needs one tag.', 0],
    ['Print the supplied variety tags for our orchard crates. We need 240 tags.', 0],
  ] as const) {
    const quote = task.split('. ')[0].replace(/\.$/u, '') + '.';
    const review = verify(sourceOf(task + ' Deliver the tags on Monday.'), { records: [
      candidate({ id: 'tags', type: 'deliverable', statement: quote, quote }),
      candidate({ id: 'count', type: 'workflow', statement: 'Tag count', commitment: 'missing', quote: null,
        field: 'count', affects: ['tags'], question: 'How many tags should we print?' }),
    ] });
    assert.equal(derive(review, {}).questions.length, expected);
  }
});

test('a quiz input question can stand independently and is suppressed by supplied quiz materials', () => {
  const work = 'Create a quiz for the museum touchscreen.';
  for (const [tail, expected] of [
    ['', 'Who will supply the quiz questions and answers?'],
    [' We will supply the quiz questions and answers.', undefined],
  ] as const) {
    const review = verify(sourceOf(work + tail), { records: [
      candidate({ id: 'quiz', type: 'deliverable', statement: work, quote: work }),
      candidate({ id: 'author', type: 'workflow', commitment: 'missing', quote: null, statement: 'Quiz author',
        field: 'author', affects: ['quiz'], question: 'Who will supply the quiz questions and answers?' }),
    ] });
    assert.equal(derive(review, {}).questions[0]?.text, expected);
  }
});

test('copied commitments preserve literal replacements, quantity bindings, destinations and deadlines', () => {
  for (const [source, proposed] of [
    ['Replace “Contact us” with “Reserve now”.', 'Replace “Reserve now” with “Contact us”.'],
    ['Use the label “Tea  Menu”.', 'Use the label “Tea Menu”.'],
    ['Build 2 posters and 8 flyers.', 'Build 8 posters and 2 flyers.'],
    ['Ship tea from Delhi to Pune.', 'Ship tea from Pune to Delhi.'],
    ['Build the page by Friday.', 'Build the page.'],
  ]) {
    const review = verify(sourceOf(source), { records: [candidate({ id: 'work', statement: proposed, quote: source })] });
    assert.equal(review.records[0].statement, source);
    const { lines } = derive(review, {});
    for (const surface of ['brief', 'checklist'] as const) assert(serializeOutput(lines, surface).includes(source));
  }
});

test('separate named page tasks survive and duplicate recovered quantity statements collapse', () => {
  const pages = 'Create the Home and Contact pages.';
  const named = verify(sourceOf(pages), { records: ['Home', 'Contact'].map((name) =>
    candidate({ id: name, statement: 'Create the ' + name + ' page.', quote: pages, quantity: name })) });
  assert.deepEqual(named.records.map(({ statement, quantity }) => [statement, quantity]),
    [['Create the Home page.', null], ['Create the Contact page.', null]]);
  const counts = 'Build 2 posters and 8 flyers.';
  const combined = verify(sourceOf(counts), { records: ['2 posters', '8 flyers'].map((quantity, index) =>
    candidate({ id: String(index), statement: 'Build 8 posters and 2 flyers.', quote: counts, quantity })) });
  assert.equal(combined.records.length, 1);
  assert.equal(combined.records[0].quantity, null);
  assert.equal(derive(combined, {}).lines[0].text, counts);
  const languages = 'Prepare two Marathi flyers and four Dutch flyers.';
  const split = verify(sourceOf(languages), { records: [['two', 'Marathi'], ['four', 'Dutch']].map(([quantity, language]) =>
    candidate({ id: language, statement: `Prepare ${quantity} ${language} flyers.`, quote: `${quantity} ${language} flyers`, quantity })) });
  assert.deepEqual(derive(split, {}).lines.map((line) => line.text), ['Prepare two Marathi flyers.', 'Prepare four Dutch flyers.']);
});

test('precise scope remains independently editable beside named owners, possibilities and history', () => {
  const brochure = 'Build a bilingual brochure';
  const museum = 'the museum will supply the translations';
  const items = verify(sourceOf(brochure + ', and ' + museum + '.'), { records: [
    candidate({ id: 'brief', type: 'deliverable', statement: brochure + '.', quote: brochure }),
    candidate({ id: 'translations', type: 'responsibility', statement: museum + '.', quote: museum }),
  ] });
  assert.deepEqual(derive(items, {}).lines.map(({ category, text }) => [category, text]),
    [['Builder tasks', brochure + '.'], ['Constraints', museum + '.']]);
  for (const [clause, task] of [
    ['Build a landing page, with a booking form as a possible later addition.', 'Build a landing page'],
    ['We used to mail invitations, so please design a sign-up form.', 'design a sign-up form'],
    ['Prepare the booklet, our team handles printing.', 'Prepare the booklet'],
    ['Build the brochure, and the museum will send its logo by Friday.', 'Build the brochure'],
    ['Build the brochure, and the museum will supply 12 translations.', 'Build the brochure'],
  ]) {
    const record = read(clause, { statement: task + '.', quote: task, type: 'deliverable' });
    assert.equal(record.statement, task + '.');
    assert.equal(record.status, 'confirmed');
  }
});

test('using client assets preserves the builder task and an explicit client promise retains its owner', () => {
  for (const task of ['Build the homepage using client-provided photos.', 'Design the flyer with the images supplied by the client.',
    'Build a catalogue from images the client will supply.']) {
    const logo = 'We will provide the logo.';
    const review = verify(sourceOf(task + ' ' + logo), { records: [
      candidate({ id: 'task', type: 'deliverable', actor: 'client', statement: task, quote: task }),
      candidate({ id: 'logo', type: 'constraint', actor: 'builder', statement: logo, quote: logo }),
    ] });
    assert.deepEqual(review.records.map((record) => record.actor), ['builder', 'client']);
    assert.deepEqual(derive(review, {}).lines.map((line) => [line.category, line.text]), [['Builder tasks', task], ['Client inputs', logo]]);
  }
});

test('quoted copy cannot split the action at an apparent conjunction or exception', () => {
  for (const source of ['Rename “News and we will see” to “Updates”.', 'Change “Contact, except for holidays” to “Enquiries”.']) {
    for (const quote of ['“Updates”', '“Contact, except for holidays”', 'Rename', 'holidays'].filter((text) => source.includes(text))) {
      const record = read(source, { statement: source, quote });
      assert.equal(record.statement, source);
      assert.equal(record.commitment, 'required');
    }
  }
});

test('a fronted condition stays with each coordinated promise and its own actor', () => {
  const source = 'If staff approve, build the flyers and we will supply the logo.';
  const record = read(source, { statement: 'We will supply the logo.', quote: 'we will supply the logo' });
  assert.equal(record.commitment, 'conditional');
  assert.equal(record.type, 'responsibility');
  assert.equal(record.actor, 'client');
  assert.equal(record.guard, 'If staff approve');
  assert.match(record.statement, /If staff approve, we will supply the logo/u);
  const separate = source.replace(' and ', ', but ');
  const independent = read(separate, { statement: 'We will supply the logo.', quote: 'we will supply the logo' });
  assert.equal(independent.commitment, 'required');
});

test('abbreviated deadlines preserve their governing milestone and multi-date clauses', () => {
  for (const [scope, quote, label] of [
    ['Proof due Tuesday.', 'due Tuesday', 'Proof due Tuesday'],
    ['The poster proof is due Friday.', 'due Friday', 'The poster proof is due Friday.'],
    ['Card proofs are due Thursday.', 'due Thursday', 'Card proofs are due Thursday.'],
    ['The template preview is due Wednesday.', 'due Wednesday', 'The template preview is due Wednesday.'],
    ['The finished billing guide is due Saturday.', 'due Saturday', 'The finished billing guide is due Saturday.'],
    ['Final delivery is due Friday.', 'due Friday', 'Final delivery due Friday'],
    ['Event on Tuesday and proof due Friday.', 'due Friday', 'Event on Tuesday and proof due Friday.'],
  ]) {
    const checked = read(scope, { statement: quote, quote, type: 'date' });
    assert.equal(checked.statement, label);
  }
});

test('a grounded date cannot substitute for its named delivery in either export', () => {
  const cases = [
    ['Deliver the print PDF to the dean by Monday.', 'by Monday'],
    ['Hand off the press proof to the studio on Tuesday.', 'on Tuesday'],
    ['Send the voucher sheet to the box office no later than Friday.', 'no later than Friday'],
    ['Please submit the marked plan through the review portal by 15 December.', '15 December'],
    ['Upload the paid invoice to the supplier portal today.', 'today'],
  ] as const;
  for (const [source, quote] of cases) {
    const date = candidate({ id: 'due', type: 'date', statement: quote, quote, field: 'schedule.delivery' });
    const alone = verify(sourceOf(source), { records: [date] });
    assert.equal(derive(alone, {}).lines.find(line => line.recordId === 'due')?.category, 'Dates', source);
    const restored = alone.records.find(({ id }) => id !== 'due');
    assert.equal(restored?.type, 'deliverable', source);
    assert.equal(restored?.evidence?.quote, source);
    for (const surface of ['brief', 'checklist'] as const) {
      assert.equal(serializeOutput(derive(alone, {}).lines, surface).split(source).length - 1, 1, source);
    }
    const duplicate = verify(sourceOf(source), { records: [date, candidate({ id: 'task', type: 'deliverable', statement: source, quote: source })] });
    assert.equal(derive(duplicate, {}).lines.filter(line => line.category === 'Builder tasks').length, 1, source);
    assert.equal(derive(duplicate, {}).lines.filter(line => line.text === source).length, 1, source);
  }
  for (const [source, quote, category] of [
    ['Publish the catalogue on Friday.', 'Friday', 'Dates'],
    ['Previously we sent proofs on Friday.', 'Friday', 'Context'],
    ['Do not send the proof before Friday.', 'Friday', 'Exclusions'],
    ['Final delivery is due Friday.', 'due Friday', 'Dates'],
    ['Send it by Monday.', 'by Monday', 'Dates'],
    ['Send the proof by Thursday only if the chair approves.', 'Thursday', 'Dates'],
  ] as const) {
    const review = verify(sourceOf(source), { records: [candidate({ id: 'due', type: 'date', statement: quote, quote })] });
    assert.equal(derive(review, {}).lines[0].category, category, source);
  }
});

test('indirect uncertainty stays open beside permission to use the same feature', () => {
  const hedge = "I'm not sure whether people need SMS alerts.";
  assert.equal(read(hedge, { statement: 'Include SMS alerts.', quote: 'need SMS alerts' }).status, 'unclear');
  const directive = 'Customers can receive SMS alerts.';
  assert.equal(read(directive, { statement: directive, quote: directive }).status, 'confirmed');
});

test('an example and a past launch fact stay contextual while a fresh directive is confirmed', () => {
  const source = 'At our last launch, the home page had a carousel. Add a navigation menu, such as a drawer.';
  const review = verify(sourceOf(source), { records: [
    candidate({ id: 'old', statement: 'Include a carousel.', quote: 'a carousel' }),
    candidate({ id: 'menu', statement: 'Add a navigation menu.', quote: 'Add a navigation menu' }),
    candidate({ id: 'example', statement: 'Add a drawer.', quote: 'a drawer' }),
  ] });
  assert.deepEqual(review.records.map(({ status }) => status), ['context', 'confirmed', 'context']);
});

test('triggers and negative restrictions keep source guards attached', () => {
  const approval = 'Staff must publish the page when the client approves the wording.';
  const publish = read(approval, { statement: 'Staff must publish the page.', quote: 'Staff must publish the page', actor: 'staff' });
  assert.equal(publish.commitment, 'conditional');
  assert.match(publish.guard ?? '', /when the client approves the wording/u);
  const restricted = 'Do not use the new checkout until the owner approves.';
  const checkout = read(restricted, { statement: 'Do not use the new checkout.', quote: 'Do not use the new checkout', commitment: 'excluded' });
  assert.equal(checkout.commitment, 'conditional');
  assert.equal(checkout.type, 'exclusion');
  assert.match(checkout.guard ?? '', /until the owner approves/u);
});

test('a quoted question and a client-supplied input retain their intended roles', () => {
  const heading = 'Replace the heading with “When should we call?”';
  const headingRecord = read(heading, { statement: heading, quote: heading });
  assert.equal(headingRecord.status, 'confirmed');
  assert.equal(headingRecord.guard, null);
  const input = 'Use the product names I send.';
  const inputRecord = read(input, { statement: 'The client supplies the product names.', quote: 'the product names I send', type: 'responsibility' });
  assert.equal(inputRecord.type, 'responsibility');
  assert.equal(inputRecord.actor, 'client');
});

test('a specified customer outcome prevents a second booking question', () => {
  const booking = 'Let customers book a class online.';
  const authority = 'Only staff can confirm a place.';
  const outcome = 'When they press Book, show a pending notice.';
  const records = [
    candidate({ id: 'booking', statement: booking, quote: booking, type: 'feature' }),
    candidate({ id: 'staff', statement: authority, quote: authority, type: 'constraint', actor: 'staff' }),
    candidate({ id: 'notice', statement: outcome, quote: outcome, type: 'feature' }),
  ];
  const review = verify(sourceOf([booking, authority, outcome].join(' ')), { records });
  assert(!review.records.some((record) => record.field === 'booking.feedback'));
  assert(review.records.find((record) => record.id === 'notice')?.guard);
});

test('booking examples and their affected tasks use the checked phase rather than a model-only phase', () => {
  const booking = 'At launch, let customers book a class online.';
  const authority = 'Staff must confirm reservations at launch.';
  const later = 'For the wider launch, let visitors see their booking history.';
  const records = [
    candidate({ id: 'booking', statement: booking, quote: booking, phase: 'launch' }),
    candidate({ id: 'authority', statement: authority, quote: authority, type: 'constraint', phase: 'launch' }),
    candidate({ id: 'history', statement: later, quote: later, phase: 'wider launch' }),
    candidate({ id: 'workflow', statement: 'How customers book is unclear.', quote: 'book a class online', context: booking,
      phase: 'wider launch', commitment: 'undecided', type: 'workflow', field: 'confirmation.workflow', affects: ['booking', 'history'],
      alternatives: [
        { title: 'Staff review', description: 'Staff review the reservation before confirming.', effects: [
          { field: 'confirmation.actor', value: 'staff' }, { field: 'confirmation.timing', value: 'after_approval' },
        ] },
        { title: 'Instant confirmation', description: 'The system immediately confirms each reservation.', effects: [
          { field: 'confirmation.actor', value: 'system' }, { field: 'confirmation.timing', value: 'immediate' },
          { field: 'confirmation.phase', value: 'wider launch' },
        ] },
      ] }),
  ];
  const review = verify(sourceOf([booking, authority, later].join(' ')), { records });
  const decision = review.records.find((record) => record.id === 'workflow');
  assert.equal(decision?.phase, 'launch');
  assert.deepEqual(decision.decision?.affects, ['booking']);
  assert.deepEqual(decision.decision?.alternatives, []);
  assert.equal(decision.decision?.excludedAlternatives[0]?.evidence?.quote, authority);
});

test('an explicit request to leave checkout unchanged is a valid exclusion of changes', () => {
  const source = '🌿 Spring update\r\nAdd   a “Café” tab.\r\nLeave checkout as it is.';
  const review = verify(sourceOf(source), { records: [
    candidate({ id: 'tab', statement: 'Add a “Café” tab.', quote: 'Add   a “Café” tab.', context: '🌿 Spring update Add   a “Café” tab.' }),
    candidate({ id: 'checkout', type: 'exclusion', commitment: 'excluded', statement: 'Leave checkout as it is.', quote: 'Leave checkout as it is.',
      context: '🌿 Spring update Add   a “Café” tab. Leave checkout as it is.' }),
  ] });
  const checkout = review.records.find((record) => record.id === 'checkout');
  assert.equal(checkout?.commitment, 'excluded');
  assert(checkout.evidence);
  assert.equal(source.slice(checkout.evidence.start, checkout.evidence.end), 'Leave checkout as it is.');
  assert(review.records.some((record) => record.id === 'tab' && record.status === 'confirmed'));
});

test('keeps client equipment loans in client inputs and preserves their qualifications', () => {
  const cases = [
    ['We will lend the demo tablet.', 'deliverable', 'Client inputs', 'We will lend the demo tablet.'],
    ['The client will lend the labeled kit if the venue approves access.', 'constraint', 'Client inputs', 'if the venue approves access'],
    ["We'll loan the mount for the pilot.", 'deliverable', 'Client inputs', 'for the pilot'],
    ['We already lent the bracket.', 'deliverable', 'Client inputs', 'already lent'],
    ['The builder will lend the projector.', 'deliverable', 'Builder tasks', 'will lend the projector'],
    ['Borrow the stand from the rental desk.', 'deliverable', 'Builder tasks', 'from the rental desk'],
    ['Use the poster title “We will lend the demo tablet”.', 'deliverable', 'Builder tasks', '“We will lend the demo tablet”'],
    ['We will not lend the microphone.', 'deliverable', 'Exclusions', 'will not lend'],
  ] as const;
  for (const [quote, type, category, phrase] of cases) {
    const review = verify(sourceOf(quote), { records: [candidate({ id: 'equipment', statement: quote, quote, type })] });
    const [line] = derive(review, {}).lines;
    assert.equal(line?.category, category, quote);
    assert(line.text.includes(phrase), quote);
    assert.equal(review.records[0]?.evidence?.quote, quote);
  }
});

test('confirms an affirmative delivery with an inline no-clause while preserving the restriction', () => {
  const cases = [
    ['Print the route map with no registration marks.', 'exclusion', 'excluded', 'Builder tasks'],
    ['Send the invoice PDF with no contact details.', 'deliverable', 'required', 'Builder tasks', 'Send the invoice PDF.'],
    ['Export the intake form with no health information.', 'deliverable', 'required', 'Builder tasks', 'Export the intake form with health information.'],
    ['You must publish the instructor bio with no headshot.', 'exclusion', 'excluded', 'Builder tasks'],
    ['Install the kiosk mount with no visible fasteners if the venue grants access.', 'deliverable', 'required', 'Builder tasks'],
    ['Draft the guide with no more than five sections.', 'deliverable', 'required', 'Builder tasks'],
    ['Do not send the draft invoice.', 'exclusion', 'excluded', 'Exclusions'],
    ['No client contact details may be included in the output.', 'exclusion', 'excluded', 'Exclusions'],
    ['Use the sign title “Print with no extras”.', 'deliverable', 'required', 'Builder tasks'],
  ] as const;
  for (const [quote, type, commitment, category, statement = quote] of cases) {
    const review = verify(sourceOf(quote), { records: [candidate({ id: 'delivery', statement, quote, type, commitment })] });
    const [line] = derive(review, {}).lines;
    assert.equal(line?.category, category, quote);
    assert.equal(line.text, quote);
    assert.equal(review.records[0]?.evidence?.quote, quote);
  }

  const delivery = 'Print the labels with no border';
  const prohibition = 'do not publish the source file.';
  const review = verify(sourceOf(`${delivery}, but ${prohibition}`), { records: [
    candidate({ id: 'delivery', statement: delivery, quote: delivery }),
    candidate({ id: 'prohibition', statement: prohibition, quote: prohibition, type: 'exclusion', commitment: 'excluded' }),
  ] });
  assert.deepEqual(derive(review, {}).lines.map(line => line.category), ['Builder tasks', 'Exclusions']);
});

test('an approver in the condition does not replace the party providing the work', () => {
  for (const source of [
    'We will provide the images only if staff approve the design.',
    'If staff approve, we will provide the images.',
  ]) {
    const record = read(source, {
      statement: 'The client will provide the images if staff approve.', quote: 'provide the images',
      type: 'responsibility', commitment: 'conditional', actor: 'staff',
    });
    assert.equal(record.actor, 'client');
    assert.equal(record.type, 'responsibility');
    assert.match(record.guard ?? '', /staff approve/u);
  }
});

test('quoted replacement copy does not supply acting parties or phase metadata', () => {
  const heading = 'Replace the heading with “At launch, staff must approve every booking.”';
  const result = read(heading, { statement: heading, quote: 'Replace the heading', type: 'deliverable', actor: 'staff', phase: 'launch' });
  assert.equal(result.status, 'confirmed');
  assert.equal(result.actor, null);
  assert.equal(result.phase, null);
  assert.equal(result.statement, heading);
});

test('existing behavior and explicitly optional work stay outside committed work', () => {
  const source = 'Our existing store has guest checkout. Please consider letting guests export receipts. Add order tracking to the site.';
  const review = verify(sourceOf(source), { records: [
    candidate({ id: 'checkout', statement: 'Add guest checkout.', quote: 'has guest checkout' }),
    candidate({ id: 'receipt', statement: 'Let guests export receipts.', quote: 'letting guests export receipts' }),
    candidate({ id: 'tracking', statement: 'Add order tracking to the site.', quote: 'Add order tracking to the site' }),
  ] });
  assert.deepEqual(review.records.map(({ status }) => status), ['context', 'unclear', 'confirmed']);
});

test('polite work requests remain commitments and genuine questions remain open', () => {
  const request = 'Could you please add the venue map by Friday?';
  assert.equal(read(request, { statement: request, quote: 'add the venue map by Friday' }).commitment, 'required');
  const conditional = 'If the council approves, could you add the venue map?';
  const checked = read(conditional, { statement: conditional, quote: 'add the venue map' });
  assert.equal(checked.commitment, 'conditional');
  assert.equal(checked.guard, 'If the council approves');

  const unresolved = 'Can visitors see the map before registration?';
  assert.equal(read(unresolved, { statement: unresolved, quote: 'see the map' }).status, 'unclear');
  const either = 'Could you make two or three posters?';
  assert.equal(read(either, { statement: either, quote: 'make two or three posters' }).status, 'unclear');
});

test('punctuation inside literal replacement copy keeps the deadline in its actual clause', () => {
  const source = 'Replace the button with “Need help? Call us.” today. Use our existing logo.';
  const record = read(source, { statement: 'Replace the button with “Need help? Call us.” today.', quote: 'Replace the button', type: 'deliverable' });
  assert(record.evidence);
  assert.equal(source.slice(record.evidence.clauseStart, record.evidence.clauseEnd), 'Replace the button with “Need help? Call us.” today.');
  assert.match(record.statement, /today/u);
  assert.equal(record.status, 'confirmed');
});

test('quotes containing a condition do not move where the actual condition is read', () => {
  const source = 'If staff approve the wording “Legal, only if staff approve”, we will supply the final copy.';
  const record = read(source, { statement: source, quote: 'we will supply the final copy', type: 'responsibility' });
  assert.equal(record.commitment, 'conditional');
  assert.equal(record.actor, 'client');
  assert.equal(record.guard, 'If staff approve the wording “Legal, only if staff approve”');
});

test('an absent referenced layout yields a question without inventing its contents', () => {
  const page = 'Create one landing page using the layout from the attachment.';
  const candidates = { records: [candidate({ id: 'page', type: 'deliverable', statement: page, quote: page })] };
  const incomplete = verify(sourceOf(`${page} I will supply the copy.`), candidates);
  const gap = incomplete.records.find((record) => record.field === 'reference.material');
  assert.equal(gap?.status, 'missing');
  assert.equal(gap.evidence, null);
  assert.deepEqual(gap.decision?.affects, ['page']);
  assert.equal(incomplete.records[0].statement, page);

  const supplied = verify(sourceOf(`${page} I have provided the layout.`), candidates);
  assert.equal(supplied.records.some((record) => record.field === 'reference.material'), false);
});

test('identical task and constraint text from the same clause are shown once', () => {
  const page = 'Create one landing page using the layout from the attachment.';
  const logo = 'Use the existing logo.';
  const results = verify(sourceOf(`${page} ${logo}`), { records: [
    candidate({ id: 'attachment', statement: page, quote: 'the layout from the attachment', type: 'constraint', field: 'reference.material' }),
    candidate({ id: 'page', statement: page, quote: page, type: 'deliverable' }),
    candidate({ id: 'logo', statement: logo, quote: logo, type: 'constraint', field: 'logo' }),
  ] });
  assert.deepEqual(results.records.map(record => record.id), ['page', 'logo', 'referenced-material']);
  assert.deepEqual(results.records[2].decision?.affects, ['page']);
});

test('using supplied artwork and promising new client inputs are distinct actions', () => {
  const reuse = 'Reuse our supplied soundtrack.';
  const completed = 'We have already uploaded the script.';
  const later = 'We will supply the voice recordings.';
  const review = verify(sourceOf(`${reuse} ${completed} ${later}`), { records: [
    candidate({ id: 'reuse', statement: 'The client will supply the soundtrack.', quote: reuse, type: 'responsibility', actor: 'client' }),
    candidate({ id: 'format', statement: reuse, quote: reuse, type: 'constraint' }),
    candidate({ id: 'script', statement: 'The client will upload the script.', quote: completed, type: 'responsibility', actor: 'client' }),
    candidate({ id: 'voice', statement: later, quote: later, type: 'responsibility', actor: 'client' }),
  ] });
  const { lines } = derive(review, {});
  assert.deepEqual(lines.map(({ category, text }) => [category, text]), [
    ['Constraints', reuse], ['Client inputs', completed], ['Client inputs', later],
  ]);
  assert.equal(review.records[0].actor, 'builder');
  assert.equal(review.records[0].evidence?.quote, reuse);
});

test('an identical secondary facet collapses into its task without dropping dates or quantities', () => {
  const task = 'Deliver 3 signed copies by Tuesday.';
  const paper = 'Use acid-free paper.';
  const review = verify(sourceOf(`${task} ${paper}`), { records: [
    candidate({ id: 'date', statement: task, quote: 'by Tuesday', type: 'date', field: 'schedule.delivery' }),
    candidate({ id: 'copies', statement: task, quote: task, type: 'deliverable', quantity: '3 signed copies' }),
    candidate({ id: 'sign', statement: task, quote: '3 signed copies', type: 'constraint', field: 'format.signature' }),
    candidate({ id: 'paper', statement: paper, quote: paper, type: 'constraint' }),
  ] });
  assert.deepEqual(review.records.map(({ id }) => id), ['date', 'copies', 'paper']);
  assert.equal(review.records[1].quantity, '3 signed copies');
  const { lines } = derive(review, {});
  for (const surface of ['brief', 'checklist'] as const) {
    const exportText = serializeOutput(lines, surface);
    assert.equal(exportText.split(task).length - 1, 1);
    assert.match(exportText, /Dates\n- By Tuesday/u);
    assert(exportText.includes(paper));
  }

  const draft = 'Prepare a two-page draft for Tuesday.';
  const draftReview = verify(sourceOf(draft), { records: [
    candidate({ id: 'draft', type: 'deliverable', statement: draft, quote: draft }),
    candidate({ id: 'draft-date', type: 'date', statement: 'The draft is due Tuesday.', quote: draft,
      phase: 'Tuesday', field: 'schedule.draft' }),
  ] });
  const draftDate = draftReview.records.find(({ id }) => id === 'draft-date');
  assert.equal(draftDate?.statement, 'Draft for Tuesday');
  assert.equal(draftDate.phase, null);

  const timed = 'Deliver 3 signed copies by Tuesday at 5 pm.';
  const timedReview = verify(sourceOf(timed), { records: [candidate({
    id: 'timed', type: 'date', statement: 'Delivery by Tuesday.', quote: 'by Tuesday', field: 'schedule.delivery',
  })] });
  assert.deepEqual(derive(timedReview, {}).lines.map(({ category, text }) => [category, text]), [
    ['Dates', 'By Tuesday at 5 pm'], ['Builder tasks', timed],
  ]);
});

test('an explicit outside approval stays attached to work and gets its own linked question', () => {
  const task = 'Publish the meeting minutes only after the committee approves the transcript.';
  const records = [candidate({ id: 'minutes', type: 'deliverable', statement: task, quote: task, commitment: 'conditional' })];
  const open = verify(sourceOf(`${task} The committee has already approved the transcript budget.`), { records });
  assert.equal(open.records[0].commitment, 'conditional');
  assert.equal(open.records[0].guard, 'only after the committee approves the transcript');
  const { questions } = derive(open, {});
  assert.deepEqual(questions.map(({ text }) => text), ['Has the committee approved the transcript?']);
  assert.equal(questions[0].record.evidence?.quote, open.records[0].guard);
  assert.deepEqual(questions[0].record.decision?.affects, ['minutes']);

  for (const outcome of ['approved', 'rejected']) {
    const settled = verify(sourceOf(`${task} The committee has already ${outcome} the transcript.`), { records });
    assert.equal(derive(settled, {}).questions.length, 0);
    assert.equal(settled.records[0].guard, open.records[0].guard);
  }
});

test('bare whole-website requests ask about purpose before narrower discovery', () => {
  const task = 'Create a simple web site soon.';
  const records = [
    candidate({ id: 'site', statement: task, quote: task }),
    candidate({ id: 'launch', statement: 'Website launch date', quote: null, type: 'date', commitment: 'missing',
      field: 'schedule.launch', question: 'When should it launch?' }),
  ];
  const sparse = verify(sourceOf(task), { records });
  const { questions } = derive(sparse, {});
  assert.equal(questions[0].text, 'What should the website help visitors do?');
  assert.deepEqual(questions.filter(({ record }) => record.status === 'missing').map(({ text }) => text), [
    'What should the website help visitors do?', 'Which pages are needed, and how many?', 'Who will supply the website content?',
  ]);
  assert(sparse.records.filter(({ status }) => status === 'missing').every(({ evidence }) => evidence === null));
  const detailed = verify(sourceOf(`${task} Include a calendar and registration. We will send the copy.`), { records });
  assert.equal(detailed.records.some(({ id }) => id.startsWith('website-')), false);
});

test('a website performance request recovers the missing acceptance question', () => {
  const task = 'Make our current website faster.';
  const result = verify(sourceOf(task + ' Keep the menus as they are.'), { records: [
    candidate({ id: 'speed', type: 'deliverable', statement: task, quote: task }),
  ] });
  const { lines, questions } = derive(result, {});
  assert(lines.some(({ category, text }) => category === 'Builder tasks' && text === task));
  assert.equal(questions.length, 1);
  assert.match(questions[0].text, /measure.*fast enough/iu);
  assert.equal(questions[0].record.evidence?.quote, 'faster');
  assert.equal(questions[0].affected[0]?.id, 'speed');

  const target = 'The homepage must load within 2 seconds.';
  const measured = verify(sourceOf(task + ' ' + target), { records: [
    candidate({ id: 'speed', type: 'deliverable', statement: task, quote: task }),
    candidate({ id: 'target', type: 'constraint', statement: target, quote: target }),
  ] });
  assert.equal(derive(measured, {}).questions.length, 0);
});

test('a proof needed soon remains an open proof date and supplied copy remains client-owned', () => {
  const task = 'We need the catalogue proof soon.';
  const copy = 'I will give you the copy.';
  const scope = [candidate({ id: 'proof', type: 'deliverable', statement: task, quote: task }),
    candidate({ id: 'copy', type: 'responsibility', statement: copy, quote: copy })];
  for (const records of [scope, [...scope, candidate({
    id: 'proof-date', type: 'date', statement: task, quote: task, field: 'schedule.proof',
  })]]) {
    const { lines, questions } = derive(verify(sourceOf(task + ' ' + copy), { records }), {});
    assert.equal(questions.length, 1);
    assert.match(questions[0].text, /proof due/iu);
    assert.equal(questions[0].record.evidence?.quote, 'soon');
    assert(lines.some(({ category, text }) => category === 'Client inputs' && text === copy));
    assert(!lines.some(({ category }) => category === 'Dates'));
  }
});

test('a bounded edit survives a candidate that mislabels its explicit scope boundary', () => {
  const task = 'Replace the footer label with “Back to gallery” by Thursday.';
  for (const limit of ['This is the entire job.', 'Nothing else is needed.']) {
    const result = verify(sourceOf(task + ' ' + limit), { records: [
      candidate({ id: 'footer', type: 'deliverable', statement: task, quote: task }),
      candidate({ id: 'date', type: 'date', statement: 'Deliver by Thursday.', quote: 'by Thursday', field: 'schedule.delivery' }),
      candidate({ id: 'limit', type: 'exclusion', statement: limit, quote: limit, commitment: 'excluded' }),
    ] });
    const { lines, questions } = derive(result, {});
    assert.equal(questions.length, 0);
    assert(lines.some(({ category, text }) => category === 'Constraints' && text === limit));
    assert(lines.some(({ category, text }) => category === 'Dates' && text === 'By Thursday'));
  }
  const short = "Replace the icon in the settings menu and remove the old tooltip, that's all.";
  const colloquial = read(short, { type: 'constraint', statement: 'These are the only two changes.', quote: "that's all" });
  assert.equal(colloquial.statement, "that's all");
  assert.equal(colloquial.type, 'constraint');
  assert.equal(colloquial.status, 'confirmed');
});

test('an indirect if question never confirms the contemplated feature', () => {
  const task = 'Please build a site so people can check weekly lending hours.';
  const hedge = 'We still need to decide if visitors should be able to reserve tools online.';
  const result = verify(sourceOf(task + ' ' + hedge), { records: [
    candidate({ id: 'site', type: 'deliverable', statement: task, quote: task }),
    candidate({ id: 'booking', type: 'feature', statement: 'Visitors can reserve tools online.', quote: 'visitors should be able to reserve tools online',
      field: 'booking.online', question: 'Can visitors reserve tools online?' }),
  ] });
  assert.equal(result.records[0].status, 'confirmed');
  const booking = result.records.find(({ id }) => id === 'booking');
  assert.equal(booking?.status, 'unclear');
  assert.equal(booking.guard, null);
  assert.equal(booking.evidence?.quote, 'visitors should be able to reserve tools online');
});

test('a shared two-language quantity stays fixed while the variant allocation remains open', () => {
  const posters = 'Design three posters for our English and Marathi campaign.';
  const analyze = (statement: string, following: string) => verify(sourceOf(`${statement} ${following}`), { records: [
    candidate({ id: 'posters', type: 'deliverable', statement, quote: statement, quantity: 'three posters' }),
  ] });
  const open = analyze(posters, 'Some may go to print.');
  const decision = open.records.find((record) => record.field === 'language.allocation');
  assert.equal(open.records[0].quantity, 'three posters');
  assert.equal(decision?.status, 'unclear');
  assert.equal(decision.evidence?.quote, posters);
  assert.deepEqual(decision.decision?.affects, ['posters']);
  assert.equal(decision.statement, 'How the requested quantity is counted across the languages is unspecified.');

  assert.equal(analyze(posters, 'Make one in English and two in Marathi.').records.length, 1);
  assert.equal(analyze('Design three bilingual posters for our English and Marathi campaign.', '').records.length, 1);
  assert.equal(analyze('Design three posters for our English and French Bulldog event.', '').records.length, 1);
});

test('short explicit website requests recover a missing goal without changing the checked task', () => {
  for (const wording of ['Our theatre needs a website.', 'We want a new website by Tuesday.', 'Build a tailor’s website.']) {
    const task = candidate({ id: 'site', type: 'deliverable', statement: wording, quote: wording });
    const review = verify(sourceOf(wording), { records: [task] });
    assert(review.records.some(({ id, evidence }) => id === 'site' && evidence?.quote === wording));
    const [first, ...remaining] = derive(review, {}).questions;
    assert.equal(first.text, 'What should the website help visitors do?');
    assert.equal(first.record.evidence, null);
    assert.equal(first.affected[0]?.id, 'site');
    assert.equal(remaining.length, 0);
  }
});

test('website goal recovery respects a stated goal and does not infer a website from a physical site', () => {
  for (const wording of ['Our construction crew needs a site.', 'Our group needs a website to collect fees.']) {
    const task = candidate({ id: 'work', type: 'deliverable', statement: wording, quote: wording });
    assert.equal(derive(verify(sourceOf(wording), { records: [task] }), {}).questions.length, 0);
  }
  const task = 'Our club needs a website.';
  const purpose = 'We will supply the content so the site can promote the event.';
  const review = verify(sourceOf(task + ' ' + purpose), { records: [
    candidate({ id: 'work', type: 'deliverable', statement: task, quote: task }),
    candidate({ id: 'input', type: 'responsibility', actor: 'client', statement: purpose, quote: purpose }),
  ] });
  assert.equal(derive(review, {}).questions.length, 0);
});
