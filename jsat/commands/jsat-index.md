---
description: Build or refresh the JSAT codebase graph index. Supports flags in $ARGUMENTS.
---

Parse $ARGUMENTS for optional flags, then call jsat__index_repo:

Supported flags (strip from path before passing):
  --force          → pass force=true  (full re-index, ignores incremental cache)
  (no flag)        → incremental index of path (or "." if empty)

Examples:
  /jsat-index .                    → jsat__index_repo(path=".")
  /jsat-index src/ --force         → jsat__index_repo(path="src/", force=true)

## Before mutating: backend-aware recovery

`jsat__index_repo` accepts `path` and `force`; it does not accept a `languages`
argument. The graph backend and database path are configurable, so do not assume
the graph is always `.jsat/graph/graph.db` or SQLite. `--force` disables reuse of
the incremental manifest; it does not itself justify deleting or replacing the
graph database.

Before indexing, call `jsat__get_index_status()` for a baseline and check whether
another index operation is already running through the available JSAT status or
process information; do not infer a live lock from a guessed lock-file path.
Counts and freshness are not an integrity check: if status errors or looks
unexpected, report that uncertainty and do not delete or replace the graph.

If rollback is important, create and verify an archive with
`jsat__export_index(output=<archive path>)` before indexing. Do not copy a live
SQLite database file with `cp`: JSAT uses SQLite WAL mode, so committed data may
still be in its WAL sidecar. Restore only from a verified archive using the
supported import procedure, not by manually replacing a database file.

For unusually large repositories, scope `path` to the required subtree only when
that matches the intended index; indexing directories separately is not a
guaranteed substitute for indexing the whole repository.

After indexing, call `jsat__get_index_status()` again and report the actual
indexer result and status. If the tool errors, times out, or the result is
unexpected, report the failure and preserve the existing graph; do not claim a
successful index or perform an automatic destructive recovery.

After indexing, show: nodes indexed, edges indexed, files parsed vs skipped, parallel workers.


BUDGET: Universal flags for every command (strip from ARGS, pass as tool args):
  timeout=<N>     → override soft budget to N seconds (default varies per tool)
  dashboard=true  → open a real-time browser dashboard for this call (closes 10s after done)
                    Example: /jsat crack dashboard=true timeout=300 redesign the auth flow
                             → jsat__crack(task='...', _budget=300, _dashboard=True)
  ⏱ progress notification = still running (wait, skip, or split — AI decides)
  ⏱ _slow in response = completed after budget (result is valid)
  ⛔ _hard_timeout in response = force-killed at 5× budget (retry with narrower scope)

HOW TO RESPOND: Actually invoke the tool(s) described above, then reply with a direct, useful answer built from the result — interpret it for the user in plain language. Do not merely describe what the tool does, and do not echo raw JSON. If a tool returns an intermediate artifact (e.g. an optimized prompt), use it to finish the task rather than presenting it as the final answer.
