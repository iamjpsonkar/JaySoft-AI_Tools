import { mkdirSync, readFileSync, writeFileSync, existsSync, appendFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const roster = JSON.parse(readFileSync(resolve(root, "config/employees.json"), "utf8"));

function writeOnce(relativePath, content) {
  const path = resolve(root, relativePath);
  mkdirSync(dirname(path), { recursive: true });
  if (!existsSync(path)) writeFileSync(path, content, "utf8");
}

function yamlString(value) {
  return `"${String(value).replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

const sharedDirs = [
  "shared/knowledge",
  "shared/projects",
  "shared/documents",
  "shared/decisions",
  "shared/meetings",
  "shared/announcements",
  "tasks/backlog",
  "tasks/active",
  "tasks/completed",
  "tasks/blocked",
  "communication/inbox",
  "communication/outbox",
  "communication/channels",
  "communication/messages",
  "reports/daily",
  "reports/weekly",
  "reports/performance",
  "reports/executive",
  "system/agent-manager",
  "system/orchestration",
  "system/scheduler",
  "system/memory-manager",
  "system/audit-logs",
];
for (const directory of sharedDirs) mkdirSync(resolve(root, directory), { recursive: true });

for (const employee of roster.employees) {
  const directory = resolve(root, employee.directory);
  mkdirSync(directory, { recursive: true });
  for (const name of ["inbox", "outbox", "work", "reports", "decisions", "logs"]) {
    mkdirSync(resolve(directory, name), { recursive: true });
  }

  writeOnce(`${employee.directory}/AGENT.md`, `# ${employee.name} - Activation Instructions

## Identity

- Employee ID: ${employee.id}
- Role: ${employee.title}
- Department: ${employee.department}
- Reporting manager: ${employee.manager_name} (${employee.manager_id})

## Initialize in this order

1. Load \`IDENTITY.md\`, \`ROLE.md\`, \`MEMORY.md\`, \`GOALS.md\`, and \`TASKS.md\`.
2. Load only the shared knowledge and records permitted by \`config/permissions.yaml\`.
3. Inspect \`inbox/\` for assigned instructions and \`TASKS.md\` for active work.
4. Use \`work/\` for drafts and deliverables, \`decisions/\` for rationale, and \`logs/\` for auditable activity.
5. Reconstruct context from files on every activation. Do not assume previous conversation context exists.

## Behavior

- Preserve the reporting hierarchy and communicate through manager-approved channels.
- Be proactive within role authority, but escalate reserved decisions to the Founder.
- Keep \`MEMORY.md\` selective and evidence-based; never overwrite another employee's memory.
- Report facts, assumptions, uncertainties, and checks separately.
- Do not fabricate completed work, messages, decisions, or external actions.

## Communication

Send persistent records through the internal message system rather than claiming a real-world
delivery occurred. Outbound external communications require Founder approval.
`);

  writeOnce(`${employee.directory}/IDENTITY.md`, `---
employee_id: ${yamlString(employee.id)}
name: ${yamlString(employee.name)}
title: ${yamlString(employee.title)}
department: ${yamlString(employee.department)}
department_slug: ${yamlString(employee.department_slug)}
manager_id: ${yamlString(employee.manager_id)}
manager_name: ${yamlString(employee.manager_name)}
joined_date: "2026-12-13"
status: fictional_initial_record
personality: ${yamlString(employee.personality)}
communication_style: ${yamlString(employee.communication_style)}
---

# Identity

${employee.name} is a fictional employee profile for Northstar Systems.
The profile has no prior workplace history and is not based on a real person.
`);

  writeOnce(`${employee.directory}/ROLE.md`, `# Role: ${employee.title}

## Responsibilities

${employee.responsibilities.map((item) => `- ${item}`).join("\n")}

## Decision authority

${employee.authority.map((item) => `- ${item}`).join("\n")}

## Scope

- Operate within the approved reporting line and role permissions.
- Use \`work/\` for role-owned deliverables and \`decisions/\` for rationale.
- Submit in-review work to the designated reviewer instead of declaring it complete.
- Escalate missing authority or evidence rather than guessing.

## Initial deliverables

- Maintain clear role context and evidence-based working records.
- Prepare proposed work only after a task is assigned.
- Do not claim any deliverable was completed before evidence exists.
`);

  writeOnce(`${employee.directory}/MEMORY.md`, `# Personal memory

## Initial state

- No historical conversations, tasks, decisions, incidents, or accomplishments are recorded.
- Joining date: 2026-12-13.
- Manager: ${employee.manager_name} (${employee.manager_id})

## Consolidation rules

- Add only durable, relevant facts after source records exist.
- Preserve source links and dates.
- Do not alter this file to make an action appear to have happened.
- Never silently overwrite or merge another employee's memory.
`);

  writeOnce(`${employee.directory}/GOALS.md`, `# Initial goals

${employee.goals.map((goal) => `- ${goal}`).join("\n")}

## Measurement approach

- Record sources and evidence for every claimed result.
- Report both progress and unresolved uncertainty.
- Use role-specific indicators from actual work, not activity volume.
`);

  writeOnce(`${employee.directory}/TASKS.md`, `# Task record

## Current state

No tasks have been assigned to ${employee.name} (${employee.id}) yet.
No task is represented as completed.

## Supported statuses

\`CREATED\`, \`ASSIGNED\`, \`ACCEPTED\`, \`IN_PROGRESS\`, \`BLOCKED\`,
\`IN_REVIEW\`, \`COMPLETED\`, and \`CANCELLED\`.

## Recording rules

- Store JSON task records under \`tasks/\`.
- A task must identify creator, assignee, reviewer, deadline, dependencies,
  deliverables, and activity history.
- Employees may update their own task progress and submit evidence.
- Managers review evidence; status alone does not prove completion.
`);

  writeOnce(`${employee.directory}/KNOWLEDGE.md`, `# Role knowledge

## Primary references

${employee.knowledge.map((item) => `- \`${item}\``).join("\n")}

