# Changelog

All notable changes to JSAT.

## [Unreleased]

### Fixed

- Added requirements-derived workspace roster handling, scoped native
  workspace file/shell access, explicit cross-phase verification, approval
  gates in the collaboration phase, runtime environment allow-lists, and
  all-or-nothing multi-record writes.

## [0.4.28] — 2026-12-15

### Added

- Added `/jsat workspace`, a phased skill for building and validating a
  persistent, file-based virtual-company workspace with an explicit approval
  gate before agent runtime work.

## [0.4.27] — 2026-12-13

### Changed

- Corrected shipped command-skill guidance to match current MCP schemas and
  actual tool behavior, clarified partial-result limitations, and tightened
  safeguards around indexing and Git operations.
- Improved generated command help so it includes real flag definitions and
  complete wrapped descriptions without treating prose as flags.

## [0.4.26] — 2026-12-13

### Added

- **GitHub Copilot in VS Code integration.** `jsat connect copilot` now writes
  JSAT into `.vscode/mcp.json`, adds `.github/copilot-instructions.md`, and
  installs one `/jsat-*` prompt file for every shipped JSAT workflow.
  Project and global scopes support MCP refresh and disconnection.

## [0.4.25] — 2026-10-09

### Added

- **`/jsat test-atlas` — a verified map of the repository's test suite.** Builds
  the test tree, fixtures and the mocking convention actually in use, flags
  quality problems (weak assertions, skips, thin integration suites), ranks
  untested code by blast radius with a security lens (auth, malformed input,
  signature checks), and compares CI configuration against the tests that
  exist. `--depth quick|standard|deep`, `--service`, and a read-only `--trend`.
  Each claim is tagged Verified / Sampled / Graph-derived / Unverified; a counter
  from a phase that did not run is stored as "unknown", never 0, and trends only
  compare runs with the same scope. Snapshots are saved to the knowledge base
  (`category="test-atlas"`), so no files are written.

- **`/jsat gcp-logs` — investigate an issue with real GCP Cloud Logging
  evidence.** Resolves where to look (never guessing project, resource or log
  shape), builds filters injection-safely through a temp file, checks every
  query for saturation, correlates across hops, ties each log line back to the
  code with the graph, and reports an absent line as "no matching entry
  observed" until retention, level, deployed revision and exporter delay are
  ruled out. It is the **second sanctioned exception** to the "`jsat__*` tools
  only" rule (after `internet`): Bash is limited to read-only `gcloud auth list`,
  `projects list`, `logging logs list` and `logging read`, `jsat-magic` never
  selects it, and confirmed project/resource/shape profiles are saved to the
  knowledge base (`category="gcp-log-profile"`). The "one exception" wording in
  the dispatcher text, `jsat-internet`, `jsat-magic`, `docs/architecture.md` and
  `ANALYSIS.md` is updated to match.

### Changed

- **The Codex skill is now a small dispatcher plus on-demand references, not one
  ~300 KB `SKILL.md`.** `jsat connect codex` used to embed every command body
  in `~/.codex/skills/jsat/SKILL.md`, so every `$jsat` call loaded the whole
  catalog into context. It now writes a ~10 KB `SKILL.md` (dispatcher + command
  table) and one `references/commands/<command>.md` per workflow, plus
  `references/help.md`; the dispatcher tells Codex to read only the selected
  command's reference. JSAT owns `SKILL.md`, `references/help.md` and
  `references/commands/*.md`: command references that no longer ship are
  removed, and other files in the directory are left alone.
- `jsat refresh` now compares and re-syncs the reference files too (an older
  monolithic `SKILL.md` is upgraded in place), and `jsat disconnect codex`
  removes all generated files instead of leaving orphaned references behind.
  Claude Code's `jsat.md` dispatcher is unchanged.
- **Evidence-scope wording in four existing commands.** `blast-radius` states
  that it covers only the indexed graph and reports "no dependents found in the
  indexed graph" rather than "safe". `contract` pins the compared commit SHAs and
  adds COMPATIBLE / BREAKING / PARTIAL / UNKNOWN verdicts (no spec found is
  UNKNOWN, not a score of 100) plus request-vs-response guidance. `migration`
  states its engine/version assumptions and reports schema reversibility
  separately from data recovery. `service-health-check` marks auth coverage N/A
  for services without endpoints, calls itself a static readiness check, and
  returns INCOMPLETE rather than READY when evidence is missing.

## [0.4.24] — 2026-09-06

### Changed

- **Saved sessions have an identifier, so you can find them deterministically.**
  `jsat session save <name>` now takes a short identifier as its argument (the
  task moves to `--task`, defaulting to the identifier), stores it in the file
  frontmatter, and drives the filename slug. A new `jsat session load <name>`
  retrieves the newest session saved under that identifier (case-insensitive),
  and `resume`/`continue`/`show`/`rm` also accept it — no more matching on a
  timestamped filename fragment. `jsat session save payments --task "fix the
  payment retry"` then `jsat session load payments` just works.

## [0.4.23] — 2026-09-06

### Changed

- **The JSAT guidance block injected into AI-tool instruction files is now a
  short pointer, not a ~90-line copy.** `jsat connect` writes it into
  AGENTS.md / CLAUDE.md / .windsurfrules / GEMINI.md / Zed's `JSAT.md`, and
  opencode loads AGENTS.md on every conversation turn — so a verbose block
  inflated every session with a tool catalog, a "Reach for JSAT FIRST" table
  and a GitHub-pairing workflow. It now emits
  `` Use `jsat__*` tools. Catalog: `/jsat`. `` (~42 chars); the catalog,
  usage rules and GitHub-pairing workflow live on demand in the `/jsat`
  dispatcher and the MCP tool list. Existing instruction files are re-slimmed
  by re-running `jsat connect <tool>` or `jsat refresh`.

## [0.4.22] — 2026-09-06

### Added

- **`jsat session save` / `jsat session continue`** — a session manager for
  working context, not just skill runs. `jsat session save "<task>"
  [--step …] [--finding …] [--skill …] [--no-context]` captures whatever you
  are in the middle of into the same resumable session format the skills use
  (`~/.jsat/sessions/<skill>-<slug>-<TS>.md`, same files `--continue` reads),
  auto-recording the repo path and git branch/commit as context unless
  `--no-context`. A plain `save` with no `--step` still gets one
  "Execute the task" step so it is always resumable. `jsat session continue`
  is a new alias for `resume` that prints a CLI resume hint for ad-hoc
  sessions (skill runs keep the `/jsat <skill> --continue` hint).

- **The self-test now runs suites in parallel by default.** Each suite runs in
  its own subprocess with a private workspace (own `JSAT_DATA_DIR` /
  `JSAT_SESSIONS_DIR` / `JSAT_IMPROVE_DIR` / `JSAT_RUNTIME_DIR`), so suites
  that mutate `os.environ` for in-process SDK calls and the dashboard's fixed
  port are isolated; the report is merged on the parent in `SUITES` order and
  stays deterministic. `--jobs N` sets the concurrency (default 4) and
  `--sequential` restores the old one-suite-at-a-time in-process run for
  debugging. On a 4-core box `--ci-safe` went from ~5½ min to ~2¾ min with
  identical results.

## [0.4.20] — 2026-09-06

### Added

- **`jsat refresh`** — a "sync what changed" counterpart to `jsat connect`.
  It checks the installed version against the latest on PyPI (offline-safe,
  reports rather than crashes), then re-reads the bundled
  `jsat/commands/jsat-*.md` files and updates every connected AI tool: new
  skills are added, modified dispatchers/`SKILL.md`/Bob files are re-installed,
  vanished ones are removed, and Continue's `customCommands` are re-merged
  without touching user-owned commands. Tools that are not connected are
  skipped. `--check-only` reports without writing, `--ai <tool>` scopes the
  sync, and `--update` also runs `pip install --upgrade jsat` when a newer
  version exists. Nothing is ever written into the installed package itself —
  every diff is rendered against a throwaway copy of the command files.

- **`switch opencode` in the JSAT shell.** The shell already listed OpenCode
  among its "native CLI tools" upstream in the docs, but `switch opencode`
  actually fell through to the "switch gpt" error path. It now launches the
  real `opencode` binary with JSAT pre-loaded, mirroring `switch codex`.
  `_tool_install_hint` gained an explicit opencode hint
  (`npm install -g opencode-ai`).

## [0.4.21] — 2026-09-06

### Plan & beast: propose first, then run

- **`plan` / `beast` execution modes on every MCP tool.** Any tool call now
  accepts `_mode` (universal arg, injected at `tools/list` time, stripped
  before handlers run):
  - `_mode="plan"` — *nothing executes.* JSAT validates the tool, persists a
    proposal (`proposed` status) keyed by `_dashboard_session` or by tool name,
    and returns the plan as the result. Approve later via the new
    `jsat__execute_plan` MCP tool or `jsat plan run`.
  - `_mode="beast"` — run as long as it takes: the soft budget scales to 5×
    (floor 300 s), the call-depth cap and per-agent sub-budget multiply, and a
    `🐄 beast mode` progress heartbeat fires every ~5 s. Results are tagged
    `_beast`, `journey`, `elapsed_s`, `budget_s`.
  Invalid modes are rejected as JSON-RPC `-32602`. Proposing (`_mode=plan`) is
  zero-execution and safe for `viewer`; `execute_plan` is `developer`-only.
  Plans round-trip as markdown session files in `JSAT_SESSIONS_DIR`.
- **`jsat plan` CLI group** — `list` (`--status`) / `show <id>` / `approve`
  / `run <id>` / `discard <id>`, driving the same stored plans; `run` dispatches
  each approved step through the real MCP dispatcher (budgets, depth caps and
  RBAC all apply). Distinct from the pre-implementation `/jsat-plan` review
  skill.
- **Four new slash commands** — `/jsat dependency` (CVE + import-site audit),
  `/jsat performance` (graph-ranked hot-path profile), `/jsat refactor`
  (blast-radius-first staged refactor), `/jsat release` (contract diff +
  consumer + rollback verification). 50 skills + help = 51.

### Dashboard rebuild (100×)

- **Full rewrite of the dashboard engine and UI** — `jsat/mcp/dashboard.py` and
  the new `jsat/mcp/_dashboard_app.py` replace the two-column session tree with
  a real application: a **live waterfall/timeline** view (wall-clock bars, depth
  nesting, virtualized rows, time-grid labels and a "now" cursor), an
  indented **tree** view, and an **aggregate stats** view. All three share one
  pipeline: session-scoped SSE + a JSON snapshot endpoint, deduped client-side
  by a monotonic `seq`.
- **Full request/response panes** — clicking a call opens a detail drawer with
  the tool's serialized `args` excerpt, the result/error `payload`, budget,
  mode, elapsed time, status and its full event log. Large payloads are
  truncated (`_MAX_ARGS`, `_MAX_PAYLOAD`) with a visible marker.
- **`_mode`/`_beast`/budget wired into the timeline** — each `_CallNode` records
  `mode` (`default`/`plan`/`beast`) and `budget_s`; `start_dashboard(...)` from
  the MCP server passes them through, and the lane highlights beast/plan calls.
  Result bodies are pushed as truncatable `payload` events.
- **Session history & replay** — finished sessions archive automatically to
  `$JSAT_DATA_DIR/dashboard` (or `~/.jsat/dashboard`, oldest 50 pruned) and
  appear in the landing page's recent list. `/jsat/dashboard/replay?file=…`
  steps the app through the archived event timeline at 4×–100× with a
  scrubber; `/jsat/dashboard/compare?a=…&b=…` overlays two archives and renders
  per-call deltas in an aligned table.
- **New endpoints** — `/jsat/dashboard/<slug>/data` (JSON snapshot),
  `/jsat/dashboard/<slug>/events` (session-scoped SSE), `/jsat/dashboard/stats`
  (per-tool aggregates across live + archived sessions), `/jsat/dashboard/
  summary` (active/recent/global-stats feed for the landing page),
  `/jsat/dashboard/archive` + `/archive/<file>`. Legacy SSE/`session/*` URLs
  redirect. `ThreadingHTTPServer` now serves concurrent tabs.
- **Keyboard & UX** — view switching (`1`/`2`/`3`), search (`/`), expand /
  collapse all (`e`/`c`), drawer close (`Esc`), help overlay (`?`). Landing page
  shows live sessions, recent archives, and global counters.

### JSAT Studio — a browser/TUI face for all of JSAT

- **`jsat ui`** starts **JSAT Studio**: a zero-dependency browser app on
  `localhost:7433` (pure stdlib `ThreadingHTTPServer`) with a natural-language
  prompt bar, a command palette (Ctrl+P), and 17 screens covering every tool
  family — Overview, Ask, Graph, Blast, Security, Test Gaps, API Diff,
  Consumers, Data Flow, Incident, Review, Knowledge, Improve, Prompt Lab,
  Tools, Sessions, Plans. `jsat ui --no-open` prints the URL without launching
  a browser.
