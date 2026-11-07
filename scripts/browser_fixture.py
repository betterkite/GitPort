"""Serve real local services over disposable test state for offline browser checks.

Only the initial GitHub Issue facts use the existing regression fixture. HTTP
responses, local queues, scans, handoff writes and persistence are not mocked.
This does not claim to verify authenticated GitHub import or a live coding client.
"""

from __future__ import annotations

import json
import signal
import sys
from pathlib import Path
from threading import Event, Thread

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tests"))

from test_workbench import WorkbenchTests

from gitport.web.server import LocalServer


def main() -> None:
    fixture = WorkbenchTests()
    servers: list[LocalServer] = []
    threads: list[Thread] = []
    stop = Event()
    signal.signal(signal.SIGTERM, lambda *_: stop.set())
    signal.signal(signal.SIGINT, lambda *_: stop.set())
    try:
        fixture.setUp()
        for read_only in (False, True):
            server = LocalServer(fixture.app, read_only=read_only)
            thread = Thread(target=server.serve_forever, daemon=True)
            servers.append(server)
            threads.append(thread)
            thread.start()
        print(
            json.dumps(
                {
                    "url": servers[0].url,
                    "read_only_url": servers[1].url,
                    "project_id": fixture.project_id,
                    "run_id": fixture.task["run_id"],
                    "workspace": str(fixture.repo),
                }
            ),
            flush=True,
        )
        stop.wait()
    finally:
        for server in servers:
            server.server_close()
        for thread in threads:
            thread.join(timeout=10)
        fixture.doCleanups()


if __name__ == "__main__":
    main()
