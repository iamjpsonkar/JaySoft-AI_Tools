---
description: Show recent changes in the codebase. Supports time range and author filters.
---

Parse $ARGUMENTS for optional flags, then call
`jsat__get_recent_changes(since=<duration>)`. The MCP tool has no `target` or
`author` argument. Its `services` schema field is currently ignored by the
handler, so path, author, and service filters can only be applied client-side
to the entries returned; do not present that as a server-side or exhaustive
filter.

Supported flags:
  --since <duration> → pass the rolling time window (e.g. 24h, 7d, 30d)
  --author <name>    → filter the returned entries by author client-side only
  --service <name>   → filter the returned entries by service client-side only
  <path>             → filter the returned entries by path client-side only
  (no flag)          → tool default is since="72h"; the handler returns up to
                       five incident hypotheses, not a complete commit listing

Examples:
  /jsat-recent
    → jsat__get_recent_changes(since="72h")

  /jsat-recent --since 24h src/payment/
    → jsat__get_recent_changes(since="24h"), then filter returned entries by path

  /jsat-recent --author jay
    → commits by any author whose name contains "jay"

SCOPE AND COMPLETENESS WARNING: this MCP handler asks incident analysis for
"recent changes" and returns only its first five hypotheses. It is not a full
git-history listing, and client-side filters cannot recover entries the tool
did not return. The default rolling window is 72h. State the actual window and
the five-hypothesis limit; for an exact or exhaustive path/author/ref query, use
the repository's git history directly instead of claiming this result is complete.

Show: short hash, author, timestamp, files changed, summary.
Highlight: large commits (>10 files), changes touching auth/payment/migrations.


BUDGET: Universal flags for every command (strip from ARGS, pass as tool args):
  timeout=<N>     → override soft budget to N seconds (default varies per tool)
  dashboard=true  → open a real-time browser dashboard for this call (closes 10s after done)
                    Example: /jsat crack dashboard=true timeout=300 redesign the auth flow
                             → jsat__crack(task='...', _budget=300, _dashboard=True)
  ⏱ progress notification = still running (wait, skip, or split — AI decides)
  ⏱ _slow in response = completed after budget (result is valid)
  ⛔ _hard_timeout in response = force-killed at 5× budget (retry with narrower scope)

HOW TO RESPOND: Actually invoke the tool(s) described above, then reply with a direct, useful answer built from the result — interpret it for the user in plain language. Do not merely describe what the tool does, and do not echo raw JSON. If a tool returns an intermediate artifact (e.g. an optimized prompt), use it to finish the task rather than presenting it as the final answer.
