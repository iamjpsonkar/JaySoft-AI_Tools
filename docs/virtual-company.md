# Virtual Company

JSAT's **Virtual Company** workflow helps an AI coding assistant create and
maintain a file-based, multi-agent organization workspace from a user-provided
requirements document. It starts with a fictional company foundation: employee
identities and roles, reporting relationships, policies, memory files, and a
local inspection CLI.

> **Implementation status:** the Phase 1 organization foundation is implemented
> in the repository example. Independent employee agents, enforced runtime
> permissions, actual message delivery, and the complete executive workflow
> are **not implemented yet**. See the [Done / Pending / Not started
> assessment](https://github.com/iamjpsonkar/JaySoft-AI_Tools/blob/main/virtual-company/IMPLEMENTATION_STATUS.md).

## What it creates

The workflow uses local files as the source of truth. The example workspace
includes:

- A fictional company identity, policies, permissions, and organization chart.
- A roster of 30 fictional employees with stable IDs, role-specific profiles,
  goals, and initial personal and department memories.
- Per-employee directories with separate identity, role, memory, goals, tasks,
  knowledge, operating instructions, and work folders.
- JSON schemas and templates for task, message, and meeting records.
- A Node.js CLI for inspecting the roster and recording limited workflow data.
- An implementation status report that distinguishes working features from
  unfinished requirements.

Browse the [example workspace source](https://github.com/iamjpsonkar/JaySoft-AI_Tools/tree/main/virtual-company),
its [README](https://github.com/iamjpsonkar/JaySoft-AI_Tools/blob/main/virtual-company/README.md),
and the [full implementation status](https://github.com/iamjpsonkar/JaySoft-AI_Tools/blob/main/virtual-company/IMPLEMENTATION_STATUS.md).

## Use the workflow

Install and connect JSAT to a supported AI client first. See the
[AI integration guide](integrations/index.md). Then invoke the workspace skill
from that client's JSAT command interface:

```text
/jsat workspace <requirements.md> [--target <directory>] [--phase 1-5] [--dry-run] [--continue]
```

The workflow reads the full requirements, inspects the target before writing,
and preserves existing files. With no phase specified, it builds Phase 1 and
stops for review. Later phases require explicit user approval; `--continue`
does not bypass missing approval.

`/jsat workspace` is an AI-client slash-command workflow, **not** a standalone
`jsat workspace` terminal subcommand. It does not claim that agents were
spawned just because it wrote employee profiles or role instructions.

## Inspect the repository example

Clone the repository and run the local CLI from its `virtual-company`
directory:

```bash
node company.mjs status
node company.mjs employees list
node company.mjs employee show EMP-008
node company.mjs departments list
node company.mjs org chart
node company.mjs validate
npm test
```

The CLI also supports local record operations:

```bash
node company.mjs task create --title "Prepare a review" --assignee EMP-009 --reviewer EMP-008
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
```

These commands write local records only. A task record does not mean work was
performed; a message record is not delivered to an employee; a proposed
meeting did not occur; and a CEO request does not generate a CEO response.
Task completion currently requires manual deliverable references in the task
JSON before review can approve it.

## Implemented and not implemented

### Implemented

- Phase 1 company, roster, profile files, hierarchy, policies, and structure
  validation.
- Read-only organization inspection commands.
- Basic JSON task and message records, task status transitions, and a safeguard
  against completing tasks with no recorded deliverables.
- Proposed meeting records with blank agenda, participant, transcript, minutes,
  and action-item templates.
- A provider-agnostic runtime adapter interface that reports unavailable when
  no adapter is configured.

### Not implemented yet

- Real employee spawning, provider calls, stable sessions, or resume.
- Runtime enforcement of per-employee permissions or access to authorized
  shared knowledge and inboxes.
- Employee task acceptance, deliverable submission, blocker handling, and
  evidence-based manager review.
- Message delivery, replies, channel discussions, or external communications.
- Actual meeting scheduling or participation, completed minutes, or action
  execution.
- CEO consultation and delegation, evidence-based company reporting, or
  automated Founder approval workflows.
- Memory consolidation, broad permission-aware knowledge retrieval, performance
  evaluation, proactive task discovery, and scheduled reports.

These limits are deliberate and are tracked in the
[implementation status report](https://github.com/iamjpsonkar/JaySoft-AI_Tools/blob/main/virtual-company/IMPLEMENTATION_STATUS.md).
YAML permissions are declarations, not a security boundary until a runtime
enforces them. Do not store credentials in the workspace or use its CLI as a
multi-user authorization system.
