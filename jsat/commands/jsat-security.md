---
description: Run a security scan. Supports flags in $ARGUMENTS.
---

Parse $ARGUMENTS for optional flags, then call the right security tool:

Supported flags:
  --file <path>          → call jsat__security_scan_file with file=<path>
                            pass `severity=<level>` when --severity is also given
  --secrets              → call jsat__list_secrets to find hardcoded credentials
                            (--severity has NO effect here either — same reason)
  --auth                 → call jsat__get_auth_coverage to show auth gaps
                            (--severity has NO effect here either — same reason)
  --cves [path]          → CVE check (see "CVE check" below — does NOT call
                            jsat__get_dependency_cves directly). --severity DOES
                            apply here, because this path reads
                            jsat__security_review's output under the hood.
  --severity critical    → filter to critical only (pass severity_threshold="critical").
                            Only takes effect on the default path scan and --cves
                            (both go through jsat__security_review); has no effect
                            when combined with --file, --secrets, or --auth.
  --severity high        → filter to high+ (default: medium). Same scope limit as above.
  (no flag / path only)  → call jsat__security_review with path=<rest or ".">

Flags are independent scans over different data, not composable filters on each
other. `--file` accepts `severity` (default "medium"); the default scan and
`--cves` use `severity_threshold`. `--secrets` and `--auth` have no severity
argument, so state that `--severity` cannot filter those results rather than
silently dropping it.

Examples:
  /jsat-security
    → jsat__security_review(path=".")
  /jsat-security src/payment/
    → jsat__security_review(path="src/payment/")
  /jsat-security --file src/auth/login.py
    → jsat__security_scan_file(file="src/auth/login.py")
  /jsat-security --secrets
    → jsat__list_secrets()
  /jsat-security --cves src/payment/
    → jsat__security_review(path="src/payment/") → read its `cves` field

CVE check (--cves):
  `jsat__get_dependency_cves` is implemented and queries OSV; it accepts
  `path` and `cvss_min`. For this command, keep using
  `jsat__security_review(path=<path or ".">, severity_threshold=<level>)` and
  read its `cves` field so the severity option is applied consistently. If the
  `cves` field is empty/absent, report "no CVE data returned" rather than
  "0 vulnerabilities found". For a direct dependency-only lookup, use
  `jsat__get_dependency_cves(path=<path or ".">, cvss_min=<threshold>)`;
  report `unscored_count`/`unscored_cves` separately because those advisories
  are not included in its thresholded `count`.

Group findings by severity: Critical → High → Medium → Low.
For each finding: file, line, rule ID, description, remediation.

LARGE REPO STRATEGY: For repos >10k files, scan one directory at a time:
  /jsat-security src/auth/    then   /jsat-security src/payment/


BUDGET: Universal flags for every command (strip from ARGS, pass as tool args):
  timeout=<N>     → override soft budget to N seconds (default varies per tool)
  dashboard=true  → open a real-time browser dashboard for this call (closes 10s after done)
                    Example: /jsat crack dashboard=true timeout=300 redesign the auth flow
                             → jsat__crack(task='...', _budget=300, _dashboard=True)
  ⏱ progress notification = still running (wait, skip, or split — AI decides)
  ⏱ _slow in response = completed after budget (result is valid)
  ⛔ _hard_timeout in response = force-killed at 5× budget (retry with narrower scope)

HOW TO RESPOND: Actually invoke the tool(s) described above, then reply with a direct, useful answer built from the result — interpret it for the user in plain language. Do not merely describe what the tool does, and do not echo raw JSON. If a tool returns an intermediate artifact (e.g. an optimized prompt), use it to finish the task rather than presenting it as the final answer.
