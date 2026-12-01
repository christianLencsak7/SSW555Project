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
function isOverdue(assignment, today) {
  if (today === undefined) {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    today = `${year}-${month}-${day}`;
  }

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
    searchAssignments
};
if (typeof module !== 'undefined' && module.exports) module.exports = view;
  else root.AssignmentView = view;
})(globalThis);
