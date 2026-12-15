import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { NotConfiguredRuntimeAdapter } from "./runtime-adapter.mjs";

export class AgentManager {
  constructor(root, adapter = new NotConfiguredRuntimeAdapter()) {
    this.root = root;
    this.adapter = adapter;
  }

  getEmployee(employeeId) {
    const roster = JSON.parse(readFileSync(resolve(this.root, "config/employees.json"), "utf8"));
    return roster.employees.find((employee) => employee.id === employeeId);
  }

  loadContext(employeeId) {
    const employee = this.getEmployee(employeeId);
    if (!employee) throw new Error(`Employee not found: ${employeeId}`);
    const directory = resolve(this.root, employee.directory);
    const files = ["AGENT.md", "IDENTITY.md", "ROLE.md", "MEMORY.md", "GOALS.md", "TASKS.md", "KNOWLEDGE.md"];
    const context = {};
    for (const file of files) {
      const path = resolve(directory, file);
      if (!existsSync(path)) throw new Error(`${employeeId} is missing ${file}`);
      context[file] = readFileSync(path, "utf8");
    }
    const inbox = resolve(directory, "inbox");
    return { employee, files: context, inbox };
  }

  async activate(employeeId) {
    const context = this.loadContext(employeeId);
    const result = await this.adapter.activate({
      employeeId,
      context,
      permissions: "config/permissions.yaml",
      knowledge: "shared/",
    });
    const record = {
      activation_id: `ACT-${Date.now()}`,
      employee_id: employeeId,
      timestamp: new Date().toISOString(),
      context_loaded: true,
      spawned: result.spawned,
      status: result.status,
      reason: result.reason,
    };
    const auditDir = resolve(this.root, "system/audit-logs");
    mkdirSync(auditDir, { recursive: true });
    writeFileSync(resolve(auditDir, `${record.activation_id}.json`), `${JSON.stringify(record, null, 2)}\n`);
    return record;
  }
}
