import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { IncidentTriggerSchema, type AuditRecord, type AutonomyPolicy, type EvidenceClaim, type EvidenceSource, type IncidentRecord, type IncidentState, type PolicyDecision, type ProductState, type UsageEventRecord } from "@/lib/product-contracts";

const emptyState: ProductState = { version: 1, incidents: [], events: [], evidence: [], audits: [], usage: [] };
function dataRoot() {
  return process.env.GROUND_MESH_DATA_DIR || path.join(process.cwd(), ".groundmesh-data");
}

function stateFile() {
  return path.join(dataRoot(), "state.json");
}
let operation: Promise<unknown> = Promise.resolve();

async function loadState(): Promise<ProductState> {
  try {
    const parsed = JSON.parse(await readFile(stateFile(), "utf8")) as ProductState;
    return parsed.version === 1 ? parsed : emptyState;
  } catch {
    return structuredClone(emptyState);
  }
}

async function saveState(state: ProductState) {
  await mkdir(dataRoot(), { recursive: true });
  const temporary = `${stateFile()}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  await rename(temporary, stateFile());
}

async function transact<T>(callback: (state: ProductState) => Promise<T> | T): Promise<T> {
  const result = operation.then(async () => {
    const state = await loadState();
    const value = await callback(state);
    await saveState(state);
    return value;
  });
  operation = result.then(() => undefined, () => undefined);
  return result;
}

export class ProductStore {
  async ingest(raw: unknown) {
    const trigger = IncidentTriggerSchema.parse(raw);
    return transact((state) => {
      const existing = state.incidents.find((incident) => incident.deliveryId === trigger.deliveryId && incident.workspaceId === trigger.workspaceId);
      if (existing) return { incident: existing, duplicate: true };
      const now = new Date().toISOString();
      const incident: IncidentRecord = {
        id: `inc_${randomUUID().replaceAll("-", "").slice(0, 16)}`,
        workspaceId: trigger.workspaceId,
        deliveryId: trigger.deliveryId,
        repository: trigger.repository,
        environment: trigger.environment,
        summary: trigger.summary,
        state: "RECEIVED",
        trigger,
        createdAt: now,
        updatedAt: now,
        retryCount: 0,
      };
      state.incidents.push(incident);
      state.events.push({ id: randomUUID(), incidentId: incident.id, type: "incident.received", detail: trigger.summary, at: now, evidenceIds: [] });
      state.audits.push(audit(trigger.workspaceId, incident.id, "webhook", "incident.received", { source: trigger.source, deliveryId: trigger.deliveryId }));
      state.usage.push(usage(trigger.workspaceId, incident.id, "incident_started", 1));
      return { incident, duplicate: false };
    });
  }

  async getIncident(id: string) {
    const state = await loadState();
    return state.incidents.find((incident) => incident.id === id);
  }

  async listEvents(id: string) {
    const state = await loadState();
    return state.events.filter((event) => event.incidentId === id);
  }

  async listEvidence(id: string) {
    const state = await loadState();
    return state.evidence.find((entry) => entry.incidentId === id) ?? { incidentId: id, sources: [], claims: [] };
  }

  async listAudit(id: string) {
    const state = await loadState();
    return state.audits.filter((entry) => entry.incidentId === id);
  }

  async transition(id: string, stateValue: IncidentState, actor: AuditRecord["actor"], action: string, metadata: Record<string, unknown> = {}) {
    return transact((state) => {
      const incident = state.incidents.find((candidate) => candidate.id === id);
      if (!incident) return undefined;
      const now = new Date().toISOString();
      incident.state = stateValue;
      incident.updatedAt = now;
      if (stateValue === "PAUSED") incident.pausedAt = now;
      if (stateValue === "KILLED") incident.killedAt = now;
      state.events.push({ id: randomUUID(), incidentId: id, type: `incident.${stateValue.toLowerCase()}`, detail: action, at: now, evidenceIds: [] });
      state.audits.push(audit(incident.workspaceId, id, actor, action, metadata));
      return incident;
    });
  }

  async retry(id: string) {
    return transact((state) => {
      const incident = state.incidents.find((candidate) => candidate.id === id);
      if (!incident || incident.state === "KILLED" || incident.retryCount >= 1) return undefined;
      incident.retryCount += 1;
      incident.state = "RECEIVED";
      incident.updatedAt = new Date().toISOString();
      state.events.push({ id: randomUUID(), incidentId: id, type: "incident.retry_requested", detail: "One bounded retry was requested.", at: incident.updatedAt, evidenceIds: [] });
      state.audits.push(audit(incident.workspaceId, id, "user", "incident.retry_requested", { retryCount: incident.retryCount }));
      return incident;
    });
  }

  async addEvidence(id: string, sources: EvidenceSource[], claims: EvidenceClaim[]) {
    return transact((state) => {
      const incident = state.incidents.find((candidate) => candidate.id === id);
      if (!incident) return undefined;
      const entry = { incidentId: id, sources, claims };
      const existingIndex = state.evidence.findIndex((candidate) => candidate.incidentId === id);
      if (existingIndex >= 0) state.evidence[existingIndex] = entry;
      else state.evidence.push(entry);
      incident.state = "CONTEXT_PACK_BUILT";
      incident.updatedAt = new Date().toISOString();
      state.audits.push(audit(incident.workspaceId, id, "agent", "context_pack.built", { sourceCount: sources.length, claimCount: claims.length }));
      return entry;
    });
  }

  async setPolicy(id: string, policy: AutonomyPolicy) {
    return transact((state) => {
      const incident = state.incidents.find((candidate) => candidate.id === id);
      if (!incident) return undefined;
      incident.policy = policy;
      incident.updatedAt = new Date().toISOString();
      state.audits.push(audit(incident.workspaceId, id, "user", "autonomy_policy.updated", { mode: policy.mode }));
      return incident;
    });
  }

  async recordPolicyDecision(id: string, decision: PolicyDecision, metadata: Record<string, unknown> = {}) {
    return transact((state) => {
      const incident = state.incidents.find((candidate) => candidate.id === id);
      if (!incident) return undefined;
      incident.policyDecision = decision;
      incident.state = decision.allowed
        ? "POLICY_EVALUATED"
        : decision.code === "NEEDS_CUSTOMER_INPUT" ? "NEEDS_CUSTOMER_INPUT" : "BLOCKED_BY_POLICY";
      incident.updatedAt = decision.evaluatedAt;
      state.events.push({ id: randomUUID(), incidentId: id, type: "policy.evaluated", detail: decision.allowed ? "Action was authorized by deterministic policy." : decision.reasons.join(" "), at: decision.evaluatedAt, evidenceIds: decision.evidenceIds });
      state.audits.push({ id: randomUUID(), workspaceId: incident.workspaceId, incidentId: id, actor: "system", action: "policy.evaluated", decision, metadata, at: decision.evaluatedAt });
      return incident;
    });
  }
}

function audit(workspaceId: string, incidentId: string, actor: AuditRecord["actor"], action: string, metadata: Record<string, unknown>): AuditRecord {
  return { id: randomUUID(), workspaceId, incidentId, actor, action, metadata, at: new Date().toISOString() };
}

function usage(workspaceId: string, incidentId: string, kind: UsageEventRecord["kind"], units: number): UsageEventRecord {
  return { id: randomUUID(), workspaceId, incidentId, kind, units, at: new Date().toISOString() };
}

export const productStore = new ProductStore();
