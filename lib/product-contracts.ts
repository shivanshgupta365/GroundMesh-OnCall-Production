import { z } from "zod";

export const IncidentStateSchema = z.enum([
  "RECEIVED",
  "REPRODUCED",
  "SOURCES_COLLECTED",
  "CONTEXT_PACK_BUILT",
  "INVESTIGATED",
  "PATCH_PROPOSED",
  "POLICY_EVALUATED",
  "TESTED",
  "PREVIEW_DEPLOYED",
  "PREVIEW_VERIFIED",
  "CANARY_DEPLOYED",
  "PRODUCTION_VERIFIED",
  "COMPLETED",
  "INSUFFICIENT_EVIDENCE",
  "BLOCKED_BY_POLICY",
  "VERIFICATION_FAILED",
  "ROLLED_BACK",
  "NEEDS_CUSTOMER_INPUT",
  "PAUSED",
  "KILLED",
]);

export const AutonomyModeSchema = z.enum(["observe", "investigate", "preview", "canary", "production"]);

export const IncidentTriggerSchema = z.object({
  deliveryId: z.string().min(1).max(200),
  source: z.string().min(1).max(80),
  workspaceId: z.string().min(1).max(120).default("workspace_local"),
  repository: z.string().min(1).max(200),
  environment: z.string().min(1).max(80).default("production"),
  workflowRunId: z.string().max(200).optional(),
  commitSha: z.string().max(200).optional(),
  summary: z.string().min(1).max(500),
  observedAt: z.string().datetime().optional(),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export const EvidenceSourceSchema = z.object({
  id: z.string(),
  label: z.string(),
  sourceType: z.string(),
  observedAt: z.string().datetime().optional(),
  authorityScore: z.number().min(0).max(1),
  freshnessScore: z.number().min(0).max(1),
  fingerprint: z.string(),
  excerpt: z.string().max(4000),
});

export const EvidenceClaimSchema = z.object({
  id: z.string(),
  claim: z.string(),
  sourceIds: z.array(z.string()).min(1),
  confidence: z.number().min(0).max(1),
});

export const AutonomyPolicySchema = z.object({
  mode: AutonomyModeSchema.default("observe"),
  allowedRepositories: z.array(z.string()).default([]),
  allowedEnvironments: z.array(z.string()).default(["preview"]),
  maxChangedFiles: z.number().int().min(1).max(50).default(3),
  maxDiffLines: z.number().int().min(1).max(10000).default(400),
  forbiddenPaths: z.array(z.string()).default(["**/auth/**", "**/billing/**", "**/*.sql"]),
  requiredChecks: z.array(z.string()).default(["tests", "preview_http"]),
  canaryPercent: z.number().min(1).max(100).default(5),
  observationWindowSeconds: z.number().int().min(30).max(86400).default(300),
  maxRepairAttempts: z.number().int().min(0).max(3).default(1),
  maxRuntimeSeconds: z.number().int().min(30).max(3600).default(900),
  maxCostCents: z.number().int().min(0).max(100000).default(500),
  killSwitch: z.boolean().default(false),
});

export const PolicyDecisionSchema = z.object({
  allowed: z.boolean(),
  code: z.enum(["ALLOW", "BLOCKED_BY_POLICY", "NEEDS_CUSTOMER_INPUT"]),
  reasons: z.array(z.string()),
  evidenceIds: z.array(z.string()),
  evaluatedAt: z.string().datetime(),
});

export type IncidentState = z.infer<typeof IncidentStateSchema>;
export type AutonomyMode = z.infer<typeof AutonomyModeSchema>;
export type IncidentTrigger = z.infer<typeof IncidentTriggerSchema>;
export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;
export type EvidenceClaim = z.infer<typeof EvidenceClaimSchema>;
export type AutonomyPolicy = z.infer<typeof AutonomyPolicySchema>;
export type PolicyDecision = z.infer<typeof PolicyDecisionSchema>;

export type IncidentRecord = {
  id: string;
  workspaceId: string;
  deliveryId: string;
  repository: string;
  environment: string;
  summary: string;
  state: IncidentState;
  trigger: IncidentTrigger;
  createdAt: string;
  updatedAt: string;
  pausedAt?: string;
  killedAt?: string;
  retryCount: number;
  policy?: AutonomyPolicy;
  policyDecision?: PolicyDecision;
};

export type IncidentEventRecord = {
  id: string;
  incidentId: string;
  type: string;
  detail: string;
  at: string;
  evidenceIds: string[];
};

export type AuditRecord = {
  id: string;
  workspaceId: string;
  incidentId?: string;
  actor: "system" | "agent" | "user" | "webhook";
  action: string;
  decision?: PolicyDecision;
  metadata: Record<string, unknown>;
  at: string;
};

export type UsageEventRecord = {
  id: string;
  workspaceId: string;
  incidentId?: string;
  kind: "incident_started" | "agent_run" | "preview_check" | "deployment" | "rollback";
  units: number;
  at: string;
};

export type ProductState = {
  version: 1;
  incidents: IncidentRecord[];
  events: IncidentEventRecord[];
  evidence: Array<{ incidentId: string; sources: EvidenceSource[]; claims: EvidenceClaim[] }>;
  audits: AuditRecord[];
  usage: UsageEventRecord[];
};
