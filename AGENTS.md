# GitPort contributor guidance

## Scope

GitPort discovers public GitHub issues, prepares fixes in disposable clones, and
opens pull requests only after repository-specific gates and local human review.

## Commands

- Install: `uv sync`
- Tests: `uv run python -m unittest discover -s tests -v`
- Lint: `uvx ruff check .`
- Format check: `uvx ruff format --check .`
- CLI smoke test: `uv run gitport --help`

## Safety invariants

- Every code change must start from a reviewed open Issue, use a separate branch or
  worktree, and be merged through a focused PR. Never commit or push code directly to
  `main`. Handle security emergencies through the private process in `SECURITY.md`.
- The owner requested version-based delivery: finish and verify the planned version
  locally, then publish one release-scoped PR for consolidated review and merge.
  Keep individual capabilities and defects independently verifiable in the version
  acceptance plan; do not publish or merge a separate PR for every implementation
  milestone. This supersedes the inherited skill's one-Issue-per-PR convention.
  Change size remains review evidence; preserve exact workflow grants, finite
  approved capacity limits, and every other publication and verification gate.
- Never expose GitHub credentials to a coding harness, tests, repository hooks,
  Git push, or Docker containers. An API credential may be passed only to the
  GitHub REST client; Git clone/push uses the host's SSH key.
- Do not submit a PR without a separate `submit` invocation, the
  `GITPORT_ENABLE_SUBMIT=1` environment gate, and a `--reviewed-by` value
  matching the configured GitHub login.
- Respect repository contribution policies. Assignment/approval checks are hard
  gates, not ranking hints.
- Never automate security reports or mass comments. Repository Issue creation must
  pass through the configured online Project draft, a fresh duplicate/security
  review digest, the reviewer policy from trusted user configuration, and the
  separate promotion gate. Distinct review remains the default; self-review is
  allowed only when `issue_review.require_distinct_reviewer = false` is explicitly
  set in the user-owned configuration for a single-maintainer repository.
- Keep public-repository tests inside the hardened verifier container.
- Treat remote branch deletion as a separate terminal cleanup. Delete only an exact
  GitPort-managed same-repository head after its PR merged, the SHA is unchanged,
  and fresh checks show it is neither default, protected, active, shared, nor used by
  another open PR. Keep closed-unmerged and fork branches by default.

For Issue triage, implementation handoff, PR preparation, and CI/reviewer follow-up,
read `.agents/skills/gitport-maintainer/SKILL.md`. The skill describes the human
workflow; the code-enforced safety invariants above remain authoritative.
For remote branch audits and explicitly authorized cleanup, read
`.agents/skills/gitport-branch-cleanup/SKILL.md`.
