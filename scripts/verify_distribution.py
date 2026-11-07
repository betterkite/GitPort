"""Run offline distribution checks inside the credential-free verifier container."""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path


def source_digest(root: Path) -> str:
    excluded = {
        ".git",
        ".venv",
        ".wheelhouse",
        ".artifacts",
        "node_modules",
        "dist",
        "__pycache__",
        ".ruff_cache",
    }
    records = [
        (str(path.relative_to(root)), hashlib.sha256(path.read_bytes()).hexdigest())
        for path in sorted(root.rglob("*"))
        if path.is_file()
        and not any(part in excluded for part in path.relative_to(root).parts)
    ]
    return hashlib.sha256(
        json.dumps(records, separators=(",", ":")).encode()
    ).hexdigest()


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    artifacts = Path("/artifacts")
    if not artifacts.is_dir() or os.getuid() == 0:
        raise RuntimeError("requires a non-root verifier with /artifacts mounted")
    if any(
        os.environ.get(key) for key in ("GH_TOKEN", "GITHUB_TOKEN", "SSH_AUTH_SOCK")
    ):
        raise RuntimeError("credentials must not enter the verifier")
    python = str(root / ".venv/bin/python")
    snapshot = source_digest(root)
    cli = str(root / ".venv/bin/gitport")
    ruff = "/home/gitport/.local/bin/ruff"
    clean = Path("/tmp/gitport-clean-install")
    checks = [
        ("lint", [ruff, "check", "."]),
        ("format", [ruff, "format", "--check", "."]),
        ("parity", [python, "scripts/check_parity.py"]),
        (
            "regression",
            [
                python,
                "-W",
                "error::ResourceWarning",
                "-m",
                "unittest",
                "discover",
                "-s",
                "tests",
                "-v",
            ],
        ),
        ("cli", [cli, "--help"]),
        (
            "benchmark",
            [
                cli,
                "benchmark",
                "run",
                "--output",
                str(artifacts / "benchmark-report.json"),
            ],
        ),
        ("archives", [python, "scripts/check_release.py", "--dist-dir", "dist"]),
        ("clean_environment", [python, "-m", "venv", str(clean)]),
        (
            "clean_install",
            [
                str(clean / "bin/pip"),
                "install",
                "--no-index",
                "--find-links",
                str(root / ".wheelhouse"),
                *[str(path) for path in sorted((root / "dist").glob("*.whl"))],
            ],
        ),
        (
            "installed_runtime",
            [
                str(clean / "bin/python"),
                "-I",
                str(root / "scripts/check_installation.py"),
            ],
        ),
    ]
    results = []
    for name, command in checks:
        started = time.monotonic()
        log = artifacts / f"{name}.log"
        print(f"Checking {name}", flush=True)
        with log.open("wb") as stream:
            try:
                result = subprocess.run(
                    command,
                    cwd=root,
                    stdout=stream,
                    stderr=subprocess.STDOUT,
                    timeout=900,
                    check=False,
                )
                code = result.returncode
            except (OSError, subprocess.TimeoutExpired) as exc:
                stream.write(str(exc).encode())
                code = 1
        results.append(
            {
                "name": name,
                "exit_code": code,
                "seconds": round(time.monotonic() - started, 3),
                "log_sha256": hashlib.sha256(log.read_bytes()).hexdigest(),
            }
        )
        print(f"{name}: {'passed' if code == 0 else 'FAILED'}", flush=True)
    unchanged = snapshot == source_digest(root)
    passed = unchanged and all(check["exit_code"] == 0 for check in results)
    # The host uploader may use a different UID from this credential-free verifier.
    benchmark = artifacts / "benchmark-report.json"
    if benchmark.is_file():
        benchmark.chmod(0o644)
    for path in (root / "dist").iterdir():
        if path.suffix in (".whl", ".gz"):
            shutil.copy2(path, artifacts / path.name)
    (artifacts / "verification.json").write_text(
        json.dumps(
            {
                "passed": passed,
                "source_tree_digest": snapshot,
                "source_unchanged": unchanged,
                "tested_revision": os.environ.get("GITPORT_VERIFY_SOURCE_REVISION", ""),
                "checks": results,
                "public_write": False,
            },
            indent=2,
        )
        + "\n"
    )
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
