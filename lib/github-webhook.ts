import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncidentTrigger } from "@/lib/product-contracts";

export function verifyGithubSignature(body: string, signature: string | null, secret: string) {
  if (!signature?.startsWith("sha256=")) return false;
  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(body).digest("hex")}`);
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function normalizeGithubWebhook(input: {
  event: string | null;
  deliveryId: string | null;
  payload: Record<string, unknown>;
}): IncidentTrigger | undefined {
  if (input.event !== "workflow_run" || !input.deliveryId) return undefined;
  const workflow = isRecord(input.payload.workflow_run) ? input.payload.workflow_run : undefined;
  const repository = isRecord(input.payload.repository) ? input.payload.repository : undefined;
  if (!workflow || !repository || workflow.conclusion === "success" || workflow.status !== "completed") return undefined;
  const repositoryName = typeof repository.full_name === "string" ? repository.full_name : undefined;
  const workflowId = String(workflow.id ?? "");
  if (!repositoryName || !workflowId) return undefined;
  const environment = typeof workflow.environment === "string" && workflow.environment.length > 0 ? workflow.environment : "production";
  const conclusion = typeof workflow.conclusion === "string" ? workflow.conclusion : "failure";
  const workflowName = typeof workflow.name === "string" ? workflow.name : "GitHub Actions workflow";
  const headSha = typeof workflow.head_sha === "string" ? workflow.head_sha : undefined;
  return {
    deliveryId: input.deliveryId,
    source: "github-actions",
    workspaceId: "workspace_local",
    repository: repositoryName,
    environment,
    workflowRunId: workflowId,
    commitSha: headSha,
    summary: `${workflowName} completed with ${conclusion}.`,
    observedAt: new Date().toISOString(),
    payload: {
      event: input.event,
      action: input.payload.action,
      workflowName,
      conclusion,
      workflowRunId: workflowId,
      commitSha: headSha,
      repository: repositoryName,
      htmlUrl: workflow.html_url,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
