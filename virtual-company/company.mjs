#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { AgentManager } from "./system/agent-manager.mjs";
import { nextId, readJsonFiles, writeJson } from "./system/collaboration.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const rosterPath = resolve(root, "config/employees.json");
const roster = JSON.parse(readFileSync(rosterPath, "utf8"));
const employees = roster.employees;
const args = process.argv.slice(2);
const command = args[0];
const subcommand = args[1];

function usage() {
  console.log(`Northstar Systems read-only CLI

Usage:
  node company.mjs status
  node company.mjs employees list
  node company.mjs employee show <EMP-ID>
  node company.mjs departments list
  node company.mjs org chart
  node company.mjs task transition <TASK-ID> <STATUS>
  node company.mjs task review <TASK-ID> <approve|reject>
  node company.mjs validate`);
}

function option(args, name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function requireEmployee(id) {
  const employee = employees.find((item) => item.id === id);
  if (!employee) throw new Error(`Employee not found: ${id}`);
  return employee;
}

function appendAudit(action, details) {
  const auditDir = resolve(root, "system/audit-logs");
  mkdirSync(auditDir, { recursive: true });
  const timestamp = new Date().toISOString();
  const id = `AUD-${String(Date.now())}`;
  writeJson(resolve(auditDir, `${id}.json`), { audit_id: id, timestamp, action, ...details });
  return id;
}

function parseTaskArgs(args) {
  const titleIndex = args.indexOf("--title");
  const title = titleIndex >= 0 ? args.slice(titleIndex + 1).join(" ") : args.join(" ");
  return {
    title: title.split(" --")[0].trim(),
    creatorId: option(args, "--creator") ?? "FOUNDER",
    assigneeId: option(args, "--assignee"),
    reviewerId: option(args, "--reviewer") ?? "FOUNDER",
    priority: option(args, "--priority") ?? "normal",
  };
}

function nextTaskId() {
  const taskIds = ["backlog", "active", "completed", "blocked"]
    .flatMap((directory) => readJsonFiles(resolve(root, "tasks", directory)))
    .map((task) => task.task_id)
    .filter((taskId) => /^TASK-\d{4,}$/.test(taskId))
    .map((taskId) => Number(taskId.slice("TASK-".length)));
  return `TASK-${String(Math.max(0, ...taskIds) + 1).padStart(4, "0")}`;
}

function printEmployee(employee) {
  console.log(
    `${employee.id} | ${employee.name} | ${employee.title} | ` +
      `${employee.department} | manager: ${employee.manager_name} (${employee.manager_id})`,
  );
}

function renderReports(managerId, depth, visited) {
  for (const employee of employees.filter((item) => item.manager_id === managerId)) {
    if (visited.has(employee.id)) {
      throw new Error(`Reporting cycle detected at ${employee.id}`);
    }
    visited.add(employee.id);
    console.log(`${"  ".repeat(depth)}- ${employee.name} — ${employee.title} [${employee.id}]`);
    renderReports(employee.id, depth + 1, visited);
    visited.delete(employee.id);
  }
}

if (command === "status") {
  console.log(`Company: ${roster.company_name}`);
  console.log(`Roster: ${employees.length} fictional employees`);
  console.log("Phase 1 complete; Phases 2-4 partial and Phase 5 not implemented yet");
  console.log("See IMPLEMENTATION_STATUS.md for details");
  console.log("Employee runtime: not configured; no employees spawned");
} else if (command === "employees" && subcommand === "list") {
  for (const employee of employees) printEmployee(employee);
} else if (command === "employee" && subcommand === "show") {
  const employee = employees.find((item) => item.id === args[2]);
  if (!employee) {
    console.error(`Employee not found: ${args[2] ?? "(missing ID)"}`);
    process.exitCode = 1;
  } else {
    printEmployee(employee);
    console.log(`Directory: ${employee.directory}`);
    console.log(`Reports to: ${employee.manager_name}`);
    console.log(`Personality: ${employee.personality}`);
    console.log(`Communication: ${employee.communication_style}`);
    console.log("Responsibilities:");
    for (const item of employee.responsibilities) console.log(`  - ${item}`);
  }
} else if (command === "departments" && subcommand === "list") {
  const departments = new Map();
  for (const employee of employees) {
    departments.set(employee.department, (departments.get(employee.department) ?? 0) + 1);
  }
  for (const [name, count] of departments) console.log(`${name}: ${count} employees`);
} else if (command === "org" && subcommand === "chart") {
  console.log("Founder (Human) [FOUNDER]");
  renderReports("FOUNDER", 1, new Set());
} else if (command === "employee" && subcommand === "spawn") {
  try {
    const employeeId = args[2];
    const manager = new AgentManager(root);
    const record = await manager.activate(employeeId);
    console.log(`Activation request: ${record.activation_id}`);
    console.log(`Employee: ${employeeId}`);
    console.log(`Context loaded: ${record.context_loaded}`);
    console.log(`Spawned: ${record.spawned}`);
    console.log(`Status: ${record.status}`);
    console.log(`Reason: ${record.reason}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command === "task" && subcommand === "create") {
  try {
    const taskArgs = parseTaskArgs(args.slice(2));
    if (!taskArgs.title) throw new Error("Task title is required");
    if (!taskArgs.assigneeId) throw new Error("--assignee is required");
    requireEmployee(taskArgs.assigneeId);
    const backlog = resolve(root, "tasks/backlog");
    const taskId = nextTaskId();
    const timestamp = new Date().toISOString();
    const task = {
      task_id: taskId,
      title: taskArgs.title,
      description: "Created through the file-backed company CLI.",
      creator_id: taskArgs.creatorId,
      assignee_id: taskArgs.assigneeId,
      reviewer_id: taskArgs.reviewerId,
      priority: taskArgs.priority,
      status: "CREATED",
      deadline: null,
      dependencies: [],
      expected_deliverables: [],
      activity_history: [{ timestamp, action: "CREATED", actor_id: taskArgs.creatorId }],
    };
    writeJson(resolve(backlog, `${taskId}.json`), task);
    appendAudit("TASK_CREATED", { task_id: taskId, assignee_id: taskArgs.assigneeId });
    console.log(`${taskId} | ${task.title} | CREATED | assignee: ${task.assignee_id}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command === "task" && subcommand === "list") {
  const tasks = [
    ...readJsonFiles(resolve(root, "tasks/backlog")),
    ...readJsonFiles(resolve(root, "tasks/active")),
    ...readJsonFiles(resolve(root, "tasks/completed")),
    ...readJsonFiles(resolve(root, "tasks/blocked")),
  ];
  if (tasks.length === 0) console.log("No tasks recorded.");
  for (const task of tasks) {
    console.log(`${task.task_id} | ${task.title} | ${task.status} | assignee: ${task.assignee_id}`);
  }
} else if (command === "task" && subcommand === "assign") {
  try {
    const taskId = args[2];
    const assigneeId = args[3];
    requireEmployee(assigneeId);
    const directories = ["backlog", "active", "completed", "blocked"];
    let moved = false;
    for (const directoryName of directories) {
      const source = resolve(root, "tasks", directoryName, `${taskId}.json`);
      if (!existsSync(source)) continue;
      const task = JSON.parse(readFileSync(source, "utf8"));
      task.assignee_id = assigneeId;
      task.status = "ASSIGNED";
      task.activity_history.push({
        timestamp: new Date().toISOString(),
        action: "ASSIGNED",
        actor_id: "FOUNDER",
        assignee_id: assigneeId,
      });
      const destination = resolve(root, "tasks/active", `${taskId}.json`);
      mkdirSync(resolve(root, "tasks/active"), { recursive: true });
      writeJson(destination, task);
      if (source !== destination) {
        const { unlinkSync } = await import("node:fs");
        unlinkSync(source);
      }
      appendAudit("TASK_ASSIGNED", { task_id: taskId, assignee_id: assigneeId });
      console.log(`${taskId} | ASSIGNED | assignee: ${assigneeId}`);
      moved = true;
      break;
    }
    if (!moved) throw new Error(`Task not found: ${taskId}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command === "task" && subcommand === "transition") {
  try {
    const taskId = args[2];
    const status = args[3]?.toUpperCase();
    const allowed = new Set([
      "CREATED",
      "ASSIGNED",
      "ACCEPTED",
      "IN_PROGRESS",
      "BLOCKED",
      "IN_REVIEW",
      "COMPLETED",
      "CANCELLED",
    ]);
    if (!allowed.has(status)) throw new Error(`Unsupported task status: ${args[3] ?? "(missing)"}`);
    if (status === "COMPLETED") {
      throw new Error("COMPLETED requires manager review; use task review <TASK-ID> approve");
    }
    let found = false;
    for (const directoryName of ["backlog", "active", "completed", "blocked"]) {
      const source = resolve(root, "tasks", directoryName, `${taskId}.json`);
      if (!existsSync(source)) continue;
      const task = JSON.parse(readFileSync(source, "utf8"));
      const destinationName =
        status === "BLOCKED" ? "blocked" :
        status === "COMPLETED" || status === "CANCELLED" ? "completed" : "active";
      task.status = status;
      task.activity_history.push({
        timestamp: new Date().toISOString(),
        action: status,
        actor_id: task.assignee_id,
      });
      const destination = resolve(root, "tasks", destinationName, `${taskId}.json`);
      mkdirSync(resolve(root, "tasks", destinationName), { recursive: true });
      writeJson(destination, task);
      if (source !== destination) {
        const { unlinkSync } = await import("node:fs");
        unlinkSync(source);
      }
      appendAudit("TASK_TRANSITION", { task_id: taskId, status });
      console.log(`${taskId} | ${status}`);
      found = true;
      break;
    }
    if (!found) throw new Error(`Task not found: ${taskId}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command === "task" && subcommand === "review") {
  try {
    const taskId = args[2];
    const decision = args[3]?.toLowerCase();
    if (!["approve", "reject"].includes(decision)) {
      throw new Error("Review decision must be approve or reject");
    }
    let found = false;
    for (const directoryName of ["backlog", "active", "completed", "blocked"]) {
      const source = resolve(root, "tasks", directoryName, `${taskId}.json`);
      if (!existsSync(source)) continue;
      const task = JSON.parse(readFileSync(source, "utf8"));
      if (decision === "approve" && task.expected_deliverables.length === 0) {
        throw new Error("Cannot approve a task without recorded deliverables");
      }
      task.status = decision === "approve" ? "COMPLETED" : "IN_PROGRESS";
      task.activity_history.push({
        timestamp: new Date().toISOString(),
        action: decision === "approve" ? "REVIEW_APPROVED" : "REVIEW_REJECTED",
        actor_id: task.reviewer_id,
        evidence_required: decision === "reject",
      });
      const destinationName = decision === "approve" ? "completed" : "active";
      const destination = resolve(root, "tasks", destinationName, `${taskId}.json`);
      writeJson(destination, task);
      if (source !== destination) {
        const { unlinkSync } = await import("node:fs");
        unlinkSync(source);
      }
      appendAudit("TASK_REVIEWED", { task_id: taskId, decision });
      console.log(`${taskId} | ${task.status} | reviewed by ${task.reviewer_id}`);
      found = true;
      break;
    }
    if (!found) throw new Error(`Task not found: ${taskId}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command === "message" && subcommand === "send") {
  try {
    const recipientId = args[2];
    const body = args.slice(3).join(" ");
    requireEmployee(recipientId);
    const messageId = nextId(resolve(root, "communication/messages"), "MSG");
    const message = {
      message_id: messageId,
      from: "FOUNDER",
      to: [recipientId],
      subject: "Founder instruction",
      timestamp: new Date().toISOString(),
      priority: "normal",
      type: "instruction",
      status: "unread",
      body,
    };
    writeJson(resolve(root, "communication/messages", `${messageId}.json`), message);
    appendAudit("MESSAGE_RECORDED", { message_id: messageId, recipient_id: recipientId });
    console.log(`${messageId} | recorded for ${recipientId} | delivery not performed`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command === "message" && subcommand === "list") {
  const messages = readJsonFiles(resolve(root, "communication/messages"));
  if (messages.length === 0) console.log("No messages recorded.");
  for (const message of messages) {
    console.log(`${message.message_id} | ${message.subject} | ${message.status} | to: ${message.to.join(",")}`);
  }
} else if (command === "meeting" && subcommand === "schedule") {
  const meetingId = nextId(resolve(root, "shared/meetings"), "MEETING");
  const meetingDir = resolve(root, "shared/meetings", meetingId);
  mkdirSync(meetingDir, { recursive: true });
  const meeting = {
    meeting_id: meetingId,
    title: args.slice(2).join(" ") || "Company meeting",
    organizer_id: "FOUNDER",
    participants: [],
    scheduled_at: null,
    status: "proposed",
    agenda_path: `shared/meetings/${meetingId}/AGENDA.md`,
    minutes_path: `shared/meetings/${meetingId}/MINUTES.md`,
    action_items_path: `shared/meetings/${meetingId}/ACTION_ITEMS.md`,
  };
  writeJson(resolve(meetingDir, "MEETING.json"), meeting);
  for (const template of ["AGENDA.md", "PARTICIPANTS.md", "TRANSCRIPT.md", "MINUTES.md", "ACTION_ITEMS.md"]) {
    const source = resolve(root, "shared/meetings/templates", template);
    writeFileSync(resolve(meetingDir, template), readFileSync(source, "utf8"));
  }
  appendAudit("MEETING_PROPOSED", { meeting_id: meetingId });
  console.log(`${meetingId} | ${meeting.status.toUpperCase()} | no meeting occurred`);
} else if (command === "reports" && (subcommand === "daily" || subcommand === "weekly")) {
  const reportDir = resolve(root, "reports", subcommand);
  mkdirSync(reportDir, { recursive: true });
  const reportId = nextId(reportDir, subcommand === "daily" ? "DAILY" : "WEEKLY");
  writeJson(resolve(reportDir, `${reportId}.json`), {
    report_id: reportId,
    period: subcommand,
    generated_at: new Date().toISOString(),
    evidence: [],
    summary: "No report evidence has been generated.",
  });
  console.log(`${reportId} | proposed evidence report`);
} else if (command === "memory" && subcommand === "search") {
  const needle = args.slice(2).join(" ").toLowerCase();
  if (!needle) throw new Error("Search text is required");
  const candidates = [
    "COMPANY_MEMORY.md",
    "ORGANIZATION.md",
    "COMPANY.md",
  ];
  const hits = [];
  for (const relative of candidates) {
    const path = resolve(root, relative);
    if (existsSync(path) && readFileSync(path, "utf8").toLowerCase().includes(needle)) {
      hits.push(relative);
    }
  }
  if (hits.length === 0) console.log("No verified memory matches.");
  else for (const hit of hits) console.log(hit);
} else if (command === "ceo" && subcommand === "ask") {
  const question = args.slice(2).join(" ");
  const requestId = `REQ-${Date.now()}`;
  const requestDir = resolve(root, "system/orchestration");
  mkdirSync(requestDir, { recursive: true });
  writeJson(resolve(requestDir, `${requestId}.json`), {
    request_id: requestId,
    requester: "FOUNDER",
    target: "EMP-001",
    question,
    timestamp: new Date().toISOString(),
    status: "RECORDED_NOT_SPAWNED",
  });
  appendAudit("CEO_REQUEST_RECORDED", { request_id: requestId });
  console.log(`${requestId} | recorded for EMP-001 | no agent response was generated`);
} else if (command === "ask") {
  const title = args[1];
  const aliases = {
    CEO: "Chief Executive Officer",
    COO: "Chief Operating Officer",
    CTO: "Chief Technology Officer",
    CPO: "Chief Product Officer",
    CFO: "Chief Financial Officer",
    CMO: "Chief Marketing Officer",
  };
  const employee = employees.find((item) =>
    item.title === title || item.title === (aliases[title] ?? title),
  );
  if (!employee) throw new Error(`Employee title not found: ${title ?? "(missing)"}`);
  console.log(`${employee.id} | ${employee.name} | request routing requires a configured runtime adapter`);
} else if (command === "shutdown") {
  appendAudit("SHUTDOWN_REQUEST_RECORDED", { simulated: false });
  console.log("File-backed company state preserved; no runtime processes were running.");
} else if (command === "validate") {
  const result = await import("./scripts/validate-company.mjs");
  const errors = result.validateCompany(root);
  if (errors.length) {
    for (const error of errors) console.error(`ERROR: ${error}`);
    process.exitCode = 1;
  } else {
    console.log("Phase 1 structure and reporting-line checks passed.");
  }
} else {
  usage();
  if (command) process.exitCode = 2;
}
