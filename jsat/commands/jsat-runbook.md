---
description: Generate an incident runbook for a service or component.
---

Parse $ARGUMENTS for optional subcommands and target:

  sections <target>   → show section outline only (no full content)
  (no subcommand)     → full runbook for the target=<rest>

If $ARGUMENTS is empty after stripping BUDGET flags (no target given at all,
including "sections" with nothing after it): stop and ask for a target — do not
do not guess a target or call a tool with an empty argument.

Before generating, call jsat__list_services() and confirm <target> matches an
indexed service (or is a known component/file jsat__get_function /
jsat__get_class can resolve). If it doesn't match anything, suggest the closest
name and stop — a runbook generated for a target that doesn't exist in the graph
will fabricate plausible-sounding but ungrounded content instead of erroring.

IMPORTANT — the current `jsat__generate_runbook` registry entry is not a usable
runbook generator: its required argument is `hypothesis`, and its handler returns
an incident investigation rather than a runbook. Do not call it with
`target=<target>` or present its output as a generated runbook. Build the runbook
from available graph evidence (`jsat__get_function`, `jsat__trace_call_chain`,
`jsat__blast_radius`, `jsat__get_consumers`, `jsat__list_endpoints`, and
`jsat__knowledge_search`). Use `jsat__query` only for narrative synthesis when
available, and label inferred or unavailable details. Do not invent contacts or
operational procedures absent from the repo or knowledge base.

Examples:
  /jsat-runbook PaymentService
    → confirm the service exists, gather graph/knowledge evidence, then compose
      a grounded runbook (do not call the current generate_runbook wrapper)

  /jsat-runbook sections PaymentService
    → outline only: symptoms, diagnosis, rollback, escalation, monitoring

Full runbook includes:
  1. Symptoms and alert signatures
  2. Diagnosis steps (with graph-derived call chain)
  3. Rollback procedure
  4. Escalation path and contacts
  5. Prevention and monitoring checklist

When narrative synthesis is unavailable or the AI backend is down, assemble only
the raw material you can verify from AI-free tools and label it as such:
  - Symptoms/diagnosis → use jsat__trace_call_chain(from=<entry point>,
    to=<known target symbol>) when both ends are known; otherwise use direct
    symbol details and do not invent a call chain
  - Blast radius / what breaks → jsat__blast_radius(target=<target>)
  - Escalation / ownership → jsat__list_services() metadata for <target>, plus
    jsat__get_consumers(target=<target>) for who else depends on it
  - Monitoring checklist → jsat__list_endpoints(service=<target>) for surfaces
    that should have alerts
Label this path explicitly: "⚠ AI unavailable — assembled runbook from raw graph
data, not narrative-generated. Verify before treating as authoritative."


BUDGET: Universal flags for every command (strip from ARGS, pass as tool args):
  timeout=<N>     → override soft budget to N seconds (default varies per tool)
  dashboard=true  → open a real-time browser dashboard for this call (closes 10s after done)
                    Example: /jsat crack dashboard=true timeout=300 redesign the auth flow
                             → jsat__crack(task='...', _budget=300, _dashboard=True)
  ⏱ progress notification = still running (wait, skip, or split — AI decides)
  ⏱ _slow in response = completed after budget (result is valid)
  ⛔ _hard_timeout in response = force-killed at 5× budget (retry with narrower scope)

HOW TO RESPOND: Actually invoke the tool(s) described above, then reply with a direct, useful answer built from the result — interpret it for the user in plain language. Do not merely describe what the tool does, and do not echo raw JSON. If a tool returns an intermediate artifact (e.g. an optimized prompt), use it to finish the task rather than presenting it as the final answer.
