"""
jsat._cli_setup — Setup, config, and package commands.
"""
from __future__ import annotations

import contextlib
from pathlib import Path

import structlog
import typer

from ._cli_common import _jsat, _read_json, _write_json, app, console, err, skills_app
from ._cli_connect import _remove_jsat_block, _remove_toml_mcp_server

_log = structlog.get_logger(__name__)

# ── disconnect ─────────────────────────────────────────────────────────────────

@app.command("disconnect", rich_help_panel="🔧  Setup & Config")
def cmd_disconnect(
    tool: str = typer.Argument(
        "claude",
        help="Tool to disconnect: claude | codex | opencode | ollama | cursor | windsurf "
             "| continue | zed | gemini | bob | copilot | all",
    ),
    scope: str = typer.Option(
        "project",
        "--scope", "-s",
        help="'project' | 'global' | 'all'  (claude and codex only)",
    ),
    keep_skills: bool = typer.Option(
        False, "--keep-guidance", "--keep-skills",
        help="Keep skill files, instruction blocks, and guidance docs after "
             "disconnecting (--keep-skills is a backward-compatible alias)",
    ),
) -> None:
    """Remove JSAT from an AI tool — undo jsat connect.

    \b
    jsat disconnect claude                  ← Claude Code project-level
    jsat disconnect claude --scope global   ← Claude Code global
    jsat disconnect claude --scope all      ← Claude Code everywhere
    jsat disconnect codex                   ← OpenAI Codex CLI
    jsat disconnect opencode                ← OpenCode (including Ollama launch)
    jsat disconnect ollama                  ← Claude, Codex, and OpenCode integrations
    jsat disconnect cursor                  ← Cursor
    jsat disconnect windsurf                ← Windsurf
    jsat disconnect continue                ← Continue.dev
    jsat disconnect zed                     ← Zed editor
    jsat disconnect gemini                  ← Gemini CLI
    jsat disconnect copilot                 ← GitHub Copilot in VS Code
    jsat disconnect all                     ← every tool at once
    """
    import json as _json

    tool_lower = tool.lower()

    # Validate tool name upfront (L7 fix: was previously checked at the end)
    _valid_tools = ("claude", "codex", "opencode", "ollama", "cursor", "windsurf",
                    "continue", "zed", "gemini", "bob", "copilot", "all")
    if tool_lower not in _valid_tools:
        from jsat._ai.aliases import is_provider_alias, suggest
        err.print(f"[red]Unknown tool:[/] {tool}")
        if is_provider_alias(tool):
            err.print(
                f"[bold]{tool}[/] is an AI provider, not a connected tool — "
                f"switch away from it with [bold]jsat ai use <other-provider>[/]."
            )
        else:
            close = suggest(tool, _valid_tools)
            if close:
                err.print(f"Did you mean [bold]jsat disconnect {close[0]}[/]?")
        err.print(f"Choose: {' | '.join(_valid_tools)}")
        raise typer.Exit(1)

    removed_any = False

    def _remove_from_standard(label: str, config_path: Path, key: str = "mcpServers") -> bool:
        data = _read_json(config_path)
        if "jsat" in data.get(key, {}):
            del data[key]["jsat"]
            if not data[key]:
                del data[key]
            _write_json(config_path, data)
            console.print(f"[green]✓[/] Removed JSAT from [bold]{label}[/] ({config_path})")
            return True
        return False

    # ── claude ────────────────────────────────────────────────────────────────
    if tool_lower in ("claude", "ollama", "all"):
        scopes = ["project", "global"] if scope == "all" else [scope]
        if tool_lower == "all":
            scopes = ["project", "global"]
        elif tool_lower == "ollama":
            scopes = ["global"]
        for s in scopes:
            if s == "global":
                sp = Path.home() / ".claude" / "settings.json"
                cd = Path.home() / ".claude" / "commands"
            else:
                sp = Path.cwd() / ".claude" / "settings.json"
                cd = Path.cwd() / ".claude" / "commands"
            removed_any |= _remove_from_standard("Claude Code", sp)
            if not keep_skills and cd.exists():
                removed: list[Path] = list(cd.glob("jsat-*.md"))
                for f in removed:
                    f.unlink()
                # Also remove the dispatcher (jsat.md doesn't match jsat-*.md glob)
                dispatcher = cd / "jsat.md"
                if dispatcher.exists():
                    dispatcher.unlink()
                    removed.append(dispatcher)
                if removed:
                    console.print(
                        f"[green]✓[/] Removed {len(removed)} JSAT skill file(s) from [bold]{cd}[/]"
                    )
                    removed_any = True
        if not keep_skills:
            # Symmetric with `jsat connect claude --claude-md`: strip only the
            # marked block, leaving any of the user's own CLAUDE.md content.
            for md in (Path.cwd() / "CLAUDE.md", Path.home() / "CLAUDE.md"):
                _remove_jsat_block(md)

    # ── codex ─────────────────────────────────────────────────────────────────
    if tool_lower in ("codex", "ollama", "all"):
        if tool_lower == "all" or scope == "all":
            scopes = ["project", "global"]
        elif scope == "project":
            # `jsat connect codex` is global-only now. Keep accepting the old default
            # but make the useful cleanup happen.
            scopes = ["global"]
        else:
            scopes = [scope]
        for s in scopes:
            base = Path.cwd() if s == "project" else Path.home()
            toml_path = base / ".codex" / "config.toml"
            if _remove_toml_mcp_server(toml_path, "jsat"):
                console.print(
                    f"[green]✓[/] Removed JSAT from [bold]Codex[/] ({toml_path})"
                )
                removed_any = True

            # Backward compatibility: older JSAT wrote a JSON Codex config.
            removed_any |= _remove_from_standard("Codex", base / ".codex" / "config.json")

            if not keep_skills and s == "project":
                # Clean files generated by older/preview Codex integrations only when
                # project scope is explicitly included.
                _remove_jsat_block(Path.cwd() / "AGENTS.md")
                _remove_jsat_block(Path.cwd() / ".codex" / "instructions.md")

            if not keep_skills and s == "global":
                from jsat._cli_skills_data import _codex_skill_owned_files

                skill_dir = base / ".codex" / "skills" / "jsat"
                owned = _codex_skill_owned_files(skill_dir) if skill_dir.is_dir() else {}
                for path in owned.values():
                    path.unlink()
                if owned:
                    # Drop the now-empty generated directories; a non-empty one
                    # holds user files, which are left in place.
                    for d in (skill_dir / "references" / "commands",
                              skill_dir / "references", skill_dir):
                        with contextlib.suppress(OSError):
                            d.rmdir()
                    console.print(
                        f"[green]✓[/] Removed JSAT Codex skill ({skill_dir}, {len(owned)} files)"
                    )
                    removed_any = True

    # ── opencode ─────────────────────────────────────────────────────────────
    if tool_lower in ("opencode", "ollama", "all"):
        from jsat._cli_connect import (
            _opencode_commands_dir,
            _opencode_config_path,
        )

        # `jsat disconnect ollama` cleans up the one-time global integration
        # only; `jsat disconnect opencode` defaults to the per-repo wiring
        # (project scope), matching `jsat connect opencode`'s default.
        if tool_lower == "ollama":
            oc_scopes = ["global"]
        else:
            oc_scopes = ["project", "global"] if scope == "all" else [scope]
        for oc_scope in oc_scopes:
            repo_ref = Path.cwd() if oc_scope == "project" else None
            removed_any |= _remove_from_standard(
                "OpenCode", _opencode_config_path(oc_scope, repo_ref), key="mcp"
            )
            if not keep_skills:
                for command_name in ("jsat.md", "jsat-help.md"):
                    command_file = _opencode_commands_dir(oc_scope, repo_ref) / command_name
                    if command_file.exists():
                        command_file.unlink()
                        console.print(
                            f"[green]✓[/] Removed OpenCode command [bold]/{command_file.stem}[/] "
                            f"({command_file})"
                        )
                        removed_any = True
            if not keep_skills and oc_scope == "project":
                # Symmetric with `jsat connect opencode --agents-md`: strip only
                # the marked block, leaving any of the user's own AGENTS.md content.
                _remove_jsat_block(Path.cwd() / "AGENTS.md")

    # ── github copilot (VS code) ──────────────────────────────────────────────
    if tool_lower in ("copilot", "all"):
        from jsat._cli_connect import _copilot_config_path

        copilot_scopes = ["project", "global"] if scope == "all" or tool_lower == "all" else [scope]
        for copilot_scope in copilot_scopes:
            config_path = _copilot_config_path(
                copilot_scope,
                Path.cwd() if copilot_scope == "project" else Path.home(),
            )
            removed_any |= _remove_from_standard(
                "GitHub Copilot", config_path, key="servers"
            )
        if not keep_skills:
            prompts_dir = Path.cwd() / ".github" / "prompts"
            if prompts_dir.exists():
                removed_prompts = [
                    path for path in prompts_dir.glob("jsat*.prompt.md")
                ]
                for path in removed_prompts:
                    path.unlink()
                if removed_prompts:
                    console.print(
                        f"[green]✓[/] Removed {len(removed_prompts)} Copilot prompt "
                        f"file(s) from [bold]{prompts_dir}[/]"
                    )
                    removed_any = True
            _remove_jsat_block(Path.cwd() / ".github" / "copilot-instructions.md")

    # ── cursor ────────────────────────────────────────────────────────────────
    if tool_lower in ("cursor", "all"):
        # Remove from both project and global config on 'all', else just the scope config
        for cp in [Path(Path.cwd() / ".cursor" / "mcp.json"),
                   Path.home() / ".cursor" / "mcp.json"]:
            removed_any |= _remove_from_standard("Cursor", cp)
        if not keep_skills:
            _remove_jsat_block(Path.cwd() / ".cursorrules")

    # ── windsurf ──────────────────────────────────────────────────────────────
    if tool_lower in ("windsurf", "all"):
        removed_any |= _remove_from_standard(
            "Windsurf", Path.home() / ".codeium" / "windsurf" / "mcp_config.json"
        )
        if not keep_skills:
            _remove_jsat_block(Path.cwd() / ".windsurfrules")

    # ── continue ──────────────────────────────────────────────────────────────
    if tool_lower in ("continue", "all"):
        continue_path = Path.home() / ".continue" / "config.json"
        try:
            if continue_path.exists():
                cfg = _json.loads(continue_path.read_text(encoding="utf-8"))
                before_srv = len(cfg.get("mcpServers", []))
                cfg["mcpServers"] = [
                    s for s in cfg.get("mcpServers", []) if s.get("name") != "jsat"
                ]
                if not keep_skills:
                    cfg["customCommands"] = [
                        c for c in cfg.get("customCommands", [])
                        if not c.get("name", "").startswith("jsat-")
                    ]
                if len(cfg["mcpServers"]) < before_srv:
                    continue_path.write_text(_json.dumps(cfg, indent=2), encoding="utf-8")
                    console.print(
                        f"[green]✓[/] Removed JSAT from [bold]Continue.dev[/] ({continue_path})"
                    )
                    removed_any = True
        except Exception as e:
            console.print(f"[dim]Continue: {e}[/]")

    # ── zed ───────────────────────────────────────────────────────────────────
    if tool_lower in ("zed", "all"):
        zed_path = Path.home() / ".config" / "zed" / "settings.json"
        data = _read_json(zed_path)
        if "jsat" in data.get("context_servers", {}):
            del data["context_servers"]["jsat"]
            _write_json(zed_path, data)
            console.print(f"[green]✓[/] Removed JSAT from [bold]Zed[/] ({zed_path})")
            removed_any = True
        if not keep_skills:
            _remove_jsat_block(Path.cwd() / ".zed" / "JSAT.md")

    # ── gemini ────────────────────────────────────────────────────────────────
    if tool_lower in ("gemini", "all"):
        removed_any |= _remove_from_standard(
            "Gemini CLI", Path.home() / ".gemini" / "settings.json"
        )
        if not keep_skills:
            _remove_jsat_block(Path.cwd() / "GEMINI.md")

    # ── bob ───────────────────────────────────────────────────────────────────
    if tool_lower in ("bob", "all"):
        scopes = ["project", "global"] if (scope == "all" or tool_lower == "all") else [scope]
        for s in scopes:
            if s == "global":
                p = Path.home() / ".bob" / "settings.json"
                cd = Path.home() / ".bob" / "commands"
            else:
                p = Path.cwd() / ".bob" / "settings.json"
                cd = Path.cwd() / ".bob" / "commands"
            removed_any |= _remove_from_standard("Bob Shell", p)
            if not keep_skills and cd.exists():
                cmds = list(cd.glob("jsat-*.md"))
                for f in cmds:
                    f.unlink()
                if cmds:
                    console.print(
                        f"[green]✓[/] Removed {len(cmds)} slash command file(s) from [bold]{cd}[/]")
                    removed_any = True
        if not keep_skills:
            _remove_jsat_block(Path.cwd() / "BOB.md")

    if removed_any:
        console.print("\n[bold yellow]→ Restart the AI tool[/] to apply changes.\n")
    else:
        console.print(
            "[dim]Nothing disconnected — JSAT was not found in those configs.[/]\n"
            "Run [bold]jsat connect list[/bold] to see active connections.\n"
        )

