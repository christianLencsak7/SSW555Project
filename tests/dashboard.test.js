'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { browser, descendants, byLabel } = require('./helpers/browser');
const sample = { title: 'Sprint report', course: 'SSW 555', dueDate: '2026-12-28',
  priority: 'High', description: 'Demo notes' };

test('static preview can create and update assignments when randomUUID is unavailable', async () => {
  const { webcrypto } = require('node:crypto');
  const app = await browser([], {
    crypto: { getRandomValues: bytes => webcrypto.getRandomValues(bytes) }
  });
  await app.submit(sample);
  assert.equal(app.get('form-error').hidden, true, app.get('form-error').textContent);
  await app.get('add-top').fire('click');
  await app.submit({ ...sample, title: 'Second report' });
  const saved = app.saved();
  assert.equal(saved.length, 2);
  assert.notEqual(saved[0].id, saved[1].id);
  for (const assignment of saved) assert.match(assignment.id, /^[a-f0-9]{32}$/);
  const check = byLabel(app.get('assignment-list'), 'Mark Sprint report as completed');
  check.checked = true;
  await check.fire('change');
  assert.equal(app.saved().find(a => a.title === 'Sprint report').completed, true);
  assert.equal(app.saved().find(a => a.title === 'Second report').completed, false);
});

test('US15 reminder notifications update after create, edit, complete, undo and delete', async () => {
  const app = await browser();
  const list = app.get('reminder-list');
  assert.equal(app.get('reminder-empty').hidden, false);
  await app.submit(sample);
  assert.equal(list.children.length, 1);
  assert.ok(list.textContent.includes('Due today'));
  assert.ok(list.textContent.includes('Sprint report'));
  assert.equal(app.get('reminder-empty').hidden, true);
  const assignments = app.get('assignment-list');
  await byLabel(assignments, 'Edit Sprint report').fire('click');
  await app.submit({ dueDate: '2026-12-31' });
  assert.ok(list.textContent.includes('Due in 3 days'));
  await byLabel(assignments, 'Edit Sprint report').fire('click');
  await app.submit({ dueDate: '2027-01-01' });
  assert.equal(list.children.length, 0);
  assert.equal(app.get('reminder-empty').hidden, false);
  await byLabel(assignments, 'Edit Sprint report').fire('click');
  await app.submit({ dueDate: '2026-12-28' });
  const check = byLabel(assignments, 'Mark Sprint report as completed');
  check.checked = true;
  await check.fire('change');
  assert.equal(list.children.length, 0);
  await app.get('toast').children.find(node => node.tagName === 'button').fire('click');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(list.children.length, 1);
  await byLabel(assignments, 'Delete Sprint report').fire('click');
  await app.get('confirm-delete').fire('click');
  assert.equal(list.children.length, 0);
  assert.equal(app.get('reminder-empty').hidden, false);
});

test('US15 reminders render all urgency labels and ignore search while excluding completed and overdue', async () => {
  const app = await browser([
    ...['2026-12-31', '2026-12-30', '2026-12-29', '2026-12-28'].map((dueDate, id) =>
      ({ ...sample, dueDate, id: String(id) })),
    { ...sample, id: 'outside', dueDate: '2027-01-01' },
    { ...sample, id: 'past', dueDate: '2026-12-27' },
    { ...sample, id: 'done', completed: true }
  ]);
  app.get('assignment-search').value = 'No match';
  await app.get('assignment-search').fire('input');
  const list = app.get('reminder-list');
  assert.equal(list.children.length, 4);
  assert.equal(app.get('reminder-count').textContent, '4');
  assert.deepEqual(list.children.map(row => descendants(row).find(node =>
    node.className.includes('reminder-label')).textContent),
  ['Due today', 'Due tomorrow', 'Due in 2 days', 'Due in 3 days']);
});

test('US14 statistics and accessible progress update after creation, completion, undo and deletion', async () => {
  const app = await browser();
  const progress = app.get('completion-progress');
  assert.equal(progress.tagName, 'progress');
  assert.equal(progress.attributes['aria-labelledby'], 'completion-label');
  assert.equal(progress.attributes.max, '100');
  function check(total, done, percent) {
    assert.equal(app.get('total-count').textContent, String(total));
    assert.equal(app.get('done-count').textContent, String(done));
    assert.equal(app.get('todo-count').textContent, String(total - done));
    assert.equal(app.get('completion-percentage').textContent, percent + '%');
    assert.equal(progress.value, percent);
  }
  check(0, 0, 0);
  await app.submit(sample);
  check(1, 0, 0);
  const assignments = app.get('assignment-list');
  const checkbox = byLabel(assignments, 'Mark Sprint report as completed');
  checkbox.checked = true;
  await checkbox.fire('change');
  check(1, 1, 100);
  await app.get('add-top').fire('click');
  await app.submit({ ...sample, title: 'Other report' });
  check(2, 1, 50);
  await byLabel(assignments, 'Edit Other report').fire('click');
  await app.submit({ title: 'Edited report' });
  check(2, 1, 50);
  const completed = byLabel(assignments, 'Mark Sprint report as incomplete');
  completed.checked = false;
  await completed.fire('change');
  check(2, 0, 0);
  await app.get('toast').children.find(node => node.tagName === 'button').fire('click');
  await new Promise(resolve => setImmediate(resolve));
  check(2, 1, 50);
  await byLabel(assignments, 'Delete Edited report').fire('click');
  await app.get('confirm-delete').fire('click');
  check(1, 1, 100);
  await byLabel(assignments, 'Delete Sprint report').fire('click');
  await app.get('confirm-delete').fire('click');
  check(0, 0, 0);
});

test('US14 completion percentage and counts ignore active title search', async () => {
  const app = await browser([
    { ...sample, id: 'done', title: 'Finished', completed: true },
    { ...sample, id: 'todo', title: 'Pending', completed: false }
  ]);
  for (const query of ['Finished', 'Pending', 'No match']) {
    app.get('assignment-search').value = query;
    await app.get('assignment-search').fire('input');
    assert.equal(app.get('total-count').textContent, '2');
    assert.equal(app.get('done-count').textContent, '1');
    assert.equal(app.get('todo-count').textContent, '1');
    assert.equal(app.get('completion-percentage').textContent, '50%');
    assert.equal(app.get('completion-progress').value, 50);
  }
});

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
