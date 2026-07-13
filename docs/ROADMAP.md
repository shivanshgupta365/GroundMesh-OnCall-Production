# GroundMesh OnCall Production Roadmap

The current repository contains Phase 1 foundation work. Phases 2–8 are the remaining build required for a sellable autonomous product.

## Phase 1 — Product foundation — implemented

- Product contracts for incidents, evidence, autonomy policies, decisions, audit, and usage.
- Durable local incident ledger with atomic writes.
- Cloudflare D1 migration foundation.
- Generic event ingestion and signed GitHub Actions webhook normalization.
- Incident pause, retry, kill, evidence, audit, and policy APIs.
- Deterministic limits for repositories, environments, files, diff size, evidence confidence, tests, preview verification, and kill switches.

## Phase 2 — Durable orchestration

- Cloudflare D1 runtime adapter.
- Queues/Workflows for resumable incident execution.
- Idempotent state transitions and duplicate suppression across workers.
- Multi-tenant workspace, membership, repository, environment, and policy storage.
- Incident replay and recovery after worker failure.

## Phase 3 — GitHub App and Actions execution

- GitHub App installation and OAuth.
- Repository and environment selection.
- Workflow logs, artifacts, diffs, branches, checks, deployments, and pull requests.
- Short-lived GitHub credentials with least-privilege permissions.
- Status reporting back to workflows and pull requests.

## Phase 4 — Evidence and monitoring connectors

- Source adapters for runtime logs, deployment state, code changes, and runbooks.
- Generic webhook normalization for Sentry, Datadog, PagerDuty, and internal systems.
- Native Slack integration for incident notifications and control commands.
- Evidence redaction, retention, freshness, authority, and prompt-injection defenses.

## Phase 5 — Isolated remediation and preview verification

- Per-incident isolated runners.
- Bounded patch workspaces.
- Required test execution.
- Ephemeral preview environments.
- Real HTTP, smoke, regression, and business checks.
- Persisted action and verification artifacts.

## Phase 6 — Canary deployment and rollback

- Tenant-configured autonomy modes from observe to production.
- Canary deployment with error-rate, latency, health, and business metrics.
- Automatic rollback on failed observation windows.
- Deployment budgets, retry limits, kill switches, and credential isolation.
- Production completion only after independent verification.

## Phase 7 — Self-serve SaaS and monetization

- Authentication, workspaces, roles, and tenant isolation.
- Guided GitHub/Slack onboarding.
- Policy and environment settings UI.
- Incident history, analytics, audit exports, and connector health.
- Subscription plans, usage metering, limits, overage, and billing.
- Enterprise controls: SSO, private runners, custom retention, and support.

## Phase 8 — Security, design partners, and launch

- Security threat model and penetration testing.
- Multi-tenant, concurrency, chaos, replay, and provider-contract test suites.
- SLOs, operational alerts, cost controls, and support playbooks.
- Three to five paid design partners.
- Measure recovery rate, MTTR, rollback rate, blocked unsafe actions, and engineer hours saved.
- Publish security documentation, case studies, pricing, and self-serve beta launch materials.
