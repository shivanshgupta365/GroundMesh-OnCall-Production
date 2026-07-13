# GroundMesh OnCall Production

GroundMesh OnCall Production is the clean product workspace for an autonomous deployment-recovery platform.

This repository intentionally contains:

- The standalone GroundMesh landing page.
- The product-foundation contracts, autonomy policy engine, durable incident ledger, API routes, GitHub Actions webhook normalizer, and D1 migration built during the production transition.
- The complete eight-phase roadmap for turning the foundation into a sellable autonomous product.

It intentionally does not contain the original hackathon dashboard, checkout demo, buildathon showcase, generated media, or related demo artifacts.

## Product promise

GroundMesh gathers operational evidence, proposes the smallest safe change, verifies it in preview, and eventually executes policy-approved canary deployment with automatic rollback and a complete audit trail.

## Run the landing page

```bash
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173`.

## Product foundation

The foundation includes:

- `POST /api/v1/events` for normalized incident triggers.
- `POST /api/v1/webhooks/github` for signed failed GitHub Actions workflow deliveries.
- Durable local incident, evidence, audit, and usage records.
- Deterministic autonomy-policy evaluation.
- Pause, retry, kill, evidence, audit, and policy APIs.
- D1-compatible schema in `drizzle/0001_product_foundation.sql`.

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the remaining build phases.

## Verification

```bash
npm install
npm test
npm run typecheck
```

## Licensing

This repository uses Business Source License 1.1. Production or hosted commercial use outside the granted terms requires a commercial license from the copyright holder. See [`LICENSE`](LICENSE).
