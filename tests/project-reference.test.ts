import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildProjectContext } from '../src/build/project-reference.ts';

const root = new URL('../', import.meta.url);

test('the embedded library reproduces the cited public sources and identifies each excerpt', async () => {
  const { sourceLibrary } = await buildProjectContext(fileURLToPath(root));
  for (const [path, entry] of Object.entries(sourceLibrary)) {
    const original = (await readFile(new URL(path, root), 'utf8')).replace(/\r\n/gu, '\n');
    const published = entry.text ?? JSON.stringify(entry.data);
    assert.equal(createHash('sha256').update(published).digest('hex'), entry.sha256, path);
    if (entry.coverage === 'excerpt') {
      assert.notEqual(published, original, path);
      for (const passage of published.trimEnd().split('\n\n[…]\n\n')) {
        assert.ok(passage && original.includes(passage), path);
      }
    } else if ('data' in entry) {
      assert.deepEqual(entry.data, JSON.parse(original), path);
    } else {
      assert.equal(published, original, path);
    }
  }
});

test('the public project guide excludes private contact fields and restricted source materials', async () => {
  const context = await buildProjectContext(fileURLToPath(root));
  for (const path of Object.keys(context.sourceLibrary)) {
    assert.doesNotMatch(path, /(?:^|\/)(?:\.env[^/]*|\.evaluation|\.git|\.vercel|node_modules)(?:\/|$)|\.private\./u);
  }
  // The archived proposal includes roster contacts and the brand guide includes an edit link.
  // Keep both out of the excerpts even when their surrounding source paragraphs change.
  const proposal = context.sourceLibrary['docs/02-round-1-proposal/BriefReady_Round1_Crashout.md'];
  const brand = context.sourceLibrary['branding/README.md'];
  assert.equal(proposal.coverage, 'excerpt');
  assert.equal(brand.coverage, 'excerpt');
  assert.ok(!/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/iu.test(proposal.text ?? ''), 'The proposal excerpt includes a contact address');
  assert.ok(!/canva\.com\/d\//iu.test(brand.text ?? ''), 'The brand excerpt includes an editing link');
});
