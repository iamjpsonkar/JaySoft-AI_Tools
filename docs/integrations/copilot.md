# GitHub Copilot in VS Code

GitHub Copilot can use JSAT through VS Code's stdio MCP support. The integration
adds repository instructions and one VS Code prompt file for every JSAT workflow.

## Setup

From the repository root:

```bash
jsat index .
jsat connect copilot
```

Reload VS Code or restart the Copilot Chat window after connecting.

Project scope writes:

- `.vscode/mcp.json` — starts `jsat mcp-server --repo <repo>`
- `.github/copilot-instructions.md` — tells Copilot when to use JSAT tools
- `.github/prompts/jsat.prompt.md` — the JSAT prompt dispatcher
- `.github/prompts/jsat-*.prompt.md` — the full JSAT workflow catalog

For VS Code user scope:

```bash
jsat connect copilot --global
```

Global scope writes the VS Code user MCP configuration. It does not install
repository-specific instructions or prompt files.

## Use JSAT

Ask Copilot naturally, or open a prompt such as:

```text
/jsat-query what does the payment retry flow do?
/jsat-blast-radius src/payment/refund.py
/jsat-security
/jsat-crack redesign the authentication service
```

Copilot can also call JSAT MCP tools directly:

- `jsat__query`
- `jsat__blast_radius`
- `jsat__security_review`
- `jsat__investigate_incident`
- `jsat__get_test_gaps`

## Refresh and Disconnect

Re-sync prompt and instruction content after upgrading JSAT:

```bash
jsat refresh --ai copilot
```

Remove the project integration:

```bash
jsat disconnect copilot
```

Remove the global MCP entry:

```bash
jsat disconnect copilot --scope global
```

Use `--keep-guidance` with disconnect if local instruction or prompt files should
remain in place.