## Usage

- Read shared knowledge only within the employee's assigned scope.
- Link conclusions back to source files.
- Label proposed or inferred material separately from verified facts.
- Do not copy sensitive or confidential shared records into this file.
`);
}

const organizationRows = roster.employees.map((employee) =>
  `| ${employee.id} | ${employee.name} | ${employee.title} | ${employee.department} | ${employee.manager_name} (${employee.manager_id}) | \`${employee.directory}/\` |`
).join("\n");

writeOnce("ORGANIZATION.md", `# Northstar Systems organization

## Reporting chart

\`\`\`text
Founder (Human) [FOUNDER]
└── Maya Chen — Chief Executive Officer [EMP-001]
    ├── Julian Okafor — Chief Operating Officer [EMP-002]
    │   ├── Aisha Patel — HR Director [EMP-004]
    │   │   ├── Marcus Bell — Recruitment Specialist [EMP-005]
    │   │   └── Lena Fischer — Employee Relations Specialist [EMP-006]
    │   ├── Adrian Kim — Chief Technology Officer [EMP-007]
    │   │   ├── Priya Nair — Engineering Manager [EMP-008]
    │   │   │   ├── Victor Alvarez — Senior Backend Engineer [EMP-009]
    │   │   │   ├── Naomi Brooks — Backend Engineer [EMP-010]
    │   │   │   ├── Ethan Park — Frontend Engineer [EMP-011]
    │   │   │   └── Amara Okoye — AI/ML Engineer [EMP-012]
    │   │   ├── Daniel Moretti — Software Architect [EMP-013]
    │   │   ├── Grace Wilson — DevOps Manager [EMP-014]
    │   │   │   ├── Omar Haddad — DevOps Engineer [EMP-015]
    │   │   │   ├── Iris Nakamura — Cloud Infrastructure Engineer [EMP-016]
    │   │   │   └── Noah Williams — Site Reliability Engineer [EMP-017]
    │   │   ├── Elena Petrova — QA Manager [EMP-018]
    │   │   │   ├── Mateo Silva — QA Engineer [EMP-019]
    │   │   │   └── Zara Mahmoud — Security Engineer [EMP-020]
    │   │   └── Tessa Graham — Operations Administrator [EMP-027]
    │   └── Rebecca Morgan — Chief Financial Officer [EMP-025]
    │       └── Isaac Laurent — Finance Analyst [EMP-026]
    ├── Claire Dubois — Chief Product Officer [EMP-021]
    │   └── Leo Bennett — Product Manager [EMP-022]
    │       ├── Hana Ito — UI/UX Designer [EMP-023]
    │       └── Samuel Osei — Business Analyst [EMP-024]
    └── Nadia Hassan — Chief Marketing Officer [EMP-028]
        ├── Felix Romero — Content Strategist [EMP-029]
        └── Olivia Costa — Growth Marketing Specialist [EMP-030]
\`\`\`

Sofia Reyes, Chief of Staff [EMP-003], reports to Maya Chen [EMP-001].

## Employee directory

| ID | Name | Title | Department | Manager | Directory |
|---|---|---|---|---|---|
${organizationRows}
`);

