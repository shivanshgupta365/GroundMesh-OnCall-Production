# Contributing

GroundMesh OnCall Production is developed as a product foundation, not as a hackathon demo.

Before opening a change:

1. Keep landing-page changes isolated from product-foundation changes.
2. Never add secrets, customer logs, credentials, generated media, or local state.
3. Add tests for policy, evidence, persistence, webhook, and tenant-boundary behavior.
4. Run `npm test` and `npm run typecheck`.
5. Explain the affected roadmap phase and the rollback or failure behavior.

Production autonomy must remain deterministic, evidence-linked, tenant-scoped, and kill-switchable.
