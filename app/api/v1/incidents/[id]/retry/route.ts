import { productStore } from "@/lib/product-store";

export const runtime = "nodejs";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const incident = await productStore.retry(id);
  return incident ? Response.json(incident) : Response.json({ error: "Incident cannot be retried." }, { status: 409 });
}
