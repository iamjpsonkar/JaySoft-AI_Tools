"""Tests for GitHub Copilot / VS Code integration."""
from __future__ import annotations

import json
from pathlib import Path

import pytest
from typer.testing import CliRunner

from jsat.cli import app

runner = CliRunner()


@pytest.mark.ci
def test_connect_copilot_writes_mcp_prompts_and_instructions(tmp_path: Path) -> None:
    repo = tmp_path / "repo"
    repo.mkdir()

    result = runner.invoke(app, ["connect", "copilot", "--repo", str(repo)])

    assert result.exit_code == 0
    mcp = json.loads((repo / ".vscode" / "mcp.json").read_text(encoding="utf-8"))
    server = mcp["servers"]["jsat"]
    assert server["type"] == "stdio"
    assert server["command"]
    assert server["args"][-2:] == ["--repo", str(repo)]

    prompts = repo / ".github" / "prompts"
    assert (prompts / "jsat.prompt.md").exists()
    assert (prompts / "jsat-query.prompt.md").exists()
    assert (prompts / "jsat-security.prompt.md").exists()

    instructions = (repo / ".github" / "copilot-instructions.md").read_text(
        encoding="utf-8"
    )
    assert "<!-- jsat-start -->" in instructions
    assert "jsat__*" in instructions


@pytest.mark.ci
def test_connect_copilot_preserves_existing_vscode_settings(tmp_path: Path) -> None:
    repo = tmp_path / "repo"
    mcp_path = repo / ".vscode" / "mcp.json"
    mcp_path.parent.mkdir(parents=True)
    mcp_path.write_text(
        json.dumps({"servers": {"existing": {"type": "stdio", "command": "existing"}}}),
        encoding="utf-8",
    )

    result = runner.invoke(app, ["connect", "copilot", "--repo", str(repo)])

    assert result.exit_code == 0
    mcp = json.loads(mcp_path.read_text(encoding="utf-8"))
    assert "existing" in mcp["servers"]
    assert "jsat" in mcp["servers"]


@pytest.mark.ci
def test_disconnect_copilot_removes_mcp_prompts_and_instructions(tmp_path: Path) -> None:
    repo = tmp_path / "repo"
    repo.mkdir()
    runner.invoke(app, ["connect", "copilot", "--repo", str(repo)])

    import os

    previous = os.getcwd()
    try:
        os.chdir(repo)
        result = runner.invoke(app, ["disconnect", "copilot"])
    finally:
        os.chdir(previous)

    assert result.exit_code == 0
    mcp = json.loads((repo / ".vscode" / "mcp.json").read_text(encoding="utf-8"))
    assert "jsat" not in mcp.get("servers", {})
    assert not (repo / ".github" / "prompts" / "jsat-query.prompt.md").exists()
    instructions = repo / ".github" / "copilot-instructions.md"
    assert not instructions.exists() or "jsat-start" not in instructions.read_text(
        encoding="utf-8"
    )


@pytest.mark.ci
def test_copilot_refresh_does_not_write_project_prompts_from_global_scope(
    tmp_path: Path,
    monkeypatch,
) -> None:
    from jsat._cli_refresh import run_refresh

    repo = tmp_path / "repo"
    repo.mkdir()
    config_dir = tmp_path / "config"
    monkeypatch.setenv("XDG_CONFIG_HOME", str(config_dir))

    result = run_refresh(repo=str(repo), ai="copilot", do_version=False)

    global_line = next(
        line for line in result.lines
        if line.tool == "copilot" and line.scope == "global"
    )
    assert global_line.status == "skipped"
    assert not (repo / ".github" / "prompts").exists()
