'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sortAssignments, groupAssignments, getPriority, isOverdue, searchAssignments } = require('../public/js/assignment-view');
const items = [
  { id: '1', title: 'Later', course: 'SSW 555', dueDate: '2027-01-01' },
  { id: '2', title: 'Earlier', course: ' ssw   555 ', dueDate: '2026-12-31' },
  { id: '3', title: 'Other class', course: 'CS 546', dueDate: '2026-11-01' }
];
test('sorts dates across months and years in either direction without changing source order', () => {
  assert.deepEqual(sortAssignments(items).map(a => a.id), ['3', '2', '1']);
  assert.deepEqual(sortAssignments(items, 'desc').map(a => a.id), ['1', '2', '3']);
  assert.deepEqual(items.map(a => a.id), ['1', '2', '3']);
});
test('groups course spelling variants together and sorts each course independently', () => {
  const groups = groupAssignments(items);
  assert.deepEqual(groups.map(g => g.course), ['CS 546', 'SSW 555']);
  assert.deepEqual(groups[1].assignments.map(a => a.id), ['2', '1']);
  assert.deepEqual(groupAssignments(items, 'desc')[1].assignments.map(a => a.id), ['1', '2']);
});
test('regroups a changed course and removes empty courses after deletion', () => {
  const moved = items.map(a => ({ ...a, course: 'CS 546' }));
  assert.equal(groupAssignments(moved).length, 1);
  assert.deepEqual(groupAssignments([]), []);
  assert.deepEqual(sortAssignments([]), []);
});
test('equal due dates use a stable title/id order', () => {
  const same = items.map(a => ({ ...a, dueDate: '2026-11-01' }));
  assert.deepEqual(sortAssignments(same).map(a => a.id), ['2', '1', '3']);
  assert.deepEqual(sortAssignments(same, 'desc').map(a => a.id), ['2', '1', '3']);
});
test('returns the correct priority for valid priority levels', () => {
    assert.equal(getPriority({ priority: 'High' }), 'High');
    assert.equal(getPriority({ priority: 'Medium' }), 'Medium');
    assert.equal(getPriority({ priority: 'Low' }), 'Low');
});

test('defaults missing assignment priority to Medium', () => {
    assert.equal(getPriority({}), 'Medium');
});

test('defaults invalid assignment priority to Medium', () => {
    assert.equal(getPriority({ priority: 'Urgent' }), 'Medium');
    assert.equal(getPriority({ priority: '' }), 'Medium');
    assert.equal(getPriority({ priority: null }), 'Medium');
});
test('incomplete assignments with past due dates are overdue', () => {
  const assignment = {
    dueDate: '2026-11-29',
    completed: false
  };

  assert.equal(isOverdue(assignment, '2026-11-30'), true);
});
test('assignments due today are not overdue', () => {
  const assignment = {
    dueDate: '2026-11-30',
    completed: false
  };

  assert.equal(isOverdue(assignment, '2026-11-30'), false);
});
test('assignments with future due dates are not overdue', () => {
  const assignment = {
    dueDate: '2026-12-01',
    completed: false
  };

  assert.equal(isOverdue(assignment, '2026-11-30'), false);
});
test('completed assignments are not overdue', () => {
  const assignment = {
    dueDate: '2026-11-29',
    completed: true
  };

  assert.equal(isOverdue(assignment, '2026-11-30'), false);
});
test('overdue status changes when an assignment is completed or uncompleted', () => {
  const assignment = {
    dueDate: '2026-11-29',
    completed: false
  };

  assert.equal(isOverdue(assignment, '2026-11-30'), true);

  assignment.completed = true;

  assert.equal(isOverdue(assignment, '2026-11-30'), false);

  assignment.completed = false;

  assert.equal(isOverdue(assignment, '2026-11-30'), true);
});
test('overdue status changes when the due date is edited', () => {
  const assignment = {
    dueDate: '2026-11-29',
    completed: false
  };

  assert.equal(isOverdue(assignment, '2026-11-30'), true);

  assignment.dueDate = '2026-12-05';

  assert.equal(isOverdue(assignment, '2026-11-30'), false);
});
test('correctly identifies overdue assignments across calendar years', () => {
  const assignment = {
    dueDate: '2026-12-31',
    completed: false
  };

  assert.equal(isOverdue(assignment, '2027-01-01'), true);
  assert.equal(isOverdue(assignment, '2026-12-30'), false);
});
// US13: Search Assignments

const searchItems = [
    {
        id: 'search-1',
        title: 'Math Homework',
        course: 'Calculus',
        dueDate: '2026-12-05',
        completed: false
    },
    {
        id: 'search-2',
        title: 'Agile Sprint Report',
        course: 'SSW 555',
        dueDate: '2026-12-03',
        completed: false
    },
    {
        id: 'search-3',
        title: 'Programming Homework',
        course: 'Computer Science',
        dueDate: '2026-12-02',
        completed: true
    }
];

test('search finds an assignment by its full title', () => {
    const results = searchAssignments(searchItems, 'Math Homework');

    assert.deepEqual(results, [searchItems[0]]);
});

test('search supports partial title matches', () => {
    const results = searchAssignments(searchItems, 'Homework');

    assert.deepEqual(results, [
        searchItems[0],
        searchItems[2]
    ]);
});

test('search is case-insensitive', () => {
    const results = searchAssignments(searchItems, 'aGiLe');

    assert.deepEqual(results, [searchItems[1]]);
});

test('search ignores leading and trailing whitespace', () => {
    const results = searchAssignments(searchItems, '  Math  ');

    assert.deepEqual(results, [searchItems[0]]);
});

test('empty search returns all assignments', () => {
    const results = searchAssignments(searchItems, '');

    assert.deepEqual(results, searchItems);
});

test('search returns no assignments when nothing matches', () => {
    const results = searchAssignments(searchItems, 'Biology');

    assert.deepEqual(results, []);
});

test('search does not modify the original assignments', () => {
    const original = JSON.stringify(searchItems);

    searchAssignments(searchItems, 'Homework');

    assert.equal(JSON.stringify(searchItems), original);
});

test('search results can be sorted by due date', () => {
    const results = searchAssignments(searchItems, 'Homework');
    const sorted = sortAssignments(results, 'asc');

    assert.deepEqual(sorted, [
        searchItems[2],
        searchItems[0]
    ]);
});

test('search results can be grouped by course', () => {
    const results = searchAssignments(searchItems, 'Homework');
    const groups = groupAssignments(results);

    assert.deepEqual(
        groups.map(group => group.course),
        ['Calculus', 'Computer Science']
    );
});