# ── version ──────────────────────────────────────────────────────────────────

@app.command("version", rich_help_panel="📦  Package")
def cmd_version() -> None:
    """Print JSAT version and build info.

    \b
    Examples:
      jsat version
    """
    from jsat import __version__
    console.print(f"jsat {__version__}")


# ── init ──────────────────────────────────────────────────────────────────────

@app.command("init", rich_help_panel="🔧  Setup & Config")
def cmd_init(
    profile: str = typer.Option("solo", "--profile", "-p",
                                help="Profile: solo | team | ci | raspberry-pi"),
    output: str = typer.Option("", "--output", "-o",
                               help="Config file path (default: .jsat/config.yaml, or "
                                    "~/.jsat/config.yaml with --global)"),
    global_: bool = typer.Option(False, "--global", "-g",
                                 help="Write to ~/.jsat/config.yaml — applies to all projects"),
) -> None:
    """Generate a starter JSAT config.

    \b
    Per-repo (default):    jsat init --profile solo
    Global (all projects): jsat init --global --profile solo
    """
    from jsat._config import write_profile_preset
    valid = {"solo", "team", "ci", "raspberry-pi"}
    if profile not in valid:
        err.print(f"[bold red]Unknown profile:[/] {profile!r}. Valid: {', '.join(sorted(valid))}")
        raise typer.Exit(1)

    if global_:
        dest = Path.home() / ".jsat" / "config.yaml"
    elif output:
        dest = Path(output)
    else:
        dest = Path(".jsat") / "config.yaml"

    try:
        write_profile_preset(profile, dest)
    except Exception as e:
        err.print(f"[bold red]Init failed:[/] {e}")
        raise typer.Exit(1) from e
    scope_label = "global (~/.jsat/config.yaml)" if global_ else str(dest)
    console.print(f"[green]✓[/] Written [bold]{scope_label}[/] for profile [bold]{profile!r}[/]")

