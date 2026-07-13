import { productStore } from "@/lib/product-store";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const incident = await productStore.getIncident(id);
  return incident ? Response.json(incident) : Response.json({ error: "Incident not found." }, { status: 404 });
}
