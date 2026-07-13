import { normalizeGithubWebhook, verifyGithubSignature } from "@/lib/github-webhook";
import { productStore } from "@/lib/product-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.text();
  const secret = process.env.GITHUB_WEBHOOK_SECRET || process.env.GROUND_MESH_WEBHOOK_SECRET;
  if (secret && !verifyGithubSignature(body, request.headers.get("x-hub-signature-256"), secret)) {
    return Response.json({ error: "GitHub webhook signature is invalid." }, { status: 401 });
  }
  try {
    const payload = JSON.parse(body) as Record<string, unknown>;
    const trigger = normalizeGithubWebhook({
      event: request.headers.get("x-github-event"),
      deliveryId: request.headers.get("x-github-delivery"),
      payload,
    });
    if (!trigger) return Response.json({ accepted: true, ignored: true, reason: "Event is not a failed completed workflow run." });
    const result = await productStore.ingest(trigger);
    return Response.json({ accepted: true, ...result }, { status: result.duplicate ? 200 : 202 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Malformed GitHub webhook." }, { status: 400 });
  }
}