# ── skills ────────────────────────────────────────────────────────────────────

@skills_app.command("list")
def cmd_skills_list() -> None:
    """List installed JSAT skills."""
    from jsat.skills.registry import SkillsRegistry
    js = _jsat()
    registry = SkillsRegistry(js._cfg.skills.dir)
    skills = registry.list_skills()
    if not skills:
        console.print("[dim]No skills installed. Add YAML manifests to skills/[/dim]")
        return
    from rich import box
    from rich.table import Table
    table = Table(box=box.ROUNDED, header_style="bold magenta")
    table.add_column("Name")
    table.add_column("Version")
    table.add_column("Type")
    table.add_column("Description")
    for s in skills:
        table.add_row(s["name"], s.get("version", "?"),
                      s.get("source_type", "?"), s.get("description", ""))
    console.print(table)


@skills_app.command("run")
def cmd_skills_run(
    name: str = typer.Argument(...),
    args: list[str] | None = typer.Option(None, "--args", "-a", help="key=val pairs"),  # noqa: B008
) -> None:
    """Run a named skill."""
    from jsat.skills.registry import SkillsRegistry
    js = _jsat()
    registry = SkillsRegistry(js._cfg.skills.dir)
    kwargs = {}
    for pair in (args or []):
        if "=" in pair:
            k, _, v = pair.partition("=")
            kwargs[k.strip()] = v.strip()
    try:
        result = registry.run(name, **kwargs)
        console.print(result)
    except Exception as e:
        err.print(f"[bold red]Skill '{name}' failed:[/] {e}")
        raise typer.Exit(1) from e

