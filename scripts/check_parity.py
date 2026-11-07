"""Audit migrated file, test and interface coverage; behavioral tests remain required."""

from __future__ import annotations

import ast
import hashlib
import json
import subprocess
import sys
from pathlib import Path


def renamed(value: str) -> str:
    return value.replace("RepoSteward", "GitPort").replace("reposteward", "gitport")


def check(root: Path) -> dict:
    baseline = json.loads((root / "docs/migration/baseline-inventory.json").read_text())
    interfaces = json.loads(
        (root / "docs/migration/interface-inventory.json").read_text()
    )
    failures = []
    covered_methods = 0
    for entry in baseline["files"]:
        path = root / entry["target"]
        if not path.is_file():
            failures.append("missing migrated file: " + entry["target"])
            continue
        expected = entry.get("test_cases", [])
        if expected:
            tree = ast.parse(path.read_text())
            actual = {
                f"{node.name}.{method.name}"
                for node in tree.body
                if isinstance(node, ast.ClassDef)
                for method in node.body
                if isinstance(method, (ast.FunctionDef, ast.AsyncFunctionDef))
            }
            for method in expected:
                if renamed(method) not in actual:
                    failures.append(
                        f"missing inherited test: {entry['target']}::{method}"
                    )
                else:
                    covered_methods += 1
        if (
            entry["source"].startswith("src/reposteward/schemas/")
            and hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]
        ):
            failures.append("historical schema changed: " + entry["target"])
    capabilities = json.loads(
        subprocess.check_output(
            [sys.executable, "-m", "gitport.cli", "capabilities"], cwd=root, text=True
        )
    )
    missing_commands = sorted(
        set(interfaces["cli_commands"]) - set(capabilities["cli"]["commands"])
    )
    failures.extend("missing CLI command: " + value for value in missing_commands)
    if interfaces["schemas"] != capabilities["schemas"]:
        failures.append(
            "schema version inventory changed; compatibility review required"
        )
    for tool, original in interfaces["mcp"]["tools"].items():
        if capabilities["mcp"]["tools"].get(tool) != original:
            failures.append("MCP tool contract changed: " + tool)
    api = json.loads((root / "frontend/openapi.json").read_text())
    for operation in interfaces["http_operations"]:
        current = (
            api.get("paths", {})
            .get(operation["path"], {})
            .get(operation["method"].lower())
        )
        if current is None or current.get("operationId") != operation["operation_id"]:
            failures.append(
                "HTTP operation missing or renamed: " + operation["operation_id"]
            )
        elif (
            current.get("parameters", []) != operation["parameters"]
            or list(current.get("responses", {})) != operation["response_codes"]
        ):
            failures.append(
                "HTTP parameter/status contract changed: " + operation["operation_id"]
            )
    return {
        "reference_commit": baseline["reference_commit"],
        "mapped_files": len(baseline["files"]),
        "inherited_test_methods": covered_methods,
        "cli_commands": len(interfaces["cli_commands"]),
        "http_operations": len(interfaces["http_operations"]),
        "mcp_tools": len(interfaces["mcp"]["tools"]),
        "passed": not failures,
        "failures": failures,
        "scope": "Coverage and contract inventory only; not a substitute for behavioral or browser verification.",
    }


if __name__ == "__main__":
    result = check(Path(__file__).resolve().parents[1])
    print(json.dumps(result, ensure_ascii=False, indent=2))
    raise SystemExit(0 if result["passed"] else 1)
