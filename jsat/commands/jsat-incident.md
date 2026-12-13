---
description: Investigate a production incident. Supports subcommands in $ARGUMENTS.
---

Parse $ARGUMENTS for an optional subcommand, then call the right tool:

Subcommands:
  hypotheses          → show hypotheses from the prior jsat__investigate_incident result
  recent [path]       → call jsat__get_recent_changes to show recent commits in area
  runbook <svc>       → delegate to jsat-runbook.md's full behavior. Read the file
                        at jsat/commands/jsat-runbook.md now (Read tool, exact path
                        relative to the JSAT repo root) and follow it verbatim for
                        this invocation — do not reimplement a subset of it here.
                        Concretely, that means: (1) pass everything after `runbook`
                        as jsat-runbook's own $ARGUMENTS, so `runbook sections <svc>`
                        correctly routes to the outline-only mode instead of always
                        calling the full generator; (2) run its pre-check —
                        jsat__list_services() to confirm <svc> resolves to a real
                        indexed service; and (3) follow that file's warning that
                        the current generate_runbook MCP wrapper does not actually
                        generate a runbook. Use its graph-evidence workflow instead.
  (no subcommand)     → call jsat__investigate_incident with description=<rest>

If no subcommand matched AND the remaining text is empty (e.g. bare `/jsat-incident`
with nothing else): stop and ask the user for an incident description — do not
call jsat__investigate_incident(description="") and let it score commits against
nothing meaningful.

jsat__investigate_incident itself is pure heuristic git-commit scoring (recency,
blast-radius weight, frequency, pattern match) — it does NOT call an LLM, so it
has no "[AI unavailable]" failure mode.

Supported flags:
  --since <time>      → limit commit search to window (24h, 7d)
  --service <name>    → include the service name in the incident description as
                         context; the MCP schema has no service filter, so do not
                         claim this restricts the server-side search

Examples:
  /jsat-incident 500 errors spiking on checkout since 14:00
    → jsat__investigate_incident(description="500 errors spiking on checkout since 14:00")

  /jsat-incident hypotheses
    → show the ranked hypotheses returned by the prior investigation; if none
      are available in this conversation, ask for the incident description

  /jsat-incident recent src/payment/
    → jsat__get_recent_changes(since="72h"), then filter returned entries by
      path client-side; this is not a server-side path-scoped query

  /jsat-incident runbook PaymentService
    → follow jsat-runbook.md's full flow: confirm "PaymentService" resolves via
      jsat__list_services() first, then follow its evidence-based workflow; the
      current generate_runbook wrapper does not return a runbook

  /jsat-incident runbook sections PaymentService
    → follow jsat-runbook.md's `sections` mode: outline only, no full content

Show top hypotheses ranked by score. For each: commit hash, author, changed files, keyword evidence.
BUDGET STRATEGY: Use --since 24h to narrow the commit range on large repos.
  Override budget: /jsat incident timeout=120 <description>
  ⏱ progress notification = still running (wait or skip). ⛔ _hard_timeout = retry with narrower --since window.

HOW TO RESPOND: Actually invoke the tool(s) described above, then reply with a direct, useful answer built from the result — interpret it for the user in plain language. Do not merely describe what the tool does, and do not echo raw JSON. If a tool returns an intermediate artifact (e.g. an optimized prompt), use it to finish the task rather than presenting it as the final answer.
