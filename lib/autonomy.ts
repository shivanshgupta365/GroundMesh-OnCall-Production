import { AutonomyPolicySchema, type AutonomyPolicy, type PolicyDecision } from "@/lib/product-contracts";

export function defaultAutonomyPolicy(): AutonomyPolicy {
  return AutonomyPolicySchema.parse({});
}

export function evaluateAutonomyPolicy(input: {
  policy?: Partial<AutonomyPolicy>;
  repository: string;
  environment: string;
  changedFiles: string[];
  diff: string;
  evidenceIds: string[];
  confidence: number;
  testsPassed: boolean;
  previewVerified: boolean;
  killSwitch?: boolean;
}): PolicyDecision {
  const policy = AutonomyPolicySchema.parse(input.policy ?? {});
  const reasons: string[] = [];
  if (policy.killSwitch || input.killSwitch) reasons.push("Workspace kill switch is active.");
  if (policy.allowedRepositories.length > 0 && !policy.allowedRepositories.includes(input.repository)) {
    reasons.push("Repository is not allowlisted for autonomous actions.");
  }
  if (!policy.allowedEnvironments.includes(input.environment)) {
    reasons.push(`Environment ${input.environment} is not allowlisted for autonomous actions.`);
  }
  if (input.changedFiles.length === 0 || input.changedFiles.length > policy.maxChangedFiles) {
    reasons.push(`Changed file count exceeds the policy limit of ${policy.maxChangedFiles}.`);
  }
  const diffLines = input.diff.split("\n").filter((line) => line.startsWith("+") || line.startsWith("-")).length;
  if (diffLines > policy.maxDiffLines) reasons.push(`Diff size exceeds the policy limit of ${policy.maxDiffLines} lines.`);
  if (policy.forbiddenPaths.some((pattern) => input.changedFiles.some((file) => forbiddenPathMatches(pattern, file)))) {
    reasons.push("A changed path is forbidden by the autonomy policy.");
  }
  if (input.evidenceIds.length === 0) reasons.push("No evidence IDs were supplied for the proposed action.");
  if (input.confidence < 0.85) reasons.push("Evidence confidence is below 0.85.");
  if (!input.testsPassed) reasons.push("Required tests did not pass.");
  if (!input.previewVerified) reasons.push("Preview verification has not passed.");
  if (policy.mode === "observe" || policy.mode === "investigate") {
    reasons.push(`Autonomy mode ${policy.mode} does not permit remediation.`);
  }
  const allowed = reasons.length === 0;
  return {
    allowed,
    code: allowed ? "ALLOW" : policy.mode === "observe" || policy.mode === "investigate" ? "NEEDS_CUSTOMER_INPUT" : "BLOCKED_BY_POLICY",
    reasons,
    evidenceIds: [...input.evidenceIds],
    evaluatedAt: new Date().toISOString(),
  };
}

function forbiddenPathMatches(pattern: string, file: string) {
  if (pattern === file) return true;
  const normalized = pattern.replace(/^\*\*\//, "").replace(/\/\*\*$/, "");
  if (normalized && (file === normalized || file.startsWith(`${normalized}/`) || file.includes(`/${normalized}/`))) return true;
  const hasPrefix = pattern.startsWith("**/");
  const hasSuffix = pattern.endsWith("/**");
  let glob = pattern;
  if (hasPrefix) glob = glob.slice(3);
  if (hasSuffix) glob = glob.slice(0, -3);
  let expression = [...glob].map((character) => "\\^$.*+?()[]{}|".includes(character) ? `\\${character}` : character).join("");
  expression = expression.replaceAll("\\*\\*", ".*").replaceAll("\\*", "[^/]*");
  if (hasPrefix) expression = `(?:.*/)?${expression}`;
  if (hasSuffix) expression = `${expression}(?:/.*)?`;
  return new RegExp(`^${expression}$`).test(file);
}
