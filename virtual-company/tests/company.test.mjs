import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";
import { validateCompany } from "../scripts/validate-company.mjs";

const sourceRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = mkdtempSync(resolve(tmpdir(), "northstar-company-"));
cpSync(sourceRoot, root, { recursive: true });
after(() => rmSync(root, { recursive: true, force: true }));
const roster = JSON.parse(readFileSync(resolve(root, "config/employees.json"), "utf8"));
const cli = resolve(root, "company.mjs");

test("the roster contains 30 uniquely identified employees", () => {
  assert.equal(roster.employees.length, 30);
  assert.equal(new Set(roster.employees.map((employee) => employee.id)).size, 30);
  assert.deepEqual(validateCompany(root), []);
});

test("the inspection CLI exposes status, list, show, departments, and hierarchy", () => {
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { encoding: "utf8" });
  assert.match(run("status"), /30 fictional employees/);
  assert.match(run("employees", "list"), /EMP-030/);
  assert.match(run("employee", "show", "EMP-008"), /Engineering Manager/);
  assert.match(run("departments", "list"), /Quality Assurance: 3 employees/);
  assert.match(run("org", "chart"), /Founder \(Human\).*Chief Executive Officer/s);
});

test("the inspection CLI reports an unknown employee instead of a success-shaped fallback", () => {
  let error;
  try {
    execFileSync(process.execPath, [cli, "employee", "show", "EMP-999"], {
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (caught) {
    error = caught;
  }
  assert.ok(error);
  assert.equal(error.status, 1);
  assert.match(error.stderr.toString(), /Employee not found: EMP-999/);
});

test("tasks and messages are persisted as structured records without claiming execution", () => {
  const taskRun = execFileSync(process.execPath, [
    cli,
    "task",
    "create",
    "--title",
    "Prepare a backend review",
    "--assignee",
    "EMP-009",
    "--reviewer",
    "EMP-008",
  ], { encoding: "utf8" });
  assert.match(taskRun, /TASK-\d{4}.*CREATED.*EMP-009/);

  const messageRun = execFileSync(process.execPath, [
    cli,
    "message",
    "send",
    "EMP-009",
    "Please prepare the review",
  ], { encoding: "utf8" });
  assert.match(messageRun, /MSG-\d{4}.*recorded for EMP-009.*delivery not performed/);

  const taskList = execFileSync(process.execPath, [cli, "task", "list"], { encoding: "utf8" });
  assert.match(taskList, /Prepare a backend review/);

  const messageList = execFileSync(process.execPath, [cli, "message", "list"], { encoding: "utf8" });
  assert.match(messageList, /Founder instruction/);
});

test("employee spawn records an unavailable adapter and never claims a spawn", () => {
  const run = execFileSync(process.execPath, [cli, "employee", "spawn", "EMP-008"], {
    encoding: "utf8",
  });
  assert.match(run, /Spawned: false/);
  assert.match(run, /Status: NOT_CONFIGURED/);
});

test("department memories and employee workspaces are complete", () => {
  for (const employee of roster.employees) {
    assert.deepEqual(validateCompany(root), []);
  }
  for (const slug of ["hr", "engineering", "devops", "qa", "product", "finance", "marketing"]) {
    const memory = readFileSync(resolve(root, "departments", slug, "MEMORY.md"), "utf8");
    assert.match(memory, /No .* decisions, projects, incidents, lessons, or prior work have been recorded/i);
  }
});

test("implementation status separates completed, pending, and not-started work", () => {
  const status = readFileSync(resolve(root, "IMPLEMENTATION_STATUS.md"), "utf8");
  assert.match(status, /^## Done$/m);
  assert.match(status, /^## Pending$/m);
  assert.match(status, /^## Not started$/m);
  assert.match(status, /No employee has been spawned/);
  assert.match(status, /not yet runtime authorization enforcement/);
});

test("task review rejects status-only completion without deliverables", () => {
  const created = execFileSync(process.execPath, [
    cli,
    "task",
    "create",
    "--title",
    "Document the review process",
    "--assignee",
    "EMP-010",
  ], { encoding: "utf8" });
  const taskId = created.match(/TASK-\d{4}/)?.[0];
  assert.ok(taskId);

  let reviewError;
  try {
    execFileSync(process.execPath, [
      cli,
      "task",
      "review",
      taskId,
      "approve",
    ], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (caught) {
    reviewError = caught;
  }
  assert.ok(reviewError);
  assert.match(reviewError.stderr.toString(), /Cannot approve/);
});
