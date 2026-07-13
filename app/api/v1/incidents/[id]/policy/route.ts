import { evaluateAutonomyPolicy } from "@/lib/autonomy";
import { productStore } from "@/lib/product-store";
import type { AutonomyPolicy } from "@/lib/product-contracts";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const incident = await productStore.getIncident(id);
  if (!incident) return Response.json({ error: "Incident not found." }, { status: 404 });
  try {
    const body = await request.json() as {
      changedFiles?: unknown;
      diff?: unknown;
      evidenceIds?: unknown;
      confidence?: unknown;
      testsPassed?: unknown;
      previewVerified?: unknown;
      policy?: unknown;
    };
    if (!Array.isArray(body.changedFiles) || !body.changedFiles.every((file) => typeof file === "string")
      || typeof body.diff !== "string" || !Array.isArray(body.evidenceIds) || !body.evidenceIds.every((evidenceId) => typeof evidenceId === "string")
      || typeof body.confidence !== "number" || typeof body.testsPassed !== "boolean" || typeof body.previewVerified !== "boolean") {
      return Response.json({ error: "changedFiles, diff, evidenceIds, confidence, testsPassed, and previewVerified are required." }, { status: 400 });
    }
    const decision = evaluateAutonomyPolicy({
      repository: incident.repository,
      environment: incident.environment,
      changedFiles: body.changedFiles,
      diff: body.diff,
      evidenceIds: body.evidenceIds,
      confidence: body.confidence,
      testsPassed: body.testsPassed,
      previewVerified: body.previewVerified,
      policy: typeof body.policy === "object" && body.policy !== null ? body.policy as AutonomyPolicy : undefined,
    });
    const updated = await productStore.recordPolicyDecision(id, decision, { changedFiles: body.changedFiles, diffLines: body.diff.split("\n").length });
    return Response.json({ incident: updated, decision }, { status: decision.allowed ? 200 : 409 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to evaluate policy." }, { status: 400 });
  }
}
