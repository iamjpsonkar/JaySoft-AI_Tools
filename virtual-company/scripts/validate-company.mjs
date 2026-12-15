import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const requiredFiles = [
  "AGENT.md",
  "IDENTITY.md",
  "ROLE.md",
  "MEMORY.md",
  "GOALS.md",
  "TASKS.md",
  "KNOWLEDGE.md",
];
const requiredDirectories = ["inbox", "outbox", "work", "reports", "decisions", "logs"];

export function validateCompany(root) {
  const errors = [];
  const rosterPath = resolve(root, "config/employees.json");
  if (!existsSync(rosterPath)) return ["Missing config/employees.json"];

  const roster = JSON.parse(readFileSync(rosterPath, "utf8"));
  const employees = roster.employees;
  if (employees.length !== 30) errors.push(`Expected 30 employees; found ${employees.length}`);

  const ids = employees.map((employee) => employee.id);
  if (new Set(ids).size !== ids.length) errors.push("Employee IDs are not unique");
  for (let number = 1; number <= 30; number += 1) {
    const expected = `EMP-${String(number).padStart(3, "0")}`;
    if (!ids.includes(expected)) errors.push(`Missing employee ID ${expected}`);
  }

  const byId = new Map(employees.map((employee) => [employee.id, employee]));
  for (const employee of employees) {
    if (!employee.manager_id) errors.push(`${employee.id} has no primary manager`);
    if (employee.id === "EMP-001" && employee.manager_id !== "FOUNDER") {
      errors.push("CEO must report to FOUNDER");
    }
    if (employee.id !== "EMP-001" && !byId.has(employee.manager_id)) {
      errors.push(`${employee.id} has an unresolved manager ${employee.manager_id}`);
    }
    const directory = resolve(root, employee.directory);
    if (!directory.startsWith(`${resolve(root)}/`)) {
      errors.push(`${employee.id} directory escapes the workspace root`);
      continue;
    }
    for (const file of requiredFiles) {
      const path = resolve(directory, file);
      if (!existsSync(path) || !statSync(path).isFile() || statSync(path).size === 0) {
        errors.push(`${employee.id} is missing a populated ${file}`);
      }
    }
    for (const name of requiredDirectories) {
      const path = resolve(directory, name);
      if (!existsSync(path) || !statSync(path).isDirectory()) {
        errors.push(`${employee.id} is missing directory ${name}/`);
      }
    }
    const identityPath = resolve(directory, "IDENTITY.md");
    if (existsSync(identityPath)) {
      const identity = readFileSync(identityPath, "utf8");
      for (const [key, value] of [
        ["employee_id", employee.id],
        ["name", employee.name],
        ["manager_id", employee.manager_id],
      ]) {
        if (!identity.includes(`${key}: "${value}"`)) {
          errors.push(`${employee.id} IDENTITY.md does not match roster field ${key}`);
        }
      }
    }
  }

  const visiting = new Set();
  const visited = new Set();
  function visit(employeeId) {
    if (employeeId === "FOUNDER" || visited.has(employeeId)) return;
    if (visiting.has(employeeId)) {
      errors.push(`Reporting hierarchy contains a cycle at ${employeeId}`);
      return;
    }
    const employee = byId.get(employeeId);
    if (!employee) return;
    visiting.add(employeeId);
    visit(employee.manager_id);
    visiting.delete(employeeId);
    visited.add(employeeId);
  }
  for (const employee of employees) visit(employee.id);

  for (const memoryPath of [
    "departments/hr/MEMORY.md",
    "departments/engineering/MEMORY.md",
    "departments/devops/MEMORY.md",
    "departments/qa/MEMORY.md",
    "departments/product/MEMORY.md",
    "departments/finance/MEMORY.md",
    "departments/marketing/MEMORY.md",
  ]) {
    const file = resolve(root, memoryPath);
    if (!existsSync(file) || statSync(file).size === 0) {
      errors.push(`Missing populated ${memoryPath}`);
    }
  }

  for (const path of [
    "README.md",
    "IMPLEMENTATION_STATUS.md",
    "COMPANY.md",
    "ORGANIZATION.md",
    "COMPANY_MEMORY.md",
    "config/company.yaml",
    "config/agent-runtime.yaml",
    "config/permissions.yaml",
    "config/policies.yaml",
    "system/implementation-state.md",
  ]) {
    const file = resolve(root, path);
    if (!existsSync(file) || statSync(file).size === 0) errors.push(`Missing populated ${path}`);
  }
  return errors;
}
