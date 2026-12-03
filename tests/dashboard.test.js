'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { browser, descendants, byLabel } = require('./helpers/browser');
const sample = { title: 'Sprint report', course: 'SSW 555', dueDate: '2026-12-28',
  priority: 'High', description: 'Demo notes' };

test('US11 upcoming dashboard renders fields and updates after create, edit, complete, undo and delete', async () => {
  const app = await browser();
  const list = app.get('upcoming-list');
  assert.equal(app.get('upcoming-empty').hidden, false);
  await app.submit(sample);
  assert.equal(list.children.length, 1);
  for (const text of ['Sprint report', 'SSW 555', 'High', '2026']) assert.ok(list.textContent.includes(text));
  assert.equal(descendants(list).find(node => node.tagName === 'time').dateTime, sample.dueDate);
  assert.equal(app.get('upcoming-empty').hidden, true);

  const assignments = app.get('assignment-list');
  await byLabel(assignments, 'Edit Sprint report').fire('click');
  await app.submit({ dueDate: '2027-01-05' });
  assert.equal(list.children.length, 0);
  await byLabel(assignments, 'Edit Sprint report').fire('click');
  await app.submit({ dueDate: '2027-01-04' });
  assert.equal(list.children.length, 1);

  const check = byLabel(assignments, 'Mark Sprint report as completed');
  check.checked = true;
  await check.fire('change');
  assert.equal(list.children.length, 0);
  // The toast's Undo callback starts an asynchronous request.
  await app.get('toast').children.find(node => node.tagName === 'button').fire('click');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(list.children.length, 1);

  await byLabel(assignments, 'Delete Sprint report').fire('click');
  await app.get('confirm-delete').fire('click');
  assert.equal(list.children.length, 0);
  assert.equal(app.get('upcoming-empty').hidden, false);
  assert.deepEqual(app.saved(), []);
});

test('US11 dashboard uses all assignments, sorted earliest first regardless of search and list controls', async () => {
  const app = await browser([
    { ...sample, id: 'later', title: 'Later', dueDate: '2027-01-04' },
    { ...sample, id: 'today', title: 'Today' },
    { ...sample, id: 'done', completed: true },
    { ...sample, id: 'past', dueDate: '2026-12-27' }
  ]);
  app.get('assignment-search').value = 'No match';
  await app.get('assignment-search').fire('input');
  await app.get('sort-toggle').fire('click');
  await app.get('group-toggle').fire('click');
  assert.equal(app.get('list-count').textContent, '0');
  assert.deepEqual(app.get('upcoming-list').children.map(node =>
    descendants(node).find(child => child.className === 'assignment-title').textContent), ['Today', 'Later']);
});
