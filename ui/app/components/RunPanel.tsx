"use client";

import { useState } from "react";

import { bytes } from "@/lib/format";
import type { BundleInfo, JobView, ModuleInfo } from "@/lib/types";

import JobLog from "./JobLog";

const DEFAULT_TASK =
  "Review the accounts payable in the bundle: find payments that may be fraudulent " +
  "or wrong, explain why, quantify the exposure in EUR and cite the evidence.";

interface Props {
  bundles: BundleInfo[];
  modules: ModuleInfo[];
  job: JobView | null;
  lines: string[];
  onStart: (body: Record<string, unknown>) => Promise<void>;
  onStop: () => Promise<void>;
}

export default function RunPanel({ bundles, modules, job, lines, onStart, onStop }: Props) {
  const [bundle, setBundle] = useState("");
  const [maxSteps, setMaxSteps] = useState("");
  const [task, setTask] = useState("");
  const [keep, setKeep] = useState(false);
  const [sandboxId, setSandboxId] = useState("");

  const selected = bundle || bundles[0]?.name || "";
  const info = bundles.find((item) => item.name === selected);
  const running = job !== null && (job.status === "running" || job.status === "stopping");
  const missing = modules.filter(
    (item) => item.module !== "decisions.py" && !item.present,
  );

  return (
    <section className="card">
      <h2>Investigation</h2>
      <p className="muted">
        Runs <code>python -m fraud_detective.cli</code> from Lab 3: it checks the bundle
        hash, creates an OCI Sandbox, lets the agent investigate and saves the report in{" "}
        <code>out/</code>. A run takes a few minutes and uses a sandbox and model calls.
      </p>
      {missing.length > 0 && (
        <p className="notice warn">
          Missing {missing.map((item) => `fraud_detective/${item.module} (${item.lab})`).join(", ")}.
          Complete the labs, or copy the reference solutions as in the Stuck? section of each lab.
        </p>
      )}
      {bundles.length === 0 && (
        <p className="notice warn">
          No bundle in <code>bundles/</code>. Create the sample case with{" "}
          <code>python -m fraud_detective.make_bundle</code>, then reload this page.
        </p>
      )}
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void onStart({ kind: "investigation", bundle: selected, maxSteps, task, keep, sandboxId });
        }}
      >
        <label>
          Bundle
          <select value={selected} onChange={(event) => setBundle(event.target.value)} disabled={running}>
            {bundles.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} ({bytes(item.size)})
              </option>
            ))}
          </select>
        </label>
        <p className="hash">
          Reference SHA-256:{" "}
          {info?.sha256 ? <code>{info.sha256}</code> : <span className="warn-text">no .sha256 file next to the bundle</span>}
        </p>
        <details>
          <summary>Options</summary>
          <label>
            Max steps
            <input
              type="number"
              min={1}
              max={50}
              placeholder="default (15)"
              value={maxSteps}
              onChange={(event) => setMaxSteps(event.target.value)}
              disabled={running}
            />
          </label>
          <label>
            Task
            <textarea
              rows={3}
              placeholder={DEFAULT_TASK}
              value={task}
              onChange={(event) => setTask(event.target.value)}
              disabled={running}
            />
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={keep}
              onChange={(event) => setKeep(event.target.checked)}
              disabled={running || sandboxId.trim() !== ""}
            />
            Keep the sandbox after the run (<code>--keep</code>)
          </label>
          <label>
            Reuse a kept sandbox (<code>--sandbox-id</code>)
            <input
              type="text"
              placeholder="sandbox id printed by a run with --keep"
              value={sandboxId}
              onChange={(event) => setSandboxId(event.target.value)}
              disabled={running}
            />
          </label>
        </details>
        <div className="actions">
          <button type="submit" disabled={running || !selected || missing.length > 0}>
            Start investigation
          </button>
          {running && (
            <button type="button" className="secondary" onClick={() => void onStop()} disabled={job?.status === "stopping"}>
              Stop
            </button>
          )}
        </div>
      </form>
      {job !== null && job.kind === "investigation" && <JobLog job={job} lines={lines} />}
    </section>
  );
}
