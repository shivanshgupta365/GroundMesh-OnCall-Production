import { productStore } from "@/lib/product-store";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const incident = await productStore.getIncident(id);
  if (!incident) return Response.json({ error: "Incident not found." }, { status: 404 });
  return Response.json({ incidentId: id, events: await productStore.listEvents(id) });
}
