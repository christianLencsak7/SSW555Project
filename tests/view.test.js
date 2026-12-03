'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sortAssignments, groupAssignments, getPriority, isOverdue, searchAssignments } = require('../public/js/assignment-view');
const view = require('../public/js/assignment-view');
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

// US11: Today through seven calendar days ahead, inclusive.
const deadline = (id, dueDate, completed = false) => ({
  id, title: id, dueDate, completed, course: 'SSW 555', priority: 'High'
});

// US14: Overall completion statistics.
test('completion statistics return zero counts and zero percent for no assignments', () => {
  assert.deepEqual(view.getCompletionStats([]), { total: 0, incomplete: 0, completed: 0, percentage: 0 });
});

test('completion statistics cover none, partial and full completion with rounded percentages', () => {
  const assignments = [deadline('a', '2026-12-28'), deadline('b', '2026-12-29'), deadline('c', '2026-12-30')];
  assert.deepEqual(view.getCompletionStats(assignments), { total: 3, incomplete: 3, completed: 0, percentage: 0 });
  assignments[0].completed = true;
  const before = JSON.stringify(assignments);
  assert.deepEqual(view.getCompletionStats(assignments), { total: 3, incomplete: 2, completed: 1, percentage: 33 });
  assert.equal(JSON.stringify(assignments), before);
  assignments[1].completed = true;
  assert.equal(view.getCompletionStats(assignments).percentage, 67);
  assignments[2].completed = true;
  assert.deepEqual(view.getCompletionStats(assignments), { total: 3, incomplete: 0, completed: 3, percentage: 100 });
  assignments[0].completed = false;
  assert.equal(view.getCompletionStats(assignments).percentage, 67);
});

// US15: Today through three days ahead, inclusive.
test('deadline reminders sort and distinguish today, tomorrow, two days and three days', () => {
  const assignments = [
    deadline('three', '2027-01-02'), deadline('tomorrow', '2026-12-31'),
    deadline('two', '2027-01-01'), deadline('today', '2026-12-30'),
    deadline('overdue', '2026-12-29'), deadline('outside', '2027-01-03'),
    deadline('completed', '2026-12-30', true)
  ];
  const before = JSON.stringify(assignments);
  const reminders = view.getDeadlineReminders(assignments, '2026-12-30');
  assert.deepEqual(reminders.map(r => [r.assignment.id, r.daysRemaining, r.label]), [
    ['today', 0, 'Due today'], ['tomorrow', 1, 'Due tomorrow'],
    ['two', 2, 'Due in 2 days'], ['three', 3, 'Due in 3 days']
  ]);
  assert.equal(JSON.stringify(assignments), before);
});

test('deadline reminders handle empty, completed and overdue lists', () => {
  assert.deepEqual(view.getDeadlineReminders([], '2026-12-30'), []);
  assert.deepEqual(view.getDeadlineReminders([
    deadline('done', '2026-12-30', true), deadline('late', '2026-12-29')
  ], '2026-12-30'), []);
});

test('deadline reminders follow date edits and completion changes', () => {
  const assignment = deadline('edit', '2026-12-31');
  assert.equal(view.getDeadlineReminders([assignment], '2026-12-30')[0].label, 'Due tomorrow');
  assignment.completed = true;
  assert.deepEqual(view.getDeadlineReminders([assignment], '2026-12-30'), []);
  assignment.completed = false;
  assignment.dueDate = '2027-01-02';
  assert.equal(view.getDeadlineReminders([assignment], '2026-12-30')[0].label, 'Due in 3 days');
  assignment.dueDate = '2027-01-03';
  assert.deepEqual(view.getDeadlineReminders([assignment], '2026-12-30'), []);
});

test('reminder boundaries cross month ends, leap days and daylight saving dates', () => {
  for (const [today, last, outside] of [
    ['2028-02-28', '2028-03-02', '2028-03-03'],
    ['2027-02-28', '2027-03-03', '2027-03-04'],
    ['2026-03-07', '2026-03-10', '2026-03-11'],
    ['2026-10-31', '2026-11-03', '2026-11-04']
  ]) {
    const reminders = view.getDeadlineReminders([deadline('last', last), deadline('outside', outside)], today);
    assert.deepEqual(reminders.map(r => r.assignment.id), ['last']);
    assert.equal(reminders[0].daysRemaining, 3);
  }
});

test('upcoming deadlines include today and day seven, exclude overdue, day eight, and completed', () => {
  const assignments = [
    deadline('last', '2027-01-04'), deadline('overdue', '2026-12-27'),
    deadline('outside', '2027-01-05'), deadline('today', '2026-12-28'),
    deadline('done', '2026-12-29', true), deadline('next', '2026-12-29')
  ];
  const before = JSON.stringify(assignments);
  assert.deepEqual(view.getUpcomingAssignments(assignments, '2026-12-28').map(a => a.id),
    ['today', 'next', 'last']);
  assert.equal(JSON.stringify(assignments), before);
});

test('upcoming deadlines handle empty and entirely excluded lists', () => {
  assert.deepEqual(view.getUpcomingAssignments([], '2026-12-28'), []);
  assert.deepEqual(view.getUpcomingAssignments([
    deadline('past', '2026-12-27'), deadline('done', '2026-12-28', true)
  ], '2026-12-28'), []);
});

test('upcoming deadlines cross leap days and month boundaries', () => {
  assert.deepEqual(view.getUpcomingAssignments([
    deadline('outside', '2028-03-07'), deadline('edge', '2028-03-06'),
    deadline('leap', '2028-02-29')
  ], '2028-02-28').map(a => a.id), ['leap', 'edge']);
});

test('upcoming deadlines use deterministic title/id ordering for equal dates', () => {
  const assignments = [deadline('b', '2026-12-28'), deadline('a', '2026-12-28')];
  assert.deepEqual(view.getUpcomingAssignments(assignments, '2026-12-28').map(a => a.id), ['a', 'b']);
});

test('local date and deadline windows respect timezones and daylight saving changes', () => {
  const { execFileSync } = require('node:child_process');
  const modulePath = require.resolve('../public/js/assignment-view');
  for (const [tz, expected] of [['America/New_York', '2026-12-31'], ['Asia/Tokyo', '2027-01-01']]) {
    const output = execFileSync(process.execPath, ['-e', `
      const assert = require('node:assert/strict');
      const view = require(${JSON.stringify(modulePath)});
      assert.equal(view.localDate(new Date('2027-01-01T02:00:00Z')), '${expected}');
      for (const [today, edge, outside] of [
        ['2026-03-07', '2026-03-14', '2026-03-15'],
        ['2026-10-31', '2026-11-07', '2026-11-08']
      ]) {
        const items = [edge, outside].map(dueDate => ({ id: dueDate, title: dueDate, dueDate }));
        assert.deepEqual(view.getUpcomingAssignments(items, today).map(a => a.dueDate), [edge]);
      }
      console.log('ok');
    `], { env: { ...process.env, TZ: tz }, encoding: 'utf8' });
    assert.equal(output.trim(), 'ok');
  }
});
