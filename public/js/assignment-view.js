'use strict';

// Shared with Node tests; runs directly in the browser without a build step.
(function (root) {
  const courseName = value => value.trim().replace(/\s+/g, ' ');
  function sortAssignments(items, direction = 'asc') {
    return [...items].sort((a, b) => {
      const dateOrder = a.dueDate.localeCompare(b.dueDate);
      return (direction === 'desc' ? -dateOrder : dateOrder) ||
        a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
    });
  }
  function groupAssignments(items, direction = 'asc') {
    const groups = new Map();
    for (const assignment of items) {
      const name = courseName(assignment.course);
      const key = name.toLowerCase();
      if (!groups.has(key)) groups.set(key, { course: name, assignments: [] });
      groups.get(key).assignments.push(assignment);
    }
    return [...groups.values()].sort((a, b) => a.course.localeCompare(b.course))
      .map(group => ({ ...group, assignments: sortAssignments(group.assignments, direction) }));
  }
  function getPriority(assignment) {
    return ['High', 'Medium', 'Low'].includes(assignment.priority)
        ? assignment.priority
        : 'Medium';
}
function localDate(now = new Date()) {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function daysUntil(dueDate, today = localDate()) {
  // Compare calendar dates on a UTC scale, not elapsed local hours (DST).
  // Today is obtained locally; neither date is converted from local time to UTC.
  return (Date.parse(dueDate + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000;
}
function dueWithin(items, days, today) {
  return sortAssignments(items.filter(assignment => {
    const remaining = daysUntil(assignment.dueDate, today);
    return !assignment.completed && remaining >= 0 && remaining <= days;
  }));
}
function getUpcomingAssignments(items, today = localDate()) {
  return dueWithin(items, 7, today);
}
function getCompletionStats(items) {
  const total = items.length;
  const completed = items.filter(assignment => assignment.completed).length;
  return { total, completed, incomplete: total - completed,
    percentage: total === 0 ? 0 : Math.round(completed / total * 100) };
}
function getDeadlineReminders(items, today = localDate()) {
  return dueWithin(items, 3, today).map(assignment => {
    const daysRemaining = daysUntil(assignment.dueDate, today);
    const label = daysRemaining === 0 ? 'Due today'
      : daysRemaining === 1 ? 'Due tomorrow' : `Due in ${daysRemaining} days`;
    return { assignment, daysRemaining, label };
  });
}
function isOverdue(assignment, today = localDate()) {
  return !assignment.completed && assignment.dueDate < today;
}
function searchAssignments(items, query = '') {
    const normalizedQuery = query.trim().toLowerCase();

    return items.filter(assignment =>
        assignment.title.toLowerCase().includes(normalizedQuery)
    );
}
const view = {
    courseName,
    sortAssignments,
    groupAssignments,
    getPriority,
    isOverdue,
    searchAssignments,
    localDate,
    daysUntil,
    getUpcomingAssignments,
    getCompletionStats,
    getDeadlineReminders
};
if (typeof module !== 'undefined' && module.exports) module.exports = view;
  else root.AssignmentView = view;
})(globalThis);
