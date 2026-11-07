"""Regression coverage for the independent distribution and inherited protocol."""

from __future__ import annotations

import hashlib
import json
import os
import tempfile
import unittest
from importlib.metadata import distribution
from pathlib import Path
from unittest.mock import Mock, patch

from gitport.core.config import (
    ConfigError,
    RepositoryPolicy,
    SafetyConfig,
    default_user_config_path,
    discover_project_config,
    load_config,
)
from gitport.core.setup import initialize_user_config
from gitport.workflows.pipeline import Pipeline
from gitport.workflows.policy import PolicyError

ROOT = Path(__file__).resolve().parents[1]


class GitPortIdentityTests(unittest.TestCase):
    def test_initialize_does_not_read_or_replace_reposteward_user_state(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            old_config = root / "config/reposteward/config.toml"
            old_config.parent.mkdir(parents=True)
            old_config.write_text("invalid TOML from an unrelated installation [")
            old_db = root / "state/reposteward/reposteward.sqlite3"
            old_db.parent.mkdir(parents=True)
            old_db.write_bytes(b"original user database must remain untouched")
            before = (old_config.read_bytes(), old_db.read_bytes())
            with (
                patch.dict(
                    os.environ,
                    {
                        "XDG_CONFIG_HOME": str(root / "config"),
                        "XDG_STATE_HOME": str(root / "state"),
                        "XDG_DATA_HOME": str(root / "data"),
                    },
                    clear=True,
                ),
                patch("gitport.core.config.discover_project_config", return_value=None),
            ):
                with self.assertRaisesRegex(ConfigError, "gitport init"):
                    load_config(include_user=True)
                initialize_user_config(login="alice", git_name="Alice")
                self.assertEqual(
                    default_user_config_path(), root / "config/gitport/config.toml"
                )
                config = load_config(include_user=True)
                self.assertTrue(config.state_dir.is_relative_to(root / "state/gitport"))
                self.assertTrue(
                    config.workspace_dir.is_relative_to(root / "data/gitport")
                )
                self.assertEqual(config.github.login, "alice")
                self.assertFalse(config.state_dir.exists())
            self.assertEqual(before, (old_config.read_bytes(), old_db.read_bytes()))

    def test_legacy_project_policy_is_readable_and_canonical_name_wins(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            legacy = root / ".reposteward.toml"
            legacy.write_text("config_version = 1\n")
            self.assertEqual(discover_project_config(root), legacy)
            canonical = root / ".gitport.toml"
            canonical.write_text("config_version = 1\n")
            self.assertEqual(discover_project_config(root), canonical)
            protected = SafetyConfig().forbidden_paths
            for name in (
                ".gitport/",
                ".reposteward/",
                ".gitport.toml",
                ".reposteward.toml",
            ):
                self.assertIn(name, protected)

    def test_inherited_protocol_schemas_are_byte_identical_to_reference(self):
        baseline = json.loads(
            (ROOT / "docs/migration/baseline-inventory.json").read_text()
        )
        schemas = [
            entry
            for entry in baseline["files"]
            if entry["source"].startswith("src/reposteward/schemas/")
        ]
        self.assertEqual(len(schemas), 8)
        for entry in schemas:
            with self.subTest(path=entry["target"]):
                self.assertEqual(
                    hashlib.sha256((ROOT / entry["target"]).read_bytes()).hexdigest(),
                    entry["sha256"],
                )

    def test_installed_entry_point_belongs_to_the_independent_package(self):
        package = distribution("gitport")
        self.assertEqual(package.metadata["Name"], "gitport")
        entries = {entry.name: entry.value for entry in package.entry_points}
        self.assertEqual(entries["gitport"], "gitport.cli:main")
        self.assertNotIn("reposteward", entries)

    def test_reposteward_environment_does_not_authorize_gitport_publication(self):
        pipeline = Pipeline.__new__(Pipeline)
        pipeline.policy = Mock(return_value=RepositoryPolicy(name="alice/repo"))
        with (
            patch.dict(os.environ, {"REPOSTEWARD_ENABLE_SUBMIT": "1"}, clear=True),
            patch(
                "gitport.workflows.pipeline.resolve_token",
                side_effect=AssertionError("credentials must not be requested"),
            ),
            self.assertRaisesRegex(PolicyError, "GITPORT_ENABLE_SUBMIT=1"),
        ):
            pipeline._submit_leased(
                "alice/repo", 1, reviewed_by="alice", mutation_lease=Mock()
            )
