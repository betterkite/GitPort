"""Smoke-check an installed wheel outside the source tree, without Node or user state."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from importlib.metadata import distribution
from pathlib import Path

import gitport
from gitport.web.api.assets import load_assets


def main() -> int:
    package = distribution("gitport")
    if package.metadata["Name"] != "gitport" or "site-packages" not in gitport.__file__:
        raise RuntimeError("clean installation must import the installed GitPort wheel")
    assets, digest = load_assets()
    if "/" not in assets or len(digest) != 64:
        raise RuntimeError("installed workbench assets are unavailable")
    with tempfile.TemporaryDirectory() as temporary:
        root = Path(temporary)
        executable = Path(sys.executable).parent / "gitport"
        environment = {
            "PATH": str(executable.parent),
            "XDG_CONFIG_HOME": str(root / "config"),
            "XDG_STATE_HOME": str(root / "state"),
            "XDG_DATA_HOME": str(root / "data"),
        }
        if shutil.which("node", path=environment["PATH"]):
            raise RuntimeError("daily-use check must not depend on Node")
        for args in (["--help"], ["version"], ["capabilities"]):
            subprocess.run(
                [str(executable), *args],
                cwd=root,
                env=environment,
                check=True,
                capture_output=True,
                timeout=30,
            )
        if list(root.iterdir()):
            raise RuntimeError("offline discovery unexpectedly created runtime state")
    print(
        json.dumps(
            {
                "installed_version": package.version,
                "assets": len(assets),
                "node_required": False,
                "state_created": False,
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
