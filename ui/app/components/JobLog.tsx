"use client";

import { useEffect, useRef } from "react";

import type { JobView } from "@/lib/types";

const STATUS_TEXT: Record<JobView["status"], string> = {
  running: "Running",
  stopping: "Stopping: cleaning up",
  succeeded: "Finished",
  failed: "Failed",
  stopped: "Stopped",
};

/** The status and the console output of a command, shown as plain text. */
export default function JobLog({ job, lines }: { job: JobView; lines: string[] }) {
  const log = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const element = log.current;
    if (element !== null) {
      element.scrollTop = element.scrollHeight;
    }
  }, [lines.length]);
  return (
    <div className="job">
      <div className="job-head">
        <span className={`badge status-${job.status}`}>{STATUS_TEXT[job.status]}</span>
        <span>{job.label}</span>
        {job.exitCode !== null && <span className="muted">exit code {job.exitCode}</span>}
      </div>
      <pre className="log" ref={log}>
        {lines.join("\n")}
      </pre>
    </div>
  );
}
