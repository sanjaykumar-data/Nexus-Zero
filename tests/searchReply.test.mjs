import test from 'node:test';
import assert from 'node:assert/strict';
import { searchReply } from '../src/services/searchReply.ts';

const hits = [1, 2, 3, 4].map(pageNumber => ({
  chunk: { docName: 'Study.pdf', pageNumber, text: 'sample  text ' + 'x'.repeat(500) },
}));

test('empty searches never request generation', () => {
  for (const ready of [true, false]) assert.match(searchReply([], ready), /No matching/);
});

test('ready model gets nonempty searches', () => {
  assert.equal(searchReply(hits, true), null);
});

test('search mode returns bounded excerpts with page references', () => {
  const reply = searchReply(hits, false);
  assert.match(reply, /Study.pdf · Page 1\nsample text/);
  assert.match(reply, /Page 3/);
  assert.doesNotMatch(reply, /Page 4/);
  assert.equal(reply.match(/…/g).length, 3);
});
