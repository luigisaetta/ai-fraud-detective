/**
 * Types shared by the route handlers and the page. They mirror the JSON files
 * written by the Lab 3 CLI (report) and the Lab 4 CLI (decisions).
 */

export interface Evidence {
  location: string;
  observation: string;
  verified?: boolean;
}

export interface Finding {
  title: string;
  scheme: string;
  severity: string;
  amount_at_risk_eur: number;
  confidence: string;
  description: string;
  evidence: Evidence[];
}

export interface ClearedItem {
  item: string;
  reason: string;
}

export interface TimelineEvent {
  time: string;
  event: string;
  evidence: string;
}

export interface Report {
  bundle_sha256?: string;
  review_note?: string;
  summary: string;
  overall_risk: string;
  total_exposure_eur: number;
  findings: Finding[];
  cleared_items: ClearedItem[];
  timeline: TimelineEvent[];
  next_steps: string[];
}

export interface DecisionFinding {
  number: number;
  title: string;
  deliberate: number | null;
  stoppable: number | null;
}

export interface Decisions {
  findings: DecisionFinding[];
  action: string | null;
  action_confidence: number | null;
  action_probabilities: Record<string, number>;
  model: string;
  elapsed_seconds: number;
  input_tokens: number;
  thresholds: { likely: number; unlikely: number };
  note: string;
}

export interface TraceCall {
  number: number;
  name: string;
  language: string;
  arguments: string;
  output: string;
}

export interface Trace {
  metadata: Record<string, string>;
  calls: TraceCall[];
}

export interface ReportBundle {
  name: string;
  report: Report;
  trace: Trace | null;
  decisions: Decisions | null;
  modified: string;
  /** True when the report was written after its decision support. */
  decisionsStale: boolean;
}

export type JobKind = "investigation" | "decisions";
export type JobStatus = "running" | "stopping" | "succeeded" | "failed" | "stopped";

export interface JobView {
  id: number;
  kind: JobKind;
  label: string;
  status: JobStatus;
  exitCode: number | null;
  startedAt: string;
  endedAt: string | null;
  /** Report name (file stem) the job produces or reads. */
  report: string;
  /** Index of the first line in `lines`, for incremental polling. */
  offset: number;
  lines: string[];
  total: number;
}

export interface BundleInfo {
  name: string;
  sha256: string | null;
  size: number;
}

export interface ModuleInfo {
  module: string;
  lab: string;
  present: boolean;
}

export interface Status {
  root: string;
  python: string;
  modules: ModuleInfo[];
  bundles: BundleInfo[];
  reports: { name: string; modified: string; decisions: boolean }[];
  job: JobView | null;
}