# ── ci-setup ──────────────────────────────────────────────────────────────────

@app.command("ci-setup", rich_help_panel="🔧  Setup & Config")
def cmd_ci_setup(
    provider: str = typer.Option("github", "--provider", "-p",
                                  help="CI provider: github | gitlab"),
    repo: str = typer.Option(".", "--repo", "-r"),
) -> None:
    """Install JSAT checks into your CI pipeline (blast-radius, security, contract).

    \b
    GitHub Actions:
        jsat ci-setup --provider github

    \b
    GitLab CI:
        jsat ci-setup --provider gitlab
    """
    from pathlib import Path

    repo_path = Path(repo).resolve()

    if provider == "github":
        dest = repo_path / ".github" / "workflows" / "jsat.yml"
        dest.parent.mkdir(parents=True, exist_ok=True)
        content = """\
name: JSAT Analysis

on:
  pull_request:
    branches: [main, develop]

permissions:
  contents: read
  pull-requests: write
  security-events: write

jobs:
  jsat:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"

      - name: Install JSAT
        run: pip install "jsat[standard]"

      - name: Index repo (incremental)
        run: jsat index . --incremental

      - name: Blast Radius
        run: |
          jsat blast-radius --diff origin/${{ github.base_ref }}...HEAD \\
            --output blast-radius.md
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

      - name: API Contract check
        run: jsat contract-check --base origin/${{ github.base_ref }}

      - name: Security Review
        run: jsat security-review . --sarif security.sarif

      - name: Upload SARIF
        uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: security.sarif
"""
        dest.write_text(content, encoding="utf-8")
        console.print(f"\n[green]✓[/] Written [bold]{dest}[/]")
        console.print(
            "\nJSAT will now run on every PR:\n"
            "  [cyan]Blast Radius[/] — what does this change break?\n"
            "  [cyan]Contract Check[/] — any breaking API changes?\n"
            "  [cyan]Security[/] — OWASP issues, secrets, CVEs\n\n"
            "Add [bold]ANTHROPIC_API_KEY[/] to GitHub Secrets for AI-powered analysis.\n"
        )

    elif provider == "gitlab":
        dest = repo_path / ".gitlab-ci.yml"
        content = """\
jsat:
  stage: test
  image: python:3.11-slim
  script:
    - pip install "jsat[standard]"
    - jsat index . --incremental
    - jsat blast-radius --diff origin/$CI_DEFAULT_BRANCH...HEAD
    - jsat contract-check --base origin/$CI_DEFAULT_BRANCH
    - jsat security-review . --sarif gl-sast-report.json
  artifacts:
    reports:
      sast: gl-sast-report.json
  only:
    - merge_requests
"""
        # Append to existing file if it exists
        if dest.exists():
            existing = dest.read_text()
            if "jsat:" not in existing:
                dest.write_text(existing.rstrip() + "\n\n" + content, encoding="utf-8")
                console.print(f"[green]✓[/] Appended JSAT job to [bold]{dest}[/]")
            else:
                console.print(f"[dim]JSAT job already in {dest}[/]")
        else:
            dest.write_text(content, encoding="utf-8")
            console.print(f"[green]✓[/] Written [bold]{dest}[/]")
    else:
        err.print(f"[red]Unknown provider:[/] {provider}. Valid: github | gitlab")
        raise typer.Exit(1)


