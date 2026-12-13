---
description: Validate a database migration file for safety. Supports row count hints.
---

Parse $ARGUMENTS for optional flags, then call jsat__validate_migration:

Supported flags:
  --rows <table:N>[,<table:N>...]   → hint row count(s) for lock duration estimation.
                       `jsat__validate_migration` accepts only `file`; for each
                       operation/table pair, use `jsat__estimate_lock_duration` with
                       operation, table, and row_count. This is a separate estimate,
                       not an input to migration validation.
  (no flag)          → validate migration file at file=<rest>

If $ARGUMENTS has no path after stripping flags: stop and ask the user for the
migration file path rather than guessing one (e.g. the most recently modified file
under a migrations/ directory) — validating the wrong file and calling it safe is
worse than asking.

Call `jsat__validate_migration(file=<path>)`; its required field is `file`, not
`path`. The row-count estimate tool is a separate call and takes `operation`,
`table`, and optional `row_count`.

Examples:
  /jsat-migration db/migrations/0042_add_index.sql
    → jsat__validate_migration(file="db/migrations/0042_add_index.sql")

  /jsat-migration --rows orders:5000000 db/migrations/0042.sql
    → jsat__validate_migration(file="db/migrations/0042.sql"), then
      jsat__estimate_lock_duration(operation=<operation>, table="orders",
                                   row_count=5000000)

  /jsat-migration --rows orders:5000000,order_items:20000000 db/migrations/0042.sql
    → validate the file, then call jsat__estimate_lock_duration once per
      operation/table pair; the tool accepts one table and row_count per call.

Show for each SQL operation: lock type, estimated duration, danger level.

For any dangerous operation, show the zero-downtime alternative EXACTLY as returned
by jsat__validate_migration — do not invent or improvise your own rewrite (e.g. a
"just add the column without a default" or "use pt-online-schema-change" suggestion
composed from general knowledge rather than the tool's output). An alternative that
sounds zero-downtime in the abstract can still take an ACCESS EXCLUSIVE lock or force
a full table rewrite on this specific engine/version; presenting an unverified
alternative as safe is itself a way to cause the outage this command exists to
prevent. If the tool did not return an alternative for a flagged operation, say so
explicitly instead of filling the gap yourself.

Flag: missing reversibility (a DOWN/rollback section for raw-SQL-style migrations, or
the framework's equivalent — e.g. a `downgrade()` in Alembic, a reverse migration in
Django/Rails — check which convention this repo's migration files actually use before
flagging it, since "no DOWN section" is a false positive for frameworks that express
rollback differently), multiple locking ops in single file, FK without index.

STATE YOUR ASSUMPTIONS: lock types, durations and "dangerous" labels depend on the
database engine, its version, the operation, the table's size and its concurrent
traffic. Name the engine/version the result assumes (from the repo's config or the
tool output; if it cannot be determined, say "engine unknown — labels are generic"),
present durations as estimates, and tell the user to confirm any decision to run it
in production against that engine's own documentation.

SCHEMA REVERSIBILITY IS NOT DATA RECOVERY: a migration that can be reversed in schema
terms (a working downgrade/DOWN) may still destroy data irreversibly (dropping a
column or table, narrowing a type, a lossy backfill). Report the two separately:
"schema reversible: yes/no" and "data restorable from the migration alone: yes/no
(backup required: yes/no)".


BUDGET: Universal flags for every command (strip from ARGS, pass as tool args):
  timeout=<N>     → override soft budget to N seconds (default varies per tool)
  dashboard=true  → open a real-time browser dashboard for this call (closes 10s after done)
                    Example: /jsat crack dashboard=true timeout=300 redesign the auth flow
                             → jsat__crack(task='...', _budget=300, _dashboard=True)
  ⏱ progress notification = still running (wait, skip, or split — AI decides)
  ⏱ _slow in response = completed after budget (result is valid)
  ⛔ _hard_timeout in response = force-killed at 5× budget (retry with narrower scope)

HOW TO RESPOND: Actually invoke the tool(s) described above, then reply with a direct, useful answer built from the result — interpret it for the user in plain language. Do not merely describe what the tool does, and do not echo raw JSON. If a tool returns an intermediate artifact (e.g. an optimized prompt), use it to finish the task rather than presenting it as the final answer.
