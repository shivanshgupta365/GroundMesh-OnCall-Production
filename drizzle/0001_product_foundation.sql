CREATE TABLE IF NOT EXISTS `workspaces` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS `memberships` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workspace_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`created_at` text NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS `repositories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workspace_id` text NOT NULL,
	`full_name` text NOT NULL,
	`default_branch` text NOT NULL DEFAULT 'main',
	`created_at` text NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS `autonomy_policies` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workspace_id` text NOT NULL,
	`repository` text,
	`policy_json` text NOT NULL,
	`updated_at` text NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS `incidents` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`delivery_id` text NOT NULL,
	`repository` text NOT NULL,
	`environment` text NOT NULL,
	`summary` text NOT NULL,
	`state` text NOT NULL,
	`trigger_json` text NOT NULL,
	`retry_count` integer NOT NULL DEFAULT 0,
	`created_at` text NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` text NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS `incidents_delivery_idx` ON `incidents` (`workspace_id`, `delivery_id`);
CREATE TABLE IF NOT EXISTS `incident_events` (`id` text PRIMARY KEY NOT NULL, `incident_id` text NOT NULL, `type` text NOT NULL, `detail` text NOT NULL, `evidence_ids_json` text NOT NULL, `at` text NOT NULL);
CREATE TABLE IF NOT EXISTS `evidence_sources` (`id` text PRIMARY KEY NOT NULL, `incident_id` text NOT NULL, `label` text NOT NULL, `source_type` text NOT NULL, `observed_at` text, `authority_score` real NOT NULL, `freshness_score` real NOT NULL, `fingerprint` text NOT NULL, `excerpt` text NOT NULL);
CREATE TABLE IF NOT EXISTS `evidence_claims` (`id` text PRIMARY KEY NOT NULL, `incident_id` text NOT NULL, `claim` text NOT NULL, `source_ids_json` text NOT NULL, `confidence` real NOT NULL);
CREATE TABLE IF NOT EXISTS `agent_runs` (`id` text PRIMARY KEY NOT NULL, `incident_id` text NOT NULL, `role` text NOT NULL, `status` text NOT NULL, `output_json` text, `started_at` text NOT NULL, `finished_at` text);
CREATE TABLE IF NOT EXISTS `policy_decisions` (`id` text PRIMARY KEY NOT NULL, `incident_id` text NOT NULL, `code` text NOT NULL, `allowed` integer NOT NULL, `reasons_json` text NOT NULL, `evidence_ids_json` text NOT NULL, `evaluated_at` text NOT NULL);
CREATE TABLE IF NOT EXISTS `deployments` (`id` text PRIMARY KEY NOT NULL, `incident_id` text NOT NULL, `environment` text NOT NULL, `status` text NOT NULL, `canary_percent` integer, `metadata_json` text NOT NULL, `created_at` text NOT NULL);
CREATE TABLE IF NOT EXISTS `audit_events` (`id` text PRIMARY KEY NOT NULL, `workspace_id` text NOT NULL, `incident_id` text, `actor` text NOT NULL, `action` text NOT NULL, `decision_json` text, `metadata_json` text NOT NULL, `at` text NOT NULL);
CREATE TABLE IF NOT EXISTS `usage_events` (`id` text PRIMARY KEY NOT NULL, `workspace_id` text NOT NULL, `incident_id` text, `kind` text NOT NULL, `units` integer NOT NULL, `at` text NOT NULL);
