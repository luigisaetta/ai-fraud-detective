/**
 * Run the workshop command lines, one at a time, and keep their output.
 *
 * The UI does not import the lab modules: it runs the same commands as the
 * labs (python -m fraud_detective.cli, python -m fraud_detective.decisions),
 * so it works with any implementation that passes the lab tests.
 */
import { spawn, type ChildProcess } from "node:child_process";

import { PYTHON, ROOT } from "./paths";
import type { JobKind, JobStatus, JobView } from "./types";

const MAX_LINES = 5000;
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g;

interface Job {
  id: number;
  kind: JobKind;
  label: string;
  status: JobStatus;
  exitCode: number | null;
  startedAt: Date;
  endedAt: Date | null;
  report: string;
  lines: string[];
  dropped: number;
  partial: string;
  child: ChildProcess | null;
}

interface Registry {
  current: Job | null;
  nextId: number;
}

// Survives hot reloads in development, so a run is never orphaned.
const registry: Registry = ((globalThis as { __fraudDetectiveJobs?: Registry })
  .__fraudDetectiveJobs ??= { current: null, nextId: 1 });

function push(job: Job, text: string): void {
  const chunk = (job.partial + text).replace(ANSI, "");
  const parts = chunk.split(/\r\n|\r|\n/);
  job.partial = parts.pop() ?? "";
  job.lines.push(...parts);
  if (job.lines.length > MAX_LINES) {
    const extra = job.lines.length - MAX_LINES;
    job.lines.splice(0, extra);
    job.dropped += extra;
  }
}

function finish(job: Job, code: number | null, signal: NodeJS.Signals | null): void {
  if (job.partial) {
    job.lines.push(job.partial);
    job.partial = "";
  }
  job.exitCode = code;
  job.endedAt = new Date();
  job.child = null;
  if (job.status === "stopping" || code === 130 || signal !== null) {
    job.status = "stopped";
  } else {
    job.status = code === 0 ? "succeeded" : "failed";
  }
}

/** True while a command is running or cleaning up. */
export function busy(): boolean {
  const job = registry.current;
  return job !== null && (job.status === "running" || job.status === "stopping");
}

/**
 * Start a workshop command.
 *
 * @param kind What the command does.
 * @param label A short description for the UI.
 * @param report The report name the command writes or reads.
 * @param args The arguments after the interpreter, passed without a shell.
 * @returns The new job, or null if another one is running.
 */
export function start(kind: JobKind, label: string, report: string, args: string[]): JobView | null {
  if (busy()) {
    return null;
  }
  const job: Job = {
    id: registry.nextId++,
    kind,
    label,
    status: "running",
    exitCode: null,
    startedAt: new Date(),
    endedAt: null,
    report,
    lines: [`$ python ${args.join(" ")}`],
    dropped: 0,
    partial: "",
    child: null,
  };
  registry.current = job;
  const child = spawn(PYTHON, args, {
    cwd: ROOT,
    env: { ...process.env, PYTHONUNBUFFERED: "1", PYTHONIOENCODING: "utf-8" },
    stdio: ["ignore", "pipe", "pipe"],
    shell: false,
  });
  job.child = child;
  child.stdout?.setEncoding("utf-8");
  child.stderr?.setEncoding("utf-8");
  child.stdout?.on("data", (text: string) => push(job, text));
  child.stderr?.on("data", (text: string) => push(job, text));
  child.on("error", (error) => {
    push(job, `\nCould not start ${PYTHON}: ${error.message}\n`);
    push(
      job,
      "Start the UI from a terminal where the workshop environment is active, " +
        "or set FRAUD_DETECTIVE_PYTHON to its interpreter.\n",
    );
    finish(job, 1, null);
  });
  child.on("close", (code, signal) => {
    if (job.child !== null) {
      finish(job, code, signal);
    }
  });
  return view(job, 0);
}

/**
 * Ask the running command to stop, as Ctrl+C does: the CLI still cleans up
 * its sandbox before it exits.
 */
export function stop(): JobView | null {
  const job = registry.current;
  if (job === null || job.child === null || job.status !== "running") {
    return job === null ? null : view(job, 0);
  }
  job.status = "stopping";
  push(job, "\nStopping: the command cleans up before it exits.\n");
  job.child.kill("SIGINT");
  return view(job, 0);
}

function view(job: Job, since: number): JobView {
  const offset = Math.max(since, job.dropped);
  return {
    id: job.id,
    kind: job.kind,
    label: job.label,
    status: job.status,
    exitCode: job.exitCode,
    startedAt: job.startedAt.toISOString(),
    endedAt: job.endedAt?.toISOString() ?? null,
    report: job.report,
    offset,
    lines: job.lines.slice(offset - job.dropped),
    total: job.dropped + job.lines.length,
  };
}

/** The current or last job, with the output lines from `since` on. */
export function current(since = 0): JobView | null {
  const job = registry.current;
  return job === null ? null : view(job, since);
}