- **Offline intent router** (`jsat/ui/_intent.py`) — 33 regex rules map free
  text like *"what breaks if I change token_compress?"* to the right tool
  using the MCP registry's bare tool names; unknown intents fall back to
  `query`. No LLM involved, so routing works with every provider (including
  none).
- **`jsat ui --tui`** — an optional terminal UI via the `studio` extra
  (`pip install 'jsat[studio]'`). Without Textual it prints the install hint
  and exits 2 instead of crashing.
- **Reusable HTTP API** — `/api/status`, `/api/index`, `/api/nodes`,
  `/api/tools/<name>`, `/api/prompt`, `/api/sessions`, `/api/plans` are the
  same endpoints the browser app uses, so `curl localhost:7433/…` scripts too.
- Self-test: new `ui` suite (**`ui_http`**, **`ui_prompt`**, **`ui_tui`**)
  boots the real `jsat ui` server against a real indexed scratch repo and
  drives it over real HTTP; the `cli` suite gains `cli_ui_help`.

### Testing

- The dashboard suite now drives the real dashboard engine end-to-end, and the
  new `ui` suite boots the real `jsat ui` server (real subprocess, real HTTP
  against a real indexed scratch repo) with the `cli` suite covering
  `cli_ui_help`. The ci-safe self-test is 181 passed / 0 failed, still with
  byte-identical `~/.jsat` state isolation.

### Testing

- The self-test now really exercises eight previously "accounted for"
  surfaces instead of checking their `--help`:
  - `jsat shell`, `jsat gpt`, `jsat ollama --model` run the real REPL through
    its piped (non-TTY) stdin mode (`cli_shell`, `cli_gpt`, `cli_ollama`).
  - `jsat ollama --tool` delegates to a stubbed `ollama` CLI with the exact
    `launch` argument contract, and refuses cleanly with install guidance
    when `ollama` is absent (`cli_ollama_tool`, `cli_ollama_missing`).
  - `jsat restart` and `jsat resume` each track, stop, and re-track a real
    background process through the shared runtime record
    (`cli_lifecycle_restart_resume`).
  - `jsat session list/show/resume/rm/prune` round-trip a real file in the
    documented on-disk format (`cli_session_roundtrip`).
  - `jsat skills list`/`skills run` execute a real YAML manifest with a script
    source, and fail cleanly on an unknown skill (`cli_skills_run`).
- New connector round-trips: `connect opencode` and `connect bob` at project
  scope, proving the jsat MCP entry, the `/jsat*` command files, and an
  unrelated user key each survive connect and disconnect
  (`connect_opencode`, `connect_bob`).
- The `cli_coverage_complete` gate now allows only `bob` as "inherently
  interactive"; all other launchers/REPLs are genuinely exercised. ci-safe
  self-test went from 162 → 170 passed (0 failed, still byte-identical
  `~/.jsat` state isolation).

### OpenCode parity — what claude/codex had that opencode did not

- **`jsat connect github opencode`** now works, closing the last connector gap.
  `connect github` accepted `claude | cursor | codex | bob | windsurf | gemini`
  but not opencode. It now writes GitHub's MCP server into OpenCode's `mcp` key
  as a typed entry (local `docker run` by default, `type: remote` + url for
  `--remote`), honours `--token-env` (custom names are shimmed through `sh`,
  same as Codex), and — like every other path — only ever writes the env-var
  NAME, never the token value. Scope is XDG-aware via `jsat connect opencode`'s
  own helpers.
- **`jsat review` can now use `opencode_cli` as a reviewer model.** The provider
  factory accepted `claude_cli` and `codex_cli` but silently dropped
  `opencode_cli` as an "unknown provider"; collected findings came back without
  OpenCode. `jsat/_ai/opencode_cli.py::OpenCodeCliProvider` is now wired into
  `_make_provider` and the known-provider set.
- Tests and self-tests back both: `test_connect_github.py` gained project/global
  scope, docker, remote, custom `--token-env`, jsat-preservation and injection-
  guard coverage for opencode; a new `tests/test_review_providers.py` proves the
  three CLI providers construct; the self-test gained `connect_github_opencode`,
  a real round-trip asserting the local docker entry, the remote url and that
  the token value never reaches disk. ci-safe now 171 passed / 0 failed.

## [0.4.19] — 2026-09-05

### Added

- **`jsat opencode` launcher**, mirroring `jsat claude` / `jsat codex`: it auto-connects
  JSAT at project scope (`.opencode/` wiring) and then runs the real OpenCode binary from
  the repo directory, forwarding extra arguments (e.g. `jsat opencode resume <session-id>`).
  This was the documented launcher that never existed — `jsat opencode` previously failed
  with "No such command". Covered by the self-test's launcher matrix
  (`cli_launch_opencode`, recorder stub on PATH for the `opencode` binary).

## [0.4.18] — 2026-09-05

### Added

- **`jsat connect opencode` now supports project scope, mirroring `jsat connect claude`.**
  The default writes `.opencode/opencode.json` (with the MCP command pinned to the repo via
  `--repo`), `.opencode/commands/`, and a `<!-- jsat-start -->` guidance block in the repo's
  `AGENTS.md`, and persists the `opencode_cli` provider to the repo's `.jsat/config.yaml`.
  `--global`/`--scope global` targets `~/.config/opencode/` as before but skips repo pinning
  and the AGENTS.md block. `jsat ollama --tool opencode` and `jsat start opencode` auto-connect
  at project scope, and `jsat disconnect opencode` removes the project wiring (default scope
  `project`) or the global wiring (`--scope global|all`) — including stripping the guidance
  block from AGENTS.md.

## [0.4.17] — 2026-09-02

Everything below was found by running the rebuilt self-test against the real
installed artifact — no mocks, real subprocesses, a real MCP server over real
stdio, a real scratch repo, and a real headless agent. Several of these bugs
were invisible in the worst way: the tool returned a confident empty answer
rather than an error.

### Fixed

- **`jsat export` silently produced an EMPTY archive.** The graph runs in WAL
  mode, so rows committed by the current process still live in the `-wal`
  sidecar; `export` copied the main database file, yielding a valid, readable,
  empty database — while the manifest reported the true node count, so the
  archive looked correct until someone restored it. Affected every in-process
  export: the SDK's `js.index(); js.export()` and the `export_index` MCP tool.
  `ExportTool.export` now checkpoints first, via a new `GraphClient.checkpoint()`.
- **`jsat import` restored nothing usable.** `from_import` opened the graph
  (creating an empty database plus WAL sidecars) and then replaced the file
  underneath that live connection, so `index_status` read the empty one and
  reported `nodes=0`. The safe sequence now lives in one place,
  `JSAT.import_archive`, used by both the CLI/SDK path and the `import_index`
  MCP tool — which previously left the long-lived server holding a handle to a
  replaced database, failing every subsequent call with "Cannot operate on a
  closed database".
- **The `anthropic` provider was broken for every caller.** It sent
  `temperature`, which was removed from the Messages API on the current models
  (Opus 5, Opus 4.7/4.8, Sonnet 5, Fable 5/5.1 all return 400) and dropped
  from the 1.x SDK — so every call raised
  `TypeError: Messages.create() got an unexpected keyword argument
  'temperature'`, regardless of the key. It also read `resp.content[0].text`,
  which raises `AttributeError` when the first block is a thinking block
  (thinking is on by default on current models); text blocks are now selected
  by type. And because the SDK reports missing credentials as a bare
  `TypeError` before any HTTP call, `except AuthenticationError` never caught
  it — a missing key now surfaces as `AIAuthError`.
- **`openai_compat` had no error translation at all**, so a bad key or an
  unreachable `base_url` raised a raw `openai.APIConnectionError` straight
  through to callers that catch jsat's `AIError` family to degrade.
- **`get_ai_provider` silently degraded on a wrong-typed config.** It reads
  `cfg.ai.provider`; handed a bare `AIConfig` it found no `ai` attribute, fell
  through to `"none"` and returned a `NoOpProvider` — AI appeared
  "not configured" with a correct config in place. Now a `TypeError` naming
  the mistake.
- **The MCP server shim never pinned its paths.** `_MinimalJSAT._get_graph()`
  used the resolved data dir while `cfg.graph.path` stayed relative, so
  `export_index` zipped no database and `import_index` restored into
  `<cwd>/.jsat/` — the editor's working directory — while still reporting
  success. The pinning logic is now shared (`_config.pin_paths_to_repo`).
- **Path pinning defeated the fix above.** It rebuilds nested models with
  `model_copy`, which marks their fields explicitly-set, and it ran *before*
  `auto_configure` — so `embeddings.vector_store` looked user-specified for
  everybody and no preset could set it. Pinning now runs after.
- **The capacity guard counted upserts as growth.** Both bulk writers use
  `INSERT OR REPLACE`, so re-inserting known ids replaces rows; counting the
  whole batch made `jsat index --force` fail on any repo above roughly half
  the configured cap. Only genuinely new ids count now.
- **`cache.backend: redis` aborted instead of degrading.** `RedisCache`
  converts a missing package into `ProfileError`, which is not an
  `ImportError`, so the fallback branch was unreachable — a `team` profile
  with a Redis detected but `jsat[team]` absent failed outright.
- **`viewer` could reach a developer-gated capability.** `ithinking_execute`
  runs the same implementation as the developer-only `ithinking_plan`, so
  granting one and not the other was an escalation by another name.
- **`security_scan_file` still gave a false all-clear** for any suffix outside
  a seven-entry allowlist — including `.java`, `.rb`, `.rs`, `.tsx`, `.yml`
  and `.tf`, i.e. most of the languages this same release started indexing.
  The list now covers them and an unscannable file is logged rather than
  reported clean.
- **`get_dependency_cves` dropped unscored advisories.** OSV records often
  carry no CVSS entry, so `_check_cves` scores them `0.0` and the default
  `cvss_min=7.0` hid them — the tool reported `count: 0` while
  `scanned_total` showed them. They are now surfaced separately.
- **`blast-radius --diff <git range>` silently found nothing.** A range was
  forwarded as diff *text*, which parses to zero changed files, so the step
  `ci-setup` generates reported no impact and exited 0 whatever the change
  contained. Ranges are resolved with `git diff`, and an unresolvable one
  exits non-zero.
- **`export`/`import` anchored artifacts by guessing at `graph.path`'s shape**
  (`parent.parent`), which for any custom `graph.path` widened the zip-slip
  containment boundary to the directory holding every repo's store. Both now
  use `jsat_data_dir`.
- **`password` was threaded through import and documented** while nothing
  encrypts or decrypts; passing one now raises `NotImplementedError` instead
  of silently doing nothing.
- **A profile preset overrode explicitly configured values.** With a Neo4j
  container running for some unrelated project, `detect_system` picked the
  `team` profile and `auto_configure` replaced an explicit
  `graph.backend: sqlite` with `neo4j` — so indexing failed outright trying to
  reach Bolt. "Presets are defaults, not overrides" was implemented for
  `ai.provider`/`ai.model` only; it now holds for every field the user
  actually set, in every section.
- **`cache.backend: redis` crashed when no `redis_uri` was given.**
  `redis_uri` defaults to `None`, so the client died on `None.startswith`
  instead of using the documented `redis://localhost:6379` default. A missing
  `redis` package now also logs a clear fallback rather than silently landing
  on the in-memory cache.
- **`get_data_flow` and `get_consumers` never worked.** Both called
  `graph.edges(...)`, a method no backend implemented — the `# type: ignore`
  on the call sites had silenced the warning. `edges(edge_types=…, limit=…)`
  is now part of the `GraphClient` contract with indexed implementations for
  the SQLite backends and a real Cypher one for Neo4j.
- **`security_scan_file` gave a false all-clear for any file.**
  `_detect_secrets` used `path.rglob("*")`, which yields nothing for a file
  path, so a single-file scan examined zero files and reported no findings.
  The dependency-manifest lookup had the same flaw. (Same bug class already
  fixed once in `test_helper.py`.)
- **MCP file arguments were resolved against the server's cwd, not the repo.**
  An agent naturally passes the repo-relative paths the graph stores, but the
  MCP server inherits its cwd from whatever launched it. `validate_migration`
  raised ENOENT; `security_scan_file`, `list_secrets` and `get_test_gaps`
  silently scanned nothing; `create_index_md` wrote an empty INDEX.md to the
  wrong directory. Added `_repo_path` and applied it to every argument that
  touches the filesystem (graph-id arguments deliberately stay relative).
