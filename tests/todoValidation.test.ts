import assert from 'node:assert/strict';
import test from 'node:test';
import { DIRTY_DOZEN_PAYLOADS } from '../firestore.rules.test.ts';
import {
  sortOpenItems,
  validateDueDate,
  validateItemText,
  validateListName,
} from '../src/lib/validation.ts';
import { ITEM_TEXT_MAX_LENGTH, LIST_NAME_MAX_LENGTH } from '../src/types/todo.ts';

test('validateListName trims valid names and rejects empty or oversized names', () => {
  assert.equal(validateListName('  Work Tasks  '), 'Work Tasks');
  assert.equal(validateListName('a'.repeat(LIST_NAME_MAX_LENGTH)), 'a'.repeat(LIST_NAME_MAX_LENGTH));
  assert.throws(() => validateListName('   '), /Please enter a list name/);
  assert.throws(() => validateListName('x'.repeat(LIST_NAME_MAX_LENGTH + 1)), /characters or fewer/);
});

test('validateItemText trims valid text and enforces max length', () => {
  assert.equal(validateItemText('  Buy milk  '), 'Buy milk');
  assert.equal(validateItemText('x'.repeat(ITEM_TEXT_MAX_LENGTH)), 'x'.repeat(ITEM_TEXT_MAX_LENGTH));
  assert.throws(() => validateItemText(''), /Please enter a task description/);
  assert.throws(() => validateItemText('x'.repeat(ITEM_TEXT_MAX_LENGTH + 1)), /characters or fewer/);
});

test('validateDueDate accepts YYYY-MM-DD or blank and rejects malformed strings', () => {
  assert.equal(validateDueDate(undefined), undefined);
  assert.equal(validateDueDate('   '), undefined);
  assert.equal(validateDueDate(' 2026-12-31 '), '2026-12-31');
  assert.throws(() => validateDueDate('12/31/2026'), /YYYY-MM-DD/);
  assert.throws(() => validateDueDate('2026-1-5'), /YYYY-MM-DD/);
});

test('sortOpenItems respects explicit order and places unordered items after ordered ones', () => {
  const ts = (ms: number) => ({ toMillis: () => ms }) as never;
  const items = [
    { id: 'done', done: true, order: -100, createdAt: ts(5000) },
    { id: 'unordered-old', done: false, createdAt: ts(1000) },
    { id: 'ordered-second', done: false, order: 1000, createdAt: ts(2000) },
    { id: 'ordered-first', done: false, order: 0, createdAt: ts(1500) },
    { id: 'unordered-new', done: false, createdAt: ts(4000) },
  ];

  const sorted = sortOpenItems(items);
  assert.deepEqual(
    sorted.map((item) => item.id),
    ['ordered-first', 'ordered-second', 'unordered-new', 'unordered-old']
  );
});

test('Dirty Dozen security assertions cover all 12 adversarial payloads', () => {
  assert.equal(DIRTY_DOZEN_PAYLOADS.length, 12);
  for (const entry of DIRTY_DOZEN_PAYLOADS) {
    assert.equal(entry.expected, 'PERMISSION_DENIED');
    assert.ok(entry.name.length > 0);
    assert.ok(entry.path.length > 0);
  }
});
