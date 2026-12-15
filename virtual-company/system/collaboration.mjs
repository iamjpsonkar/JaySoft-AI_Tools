import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export function nextId(directory, prefix) {
  mkdirSync(directory, { recursive: true });
  const numbers = readdirSync(directory)
    .map((name) => name.match(new RegExp(`^${prefix}-(\\d+).*`)))
    .filter(Boolean)
    .map((match) => Number(match[1]));
  const next = Math.max(0, ...numbers) + 1;
  return `${prefix}-${String(next).padStart(4, "0")}`;
}

export function roster(root) {
  return JSON.parse(readFileSync(resolve(root, "config/employees.json"), "utf8"));
}

export function writeJson(path, value) {
  mkdirSync(resolve(path, ".."), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

export function readJsonFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => JSON.parse(readFileSync(resolve(directory, name), "utf8")));
}