# ── mcp-server ───────────────────────────────────────────────────────────────

@app.command("mcp-server", rich_help_panel="🔧  Setup & Config")
def cmd_mcp_server(
    repo: str = typer.Option(".", "--repo", "-r", help="Repository root to serve"),
    verbose: bool = typer.Option(False, "--verbose", "-v", help="Enable debug logging"),
) -> None:
    """Start the JSAT MCP server (stdin/stdout JSON-RPC 2.0).

    Connect Claude Code or any MCP client by adding to settings.json:

    \b
    {
      "mcpServers": {
        "jsat": {
          "command": "jsat",
          "args": ["mcp-server", "--repo", "/path/to/your/project"]
        }
      }
    }
    """
    # ── CRITICAL: start serving JSON-RPC IMMEDIATELY.
    # Do NOT call _jsat() here first — that runs detect_system() which pings
    # 4 services (each 0.5s timeout) and potentially auto-indexes the repo.
    # Claude Code has a short timeout for MCP server startup (~5s).
    # Any delay before the first JSON-RPC response causes Claude to mark the
    # server as failed and show "MCP tools not available".
    #
    # Solution: load config lazily inside the MCPServer handlers; start serving
    # before doing any I/O-bound work.

    from pathlib import Path

    # In stdio MCP, stdout carries ONLY JSON-RPC. Mark the process so the
    # self-improvement nudge can never print into that stream.
    try:
        from jsat._improve import set_mode
        set_mode("mcp")
    except Exception:
        pass

    repo_path = Path(repo).resolve()

    # ── CRITICAL: route ALL logging to stderr before anything logs.
    # In stdio MCP, stdout carries ONLY JSON-RPC 2.0 messages. structlog's
    # default (and setup_logging's) PrintLoggerFactory writes to stdout, so any
    # log line corrupts the JSON-RPC stream and strict clients (e.g. Bob Shell)
    # report "MCP ERROR". Configure stderr-only logging here, before load_config
    # emits its first line.
    import logging as _logging
    import sys as _sys

    import structlog as _structlog

    _mcp_level = _logging.DEBUG if verbose else _logging.WARNING
    _logging.basicConfig(level=_mcp_level,
                         handlers=[_logging.StreamHandler(_sys.stderr)], force=True)
    _structlog.configure(
        processors=[
            _structlog.processors.add_log_level,
            _structlog.processors.TimeStamper(fmt="iso", utc=True),
            _structlog.dev.ConsoleRenderer(),
        ],
        wrapper_class=_structlog.make_filtering_bound_logger(_mcp_level),
        context_class=dict,
        logger_factory=_structlog.PrintLoggerFactory(file=_sys.stderr),
        cache_logger_on_first_use=True,
    )

    # Minimal config load — no system detection, no service pings, no indexing
    from jsat._config import load_config
    from jsat._models import JSATConfig

    cfg: JSATConfig = JSATConfig()  # safe defaults
    with contextlib.suppress(Exception):  # use defaults if config loading fails
        cfg = load_config(repo=repo_path)

    # Pin paths to repo root
    class _MinimalJSAT:
        """Thin JSAT wrapper for MCP mode — no system detection, no auto-index."""
        def __init__(self) -> None:
            from jsat._config import pin_paths_to_repo
            self._repo = repo_path
            # Pin exactly as JSAT does. Without this, cfg.graph.path stayed
            # relative (".jsat/graph/graph.db") while _get_graph() below used
            # the resolved data dir — so every tool that reads
            # cfg.graph.path (export, import) targeted a different file than
            # the one actually being queried, relative to the MCP server's
            # cwd, which is the editor's directory rather than the repo.
            self._cfg = pin_paths_to_repo(cfg, repo_path)
            self._graph = None
            self._ai = None

        def _get_graph(self):
            if self._graph is None:
                from jsat._graph.sqlite import SQLiteGraph
                self._graph = SQLiteGraph(self._cfg.graph)
            return self._graph

        def _get_ai(self):
            if self._ai is None:
                import os

                from jsat._ai import model_help
                from jsat._ai.none import NoOpProvider
                from jsat._ai.routing import resolve_process_ai_context

                def _try_provider(
                    name: str,
                    model: str | None = None,
                    base_url: str | None = None,
                    *,
                    replace_model: bool = False,
                ):
                    try:
                        from jsat._ai import get_ai_provider
                        updates = {"provider": name}
                        # Provider switches must explicitly clear the previous
                        # provider's model. The configured provider path keeps
                        # its own explicitly saved model.
                        if replace_model:
                            from jsat._ai.routing import LaunchAIContext, apply_launch_ai_context

                            ai_config = apply_launch_ai_context(
                                self._cfg.ai,
                                LaunchAIContext(name, model, base_url),
                            )
                        else:
                            if base_url:
                                updates["base_url"] = base_url
                            ai_config = self._cfg.ai.model_copy(update=updates)
                        cfg_copy = self._cfg.model_copy(update={
                            "ai": ai_config
                        })
                        p = get_ai_provider(cfg_copy)
                        if p.is_available():
                            if hasattr(p, "configure"):
                                with contextlib.suppress(Exception):
                                    p.configure(repo_dir=str(repo_path), stateful=False)
                            return p
                    except Exception:
                        pass
                    return None

                configured = self._cfg.ai.provider
                # Ollama's launch context wins over the native tool connector. It
                # contains the exact model selected in that OpenCode/Claude session.
                strict_context = resolve_process_ai_context(os.environ)
                if strict_context is not None:
                    provider = _try_provider(
                        strict_context.provider,
                        strict_context.model,
                        strict_context.base_url,
                        replace_model=True,
                    )
                    message = (
                        f"Selected AI provider '{strict_context.provider}' is unavailable.\n"
                        f"Source: {strict_context.source or 'MCP connector'}\n"
                        f"{model_help(strict_context.provider)}\n"
                        "After changing a connection or model, fully restart the AI client."
                    )
                    self._ai = provider or NoOpProvider(message)
                    return self._ai

                # Use only the configured provider. Falling through to another
                # installed CLI makes independent Codex/Claude/OpenCode/Ollama
                # routes non-deterministic and can send a model to the wrong tool.
                provider = _try_provider(configured)
                message = (
                    f"Configured AI provider '{configured}' is unavailable.\n"
                    f"{model_help(configured)}\n"
                    "Choose it with `jsat ai use`, or reconnect and fully restart the AI client."
                )
                self._ai = provider or NoOpProvider(message)

            return self._ai

        @property
        def index_status(self):
            try:
                g = self._get_graph()
                return {"nodes": g.node_count(), "edges": g.edge_count(),
                        "is_fresh": True}
            except Exception:
                return {"nodes": 0, "edges": 0, "is_fresh": False}

        def index(self, path=None, **kw):
            from jsat.tools.indexer import IndexerTool
            target = Path(path).resolve() if path else repo_path
            return IndexerTool(graph=self._get_graph(), cfg=self._cfg).run(target)

        def query(self, question, **kw):
            from jsat.tools.query import QueryTool
            return QueryTool(graph=self._get_graph(), ai=self._get_ai(),
                             cfg=self._cfg).run(question)

        def blast_radius(self, target, **kw):
            from jsat.tools.blast_radius import BlastRadiusTool
            return BlastRadiusTool(graph=self._get_graph(), cfg=self._cfg).run(target)

        def security_review(self, path=".", **kw):
            from jsat.tools.security import SecurityTool
            return SecurityTool(graph=self._get_graph(), cfg=self._cfg).run(Path(path))

        def investigate_incident(self, description, since="72h", **kw):
            from jsat.tools.incident import IncidentTool
            return IncidentTool(graph=self._get_graph(), ai=self._get_ai(),
                                cfg=self._cfg).run(description, since=since)

        def export(self, output, **kw):
            from jsat.tools.export import ExportTool
            return ExportTool(graph=self._get_graph(), cfg=self._cfg).export(Path(output))

        def reload_graph(self) -> None:
            """Mirror of JSAT.reload_graph — see the note on import_archive."""
            if self._graph is not None:
                with contextlib.suppress(Exception):
                    self._graph.close()
                self._graph = None

        def import_archive(self, archive: str | Path,
                           password: str | None = None) -> None:
            """Mirror of JSAT.import_archive.

            This shim is a long-lived process, so the graph client MUST be
            re-created after the database file is replaced; otherwise every
            later tool call in the session talks to a closed handle.
            """
            from jsat.tools.export import ExportTool
            ExportTool(graph=self._get_graph(), cfg=self._cfg).restore(
                Path(archive), password
            )
            self.reload_graph()

    js = _MinimalJSAT()

    from jsat.mcp.server import MCPServer
    server = MCPServer(js)  # type: ignore[arg-type]
    server.run()  # blocks until stdin closes

# ── update ─────────────────────────────────────────────────────────────────────

@app.command("update", rich_help_panel="📦  Package")
def cmd_update(
    pre: bool = typer.Option(False, "--pre", help="Include pre-release versions"),
) -> None:
    """Upgrade JSAT to the latest version from PyPI.

    Equivalent to: pip install --upgrade jsat

    \b
    Examples:
      jsat update
    """
    import subprocess
    import sys
    console.print("[dim]Checking for updates...[/dim]")
    try:
        cmd = [sys.executable, "-m", "pip", "install", "--upgrade", "jsat"]
        if pre:
            cmd.append("--pre")
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode == 0:
            # Extract new version from pip output
            for line in result.stdout.splitlines():
                if "Successfully installed" in line:
                    console.print(f"[green]✓[/] {line}")
                    console.print("[dim]Restart your terminal for changes to take effect.[/dim]")
                    return
            console.print("[green]✓[/] Already up to date.")
        else:
            err.print(f"[red]Update failed:[/] {result.stderr[:300]}")
            raise typer.Exit(1)
    except Exception as e:
        err.print(f"[red]Error:[/] {e}")
        raise typer.Exit(1) from e
