import { productStore } from "@/lib/product-store";
import { IncidentTriggerSchema } from "@/lib/product-contracts";

export const runtime = "nodejs";

function authorized(request: Request) {
  const expected = process.env.GROUND_MESH_WEBHOOK_SECRET;
  return !expected || request.headers.get("x-groundmesh-webhook-secret") === expected;
}

export async function POST(request: Request) {
  if (!authorized(request)) return Response.json({ error: "Webhook signature is invalid." }, { status: 401 });
  try {
    const payload = await request.json();
    const trigger = IncidentTriggerSchema.parse(payload);
    const result = await productStore.ingest(trigger);
    return Response.json({ ...result, accepted: true }, { status: result.duplicate ? 200 : 202 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid incident event." }, { status: 400 });
  }
}
