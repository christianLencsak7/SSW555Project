# Assignment Tracker | SSW 555 Sprint 4

A responsive student assignment tracker built with HTML, CSS, vanilla JavaScript, and Node.js built-in modules. Version 1.3.0 includes all four sprints. No npm install, build step, or third-party runtime dependencies are required.

## Setup and run

1. Install Node.js 18 or newer and clone this repository (or open your existing checkout).
2. Open a terminal in the repository folder.
3. Run `npm start` (or `node server.js`). In PowerShell, use `npm.cmd start` if script execution policy blocks `npm`.
4. Open http://localhost:3000 in a modern browser.
5. Stop the server with Ctrl+C. Your assignments remain available on the next start.

Use `PORT` to change the default port and `DATA_FILE` to select a different absolute storage path. For example, in PowerShell:

```powershell
$env:PORT = '3001'
$env:DATA_FILE = Join-Path (Get-Location) 'data/demo-assignments.json'
npm.cmd start
```

This runs an independent demo dataset at http://localhost:3001. Reuse the same environment variables when restarting. In that terminal, `Remove-Item Env:PORT, Env:DATA_FILE` restores the defaults after stopping the server.

## Features across four sprints

| Sprint | Delivered behavior |
| --- | --- |
| 1: Core assignment management | Create, view, edit, complete/uncomplete, undo a completion change, and delete with confirmation. Title, course, due date, optional description, dashboard counts, form validation, and responsive layout. |
| 2: Organization and persistence | US6 course tags, suggestions, and grouping; US7 earliest/latest due-date sorting; sprint-backlog US8 JSON persistence across refreshes and server restarts. |
| 3: Visibility and search | US9 overdue highlighting; US10 High/Medium/Low priority with validation and a Medium default; US12 persistence compatibility for older records and priority updates; US13 case-insensitive title search and a no-results state. |
| 4: Productivity and deadlines | US11 upcoming deadlines dashboard; US14 overall completion percentage and accessible progress bar; US15 in-app deadline reminders. |

Course grouping ignores capitalization and repeated spaces. Groups are alphabetical; due-date sorting works within each group or across the combined list when grouping is off. Equal dates sort by title, then ID. Search matches full or partial titles and ignores surrounding whitespace. Grouping, sort direction, and search reset when the page reloads.

### Sprint 4 behavior

- **US11 — Upcoming deadlines:** Shows every incomplete assignment due from today through **seven calendar days ahead, inclusive** (offsets 0–7), earliest first. Each entry displays title, course, local due date, and priority. Completed and overdue assignments are excluded. An empty state appears when nothing qualifies. Related issues: #30, #42, #43, #44.
- **US14 — Completion statistics:** Keeps total, to-do, and completed counts and adds a native, labelled progress bar. The percentage is `round(completed / total * 100)`; an empty list shows 0%. Statistics always use **all assignments**, even during title search. Related issues: #33, #51, #52, #53.
- **US15 — Deadline reminders:** Displays in-app notifications for incomplete assignments due today through **three calendar days ahead, inclusive** (offsets 0–3). Labels distinguish “Due today,” “Due tomorrow,” “Due in 2 days,” and “Due in 3 days.” Completed, overdue, and later assignments are excluded. An empty state appears when nothing qualifies. Related issues: #34, #54, #55, #56, #57.

All three components refresh on initial load and after successful creation, editing, deletion, completion, and undo. Upcoming deadlines and reminders also use the full dataset regardless of list controls. Today comes from the browser's local calendar; date-only comparisons handle month/year boundaries, leap days, and daylight saving changes without treating a calendar day as elapsed local hours. An assignment due today is not overdue.

Reminders are part of the page, not browser push, email, or background notifications. A page left open overnight recalculates dates on the next render (for example, a search, data change, or reload). Changes made in another browser require a reload to fetch the latest data.

### Backlog discrepancy: course/status filters

**Course filtering and completion-status filtering are not implemented.** The current controls provide title search, course grouping, and due-date sorting; grouping is not filtering. The earlier README records persistence as **US8 in the Sprint 2 backlog** and **US12 in the product backlog**, while product-backlog US8 describes course/status filtering. Sprint 3 also labels persistence compatibility US12. These numbering differences do not mean the filters were delivered. Filtering remains separate backlog work and was not added to Sprint 4.

The linked Sprint 4 issues remain open for manual verification; commit messages reference them without closing keywords.

## Architecture and saved data

| File | Responsibility |
| --- | --- |
| `server.js` | Existing HTTP server, input validation, CRUD API, and JSON persistence. Unchanged in Sprint 4. |
| `public/js/assignment-view.js` | Reusable course grouping, sorting, search, local-date comparison, upcoming-deadline filtering, reminders, and completion statistics. Shared by the browser and Node tests. |
| `public/js/script.js` | Existing API/preview access, form and action handlers, and dynamic rendering of lists and dashboard components. |
| `public/index.html` | Accessible page structure, dashboard sections, assignment controls, and dialogs. |
| `public/css/style.css` | Existing visual design plus responsive deadline cards and progress styling. |
| `tests/` | Node test runner tests for API, persistence, view logic, and UI event/render integration. |

