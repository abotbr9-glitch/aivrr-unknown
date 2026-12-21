import test from 'node:test';
import assert from 'node:assert/strict';
// Mirrors src/lib/logic.ts rules (kept dependency-free for node --test).
const normalizeAnswer = (s) => s.trim().toUpperCase().replace(/\s+/g, ' ');
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

test('answer normalization', () => {
  assert.equal(normalizeAnswer('  north   archive '), 'NORTH ARCHIVE');
  assert.equal(normalizeAnswer('214'), '214');
});
test('email validation', () => {
  assert.ok(validEmail('a@b.co'));
  assert.ok(!validEmail('a@b'));
  assert.ok(!validEmail('a b@c.co'));
});