- **TypeScript, Java, Ruby and Rust files were never indexed.**
  `IndexerConfig.languages` defaulted to `python, javascript, go`, so files
  whose parsers exist and whose grammars were installed were skipped in
  silence — contradicting the documented language support. Now defaults to all
  seven; a missing optional grammar still degrades to zero nodes for those
  files rather than failing the index.
- **`jsat ci-setup` generated a workflow that could not run.** It invoked
  `jsat blast-radius`, `jsat contract-check` and `jsat security-review`, none
  of which existed as CLI commands. All three now exist
  (`jsat/_cli_analysis.py`) with the flags the template uses, including real
  SARIF 2.1.0 output for the upload step, and non-zero exits on breaking
  changes or critical findings.
- **26 of 69 MCP tools were unreachable by any non-admin role.** Anyone who
  secured the server with `JSAT_MCP_TOKEN_ROLES` silently lost a third of the
  toolset, including `token_count` and `index_repo`. `_ROLE_PERMISSIONS` now
  covers every registered tool; `import_index` alone stays admin-only, because
  it replaces the whole graph.
- **`get_dependency_cves` reported "not implemented — planned for v0.3"**
  while the osv.dev lookup it needed was already shipping and working inside
  `security_review`. Now wired to it, with real CVSS threshold filtering.
- **`graph.max_nodes` / `max_edges` were never enforced**, so
  `GraphCapacityError` could not fire. Enforced at the bulk-insert boundary —
  the path mass growth takes — where one COUNT per 2,000-row batch is free.
- **Four slash commands referenced MCP tools that do not exist.** Three were
  deliberate ("there is no `jsat__run_app` tool — use Bash") and are kept;
  `jsat-ithinking.md`'s `jsat__tokens` was a genuine error, now
  `jsat__token_count`.
- **All seven skill clusters named skills that never existed**
  (`quickstart`, `newfeature`, `vuln-triage`, …), so every cluster resolved to
  nothing. Remapped onto real shipped commands.
- **`docs/claude-integration.md` linked to a file outside the docs tree**,
  breaking `mkdocs build --strict`.
- **README documented `jsat smart` as a shell command**; `smart` is a slash
  command.

### Changed

- **`_JSAT_SKILLS` is now derived from `jsat/commands/*.md`** instead of being
  a hand-maintained duplicate of them. The two had drifted: ten command files
  had no entry, so Continue and Bob users silently received a smaller command
  set than Claude users, while four stale entries installed commands that no
  longer existed. `jsat/_cli_skills_data.py` drops from ~2,000 to ~690 lines
  and the whole drift class is gone. Continue and Bob now install all 46.
- **`graph.backend: neo4j` now says what it cannot do.** Every tool that
  issues a graph query builds SQLite-specific SQL, which the Neo4j backend
  rejects by design rather than returning wrong data; selecting it previously
  half-worked in silence. It now warns at construction, naming exactly what
  degrades.
- **The embeddings and vector-store config is marked NOT YET WIRED IN**, at
  the schema and in the docs. Three embedder backends and the
  sqlite-vss/qdrant/pgvector settings are implemented but have no call sites,
  so configuring them changes nothing; all retrieval today is
  keyword/substring/Jaccard based. Removed the inert
  `cache.similarity_threshold`, which the docs described as doing cosine
  similarity matching that no cache performs.
- `jsat/mcp/tools.py` deleted — a second, dead 52-entry tool catalogue that
  nothing imported and that had drifted to under 70% of the real registry,
  while reading like ground truth.

### Documentation

- **The Ollama documentation is rewritten.** `docs/ai-providers.md` and
  `docs/integrations/ollama-local.md` now lead with the distinction between the
  two routes that combine JSAT and Ollama — the direct provider (JSAT owns the
  model) versus a launched coding tool (Ollama owns it, and JSAT deliberately
  inherits that choice rather than forwarding a model across providers) —
  because conflating them is the most common source of confusion. Both pages
  now cover the failure mode that actually bites: `ollama serve` answering on
  :11434 says nothing about whether a *model* is pulled, and a daemon with zero
  models reports as present while being unable to complete a request. Added
  the `-cloud` suffix rules, the RAM/timeout interaction, SDK usage, which
  tools need a model at all, and a symptom→cause→fix troubleshooting table.
  Documented that the `[local]` extra is optional: the provider works on a bare
  `pip install jsat` through an HTTP fallback.
- **Corrected two false claims about the profile presets.** The README and
  `docs/configuration.md` said `solo` uses `llama3.2` and `raspberry-pi` uses
  `phi3:mini`; every preset in fact sets `model: None`, because JSAT ships no
  model catalogue and never guesses one.
- **Model names in examples are now ones this release verified** end to end
  (`qwen2.5:0.5b`), or explicit `<model>` placeholders with a pointer to
  `ollama list`, rather than tags that could not be confirmed to exist.
- **The documented default language list matches the code again** — all seven,
  not the three that silently skipped TypeScript, Java, Ruby and Rust files.
- Added `docs/self-test.md` (and a nav entry) covering the suites, the three
  coverage gates, why only third-party binaries are ever substituted, and how
  to read a report.
- Documented `jsat blast-radius`, `jsat contract-check` and
  `jsat security-review` in the CLI reference, and `import_archive` /
  `reload_graph` in the SDK reference.
- **`docs/architecture.md` re-measured at 0.4.17.** Snapshot counts refreshed,
  and the risk table updated: the entries for the parallel skill registries,
  dangling clusters, the dead tool catalogue and the unenforced graph caps are
  resolved, while the claims that `index_status` returns `commit=None` and that
  `lightgraph` is never constructed were simply inaccurate and are removed.

### Added

- **The self-test is now a real self-test** (`scripts/selftest/`, run via
  `scripts/jsat-selftest.sh`). It grew from ~25 checks to ~230 across twelve
  selectable suites, and it exercises **all 69 MCP tools**, **all 38 CLI
  commands**, every public SDK method, all seven connectors round-tripped
  against seeded configs, all nine AI providers, the graph and cache backends,
  the dashboard and its SSE stream, Prometheus metrics, the privacy invariant,
  and the built wheel installed into a clean virtualenv.
  Three coverage gates make it stay complete: a new MCP tool, CLI command or
  public SDK method fails the suite until it is actually exercised.
- 29 regression tests (`tests/test_selftest_regressions.py`) covering every
  fix above.
- `GraphClient.checkpoint()` and `GraphClient.edges()` on the graph contract,
  implemented for all three backends.
- `jsat blast-radius`, `jsat contract-check`, `jsat security-review` as CLI
  commands, with `--sarif`, `--output`, `--fail-on-breaking` and
  `--fail-on-critical`.


## [0.4.16] — 2026-09-02

### Added

- **`scripts/jsat-selftest.sh` / `scripts/jsat_selftest.py`** — a no-mocking,
  end-to-end self-test of the currently installed local `jsat`. Real CLI
  subprocess calls, a real scratch repo indexed for real, the real MCP server
  driven over real stdio JSON-RPC, and an opt-in `--live-agent` mode that
  drives a real headless `claude -p` agent through jsat's actual `--mcp-config`
  and a curated set of `/jsat` skills end-to-end (costs real API tokens, never
  runs by default). Missing external dependencies (Ollama, Neo4j, Qdrant, a
  CLI, an API key) are reported `unavailable`, never a false failure. Emits a
  JSON + Markdown report for any AI agent to triage.
- 2 regression tests in `tests/test_mcp_server.py` covering the service-
  inference fix below.

### Fixed

- **Self-test false failures in restricted environments.** Structlog now sends
  diagnostics through a dynamic stderr proxy, keeping `doctor --json` and MCP
  stdout machine-readable without retaining closed pytest capture streams.
  Connector setup also remains usable when its optional global AI-provider
  preference cannot be persisted to a read-only home directory, and the
  dashboard socket test skips when a sandbox prohibits local sockets.
- **Bogus service inferred from a nested worktree.** `_infer_services_from_files`
  (`jsat/mcp/server.py`) — the fallback used when no explicit `Service` nodes
  exist — took `path.split("/")[0]` as the service name with no exclusion logic
  of its own, unlike the indexer's `IndexerConfig.exclude_patterns`. A nested
  git worktree under a dot-directory (e.g. `.claude/worktrees/<id>/...`, from
  an agent sandbox) was reported as its own "service." Now skips any
  dot-prefixed top-level path component.
- **`jsat claude`'s own `--mcp-config` never set `JSAT_AI_PROVIDER`.**
  `launch_ai_with_jsat_tools` (`jsat/tools/shell.py`) builds a throwaway MCP
  config for the launched session, separate from the one `jsat connect claude`
  writes to `settings.json`. It hardcoded `"env": {}`, so the spawned
  `jsat mcp-server` child only ever saw whatever `~/.jsat/config.yaml` happened
  to have — if that reverted to the `ollama` default, every JSAT tool in the
  launched session silently degraded with no self-correction. Now injects
  `JSAT_AI_PROVIDER=claude_cli` explicitly, same as the connector.