The server creates `data/assignments.json` on the first successful change. It is excluded from Git. Refreshing, closing the browser, or restarting Node preserves assignments. All browsers connected to one server share its data.

Writes use a temporary file followed by replacement of the saved snapshot. A failed save returns an error and preserves the previous in-memory state. Invalid or unreadable saved data stops startup rather than silently resetting it; back up and correct or restore that file before restarting. Run only one server process per data file. This is a local, single-server application without accounts or concurrent server coordination. Back up saved data separately.

### API routes

| Method and route | Behavior |
| --- | --- |
| `GET /api/assignments` | List assignments. |
| `POST /api/assignments` | Create an assignment. |
| `PUT /api/assignments/:id` | Edit assignment details. |
| `PATCH /api/assignments/:id` | Set `{ "completed": true }` or `{ "completed": false }`. |
| `DELETE /api/assignments/:id` | Delete an assignment. |

Assignments contain `id`, `title`, `dueDate` (`YYYY-MM-DD`), `course`, `description`, `priority`, `completed`, `createdAt`, and `updatedAt`. The server validates input; older records without priority load as Medium.

### VS Code Live Server preview

Open `public/index.html` with Live Server on ports 5500–5503, or open the file directly. This mode uses browser localStorage under the preserved `ssw555-sprint1-preview` key. Preview data is separate from Node's JSON data and is not transferred between modes. Use `npm start` for the final backend/persistence demonstration.

If an older checkout reports `crypto.randomUUID is not a function` when creating an assignment, update the checkout and hard-refresh (Ctrl+F5). The preview now falls back to `crypto.getRandomValues` when `randomUUID` is unavailable, such as on an HTTP network address. To use the full backend instead, start Node from the project folder with `npm start` and open http://localhost:3000; opening `index.html` with Live Server does not start Node.

## Automated testing and TDD

Run `npm test` (or `npm.cmd test` in PowerShell). Tests use temporary storage and do not touch your saved assignments. Node's test runner and persistence tests spawn child processes, so the environment must allow process creation.

- `tests/api.test.js`: CRUD, required fields, completion updates, priority defaults/validation, and HTML serving.
- `tests/persistence.test.js`: independent server restarts, legacy priority data, saved updates/deletions, invalid storage, and failed writes that preserve the prior state. Expected “Could not save assignments” messages come from intentional failure cases.
- `tests/view.test.js`: grouping, sorting, search, overdue logic, upcoming/reminder boundaries, exclusions, leap days, year transitions, timezone/DST handling, and empty/partial/full completion.
- `tests/dashboard.test.js`: runs the actual browser scripts with a small dependency-free DOM adapter (`tests/helpers/browser.js`), exercising create, edit, complete, undo, delete, search, rendering, empty states, and progress values. These are UI integration tests, not a replacement for real-browser layout and accessibility checks.

The current suite has **59 tests**, including a regression test for preview creation and completion when the browser does not expose `crypto.randomUUID`.

Sprint 4 followed a failing-test → implementation → passing-test cycle for each story:

| Stage | Expected failing tests before implementation | Passing tests after implementation |
| --- | ---: | ---: |
| Sprint 1–3 baseline | — | 41 |
| US11 | 7 | 48 |
| US14 | 4 | 52 |
| US15 | 6 | 58 |

## Manual acceptance checklist

Use a separate demo data file. Let **D** be today's local date when you test; use calendar offsets rather than fixed dates from an earlier recording. Leave GitHub issues open until these checks are manually accepted.

- [ ] Empty dataset: all counts and completion show zero, the progress bar is empty, and both deadline sections show their empty states.
- [ ] Create incomplete assignments due D−1, D, D+1, D+2, D+3, D+4, D+7, and D+8. Upcoming deadlines include only D through D+7, sorted earliest first; reminders include only D through D+3.
- [ ] Verify title, course, due date, priority, and each of the four reminder labels. D−1 is overdue in the main list; D is not.
- [ ] Mark a qualifying assignment complete: it leaves both relevant deadline sections and updates counts/percentage. Undo restores it and the previous statistics. Completed assignments with past due dates have no overdue marker.
- [ ] Edit a date from D+8 to D+3, then D+7, then D−1; verify each section includes/excludes it correctly. Edit title, course, and priority; displayed details update.
- [ ] Cancel a deletion and verify no change; confirm deletion and verify all affected lists/counts update. Delete the last qualifying item to verify empty states return.
- [ ] Verify 1 of 3 completed shows 33%, 2 of 3 shows 67%, all completed shows 100%, and zero assignments shows 0%.
- [ ] Search for one title, mixed-case partial text, and a nonexistent title. Main list results change; dashboard counts, percentage, upcoming list, and reminders stay based on all assignments.
- [ ] Group course names with different capitalization/spacing, use an existing-course suggestion, toggle grouping, and reverse sorting. Dashboard deadline order remains earliest first.
- [ ] Submit missing required fields and an invalid date; verify errors and no saved assignment. Cancel and reopen dialogs; verify normal editing still works.
- [ ] Refresh, close/reopen the browser, and restart Node with the same data file. Fields and completion status remain; deleted assignments do not return.
- [ ] Verify local dates near month/year boundaries and a leap day (automated tests also cover these and daylight saving changes).
- [ ] Check desktop, tablet, and a narrow phone viewport (about 375px): cards stack, long titles/course names wrap, and controls remain usable without horizontal scrolling.
- [ ] Navigate with Tab/Shift+Tab/Enter/Space and close dialogs with Escape. Check focus visibility, labelled checkboxes, reminder text beyond color, polite update announcements, and the labelled native progress value with a screen reader.
- [ ] Verify both application version labels show Sprint 4. Record any findings before closing related issues manually.

