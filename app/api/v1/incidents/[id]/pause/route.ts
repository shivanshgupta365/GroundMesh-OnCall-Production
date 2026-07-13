import { productStore } from "@/lib/product-store";

export const runtime = "nodejs";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const incident = await productStore.transition(id, "PAUSED", "user", "incident.paused");
  return incident ? Response.json(incident) : Response.json({ error: "Incident not found." }, { status: 404 });
}
