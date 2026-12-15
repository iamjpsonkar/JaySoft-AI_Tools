# Northstar Systems virtual company

This is a fictional, file-backed organization workspace created from the
requirements in `../temp.md`. The roster and employee records are local files;
no agents have been spawned and no external messages, model calls, or business
actions have occurred.

## Implementation status

The initial 30-person organization, policies, employee records, message/task
schemas, runtime boundary, file-backed collaboration workflows, executive
delegation records, and evidence-oriented reporting interfaces are implemented.

The current host exposes bounded task delegation and session-management tools,
but no company-bound employee runtime that loads per-employee permissions,
memory, tasks, and resumes by employee ID. Claude Code, Codex CLI, and OpenCode
are installed in the host but are not authenticated; no paid AI provider is
configured. See `config/agent-runtime.yaml`. No employee is represented as
running.

## Inspect the organization

Node.js is the only runtime dependency for this read-only CLI:

```bash
node company.mjs status
node company.mjs employees list
node company.mjs employee show EMP-008
node company.mjs departments list
node company.mjs org chart
node company.mjs validate
```

Run the Phase 1 checks with:

```bash
node --test tests/company.test.mjs
```

## Source of truth

- `config/employees.json` is the structured roster and reporting-line index.
- Each employee directory contains separate identity, role, memory, goals,
  tasks, knowledge, and operating-instruction files.
- `COMPANY.md`, `ORGANIZATION.md`, `COMPANY_MEMORY.md`, and `config/` contain
  company-wide records and policy.
- `system/implementation-state.md` records phase status and validation.

The initial records are fictional. `MEMORY.md`, task queues, communications,
reports, meetings, decisions, and audit logs begin with no historical activity.
Do not treat a file record as proof that an external action or agent execution
occurred.

## Approval boundary

The Founder explicitly approved implementation. Phase 1 records, the
file-backed lifecycle boundary, collaboration records, executive orchestration
requests, memory search/consolidation rules, and report interfaces are implemented.
Policies describe intended permissions and are enforced where the read-only CLI
validates structure, but a provider-specific runtime must implement execution
permissions before employees can be genuinely activated.