## Final product demo walkthrough (about 8–10 minutes)

### Prepare before recording

Start with a new demo data file using the setup example, so your real assignments stay separate. Use the browser's local date as D. If demonstrating on December 3, 2026, D+3 is December 6 and D+7 is December 10; on another day adjust every date.

Prepare these assignments through the UI, leaving all incomplete initially. Use the first two during the on-camera creation demonstration and prepare the remaining rows before recording if time is limited. The expected counts below assume exactly these eight assignments and no extras.

| Title | Course | Due | Priority |
| --- | --- | --- | --- |
| Sprint report | SSW 555 | D | High |
| Web lab | CS 546 | D+1 | Medium |
| Testing worksheet | SSW 555 | D+2 | Low |
| Team retrospective | SSW 555 | D+3 | High |
| Reading notes | CS 546 | D+4 | Low |
| Final presentation | SSW 555 | D+7 | High |
| Next week research | CS 546 | D+8 | Medium |
| Late reflection | SSW 555 | D−1 | Medium |

### Recording steps

1. **Introduce the product (30 seconds).** Show the Sprint 4 label. Explain that the app helps students organize assignments and track deadlines, and that it was developed over four Scrum sprints using HTML/CSS/JavaScript, Node, and JSON persistence.
2. **Sprint 1 — Create and manage (1–2 minutes).** Click New assignment. Briefly submit an empty form to show validation, then create Sprint report with a description and the table's fields. Create Web lab. Edit Sprint report's description and save. Show completion, the count change, and Undo within the toast's approximately five-second lifetime. Create a temporary “Delete demo” assignment, cancel its deletion once, then confirm deletion so it does not affect the final eight-item dataset.
3. **Sprint 2 — Organize (1 minute).** With all eight sample assignments present, show the two course groups and course suggestions. Change Testing worksheet's course to ` ssw   555 ` and show that it remains in the SSW 555 group. Toggle earliest/latest and grouping off/on to demonstrate global versus within-course sorting. Return to earliest first.
4. **Sprint 2 — Persist (45 seconds).** Refresh the page, then stop Node with Ctrl+C and restart with the same demo data file. Reload and show that the edited description, courses, and all eight assignments remain; Delete demo remains deleted.
5. **Sprint 3 — Priorities and overdue work (45 seconds).** Point to the High/Medium/Low badges. Edit Web lab from Medium to High and save. Show that Late reflection is overdue while Sprint report, due today, is not. Explain that older saved assignments without a priority load with Medium.
6. **Sprint 3 — Search (45 seconds).** Search `sPrInT` to demonstrate case-insensitive partial title matching. Search a nonexistent title to show the no-results message, then clear the search to restore the list. Describe course grouping accurately; course/status filters are separate backlog work.
7. **Sprint 4 — Upcoming deadlines (1 minute).** Show six upcoming assignments: D, D+1, D+2, D+3, D+4, and D+7. Point out title, course, date, priority, and chronological order. Explain why Late reflection and Next week research are excluded. Edit Next week research to D+7 to show it entering the dashboard, then restore D+8.
8. **Sprint 4 — Reminders (45 seconds).** Show four reminders: Sprint report “Due today,” Web lab “Due tomorrow,” Testing worksheet “Due in 2 days,” and Team retrospective “Due in 3 days.” Explain that D+4 is upcoming but outside the reminder window. Edit Team retrospective to D+4 to remove its reminder, then restore D+3.
9. **Sprint 4 — Progress and live updates (1 minute).** Complete Sprint report and Web lab: counts become total 8, to-do 6, completed 2, and progress becomes **25%**. Upcoming count becomes 4 and reminder count becomes 2. Search for just Sprint report and show the main list narrowing while overall progress stays 25%. Clear search; uncheck Web lab and show completion becomes **13%** (1/8 rounded), then use Undo to return to 25%.
10. **Empty states and responsiveness (45 seconds).** Mark the remaining assignments complete: show 100% and both deadline empty states. Narrow the window to show stacked cards and wrapping text. If you started recording from an empty demo dataset, refer back to its 0% state; otherwise use a separate empty demo file to demonstrate zero assignments without deleting your saved data.
11. **Testing and close (30 seconds).** Show `npm test` with all **59 tests passing**. Mention API/persistence regression coverage and calendar-boundary tests. State that US11, US14, and US15 have separate commits and that issue closure awaits manual acceptance.
