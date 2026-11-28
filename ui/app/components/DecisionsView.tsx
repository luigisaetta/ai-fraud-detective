"use client";

import { percent, words } from "@/lib/format";
import type { Decisions, JobView } from "@/lib/types";

import JobLog from "./JobLog";

interface BarProps {
  label: string;
  value: number | null;
  likely: number;
  unlikely: number;
  /** "risk" colours a likely answer as a warning; "neutral" does not. */
  tone: "risk" | "neutral";
}

function band(value: number, likely: number, unlikely: number): string {
  if (value >= likely) {
    return "likely";
  }
  return value <= unlikely ? "unlikely" : "uncertain";
}

function Bar({ label, value, likely, unlikely, tone }: BarProps) {
  if (value === null) {
    return (
      <div className="bar-row">
        <span>{label}</span>
        <span className="muted">the model refused to answer</span>
      </div>
    );
  }
  const level = band(value, likely, unlikely);
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar" role="img" aria-label={`${label}: ${percent(value)}, ${level}`}>
        <div className={`bar-fill ${tone === "risk" ? level : "neutral"}`} style={{ width: `${Math.round(value * 100)}%` }} />
        <div className="bar-mark" style={{ left: `${unlikely * 100}%` }} />
        <div className="bar-mark" style={{ left: `${likely * 100}%` }} />
      </div>
      <span className="bar-value">
        {percent(value)} <span className="muted">{level}</span>
      </span>
    </div>
  );
}

interface Props {
  decisions: Decisions | null;
  stale: boolean;
  available: boolean;
  busy: boolean;
  job: JobView | null;
  lines: string[];
  onRun: () => Promise<void>;
}

export default function DecisionsView({ decisions, stale, available, busy, job, lines, onRun }: Props) {
  return (
    <div>
      <p className="muted">
        Runs <code>python -m fraud_detective.decisions</code> from Lab 4: the OpenAI
        Decisions API reads this report and answers bounded questions for each finding,
        with probabilities. It needs <code>OPENAI_API_KEY</code> in <code>.env</code> and
        takes a few seconds.
      </p>
      {!available && (
        <p className="notice warn">
          Missing <code>fraud_detective/decisions.py</code> (Lab 4). Complete the lab or copy
          its reference solution.
        </p>
      )}
      {stale && (
        <p className="notice warn">
          The report is newer than this decision support: run it again.
        </p>
      )}
      <div className="actions">
        <button type="button" onClick={() => void onRun()} disabled={!available || busy}>
          {decisions === null ? "Ask the Decisions API" : "Ask again"}
        </button>
      </div>
      {job !== null && job.kind === "decisions" && <JobLog job={job} lines={lines} />}
      {decisions !== null && (
        <>
          <p className="muted">
            {decisions.model} · {decisions.elapsed_seconds.toFixed(2)} s ·{" "}
            {decisions.input_tokens} input tokens · thresholds: likely from{" "}
            {percent(decisions.thresholds.likely)}, unlikely up to{" "}
            {percent(decisions.thresholds.unlikely)}
          </p>
          {decisions.findings.map((item) => (
            <div className="finding small" key={item.number}>
              <h4>
                F{item.number}. {item.title}
              </h4>
              <Bar
                label="Deliberate act"
                tone="risk"
                value={item.deliberate}
                likely={decisions.thresholds.likely}
                unlikely={decisions.thresholds.unlikely}
              />
              <Bar
                label="Can still be stopped"
                tone="neutral"
                value={item.stoppable}
                likely={decisions.thresholds.likely}
                unlikely={decisions.thresholds.unlikely}
              />
            </div>
          ))}
          <h3>Next action</h3>
          {decisions.action === null ? (
            <p>The model refused to suggest an action.</p>
          ) : (
            <>
              <p>
                <strong>{words(decisions.action)}</strong>{" "}
                <span className="muted">
                  confidence {percent(decisions.action_confidence)}
                </span>
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Probability</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(decisions.action_probabilities).map(([action, value]) => (
                    <tr key={action}>
                      <td>{words(action)}</td>
                      <td>{percent(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <p className="notice">{decisions.note}</p>
        </>
      )}
    </div>
  );
}
