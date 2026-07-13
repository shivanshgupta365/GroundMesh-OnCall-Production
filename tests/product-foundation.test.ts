import { afterEach, describe, expect, it } from "vitest";
import { rm } from "node:fs/promises";
import { defaultAutonomyPolicy, evaluateAutonomyPolicy } from "@/lib/autonomy";
import { createHmac } from "node:crypto";
import { normalizeGithubWebhook, verifyGithubSignature } from "@/lib/github-webhook";
import { ProductStore } from "@/lib/product-store";

const dataDir = "/tmp/groundmesh-product-foundation-tests";
process.env.GROUND_MESH_DATA_DIR = dataDir;

afterEach(async () => {
  await rm(dataDir, { recursive: true, force: true });
});

describe("product foundation", () => {
  it("deduplicates webhook deliveries and persists the incident ledger", async () => {
    const store = new ProductStore();
    const trigger = { deliveryId: "delivery-1", source: "github-actions", repository: "acme/payments", environment: "production", summary: "Deploy failed", payload: {} };
    const first = await store.ingest(trigger);
    const second = await store.ingest(trigger);
    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect((await store.listEvents(first.incident.id)).length).toBe(1);
    expect((await store.listAudit(first.incident.id)).map((item) => item.action)).toContain("incident.received");
  });

  it("blocks production autonomy when evidence or verification is missing", () => {
    const decision = evaluateAutonomyPolicy({
      policy: { ...defaultAutonomyPolicy(), mode: "production", allowedRepositories: ["acme/payments"], allowedEnvironments: ["production"] },
      repository: "acme/payments",
      environment: "production",
      changedFiles: ["src/checkout.ts"],
      diff: "+ const fixed = true",
      evidenceIds: [],
      confidence: 0.92,
      testsPassed: true,
      previewVerified: false,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.code).toBe("BLOCKED_BY_POLICY");
    expect(decision.reasons).toEqual(expect.arrayContaining(["No evidence IDs were supplied for the proposed action.", "Preview verification has not passed."]));
  });

  it("blocks forbidden nested paths even when the model proposes a small verified diff", () => {
    const decision = evaluateAutonomyPolicy({
      policy: { ...defaultAutonomyPolicy(), mode: "production", allowedRepositories: ["acme/payments"], allowedEnvironments: ["production"] },
      repository: "acme/payments",
      environment: "production",
      changedFiles: ["services/billing/src/price.ts"],
      diff: "+ const price = 10",
      evidenceIds: ["runtime"],
      confidence: 0.95,
      testsPassed: true,
      previewVerified: true,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("A changed path is forbidden by the autonomy policy.");
  });

  it("allows a bounded canary action with verified evidence", () => {
    const decision = evaluateAutonomyPolicy({
      policy: { ...defaultAutonomyPolicy(), mode: "canary", allowedRepositories: ["acme/payments"], allowedEnvironments: ["production"] },
      repository: "acme/payments",
      environment: "production",
      changedFiles: ["src/checkout.ts"],
      diff: "+ const fixed = true",
      evidenceIds: ["runtime", "code"],
      confidence: 0.95,
      testsPassed: true,
      previewVerified: true,
    });
    expect(decision).toMatchObject({ allowed: true, code: "ALLOW", evidenceIds: ["runtime", "code"] });
  });

  it("verifies and normalizes failed GitHub Actions workflow deliveries", () => {
    const body = JSON.stringify({
      action: "completed",
      repository: { full_name: "acme/payments" },
      workflow_run: { id: 42, name: "Deploy", status: "completed", conclusion: "failure", head_sha: "abc123", environment: "production" },
    });
    const signature = `sha256=${createHmac("sha256", "secret").update(body).digest("hex")}`;
    expect(verifyGithubSignature(body, signature, "secret")).toBe(true);
    expect(verifyGithubSignature(body, signature, "wrong-secret")).toBe(false);
    expect(normalizeGithubWebhook({ event: "workflow_run", deliveryId: "github-1", payload: JSON.parse(body) })).toMatchObject({
      source: "github-actions",
      repository: "acme/payments",
      workflowRunId: "42",
      environment: "production",
    });
  });
});
