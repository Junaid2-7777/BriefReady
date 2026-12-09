import assert from 'node:assert/strict';
import test from 'node:test';
import { normaliseBaseline } from '../scripts/public-benchmark-prompts.ts';

test('baseline parser captures the final brief and does not count prefatory deliberation as questions', () => {
  const content = 'Let me analyze the client request.\n\n## Questions\n1. Do we need to ask about copy?\n\nReady.## Brief\n\n1. Build the About page.\n\n## Checklist\n- Create the About page.\n\n## Questions';
  assert.deepEqual(normaliseBaseline(content), {
    brief: ['Build the About page.'], checklist: ['Create the About page.'], questions: [],
  });
});

test('baseline parser keeps a substantive brief even if a token cap cuts the response short', () => {
  assert.deepEqual(normaliseBaseline('## Project Brief\n1. Build the venue page.\n2. A map needs council approval.'), {
    brief: ['Build the venue page.', 'A map needs council approval.'], checklist: [], questions: [],
  });
  assert.deepEqual(normaliseBaseline('Let me analyze the client request.\nFirst I need to work out the desired response.'), {
    brief: [], checklist: [], questions: [],
  });
});

test('plain baseline inline section labels preserve scope, checklist and the first question', () => {
  const content = [
    'Brief: Build a contact page.',
    'Checklist: Add the supplied contact form.',
    'Questions: Who will supply the address?',
  ].join('\n');
  assert.deepEqual(normaliseBaseline(content), {
    brief: ['Build a contact page.'], checklist: ['Add the supplied contact form.'], questions: ['Who will supply the address?'],
  });
});

test('inline Markdown labels work alongside titled sections and empty questions', () => {
  const content = [
    '## Project Brief — Contact page',
    '### Scope',
    '- Build a contact page.',
    '**Checklist:** - [ ] Add a link labelled **Contact us**.',
    '**Client questions**: None.',
  ].join('\n');
  assert.deepEqual(normaliseBaseline(content), {
    brief: ['[Scope] Build a contact page.'], checklist: ['Add a link labelled **Contact us**.'], questions: [],
  });
  assert.deepEqual(normaliseBaseline('## Project Brief: Contact page\nAdd a link.\n**Questions**: Who supplies the URL?'), {
    brief: ['Add a link.'], checklist: [], questions: ['Who supplies the URL?'],
  });
});