- **`jsat connect claude/codex/bob/opencode` never persisted the AI provider
  choice.** The connector correctly injected `JSAT_AI_PROVIDER` into the MCP
  server's launch env, but nothing wrote that choice into `~/.jsat/config.yaml`
  — so `jsat doctor`, `jsat ai status`, and any invocation outside the live MCP
  process (which doesn't inherit that env var) still reported the untouched
  `ollama` factory default. Added `_persist_ai_provider_if_default` — writes
  the connector's provider choice to the config file, but only when it's still
  the untouched default, never overwriting an explicit user choice.

## [0.4.15] — 2026-09-01

### Added

- **`jsat-internet` skill** (`/jsat internet [query] <question>`) — the one
  sanctioned exception to the "use only `jsat__*` MCP tools" rule, since no
  `jsat__*` tool reaches the live internet. Runs a native `WebSearch`/`WebFetch`
  lookup (docs, current library versions, public CVEs, best-practice guidance),
  with a redaction pass before anything leaves the machine, prompt-injection
  caution on fetched page content, mandatory source citation, and an optional
  `--context` flag to also ground the answer against this codebase via
  `jsat__query`. Wired into `/jsat magic` as an opt-in "Layer W" — never
  auto-selected for a task that's purely about this repo's own code.
- **`jsat-help.md` is now a generated artifact, not hand-maintained.**
  `_generate_help_body()` (`jsat/_cli_skills_data.py`) builds it fresh from the
  live `jsat/commands/jsat-*.md` catalog every time `jsat connect <tool>` runs
  — the same source of truth the main dispatcher and Codex skill already use —
  so it can no longer drift stale (it previously listed deleted commands and
  omitted new ones after a catalog change).
- **Default AI input-correction before every `/jsat <command>` routes.**
  Free-form `/jsat` invocations are now run through an AI prompt-rewrite pass
  (spelling/grammar correction, clarity tightening) before being routed to the
  matching command, across both the Claude and Codex dispatchers. Skipped
  automatically for literal payloads (diffs, file paths, code blocks, git
  refs, URLs) and for any call passing `raw=true`. If the rewrite materially
  changes the input, the rewritten text is shown back to the user
  (`📝 Interpreted as: ...`) rather than silently substituted.
- **Post-completion Learning Module.** After every `/jsat <command>` finishes,
  a lightweight pass checks whether anything durable was learned: facts about
  the current project are saved to that project's knowledge base
  (`jsat__knowledge_add(..., category="project-learning")`); facts about
  JSAT's own tools/skills misbehaving are saved to a `/jsat improve` backlog
  (`category="jsat-improvement"`) instead of being patched inline. Most
  invocations save nothing — this only fires when something concrete
  surfaced.
- **New `/jsat` skills**: `merge`, `rebase`, `cherry-pick` (git-mutation
  workflows with non-destructive conflict forecasting, fast-forward
  short-circuits, and explicit confirmation before any mutating step),
  `verify`, `pr-describe`, `service-health-check`, `changelog`, `dead-code`,
  `upgrade-impact`.
- Catalog cleanup: `think`, `reflect`, `token-budget`, and `knowledge-add`
  were folded into `ithinking`'s subcommands, `tokens --model`, and
  `knowledge add` respectively, removing four redundant/overlapping commands.

### Fixed

Whole-project security and correctness audit (5 parallel deep-review passes
plus `ruff`/`mypy`/the full `pytest` suite, followed by 4 parallel fix passes
— every fix below ships with a regression test):

- **Zip-slip path traversal in `jsat import`** (`jsat/tools/export.py`) — a
  crafted archive could write outside `.jsat/` via `../` or an absolute entry
  name; extraction targets are now validated to stay inside the destination
  root.
- **Shell/command injection (3 separate cases)**: the API-key-to-shell-profile
  writer (`jsat/tools/shell.py`), `--token-env` in Codex GitHub connect
  (`jsat/_cli_connect.py`), and the repo path in `jsat index --watch`
  (`jsat/_cli_index.py`) all now quote/validate untrusted input before it
  reaches a shell string.
- **`jsat knowledge-ingest` crashed unconditionally**, even with `--dry-run`
  (`jsat/_cli_tools.py` referenced a nonexistent `IngestRecord.source_file`
  attribute).
- **Neo4j-backed repos silently got wrong or crashing results** from `query`,
  `blast_radius`, and other tools: raw SQLite SQL was being sent to Neo4j as
  Cypher. `Neo4jGraph.query()` now fails loudly with a clear error instead of
  crashing unhandled or silently returning an empty/placeholder result.
- **`lightgraph` backend was silently unreachable** — `backend: lightgraph`
  fell through to SQLite with no warning despite being a documented option;
  now correctly wired.
- **`get_index_status`/`doctor` always reported `is_fresh: true`**, even long
  after the repo changed with no re-index — now compares the indexed commit
  against current HEAD.
- **`get_test_gaps` on a single file silently reported "0% coverage, 0
  untested functions"** (a self-contradictory result) instead of checking the
  file itself — `Path.rglob()` on a file (not a directory) yields nothing,
  with no error.
- **The entropy-based secret scanner had a systemic false-positive bug** —
  it flagged its own regex-pattern definitions and ordinary long identifiers
  as "high-entropy secrets" (14 of 14 findings on this repo's own `jsat/`
  package were false positives). Token extraction now uses the same
  charset-restricted regex real secrets are made of, plus a heuristic for
  literal alphabet/charset-enumeration strings, which are high-entropy by
  construction regardless of tokenization.
- **`security_review`'s `severity_threshold` only filtered Semgrep findings**
  — secret and CVE findings ignored it entirely; now filtered uniformly.
- **Several scoping/filter parameters were silent no-ops**: `query`'s
  `service` filter only scoped the Service summary (Endpoint/Table/Function/
  Class sections ignored it); `incident`'s `services` filter was never
  threaded through to commit scoring; `blast_radius` fabricated a fake start
  node for an unresolved target instead of returning empty, so its "no start
  nodes found" warning could never fire.
- **`contract` never flagged a newly-required field as a breaking change** —
  only field/endpoint removals were classified breaking.
- **`migration` always classified `ALTER TABLE ADD COLUMN` as a safe
  metadata-only lock**, even with `NOT NULL DEFAULT ...`, which triggers a
  full-table-rewrite-class lock on Postgres <11.
- **Malformed JSON config files were silently overwritten** by every
  `jsat connect <tool>` variant instead of aborting with a clear error.
- **AI provider error handling was inconsistent** across `ollama`/
  `anthropic`/`openai`: a few paths leaked a raw SDK exception (missing
  response key, client-construction failure, connection/status errors)
  instead of the normalized `AIProviderError`/`AIAuthError` used everywhere
  else.
- **`jsat stop <tool>` left orphaned child processes on macOS/Windows** — the
  descendant-process lookup relied on Linux's `/proc`, now falls back to
  `psutil`.
- **MCP server hardening**: hard-timed-out tool calls are now tracked
  (previously silently abandoned, with a risk of two calls running
  concurrently against shared state); concurrent `/jsat` dashboard sessions
  with different names no longer collide into one tab; a Prometheus
  metrics-port conflict now fails synchronously instead of reporting success
  before the bind error surfaces.
- **Knowledge-base re-ingestion accumulated permanent duplicates** — editing
  a living doc (CLAUDE.md, an ADR, a runbook) and re-running
  `ingest_directory`/`scan_repo` never superseded the prior version; entries
  are now flagged stale when a newer ingestion from the same source file
  lands.

## [0.4.14] — 2026-08-31

### Added

- **DeepSeek API provider.** `jsat ai use deepseek --model deepseek-chat` (or
  `deepseek-reasoner`) — reached through the existing `openai_compat` backend
  (`https://api.deepseek.com/v1`), same pattern as Gemini/LM Studio. Not a coding-agent
  CLI — no `jsat connect deepseek`/`jsat deepseek` launcher, since there's nothing to
  launch. Documented separately from "DeepSeek Harness" (`dsh`), an unrelated
  Ollama-launchable coding-agent CLI JSAT does not integrate with.
- **Dedicated docs for Bob Shell** (`docs/integrations/bob.md`) and **docs nav
  regrouped into per-tool tabs** (Claude, Codex, OpenCode, Bob, Ollama, DeepSeek, plus
  a catch-all Documentation tab) in `mkdocs.yml`.
- **`jsat connect ollama <tool> --model <model>` persists a default model.** A later
  bare `jsat ollama --tool <tool>` (or the new `jsat ollama <tool>` shorthand) reuses
  it instead of showing Ollama's interactive selector every time. Rejected when
  targeting `all` — pick one tool per remembered model.
- **Bare `jsat ollama` reuses a model already set via `jsat ai use ollama --model`.**
  Previously it ignored the persisted config and re-ran "auto-select only if exactly
  one model is registered," which failed whenever more than one model was installed.
- **`jsat ollama` accepts a positional shorthand.** `jsat ollama opencode` is
  equivalent to `--tool opencode`; `jsat ollama <model>` is equivalent to `--model
  <model>`. Passing both the positional and the matching flag is an error.

### Fixed

- **`jsat restart`/`jsat resume` now reject `--model` on a non-Ollama route**, matching
  `jsat start`'s existing guard. Previously they silently dropped an explicitly passed
  `--model` when the resolved route was native, while the status line still printed it
  as if it had taken effect.
- **A native/no-op launch route no longer persists a stale model.** `_launch()` now
  clears `model` whenever `via != "ollama"` before printing the status line and before
  writing the `LifecycleRecord`, so a leftover Ollama model can't leak into a later
  `restart`/`resume`'s inherited state.
- **Ollama-launched-Claude MCP routing now actually detects.** `detect_launch_ai_context`
  required `ANTHROPIC_DEFAULT_SONNET_MODEL` to be set before recognizing an
  Ollama-launched Claude session — but per docs.ollama.com, `ollama launch claude` only
  sets `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`, and `ANTHROPIC_API_KEY`; no
  documented env var carries the model. Detection now fires on base URL + auth token
  alone (model is read best-effort, `None` if absent), so this path was silently dead
  before.
- **`jsat ollama --tool <tool>` now propagates Ollama's real exit code.** Previously the
  subprocess result was discarded and the command always exited `0`, even when
  `ollama launch <tool>` itself failed.
- **`jsat ollama --tool codex --restore`** forwards Ollama's documented
  `ollama launch codex --restore` flag (removes the saved `~/.codex/ollama-launch.config.toml`
  profile) — rejected in combination with `--config`/`--model`/`--yes`, matching every
  documented example.
- **`jsat ai use <alias>` / `switch_ai()` now actually persist the right API key
  variable.** `resolve_alias()` never returned an `api_key_env`, so both call sites
  unconditionally cleared or hard-coded it to `None` on every provider switch — meaning
  `jsat ai use gemini` could never wire `GEMINI_API_KEY` to the runtime `openai_compat`
  provider (it silently fell back to looking for `OPENAI_API_KEY` instead). Aliases now
  carry their own key-env override; `gemini`/`gemini-pro` correctly resolve to
  `GEMINI_API_KEY`, and the new `deepseek` alias resolves to `DEEPSEEK_API_KEY`.

## [0.4.13] — 2026-08-30

### Added

- **Provider-specific integration documentation.** The MkDocs site now has a tabbed
  chooser and complete standalone guides for native Claude, Codex, and OpenCode;
  direct Ollama; and Claude, Codex, or OpenCode launched through Ollama. Every guide
  covers connection, model ownership, launch, lifecycle, verification, troubleshooting,
  and the local-pull versus cloud-sign-in distinction. README includes the same route
  matrix and links.
- **Managed AI-client lifecycle.** New top-level `jsat start`, `stop`, `restart`,
  `resume`, and `ps` commands manage Claude, Codex, and OpenCode across native and
  Ollama routes. The default target is `all`; multi-client interactive actions open
  one terminal per client. Stop validates JSAT's recorded process-start identity
  before signaling a PID and never searches for or kills unrelated tool processes.
- **Ollama coding-tool launchers support local and cloud models.** `jsat ollama
  --tool claude|opencode|codex` delegates to Ollama's official launcher, keeps the
  interactive model selector when `--model` is omitted, and identifies cloud-suffixed
  models without changing the existing plain `jsat ollama` shell behavior.
- **OpenCode MCP connection and first-launch auto-connect.** `jsat connect opencode`
  writes a merge-safe global OpenCode MCP entry and installs `/jsat` plus `/jsat-help`,
  while `jsat ollama --tool opencode` creates or repairs both automatically before
  launch. This works when OpenCode is managed only through `ollama launch opencode`;
  no standalone `opencode` binary is required.
- **Ollama connection dispatcher.** `jsat connect ollama` configures JSAT for all
  supported Ollama-launched clients (Claude, Codex, and OpenCode); `--tool opencode`
  and `tool=opencode` select one client. Direct and Ollama-launched clients share
  their normal MCP configuration, so no duplicate connection state is introduced.

### Fixed

- **Provider selection is deterministic and model-neutral.** Explicit AI settings now
  survive profile auto-configuration; MCP never falls through to a different installed
  CLI; provider switches clear stale model, URL, and key-environment fields; and aliases
  no longer embed model IDs. Missing models stop with discovery, pull/sign-in, and
  explicit-selection help.
- **Crack and MCP helper regressions.** Moderator-only crack runs no longer create a
  zero-worker executor, and `blast_radius_file` accepts the documented `path` argument
  while retaining compatibility with the legacy `file` spelling.
- **Provider changes no longer leak a model from the previous provider.** Native
  Claude, Codex, OpenCode, and Bob connectors omit `--model` unless the user set
  one explicitly. Direct Ollama selects the sole registered model or stops with
  `ollama list`, `jsat ai models`, pull/sign-in, and selection help; it never
  guesses a built-in fallback model.
- **MCP AI provider isolation.** Native Claude, Codex, and OpenCode now use their
  matching CLI provider without inheriting an Ollama model or falling across to a
  different CLI. Ollama-launched OpenCode and Claude instead inherit the exact local
  or cloud model selected by `ollama launch`; JSAT no longer asks for a second pull.
- Ollama calls fall back to the server's native HTTP API when the optional Python
  `ollama` SDK is absent, and both `:cloud` and `-cloud` model names are recognized.

## [0.4.12] — 2026-08-19

### Fixed

- **Codex-backed AI synthesis works across CLI flag versions.** The `codex_cli`
  provider now sets `approval_policy="never"` through Codex's stable config
  override instead of passing the version-specific `--ask-for-approval` flag.
  Prompts are sent over stdin as well, avoiding process-list exposure and
  command-line length limits for large graph contexts.

## [0.4.11] — 2026-08-17

### Fixed

- **`jsat codex resume <session-id>` now works.** `jsat codex` forwards trailing
  Codex CLI arguments after auto-connecting JSAT, so Codex subcommands keep their
  native behavior while JSAT still controls `--repo`.
- **Codex now gets a real JSAT command dispatcher.** `jsat connect codex` installs
  one global `~/.codex/skills/jsat/SKILL.md` file so `$jsat magic TASK` uses the
  bundled JSAT command instructions and `jsat__*` MCP tools instead of falling back
  to Claude-oriented guidance or generic reasoning. No project-local files are
  generated.

## [0.4.10] — 2026-08-17

### Added

- **OpenAI Codex CLI provider support** via `codex exec`, used as a read-only,
  ephemeral AI provider for JSAT MCP tools when Codex is installed.

### Fixed

- **`jsat connect codex` no longer scaffolds project-local Codex files.** Codex
  integration now writes a single `[mcp_servers.jsat]` entry to
  `~/.codex/config.toml`; JSAT capabilities are served by the MCP server and package
  modules at runtime. `jsat codex --repo <path>` launches Codex in the target repo
  without creating `.codex/`, `AGENTS.md`, or `.agents/skills` there.
- **Documentation now matches current Codex and provider behavior.** README and docs
  now describe `codex_cli`, the 69-tool MCP surface, the 41 Claude/Bob command count,
  Codex's config-only setup, and current version examples.

## [0.4.9] — 2026-08-15

### Added

- **`jsat connect github`** — wires GitHub's MCP server into the same config JSAT uses
  (Claude Code, Cursor, Codex, Bob, Windsurf, Gemini), so an AI can pair codebase
  knowledge with issue history: locate a failure with the graph, search GitHub for a
  known issue, read the PR that caused a regression, and file a report built from a
  privacy-filtered `jsat improve` bundle. Local Docker image by default,
  `--remote` for GitHub's hosted endpoint. **The token value is never written to
  disk** — only the env var name (`${GITHUB_PERSONAL_ACCESS_TOKEN}`), expanded by the
  MCP client at run time. The guidance block gained the matching workflow, including
  "search before filing" and "never paste raw tracebacks into GitHub".
- **`AGENTS.md`** — complete context for an AI agent doing further development on
  JSAT: repo map, call flow, extension cookbook for each surface, enforced
  conventions, testing, the environment traps that actually cost time (copied installs
  shadowing the checkout, typer's vendored click, the long-lived MCP server, cwd on
  `sys.path`), privacy/safety invariants, known debt, and a pre-flight checklist.

### Fixed

- **`local_test.sh --doctor` reported a copied install as editable.** It probed with
  `python -c` from the repo root, where cwd is `sys.path[0]` and `./jsat` shadows
  site-packages — so the check could never fail. Console scripts do *not* get cwd on
  the path, which is exactly how a stale copy silently served the `jsat` binary while
  every check said the environment was fine. The probe now runs from a neutral
  directory.

## [0.4.8] — 2026-08-15

### Added

- **Session management is real code now** (`jsat/_sessions.py` + `jsat session` CLI). The
  session format was previously only prose in each skill's markdown telling the *AI* to
  hand-write the file, so no two skills produced quite the same thing and `--continue` had
  nothing dependable to read. Create/load/list/resume/prune are implemented once, the
  on-disk format is unchanged and still hand-editable (ticking a checkbox in your editor is
  honoured), and `JSAT_SESSIONS_DIR` overrides the location.
  New: `jsat session list|show|resume|rm|prune`.
- **Notes** — `jsat note add|list|search`, stored as knowledge entries with
  `category: note`. Deliberately a thin CLI over the existing `KnowledgeTool` rather than a
  second store, so notes are searchable next to ADRs and runbooks and are visible to every
  AI tool through the MCP knowledge tools.
- **`jsat connect claude` now writes a `CLAUDE.md` block** so Claude reaches for JSAT
  unprompted — slash commands only fire when the user types one. The guidance is directive
  (a table of "user asks X → call this FIRST") and instructs Claude to report, in one line,
  what each JSAT call actually found, and to say plainly when a tool added nothing.
  Opt out with `--no-claude-md`; `jsat disconnect claude` removes only the marked block.
- **`jsat improve` — self-improvement.** JSAT now passively records friction it hits in *itself*
  (crashes, capability gaps, bad errors, budget overruns), nudges the developer when one issue
  recurs, and on request uses their configured AI provider to diagnose it and draft a patch to
  JSAT's own source. The result is an inert "improvement bundle" plus an optional pre-filled
  GitHub issue the developer reviews and submits themselves.
  - New `jsat/_improve/` package: `record_signal()` (never raises, stdlib-only, zero cost on the
    happy path), an atexit flush + nudge, and an on-disk store at `~/.jsat/improve/`.
  - **Privacy contract:** capture is JSAT-internal-only and hard-filtered. Only JSAT's own stack
    frames (relative paths), exception *type* names, tool names, versions and config *keys* are
    stored. Anything referencing the user's code, paths, identifiers or queries is **dropped, not
    redacted**, and a second adversarial pass re-checks every record — and every bundle file,
    including AI output — for machine identifiers, secrets and env-var values.
  - **JSAT never patches its own installed source.** Patches are validated in a throwaway temp
    copy and stay inert data until a human reviews them in a PR. All writes funnel through
    `_safe_write()`, which refuses any target outside the improve store.
  - Opt out with `JSAT_NO_IMPROVE=1`, `privacy.no_telemetry: true`, or `improve.enabled: false`.
    Capture is automatically disabled in CI.
  - New read-only MCP tool `improve_status` and slash command `/jsat improve`.
  - New `ImproveConfig` config section; new `jsat/_secrets.py` (secret patterns extracted from
    `tools/security.py`, re-exported there for compatibility).

### Changed

- **`local_test.sh` rewritten.** It now finds every venv that has jsat (preferring this
  repo's `.jsat.venv`, deduped by `sys.prefix`), and adds `--doctor` (flags a stale
  non-editable install shadowing the checkout, a version mismatch against `pyproject.toml`,
  and typer/click drift between environments) and `--both` (run the suite in every venv).
  Test runs are isolated with a temp `JSAT_IMPROVE_DIR`/`JSAT_SESSIONS_DIR` so a
  local run never touches real user data.
  Fixes: `--watch` passed an invalid `--no-watch` argument and aborted; Python discovery was
  macOS/pyenv-only and never looked at `.jsat.venv`.
- **Lint now enforces what `pyproject.toml` declares.** CI ran
  `ruff check jsat/ --select E,F,I --ignore E501,E402,E701,E702,E741,F841,F401` — a
  permissive override that ignored the project's own `[tool.ruff]` config and never linted
  `tests/` at all. That hid **84 real findings**, every one of them in `tests/`: 29
  semicolon-joined statements, 20 unsorted import blocks, 16 over-length lines, 15 unused
  imports, 3 deprecated `typing` imports, 1 pointless f-string. All 84 are fixed, and both
  CI and `local_test.sh` now run the same bare `ruff check jsat/ tests/`, so the declared
  config is the single source of truth and the two cannot drift apart again.
  The semicolon splits were done via `tokenize` rather than string splitting, because
  several of those lines contain semicolons *inside string literals* (embedded Rust/SQL
  fixtures) that a naive split would have corrupted. Test count is unchanged at 490.
- **Dependency upper bounds on `typer` and `click`** — `typer[all]>=0.12,<0.28`,
  `click>=8,<9`. Typer 0.27 began vendoring click as `typer._click`, whose `UsageError`
  is a *different class* from `click.UsageError`; that silently broke
  `jsat connect <unknown>` on the real CLI while the test suite — running an older typer
  — stayed green. JSAT now handles both, but the majors are capped so a future release
  cannot shift these internals again unnoticed. Tested against typer 0.23.x/0.27.x and
  click 8.1.x/8.4.x.
- **Console entry point is now `jsat.cli:main`** (was `jsat.cli:app`) so unhandled crashes can be
  recorded before being re-raised unchanged. Behaviour is otherwise identical; pip regenerates the
  script on install/upgrade, so existing installs pick this up on their next `pip install -U jsat`.
- `jsat connect <unknown>` and `jsat disconnect <unknown>` now redirect AI provider names to
  `jsat ai use` and suggest the closest tool for typos, instead of a bare Typer error.
- `jsat ai use` accepts every documented provider alias (`claude_cli`, `gpt`, `bob`, `haiku`, …)
  via a new shared alias table in `jsat/_ai/aliases.py`, used by the SDK, shell and CLI alike.

### Fixed

- **Ollama provider ignored `ai.base_url`** — `complete()` and `stream()` used the module-level
  client, which always talks to `localhost:11434`, silently discarding a configured host.
- **Opaque Ollama 404s** — a missing model now reports which models *are* installed and the exact
  command to use one, instead of `model 'x' not found (status code: 404)`.
- `jsat ai use claude_cli` / `bob` / `gpt` previously failed with "Unknown provider" despite being
  documented in the README and in the command's own `--help`.

## [0.4.7] — 2026-08-01

### Fixed

- **Universal MCP params now declared in every tool schema** — `_dashboard`, `_dashboard_session`,
  and `_budget` are injected into every tool's `inputSchema.properties` at `tools/list` time via a
  new `_UNIVERSAL_SCHEMA_PARAMS` constant in `server.py`. Previously, Claude Code validated params
  against `inputSchema` and silently dropped any undeclared param, so `_dashboard=true` was never
  passed to the server even when explicitly requested. All three params remain optional and are
  still popped by `_handle()` before handlers see them — no handler behaviour changes.

## [0.4.6] — 2026-08-01

### Added

- **Single-tab session tree dashboard** — `dashboard=true` now opens ONE persistent
  browser tab per `/jsat` command at `http://localhost:7432/jsat/dashboard/<command>`
  (e.g., `/jsat crack ... dashboard=true` → `localhost:7432/jsat/dashboard/crack`).
  All tool calls in the session stream into the same collapsible tree; sub-calls nest
  under their parent. Previously opened a new tab per tool call.
- **Dashboard landing page** at `http://localhost:7432/jsat/dashboard` — lists all active
  and recently completed sessions with links. Auto-refreshes every 5 s. Bookmark this to
  always find what's running without knowing the session name.
- **Crack agent full text in dashboard** — when `/jsat crack dashboard=true` is used,
  the complete response from every war room agent (architect, security, implementer,
  tester, skeptic, moderator) appears in the dashboard tree in blue, not just a 120-char
  preview. Final synthesis also shown in full.
- **`dashboard_only(label, event_type)`** in `jsat/_call_context.py` — push an event to
  the dashboard only, without adding to the timeout event log. Used for large text that
  would be noisy in timeout messages (agent responses, synthesis outputs).
- **`_dashboard_session` MCP param** — groups all tool calls from one `/jsat` command
  into one tab. Handled automatically by skill files; no manual action needed.
- **Idle watcher** — background thread fires `session_done()` after 30 s of no active
  calls so the session closes cleanly without an explicit signal from skills.
- **`jsat/mcp/dashboard.py`** — complete session tree redesign. `_DashboardSession` /
  `_CallNode` data model; module-level singleton server (stays alive across sessions);
  backward-compat redirects `/events` → `/jsat/events`, `/dashboard/session/<x>` →
  `/jsat/dashboard/<x>`.
- **`jsat/_call_context.py`** — extracted from `server.py` to avoid circular imports.
  Contains `_call_ctx` (thread-local), `checkpoint()`, and the new `dashboard_only()`.
- Dashboard color-coding: 🟡 amber checkpoints, 🟢 green results, 🔵 blue agent
  responses (`agent_response` CSS class, pre-wrap with left-border indent), 🔴 red
  errors, 🟠 orange over-budget warnings.
- **`JSAT_DASHBOARD_PORT`** env var to override the default port `7432`.
- All 40 command skill files updated with `_dashboard_session` carry-through rules and
  correct dashboard URL format.
- **Docs overhaul**: README, `docs/claude-integration.md`, `docs/cli-reference.md`, and
  `docs/tools.md` all updated to reflect the new single-tab URL, session lifecycle, tree
  UI, landing page, and crack agent text.

### Fixed

- Resolved all ruff lint errors (E501, I001, F541, SIM105, SIM102, F401) across 17 files.
- Added `per-file-ignores` for template-string files (`_cli_skills_data.py`) and inline
  HTML/CSS/JS generation (`dashboard.py`, `server.py`) to avoid spurious E501 warnings.
- Added `.git/hooks/pre-push` to run `ruff check jsat/` before every push.

## [0.4.5] — 2026-08-01

### Changed

- **MCP budget = soft notification threshold, not a hard kill** (`jsat/mcp/server.py`):
  Tool time budgets (`_TOOL_BUDGETS`, `_DEPTH_BUDGETS`) now trigger an `⏱` MCP progress
  notification to the AI when exceeded — the tool call **keeps running**. A hard safety-net
  timeout fires at 5× the soft budget and is the only thing that force-kills a call.
  AI receives: which tool is slow, elapsed time, last progress events, and a suggested remedy.
  AI decides: wait / skip / split / optimize — on its next turn.
- `_timeout_response` renamed to `_hard_timeout_response`; result key changed from `_timeout`
  to `_hard_timeout` to distinguish hard kills from soft-budget notifications.
- Added `_monitor_budget` background thread per tool call: polls until budget or call completion,
  then fires `_notify` exactly once with context, then exits.
- Slow-completed calls (finished after soft budget) annotate the result with `_slow=True`,
  `elapsed_s`, `budget_s` so AI can factor in the delay without it being an error.
- Slash command guidance updated in all affected command files (`jsat-magic`, `jsat-query`,
  `jsat-cohesion`, `jsat-incident`, `jsat-test-gaps`, `jsat-coverage`) to explain
  `⏱ notification` vs `⛔ hard timeout` semantics.

## [0.4.4] — 2026-08-01

### Added

- **`/jsat-help` slash command**: lists all 39 commands with one-liners when called with
  no args; `/jsat-help <command>` shows full description, flags, and examples for that command.
  Installed as a standalone `jsat-help.md` file alongside the `/jsat` dispatcher.
- `_write_jsat_dispatcher` now writes `jsat-help.md` as a separate file after building
  `jsat.md`, ensuring `/jsat-help` survives the dispatcher's glob-delete step.
- `jsat connect claude` and `jsat connect bob` automatically set `JSAT_MCP_ALLOW_INSECURE=1`
  in the MCP server environment so local dev works without manual env var setup.

### Changed

- MCP server default reverted to **warn-but-allow** (open access with startup warning) when
  no auth env vars are set. Auth is only enforced when `JSAT_MCP_TOKEN` or
  `JSAT_MCP_TOKEN_ROLES` is explicitly configured. This restores local/single-user dev
  connectivity that the v0.4.3 fail-closed change broke.

### Fixed

- CI ruff I001 (import sort) and F821 (undefined names) in all 7 new `_cli_*` modules
  introduced by the cli.py split.

## [0.4.3] — 2026-08-01

### Security

- **MCP server RBAC fail-closed** (`jsat/mcp/server.py`): The server previously allowed all
  tool calls to proceed unauthenticated when neither `JSAT_MCP_TOKEN` nor
  `JSAT_MCP_TOKEN_ROLES` was set. This exposed `list_secrets`, `validate_migration`,
  `knowledge_add`, `index_repo`, and all other tools to unauthenticated callers by default.
  The server now fails closed: all tool calls (except `initialize`/`notifications/initialized`)
  are rejected with HTTP-equivalent 401 when no auth is configured.
  **Migration**: set `JSAT_MCP_ALLOW_INSECURE=1` to restore the previous open behaviour
  (local/single-user dev only), or configure `JSAT_MCP_TOKEN` or `JSAT_MCP_TOKEN_ROLES`.
- Moved `_auth_token` initialization from `run()` into `__init__()` for consistency with
  `_token_roles`; both auth mechanisms now initialized at server construction time.
- Startup log clearly reports auth mode: `mcp_auth_enabled`, `mcp_rbac_enabled`,
  `mcp_auth_insecure` (with warning), or `mcp_auth_unconfigured` (error).

### Changed

- **Split `jsat/cli.py` (4,416 lines) into 8 focused modules** for maintainability:
  `_cli_common.py` (app objects + shared utils), `_cli_skills_data.py` (skill definitions),
  `_cli_launchers.py` (AI launcher commands), `_cli_connect.py` (connect subcommands),
  `_cli_ai.py` (AI provider management), `_cli_tools.py` (tool commands),
  `_cli_index.py` (graph/index commands), `_cli_setup.py` (setup/config/package).
  `jsat/cli.py` is now a 22-line entrypoint. Pure refactoring — no behaviour change.

### Added

- **`tests/test_mcp_server.py`**: 17 new tests covering `_allowed()` role/permission matrix,
  fail-closed default rejection, `JSAT_MCP_ALLOW_INSECURE=1` opt-in, legacy single-token
  auth (correct/wrong/empty token), RBAC token-roles (known/unknown token, viewer blocked
  from `list_secrets`), and malformed JSON in `JSAT_MCP_TOKEN_ROLES` (graceful degradation).

## [0.4.2] — 2026-07-31

### Added

- **Session + actions files for big skills** (`magic`, `crack`, `sprint`, `prompt`):
  Every major skill now writes a session checkpoint file (`~/.jsat/sessions/<skill>-<slug>.md`)
  for `--continue` resume, and an actions file (`~/.jsat/sessions/<skill>-actions-<slug>.md`)
  at synthesis time. The actions file is immediately executed in sequence — the skill
  recommends and acts, not just recommends.
- **`jsat-magic`** session + actions files: `--continue` resumes interrupted runs;
  actions file auto-executes synthesis recommendations.
- **`/jsat` single dispatcher**: All 39 skill files consolidated from individual
  `~/.claude/commands/jsat-*.md` into one `~/.claude/commands/jsat.md` with `## <command>`
  sections. Eliminates command palette pollution.

### Fixed

- **False-positive secret detection** (`jsat/tools/security.py`): Entropy threshold raised
  from 4.5 → 4.8, minimum token length raised from 20 → 24 characters. Eliminates
  false-positive alerts on CLI skill instruction text, test fixtures, and rich markup.
- **`.claude` worktrees polluting graph index** (`jsat/_models.py`): Added `".claude"` to
  the default `exclude_patterns` in `IndexerConfig`. Agent worktrees created by Claude Code
  during parallel tasks no longer appear in test-gaps, security scan, or cohesion reports.
- **Lint (ruff I001)**: Added missing blank line between `import shutil` and
  `from jsat._config import jsat_data_dir` at two locations in `cli.py`.

### Changed

- **`jsat-crack`** default phases: N=6 (one agent per phase for maximum granularity).
  Phase 5 (Skeptic) now explicitly challenges Phase 1 (Architect) and Phase 3 (Implementer)
  by name rather than giving generic concerns.
- **`jsat-prompt`** default phases: N=6. Phase 1 Discuss step now classifies query type
  (structural/lookup/security/incident/coverage/general) and selects primary tool before
  optimizing.

## [0.4.1] — 2026-07-31

### Added

- **`jsat-magic`** — AI-orchestrated skill composer. Analyzes any task, composes a
  minimal-but-sufficient skill sequence from all 39 skills using a 6-layer dependency
  model (context → discover → analyze → plan → execute → verify → record), executes
  adaptively, and converges when the task is answerable. Flags: `--depth quick/standard/deep`,
  `--preview`, `--budget N`, `--service <name>`.
- **`jsat-plan`** — Pre-implementation planning gate. Six forcing questions + three
  review perspectives (scope, architecture, security) before any code is written.
  Backed by `jsat__ithinking_audit_assumptions`, `jsat__blast_radius`, `jsat__get_auth_coverage`.
- **`jsat-decide`** — Architectural decision journal. `log`, `list`, `search`, and
  `context` subcommands backed by the JSAT knowledge base (category="decision").
  `context <file>` surfaces relevant decisions via blast-radius cross-reference.
- **`jsat-sprint`** — Seven-stage delivery workflow: Think → Plan → Build → Review →
  Test → Ship → Reflect. `--stage N` resumes mid-sprint. `--dry` previews the plan.
  Final output includes ship readiness and decisions worth logging.
- **`jsat-cohesion`** — Code health analysis. Flags files > 800 lines, functions with
  cyclomatic complexity > 10, and classes with > 15 methods. Cross-references with
  blast-radius to surface the highest-impact refactoring targets first.

### Fixed

- **Shell injection** (`cli.py`, `jsat index --watch`): `shell=True` with unquoted `target`
  path replaced with two `subprocess.Popen` calls connected by pipe. `find`'s `-o` is a
  find operator, not a shell operator — no shell needed. Injection surface eliminated.
- **Timing oracle** (`mcp/server.py`): MCP auth token comparison replaced with
  `hmac.compare_digest` (constant-time). Previously `!=` leaked timing information
  proportional to the matching prefix length.
- **`SQLiteGraph.nodes_by_label` missing**: `jsat__list_services` failed with
  `AttributeError: 'SQLiteGraph' object has no attribute 'nodes_by_label'`. Added the
  method via `execute_sql("SELECT ... WHERE label=?", [label])`.

## [0.4.0] — 2026-07-31

### Added

- **`jsat-aw` — Workflow advisor**: classifies tasks (feature/bugfix/security/understand/incident/refactor/review) and runs the optimal JSAT tool sequence end-to-end. `--dry` shows the plan without running. `--type` forces a specific workflow.
- **`jsat-lazy` — Reuse-first planning**: 5-rung ladder checks the indexed graph for existing implementations before suggesting new code. `--audit` scans diffs for over-engineering. `--review` checks proposals for duplication.
- **`jsat-smart` — Terse mode**: fragment-based answers with filler stripped. Three levels: `--lite` (~30%), `--full` default (~55%), `--ultra` (~70%).
- **`jsat-crack` phased mode**: N=6 default (one agent per phase). Artifact carry-forward — each agent receives all prior findings as context. Phase 0 loads codebase context. Mid-sprint brief after Phase 3. Skeptic (Phase 5) specifically challenges architect + implementer conclusions.
- **`jsat-prompt` Discuss→Verify pipeline**: Phase 1 classifies query type and selects the right primary tool (trace/lookup/security/incident/coverage/general). Phase 5 spot-checks concrete claims against the graph (✅ verified / ⚠️ unverified).
- **`/jsat` single dispatcher**: `jsat connect claude` now installs one `jsat.md` dispatcher instead of 34 individual `jsat-*.md` files. All skills accessible via `/jsat <subcommand>`. Skill files bundled in `jsat/commands/` and sourced at connect time.

### Improved

- **Indexer performance**: SQLite PRAGMAs (`synchronous=NORMAL`, 64 MB page cache, 256 MB mmap); incremental deletion batched to 3 queries regardless of N changed files; edge resolution reduced from 2N queries to 3 (in-memory name→id map + bulk `executemany`); batch size 500→2000.
- **`jsat --help`**: 5 labeled command panels (Setup & Config, Package, Graph & Index, AI Launchers, Tools); rich markup; quick-start block with `/jsat` examples; expanded docstrings for `doctor`, `export`, `import`, `update`, `version`.
- **31 skill instructions improved**: `--service`, `--since`, `--depth`, `--limit`, `--model`, `--severity`, `--category` flags added across all skills; timeout recovery guidance; large-repo chunking strategies; better output format instructions.
- **`jsat-crack` role prompts enriched**: each agent grounded in codebase context with instructions on what to look for; history truncation 400→1200 chars; ContextAgent tokens 1500→3000.
- **10 Python tool quality improvements**: enriched role prompts (`crack.py`), richer context with function parameters and docstrings (`query.py`), CVE lookup via osv.dev + regex secret detection with file/line (`security.py`), function-level coverage (`test_helper.py`), real author-file frequency scoring (`incident.py`), ORM issue detection for Django migrations (`migration.py`), structural breaking-change detection (`contract.py`), SQLite query syntax fix + grounded prompts (`feature.py`), better extraction and synthesis prompts (`knowledge.py`), checklist-based review prompt (`review.py`).
- **`prompt_optimizer.py`**: LLM rewrite agents now receive `context_nodes` (was computed but never sent to AI); offline-optimized → "offline-optimized" spelling.
- **Sub-app help**: `connect`, `ai`, and `skills` Typer apps have expanded descriptions with quick-setup examples.

### Fixed

- `feature.py`: replaced Neo4j `MATCH (n:Service) RETURN n` syntax with SQLite-compatible `SELECT ... WHERE label = 'Service'`.
- `test_helper.py`: fixed Neo4j `MATCH (n:Endpoint) RETURN n` in `_untested_endpoints`; improved `_has_test` to match `test_foo.py`, `foo_test.py`, and `foo.py` patterns.
- `blast_radius.py`: `visited` set was created but its value discarded (`set(start_ids)` result not assigned), causing BFS to potentially visit the same node multiple times.
- `GraphClient.query()` type signature: now accepts `list[Any] | dict[str, Any] | None`; implementation already handled list params but the annotation said `dict | None`.
- `knowledge.py` re-ranking: "Favour" → "Favor", "Penalise" → "Penalize" (American English consistency).
- `crack.py`: "synthesises" → "synthesizes", "Analyse" → "Analyze".
- `prompt_optimizer.py`: "behaviour" → "behavior", "optimised" → "optimized", duplicate "analyse" removed from keyword list.

## [0.3.10] — 2026-07-29

### Fixed

- **`jsat index` now stores `index-manifest.json` and `INDEX.md` in the global
  data directory** (`~/.jsat/<hash12>/`) instead of `{repo}/.jsat/`. Previously
  the indexer hardcoded `Path(path) / ".jsat"`, creating a local `.jsat/`
  directory even on new setups, which then triggered the backward-compat check
  in `jsat_data_dir()` and permanently locked the repo to the local dir.
- **`jsat_data_dir()` backward-compat tightened** — only falls back to
  `{repo}/.jsat/` if a graph database, vector store, or config file exists
  there. A lone `index-manifest.json` or `INDEX.md` is no longer enough to
  override the global dir.

## [0.3.9] — 2026-07-29

### Changed

- Documentation fully updated for v0.3.8 global data dir and `--global` flag:
  README, `docs/configuration.md`, `docs/getting-started.md`,
  `docs/cli-reference.md` (new `jsat connect bob` section),
  `docs/ai-integrations.md`, `docs/ai-providers.md`.

## [0.3.8] — 2026-07-29

### Added

- **Global data directory** — JSAT runtime state (graph, cache, vectors, prompt history,
  system profile) now lives in `~/.jsat/<hash12>/` by default instead of `{repo}/.jsat/`.
  This keeps every project's git tree clean. Existing setups with a local `.jsat/` directory
  are auto-detected and kept working (backward-compatible).
  Override with the `JSAT_DATA_DIR` env var for custom paths or CI environments.
- **`--global` flag** on `jsat init`, `jsat ai use`, `jsat connect claude`,
  `jsat connect codex`, and `jsat connect bob`. A single flag installs to the
  global config path and global AI tool config (e.g. `~/.claude/settings.json`,
  `~/.codex/`, `~/.bob/`) so JSAT works across all projects without any per-repo setup.
- **Global JSAT config** at `~/.jsat/config.yaml` — `load_config` now checks this path as
  a fallback, so `jsat init --global` + `jsat ai use --global` configure JSAT once for all
  projects on the machine.

## [0.3.7] — 2026-07-29

### Fixed

- **Bob `stream()` no longer silently yields nothing.** The previous implementation
  assumed Anthropic's `content_block_delta` event format for `--output-format stream-json`.
  Bob Shell uses IBM's own NDJSON format — different field names, different event types.
  Replaced with a generic content extractor that checks `content`, `result`, `text`, and
  `delta.text` in order, falling back to raw lines for unrecognised formats.
- **Bob `complete()` JSON response handling is now explicit.** If Bob returns a JSON
  envelope without a `result` key, the original text is preserved (not silently dropped).
  Session ID extraction and result unwrapping are now logged at DEBUG level.
- **`jsat bob --continue` prints a clear error** if Bob Shell rejects `--resume latest`
  (which may not be a valid session ID in all Bob versions) instead of silently exiting.

## [0.3.6] — 2026-07-26

### Fixed

- **Bob Shell: JSAT MCP tools that need an LLM (`jsat__query`, `prompt_rewrite`, …)
  no longer fail with "No AI provider configured".** The MCP server's provider
  fallback now includes `bob_cli`, and `jsat connect bob` pins
  `JSAT_AI_PROVIDER=bob_cli` in `.bob/settings.json` — so under `jsat bob` the
  tools use Bob itself (no API key needed) instead of the no-op provider.
- F541 in `jsat/mcp/server.py` (extraneous f-string prefix) and 4 findings in
  `jsat/_ai/bob_cli.py` (import, line length, exception chaining).

### Changed

- **Ruff-clean the whole codebase**: all 312 findings under the project config
  (E, F, I, UP, B, SIM; line-length 100) resolved — behavior-preserving line
  wraps, import cleanups, `raise ... from e` chaining, `contextlib.suppress`,
  and public re-exports moved into `__all__`. No `ruff format` (column alignment
  preserved).

## [0.3.5] — 2026-07-26

### Added — Bob Shell integration

- **Bob Shell (`@ibm/bob-shell`) as a first-class AI provider** (`bob_cli`), joining
  the auto-detect priority right after Claude Code CLI (no API key needed).
- `jsat bob` launcher — opens a clean **interactive** Bob session with JSAT wired in
  (`--mode`, `--resume`, `--continue`).
- `jsat connect bob` / `jsat disconnect bob` — registers the JSAT MCP server in
  `.bob/settings.json`, writes `BOB.md` guidance, and installs **31 `/jsat-*` slash
  commands** in `.bob/commands/` (`--no-commands` to skip).
- `switch bob` inside the JSAT shell.

### Fixed

- `bob_cli` was missing from the `AIConfig.provider` allowed values, so every attempt
  to select it failed pydantic validation.
- **MCP server logging went to stdout**, corrupting the stdio JSON-RPC stream — strict
  clients (Bob Shell) reported "MCP ERROR". Logs now go to stderr; stdout is JSON-RPC only.
- `auto_configure` treated a `bob_cli` config as unreachable and silently swapped it out
  (`_provider_reachable` / `detect_ai_providers` now know about Bob).
- `jsat bob` ran Bob one-shot (it exited after a single turn) instead of interactively.
- Bob slash-command YAML frontmatter is now quoted, fixing parse failures on
  descriptions containing `:` (e.g. `jsat-crack`).

### Changed

- `/jsat-prompt` now **optimizes the query and then answers it** by default
  (`--optimize-only` to just show the rewrite).
- Every generated `/jsat-*` command carries a directive to deliver a real, synthesized
  answer from the tool result instead of echoing raw output.
- Slash-command count reported dynamically (now 31, was a hardcoded 28).

## [0.2.0] — 2026-07-25

### Added — Indexer overhaul (Tool 1)

**Parallel parsing** (`indexer.py`)
- `ThreadPoolExecutor(max_workers=min(cpu_count,8))` — each file parsed in its own thread
- Each worker creates its own parser instance (tree-sitter is not thread-safe)
- Expected speedup: 4–8× on multi-core machines for large repos
- `IndexResult.parallel_workers` — reports thread count used

**True incremental indexing** (`_parsers/manifest.py` — new)
- `IndexManifest` class: load/save/delta logic using mtime + sha256
- Manifest stored at `.jsat/index-manifest.json`
- Delta algorithm: mtime as fast pre-filter, sha256 only when mtime changed
- Deleted/modified files: stale nodes+edges removed before re-parsing
- On unchanged repo: only changed files re-parsed (e.g. 3s → 100ms for 500-file repo)
- `IndexResult.incremental` — True when delta mode was active
- `IndexResult.files_skipped` — count of unchanged files bypassed

**Rich metadata extraction** — all 6 parsers (Python, JS/TS, Java, Go, Ruby, Rust)

Every **Function** node now includes:
- `parameters` — `[{name, type?, default?}]` for all languages
- `return_type` — explicit return type annotation (where available)
- `decorators` — `["property","staticmethod","login_required"]` etc.
- `docstring` — first line of docstring/JSDoc/`///` comment (max 200 chars)
- `complexity` — cyclomatic complexity (1 + branch count: if/for/while/match/except)
- `loc` — lines of code (`line_end - line_start + 1`)
- `line` — alias for `line_start` (fixes MCP handler compat bug)

Every **Class** node now includes:
- `bases` — `["BaseModel","Serializable"]` parent class names
- `decorators` — class-level decorators/annotations
- `docstring` — first line of class docstring
- `method_count` — number of methods defined in the class body
- `line` — alias for `line_start`

**New edge types:**
- `INHERITS` — class → parent class (Python, JS, Java, Ruby, Rust)
- `IMPLEMENTS` — class → interface/trait (Java, Go, Rust)
- `RAISES` — function → exception type (Python `raise` statements)

**Symbol resolution pass** (`indexer.py._resolve_edges()`)
- After all files are parsed, resolves CALLS/IMPORTS string-name targets to actual node IDs
- Uses name matching: `id LIKE '%::name'` or `properties.name = name`
- Resolves only unambiguous matches (exactly 1 candidate)
- `IndexResult.resolved_edges` — count of edges successfully resolved

**Richer INDEX.md artifact**
- Overview table: files, nodes, edges, resolved edges, git commit
- Language breakdown: Files | Functions | Classes per language
- Complexity hotspots: top-10 functions by cyclomatic complexity
- Largest files: top-10 by LOC
- Inheritance map: Child → Parent chains (max 30)
- Most called functions: top-10 by incoming CALLS count
- Dead code candidates: public functions with 0 incoming CALLS (max 20, informational)
- Services/Endpoints/Tables/Topics: preserved if created by other tools
- Incremental run tag and file count in header

**`IndexResult` model enrichment** (`_models.py`)
- `files_indexed: int` — files actually parsed this run
- `files_skipped: int` — unchanged files skipped in incremental mode
- `incremental: bool` — whether delta mode was used
- `resolved_edges: int` — CALLS/IMPORTS edges resolved to actual node IDs
- `parallel_workers: int` — thread count used
- `complexity_hotspots: list[dict]` — top-5 `{name, file, complexity}`

### Tests
- `tests/test_indexer.py` — 37 new CI-safe tests: end-to-end indexer, incremental mode, manifest helpers, rich metadata on nodes, edge types
- Suite: **280 passing, 9 skipped**

## [0.1.9] — 2026-07-25

### Added

**Token Optimizer** (`jsat/tools/token_optimizer.py` — new Tool 15)
- `estimate_tokens(text)` — character-based token estimator, ±12% vs BPE tokenization, no tiktoken dependency; adapts chars-per-token ratio based on code punctuation density (3.2 for code, 3.8 mixed, 4.2 prose)
- `MODEL_LIMITS` — context window table for 35+ models: Claude (200K), GPT-4o (128K), Gemini 1.5 (1M), Ollama/llama3.2 (131K), and more
- 6 offline compression strategies (all zero LLM, deterministic):
  - `whitespace` — normalize blank lines, strip trailing spaces
  - `stopphrase` — remove AI filler: "Certainly!", "As an AI...", "I hope this helps"
  - `import_collapse` — merge consecutive `from X import A/B` → `from X import A, B`
  - `dedup` — Jaccard-similarity sentence dedup (threshold 0.82) — removes near-duplicate context
  - `comment_strip` — optional; strips Python `#`, JS/Go `//`, and `/* */` blocks
  - `recency_pin` — last-resort: keep first 70% + last 30%, drop middle with marker
- `TokenReport` dataclass: `original_tokens`, `compressed_tokens`, `savings_tokens`, `savings_pct`, `strategies_applied`, `model_limit`, `budget_used_pct`, `section_breakdown`, `elapsed_ms`
- `section_breakdown(text)` — token count per XML tag, Markdown header, or paragraph
- `TokenOptimizer.budget(text, model)` — returns `{tokens, limit, budget_pct, headroom_tokens, status: ok/warn/critical}`

**`jsat tokens` CLI command**
- `jsat tokens "text"` — count tokens in inline text
- `jsat tokens --file PATH` — count tokens in a file
- `jsat tokens --model gpt-4o` — show budget bar and percentage
- `jsat tokens --compress` — apply compression pipeline and print compressed output
- `jsat tokens --strip-comments` — also strip code comments
- `jsat tokens --no-dedup` — skip semantic dedup (faster, less aggressive)
- `jsat tokens --target N` — compress to explicit token ceiling
- `jsat tokens --verbose` — show per-section token breakdown table
- Reads from stdin when piped: `cat context.py | jsat tokens --model claude-cli`

**SDK methods on `JSAT` class**
- `JSAT.token_count(text)` → int
- `JSAT.token_compress(text, target_tokens, model, strip_comments, dedup)` → TokenReport
- `JSAT.token_budget(text, model)` → dict

**MCP tools** (3 new, total now 55)
- `jsat__token_count` — estimate token count with optional model budget context
- `jsat__token_compress` — compress text and return savings stats + compressed result
- `jsat__token_budget` — show budget status (ok/warn/critical) for a given model

### Tests
- 56 new CI-safe tests for `TokenOptimizer` — covers all 6 strategies, model limits, budget, analyze, compress, and section breakdown

## [0.1.8] — 2026-07-25

### Added

**Multi-agent parallel Prompt Optimizer** (complete rewrite, zero LLM calls)
- 6 offline agents run in `ThreadPoolExecutor(max_workers=3)`: `ClassifyAgent`, `ContextAgent`, `ConstraintAgent`, `FewShotAgent`, `FormatAgent`, `CompressAgent`
- `ClassifyAgent`: keyword-matching task classification in <1ms, returns `task_type` + `matched_keyword` + `confidence`
- `ContextAgent`: BFS graph traversal with 30% token budget cap — no LLM, returns `ContextResult`
- `ConstraintAgent`: KB top-3 query, no LLM, returns `ConstraintResult`
- `FewShotAgent`: kNN word-overlap history ranking, filters by `task_type`, returns `FewShotResult`
- `FormatAgent`: provider-aware formatting — XML (Claude), Markdown (GPT), plain (Ollama) — returns `FormatResult`
- `CompressAgent`: regex-based compression at 4000-token threshold, multi-pass, returns `CompressResult`
- `PromptResult.agent_timings` dict: per-agent wall-clock milliseconds for performance profiling
- `self_critique()` is the ONLY LLM call — explicit, optional, separate from the pipeline

**CLI additions**
- `jsat clean [--cache|--graph|--vectors|--history|--all]` — prune `.jsat/` subdirectories
- `jsat update [--pre]` — self-upgrade via `pip install --upgrade jsat`
- `jsat knowledge-ingest <path> [--pattern|--category|--dry-run]` — bulk markdown ingestion
- `jsat index --watch` (`-w`) — re-index on file change via `entr` (install: `brew install entr`)
- `jsat prompt --verbose` — shows per-agent timing breakdown in ms

**JSAT Shell improvements**
- `_jsat_version()` helper: banner reads version from installed package instead of `"v0.1.0"` hardcode
- Piped stdin support: `echo "explain this" | jsat shell` dispatches without TTY prompts
- `noopt` alias for `opt off`

### Fixed
- Token default mismatch: CLI and optimizer both now default to `max_context_tokens=4096` (was 8192 in CLI)
- Shell crash on piped input: `input()` hangs when stdin is not TTY — fixed with `sys.stdin.isatty()` check

### Tests
- 43 new CI-safe tests for `PromptOptimizer` — covers all 6 agents individually plus integration scenarios

## [0.1.3] — 2026-07-26

### Added

**Multi-model code review** (`jsat/tools/review.py` — complete rewrite)
- True parallel dispatch via `ThreadPoolExecutor` — all configured models run simultaneously
- Provider factory resolves `claude_cli`, `anthropic`, `openai`, `openai_compat`, `ollama` from config
- Per-model 90-second timeout (configurable via `review.parallel_timeout_seconds`) — individual failures skip, review continues
- Deduplication by title similarity: findings from multiple models merged and ranked HIGH/MEDIUM/LOW by agreement count
- Falls back to single configured provider when `review.models` is empty (backward compatible)

**Section K — Agent Prompt Library** (full specification from plan.md)
- All 7 orchestrator agents upgraded from 1-line stubs to complete system prompts (29× more detailed)
- Conflict Resolver agent (K7) added — was missing entirely; includes 7-step resolution with confidence scoring
- Agents: Understanding, Generation, Review, Test, Security, Documentation, Conflict Resolver

**IThinking Phase 5 gate** — hard-stop for destructive operations
- Blocks: `drop table`, `drop database`, `delete from`, `truncate`, `rm -rf`, `wipe`, `destroy`, `purge`
- Returns clear escalation message instead of executing

**MCP server — 17 tools** (was 8)
- New: `get_test_gaps`, `list_secrets`, `validate_migration`, `knowledge_query`, `knowledge_add`
- New: `ithinking_plan`, `ithinking_reflect`, `ithinking_audit_assumptions`, `health`

**`jsat ci-setup` command**
- `jsat ci-setup --provider github` → writes `.github/workflows/jsat.yml`
- `jsat ci-setup --provider gitlab` → appends to `.gitlab-ci.yml`
- CI runs: blast-radius, contract-check, security-review on every PR

**Claude Code — 2 new skills**
- `/jsat-ithinking <task>` — plan before acting (phases 0-4), then execute
- `/jsat-think <task>` — shortcut for think-carefully-first workflow

**Privacy and security config** (`PrivacyConfig`, `SecurityConfig`, `ReviewConfig` in `_models.py`)
- `privacy.hash_pii`, `privacy.audit_log`, `privacy.audit_log_path`
- `security.cvss_threshold`, `security.secret_entropy_threshold`, `security.block_on_critical`
- `review.models`, `review.parallel_timeout_seconds`, `review.min_confidence`

**MCP auth enforcement** (Section L)
- `JSAT_MCP_TOKEN` env var now enforced when set
- Unauthorized requests return `{"code": -32600, "message": "Unauthorized"}`

### Fixed

- `jsat mcp-server` starts in <1s (was 30+ seconds due to auto-indexing + service pings before serving)
- `jsat__query` returning "Invalid session ID" — claude CLI no longer uses `--session-id`/`--resume`
- `jsat__query` returning "claude exited 1" — `--model llama3.2` no longer passed to claude CLI
- `ALTER TABLE orders ALTER COLUMN` correctly classified as `dangerous` (table name in SQL broke pattern matching)
- `is_async` detection works across all tree-sitter-python versions
- Migration lock type detection handles table names between keywords

## [0.1.2] — 2026-07-26

### Added
- Updated PyPI metadata: description, author, classifiers, URLs, keywords
- GitHub Pages documentation site (`mkdocs-material`, 9 pages)
- `local_test.sh` — local test runner with lint, watch, and auto-fix modes
- `jsat disconnect claude` accepts tool name as argument

### Fixed
- GitHub Actions CI: removed `uv`/`semgrep` from test install (exit 127); ruff lint errors fixed

## [0.1.1] — 2026-07-25

### Fixed
- PyPI `400 File already exists` — version was already uploaded; bumped to 0.1.1
- Added `skip-existing: true` to publish workflow

## [0.1.0] — 2026-07-25

### Added

**Core infrastructure**
- 27-class exception hierarchy (`JSATError` → `ConfigError`, `IndexError`, `AIError`, `GraphError`, `ProfileError`, `ExportError`, `SkillError`) — all with structured context kwargs
- All Pydantic v2 models: `JSATConfig`, `SystemProfile`, `IndexResult`, `BlastRadiusReport`, `SecurityReport`, `IncidentReport`, `QueryResult`, `ExportManifest`, and supporting sub-models
- Config loader with 5-path search order + `CI=true` auto-overrides
- System auto-detection: RAM, CPU arch (arm64/x86_64), GPU (CUDA/Metal/none), service reachability (Ollama, Neo4j, Qdrant, Redis)
- Profile presets: `solo`, `team`, `ci`, `raspberry-pi`

**JSAT class and CLI**
- `JSAT` class with fully lazy backend wiring — heavy imports only on first call
- Typer CLI: `jsat index`, `jsat shell`, `jsat doctor`, `jsat init`, `jsat export`, `jsat import`, `jsat skills list/run`, `jsat version`

**Tools (0–14)**
- Tool 0 — JSAT Shell: interactive REPL with 14 commands, tab completion, session history, Rich output
- Tool 1 — Directory Indexer: tree-sitter AST parsing (Python, JS/TS, Go), BFS graph population, `INDEX.md` output
- Tool 2 — Test Intelligence Helper: source-to-test file matching, over-mock detection, behavioral coverage estimate
- Tool 3 — Feature Helper: graph-context-aware implementation plan generation
- Tool 4 — Blast Radius Analyzer: BFS traversal with severity classification (breaking/degraded/warning/safe) and Mermaid diagram output
- Tool 5 — API Contract Validator: OpenAPI/AsyncAPI diff between git branches with compatibility score
- Tool 6 — Security Review Agent: Semgrep integration (graceful fallback), Shannon entropy secret detection, OWASP severity filtering
- Tool 7 — Incident Investigation Helper: git history scoring with recency × blast-radius × pattern-match formula
- Tool 8 — Migration Safety Validator: SQL parsing, lock-type classification, zero-downtime guide generation
- Tool 9 — Multi-Model Code Review: parallel dispatch, embedding-based deduplication, confidence ranking
- Tool 10 — Knowledge Base Builder: graph-stored knowledge entries, AI synthesis, stale-flag decay
- Tool 11 — Multi-Agent Orchestrator: heuristic task decomposition, sequential agent execution, conflict detection
- Tool 12 — Export / Import System: atomic ZIP export with manifest, graph + artifact restore
- Tool 13 — Python SDK: `JSAT` class; full sync + async API for all tools
- Tool 14 — IThinking: 7-phase meta-cognitive wrapper (intent → plan → verify → execute → reflect)

**Backends**
- Graph: SQLite (core, always available), LightGraph (stdlib-only fallback), Neo4j (team extra)
- Embeddings: NoOp/zero-vector (CI), local Ollama nomic-embed-code, OpenAI text-embedding-3-*
- Cache: memory LRU, atomic disk JSON, Redis (team extra)
- AI: NoOp (CI), Ollama (local), Anthropic/Claude, OpenAI, any OpenAI-compatible endpoint

**MCP server**
- JSON-RPC 2.0 stdin/stdout server with 47-tool catalog (JSON Schema per tool)
- 12 tool categories: Index, Blast Radius, Tests, Security, API Contract, Knowledge, Incident, Migration, Review, Export, Meta, IThinking

**Skills system**
- `SkillsRegistry`: YAML manifest auto-discovery and dispatch
- `SkillManifest` Pydantic model with `from_yaml()` and `to_mcp_tool()` converters
- 7 built-in skill clusters: `start-session`, `new-feature`, `pre-merge`, `incident`, `security-release`, `db-schema-change`, `knowledge-maintenance`

**Tests**
- 43+ CI-safe tests (`@pytest.mark.ci`) covering: exceptions, models, caches, SQLite graph, parsers (Python/JS/Go), blast radius, incident scoring, migration analysis, security detection, skills registry

**Packaging**
- `pyproject.toml` with 6 pip extras: `core` (~80MB), `local`, `standard`, `team`, `ci`, `all`
- GitHub Actions CI: matrix (Python 3.10/3.11/3.12), ruff lint, coverage gate at 55%

## [0.1.4] — 2026-07-26

### Added

**Language parsers — Java, Ruby, Rust** (`jsat[standard]`)
- `jsat/_parsers/java.py`: method_declaration, class_declaration, import_declaration → IMPORTS, method_invocation → CALLS
- `jsat/_parsers/ruby.py`: method/singleton_method, class/module, require/require_relative → IMPORTS
- `jsat/_parsers/rust.py`: function_item, struct_item, enum_item, use_declaration → IMPORTS, call_expression → CALLS
- `get_parser()` and `detect_language()` updated for `.java`, `.rb`, `.rs`
- 15 new CI-safe parser tests (skip when grammar not installed)

**MCP server — 38 tools wired** (was 17)
- Graph exploration: `list_services`, `list_endpoints`, `get_function`, `get_class`, `list_tables`, `trace_call_chain`, `get_data_flow`
- Blast radius: `blast_radius_diff`, `blast_radius_symbol`, `get_consumers`
- Tests: `get_behavioral_coverage`, `list_untested_paths`
- API contract: `get_api_diff`, `check_breaking_changes`, `get_compat_score`
- Migration: `suggest_zero_downtime`
- Review: `submit_for_review`, `get_review_findings`, `get_high_confidence_bugs`
- Import: `import_index`
- Observability: `get_metrics` (in-memory call counts + durations per tool)

**RBAC — role-based access control** (Section L)
- `JSAT_MCP_TOKEN_ROLES` env var: JSON mapping `{"token": "role"}`
- Three roles: `viewer` (read-only), `developer` (+blast_radius/security/review), `admin` (all)
- Fully backward-compatible — skipped when env var not set

**Prometheus metrics** (Section M, optional)
- `jsat/mcp/prometheus.py`: activates when `prometheus_client` installed + `JSAT_METRICS_PORT` set
- Metrics: `jsat_tool_calls_total`, `jsat_tool_duration_seconds`, `jsat_graph_nodes_total`, `jsat_cache_hits_total`
- Serves `/metrics` on a daemon thread
- Zero-dep fallback: in-memory metrics always available via `jsat__get_metrics` MCP tool

**Knowledge Base — improved** (Tool 10)
- `knowledge.py`: two-tier entity extraction: regex (zero-cost) + AI (structured JSON)
- Knowledge graph construction: entity nodes + relationship edges stored in graph
- Decay detection: auto-flags stale entries when referenced code nodes disappear
- AI re-ranking of search results when >3 candidates
- `ingest_file(path)` + `ingest_directory(path, pattern)` ingestion API
- Graphiti integration: activates when `graphiti-core` installed + Neo4j URI set
- `knowledge_ingest.py`: standalone CLAUDE.md, ADR, runbook scanner for bulk ingestion

## [0.1.5] — 2026-07-26

### Added

**INDEX.md artifact** — indexer now writes `.jsat/INDEX.md` after every run
- Human + AI readable codebase map: services, endpoints, tables, Kafka topics
- Auto-updated on `jsat index .`

**MCP server — 52 tools fully wired** (was 38, target was 42+)
- All 52 catalog tools have handlers in `_build_registry()`
- New handlers: `blast_radius_file/topic`, `security_scan_file`, `get_auth_coverage`,
  `get_dependency_cves`, `trace_data_flow`, `knowledge_search/list/flag_stale`,
  `get_hypotheses`, `get_recent_changes`, `generate_runbook`, `estimate_lock_duration`,
  `generate_unit/integration/contract_test`, `get_consumers_of_endpoint`,
  `ithinking_execute`, `ithinking_token_estimate`

**Orchestrator — full 7-agent dispatch** (plan.md Section K)
- `_decompose()` now routes tasks to all 7 agents: understanding, generation, test,
  documentation, review, security, conflict_resolver
- All agents callable via `_run_agent()` using full K1-K7 system prompts

## [0.1.7] — 2026-07-26

### Added

**Prompt diff — see exactly what you sent vs what AI received**
- `opt show` in shell now displays both panels side by side:
  `YOU SENT (raw)` vs `AI RECEIVED (optimized with context + constraints + formatting)`
- Token breakdown: raw → optimized, context added, compression savings
- One-liner after every optimized message: `✦ Optimized refactor | 6→847 tokens (35% saved) | 3 ctx nodes | opt show to see diff`
- `jsat__prompt_diff` MCP tool — callable by Claude Code
- `/jsat-prompt-diff <query>` Claude skill installed by `jsat connect claude`

**Prompt Optimizer completions** (all feature.md items now implemented: 45/45)
- `--self-critique` flag: runs a validation AI pass after response; shows violations or "✓ clean"
- `JSAT.prompt_stream()`: generator that yields response chunks + auto-saves history
- `noopt` shell command: alias for `opt off` (disable optimizer in one word)
- `self_critique()` method on `PromptOptimizer`: validates AI response against task constraints

### Documentation
- README: Prompt Optimizer section, `/jsat-prompt-diff` slash command, updated MCP tool list
- docs/cli-reference.md: full `jsat prompt` section with all flags
- docs/claude-integration.md: `/jsat-prompt-diff` skill, Prompt Optimizer subsection
- docs/tools.md: Prompt Optimizer tool entry (pipeline, CLI, SDK, MCP, config)
- docs/configuration.md: `prompt:` config block with all 9 keys