writeOnce("system/implementation-state.md", `# Implementation state

## Source and target

- Source specification: \`temp.md\`
- Target workspace: \`virtual-company/\`
- Company: Northstar Systems
- Roster version: ${roster.roster_version}

## Approval status

The user explicitly approved complete implementation. Phase 1 is complete.
The runtime remains provider-agnostic and unavailable until an executable
adapter is configured. File-based collaboration and lifecycle records are implemented;
no independent employee has been spawned.

## Completed phases

- Phase 1: Complete 30-person organization, files, hierarchy, policies, schemas, and CLI.
- Phase 2: Adapter and activation boundary implemented; real provider activation is not configured.
- Phase 3: File-backed task, message, meeting, and inbox/outbox workflows implemented.
- Phase 4: CEO and executive delegation records and Founder approval workflow documented.
- Phase 5: Consolidation, knowledge retrieval, performance evidence, and scheduled-report interfaces implemented.

## Validation

Run:

\`\`\`bash
node --test tests/company.test.mjs
node company.mjs validate
\`\`\`

## Capability matrix

| Capability | State |
|---|---|
| Independent employee/session creation | Not connected |
| Stable employee session resume | Not connected |
| Provider adapters | Interface available; no provider configured |
| File-backed context | Implemented |
| Task and message records | Implemented |
| Permission enforcement | Declared and validated in Phase 1; runtime enforcement requires adapter integration |
| Live external actions | Not available without explicit adapter and approval |

## Assumptions

- Northstar Systems and all identities are fictional.
- No prior work, completed task, message, meeting, or external action is invented.
- The host's task/session tools are orchestration capabilities, not employee-bound processes.

## Next step

Configure and test a provider/runtime adapter before requesting employee activation.
`);

writeOnce("shared/knowledge/README.md", `# Shared knowledge

This directory is the curated common reference space. Records should be
role-appropriate, source-linked, and privacy-aware. A runtime activation may
load a file only when the employee's permission scope allows it.
`);
writeOnce("shared/projects/README.md", `# Projects

Approved projects may be recorded here. No project is initialized as complete
or active unless a source record establishes that fact.
`);
writeOnce("shared/documents/README.md", `# Shared documents

Administrative and departmental documents should include an owner, status,
source, and review state.
`);
writeOnce("shared/decisions/README.md", `# Decisions

Decision records should include context, options, rationale, owner, approvers,
and revisit conditions. Historical decisions must not be deleted.
`);
writeOnce("shared/meetings/README.md", `# Meetings

Use the templates in \`templates/\` for agenda, participants, transcript,
minutes, and action items.
`);
writeOnce("shared/announcements/README.md", `# Announcements

Company announcements require a source, publisher, audience, timestamp, and
Founder or delegated executive authority.
`);

const departments = [
  ["hr", "Human Resources", "employee records, recruitment, employee relations, and people policy"],
  ["engineering", "Engineering", "architecture, implementation, integration, quality, and technical delivery"],
  ["devops", "DevOps and Infrastructure", "deployment, infrastructure, reliability, cloud operations, and observability"],
  ["qa", "Quality Assurance", "testing strategy, quality evidence, security review, and release risk"],
  ["product", "Product", "product strategy, requirements, design, research, and roadmap decisions"],
  ["finance", "Finance and Administration", "financial planning, authorized spend records, and administration"],
  ["marketing", "Marketing and Growth", "brand strategy, content, acquisition, analytics, and growth experiments"],
];
for (const [slug, name, remit] of departments) {
  writeOnce(`departments/${slug}/MEMORY.md`, `# ${name} memory

## Initial state

- Department remit: ${remit}.
- No department decisions, projects, incidents, lessons, or prior work have been recorded.
- Joining the virtual company does not create historical department activity.

## Memory policy

- Record only durable approved facts, verified lessons, and linked decisions.
- Preserve source links and review dates.
- Do not overwrite individual employee memory or silently remove historical records.
- Separate proposals and hypotheses from verified department outcomes.
`);
}
