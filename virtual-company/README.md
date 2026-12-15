# Northstar Systems virtual company

Northstar Systems is a fictional organization represented by local files. The
workspace contains a 30-person roster, employee profiles, policies, schemas,
and a Node.js CLI for inspecting and recording limited workflow data.

## Implementation status

The Phase 1 company foundation is complete. Some record-management commands
exist, but the complete autonomous organization described in the original
requirements is **not implemented yet**. See
[IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) for the itemized **Done**,
**Pending**, and **Not started** checklist. Employee spawning, runtime
permission enforcement, message delivery, full task collaboration, meetings,
executive delegation, and Phase 5 automation are not operational.

No employee has been spawned. No provider is configured. A saved task, message,
meeting proposal, report request, or CEO request is only a local record and is
not proof that work was performed or that a message was delivered.

## Requirements and implementation records

- `COMPANY.md`: fictional company identity, purpose, ownership, and principles.
- `ORGANIZATION.md`: reporting chart and complete employee directory.
- `COMPANY_MEMORY.md`: company memory policy and initial state.
- `config/employees.json`: canonical structured roster, IDs, reporting lines,
  responsibilities, authority, goals, and role-relevant references.
- `config/company.yaml`: company settings and supported task-status vocabulary.
- `config/permissions.yaml`: intended access and approval policy. It is
  **declarative only**; runtime authorization is **not implemented yet**.
- `config/policies.yaml`: privacy, recordkeeping, and reserved-action rules.
- `config/agent-runtime.yaml`: observed runtime/provider availability and
  limitations; it contains no credentials.
- `system/schemas/`: task, message, and meeting JSON Schemas.
- `tasks/TASK-TEMPLATE.json` and `communication/templates/message.md`:
  record templates.
- `executive/` and `departments/`: individual employee directories. Every
  profile has `AGENT.md`, `IDENTITY.md`, `ROLE.md`, `MEMORY.md`, `GOALS.md`,
  `TASKS.md`, `KNOWLEDGE.md`, and personal work folders.
- `departments/<department>/MEMORY.md`: department memory starting state.
- `shared/meetings/templates/`: agenda, participant, transcript, minutes, and
  action-item templates.
- `system/implementation-state.md`: capability and phase summary.
- `IMPLEMENTATION_STATUS.md`: detailed progress and unfinished requirements.

Local JSON/Markdown files are the source of truth. No database or external
service is required for the implemented features.

## CLI

Run commands from this directory. Node.js is the only CLI dependency.

### Read-only inspection

```bash
node company.mjs status
node company.mjs employees list
node company.mjs employee show EMP-008
node company.mjs departments list
node company.mjs org chart
node company.mjs validate
```

`validate` checks roster size and IDs, employee files and directories, manager
references, hierarchy cycles, department memories, and required company
documents. It does not validate every YAML semantic, enforce authorization, or
certify runtime behavior.

### File-backed workflow records

These commands modify local files. They do not spawn employees, deliver
messages, execute business work, or trigger external side effects.

```bash
node company.mjs employee spawn EMP-008

node company.mjs task create \
  --title "Prepare a backend review" \
  --assignee EMP-009 \
  --reviewer EMP-008 \
  --priority normal
node company.mjs task list
node company.mjs task assign TASK-0001 EMP-009
node company.mjs task transition TASK-0001 IN_PROGRESS
node company.mjs task review TASK-0001 reject

node company.mjs message send EMP-009 "Please prepare the review"
node company.mjs message list
node company.mjs meeting schedule "Engineering review"
node company.mjs reports daily
node company.mjs reports weekly
node company.mjs memory search deployment
node company.mjs ceo ask "Summarize the engineering status"
node company.mjs ask CTO "Review the architecture"
node company.mjs shutdown
```

Command behavior and limits:

| Command | Current behavior | Not implemented yet |
|---|---|---|
| `employee spawn` | Loads the employee's seven profile files and writes an activation audit record. | Real spawn, session, resume, shared-context loading, and permission enforcement. |
| `task create/list/assign/transition/review` | Writes and moves JSON task records; task IDs span all task folders. Review refuses approval with no deliverables recorded. | The CLI has no deliverable-submission command, so approval requires manually adding deliverable references to the JSON task. Employee-side acceptance, clarification/blocker workflow, dependency/deadline enforcement, artifact verification, manager-scope authorization. |
| `message send/list` | Stores a message record in `communication/messages/`. | Inbox delivery, employee replies, channels, read-state workflow, external delivery. |
| `meeting schedule` | Creates a schema-shaped `proposed` record and copies the five meeting templates into its directory. | Scheduling participants/time, agenda completion, live participation, minutes and action-item completion, access checks. |
| `reports daily/weekly` | Creates a report record with no evidence. | Gathering evidence, report generation, recurrence, delivery. |
| `memory search` | Case-insensitive substring search across `COMPANY_MEMORY.md`, `ORGANIZATION.md`, and `COMPANY.md`. | Search across employee/department knowledge with permissions, ranking, or memory consolidation. |
| `ceo ask` | Records a request addressed to the CEO employee ID. | CEO response, department consultation, delegation, report synthesis, Founder approval workflow. |
| `ask` | Resolves a title/alias and reports that runtime routing is unavailable. | Request recording and employee response. |
| `shutdown` | Writes an audit record; no agent processes are managed. | Runtime process termination or session cleanup. |

Task statuses are `CREATED`, `ASSIGNED`, `ACCEPTED`, `IN_PROGRESS`, `BLOCKED`,
`IN_REVIEW`, `COMPLETED`, and `CANCELLED`. The CLI prevents direct transition
to `COMPLETED`; review approval also requires at least one expected deliverable.
This is a basic record safeguard, not complete evidence verification.

## Tests

```bash
npm test
node company.mjs validate
```

The focused tests cover the roster, CLI inspection, unknown employee errors,
record creation/listing, not-configured activation behavior, department memory
and profile completeness, implementation-status labels, and rejection of
status-only task completion. Integration tests for real runtime and external
providers are **not implemented yet**, because no adapter is configured.

## Security and external actions

`config/permissions.yaml` describes intended least-privilege access, manager
scope, and Founder-reserved decisions. Since no employee runtime enforces these
rules, do not treat the CLI as a secure multi-user boundary. Do not store
credentials in this workspace. Hiring, spending, production changes,
destructive actions, and external communications require appropriate explicit
human authorization; corresponding automated approval gates are **not
implemented yet**.
