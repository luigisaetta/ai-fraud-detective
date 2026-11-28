"use client";

import { useState } from "react";

import { eur, when, words } from "@/lib/format";
import type { JobView, ReportBundle } from "@/lib/types";

import DecisionsView from "./DecisionsView";

type Tab = "report" | "trace" | "decisions";

interface Props {
  data: ReportBundle;
  decisionsAvailable: boolean;
  busy: boolean;
  job: JobView | null;
  lines: string[];
  onDecisions: () => Promise<void>;
}

function Report({ data }: { data: ReportBundle }) {
  const { report } = data;
  const evidence = report.findings.flatMap((finding) => finding.evidence);
  const verified = evidence.filter((item) => item.verified === true).length;
  return (
    <div>
      {report.review_note && <p className="notice">{report.review_note}</p>}
      <div className="kpis">
        <div className="kpi">
          <span className="kpi-label">Total exposure</span>
          <span className="kpi-value">{eur(report.total_exposure_eur)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Overall risk</span>
          <span className={`kpi-value risk-${report.overall_risk}`}>{report.overall_risk}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Findings</span>
          <span className="kpi-value">{report.findings.length}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Evidence verified</span>
          <span className="kpi-value">
            {verified}/{evidence.length}
          </span>
        </div>
      </div>
      <h3>Summary</h3>
      <p>{report.summary}</p>

      <h3>Findings</h3>
      {report.findings.map((finding, index) => (
        <article className="finding" key={`${index}-${finding.title}`}>
          <h4>
            F{index + 1}. {finding.title}
          </h4>
          <p className="tags">
            <span className={`badge sev-${finding.severity}`}>{finding.severity}</span>
            <span className="badge">{words(finding.scheme)}</span>
            <span className="badge">confidence {finding.confidence}</span>
            <span className="amount">{finding.amount_at_risk_eur > 0 ? eur(finding.amount_at_risk_eur) : "no direct loss"}</span>
          </p>
          <p>{finding.description}</p>
          <table>
            <thead>
              <tr>
                <th>Location</th>
                <th>Observation</th>
                <th title="The cited line exists in the bundle">Verified</th>
              </tr>
            </thead>
            <tbody>
              {finding.evidence.map((item, row) => (
                <tr key={`${row}-${item.location}`}>
                  <td>
                    <code>{item.location}</code>
                  </td>
                  <td>{item.observation}</td>
                  <td className={item.verified ? "ok" : "ko"}>{item.verified ? "✔" : "✘"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      ))}
      <p className="muted">Verification checks that the first cited line exists; it does not confirm the observation.</p>

      {report.cleared_items.length > 0 && (
        <>
          <h3>Cleared items</h3>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Why it is legitimate</th>
              </tr>
            </thead>
            <tbody>
              {report.cleared_items.map((item, row) => (
                <tr key={`${row}-${item.item}`}>
                  <td>{item.item}</td>
                  <td>{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {report.timeline.length > 0 && (
        <>
          <h3>Timeline</h3>
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Event</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {report.timeline.map((item, row) => (
                <tr key={`${row}-${item.time}`}>
                  <td className="nowrap">{item.time}</td>
                  <td>{item.event}</td>
                  <td>
                    <code>{item.evidence}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {report.next_steps.length > 0 && (
        <>
          <h3>Next steps</h3>
          <ol>
            {report.next_steps.map((step, row) => (
              <li key={row}>{step}</li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

function TraceView({ data }: { data: ReportBundle }) {
  if (data.trace === null) {
    return <p className="muted">No trace file next to this report.</p>;
  }
  return (
    <div>
      <p className="notice">
        Every tool call of the investigation, with the code the model ran and the output it
        received. The trace contains case data: handle it like the report.
      </p>
      {data.trace.calls.length === 0 && <p className="muted">The model called no tools.</p>}
      {data.trace.calls.map((call) => (
        <details className="call" key={call.number}>
          <summary>
            <span className="call-number">{call.number}</span> <code>{call.name}</code>
            <span className="muted"> {call.arguments.split("\n")[0].slice(0, 90)}</span>
          </summary>
          <p className="label">{call.name === "run_python" ? "Code" : "Arguments"}</p>
          <pre>{call.arguments}</pre>
          <p className="label">Output</p>
          <pre>{call.output}</pre>
        </details>
      ))}
    </div>
  );
}

export default function ReportView({ data, decisionsAvailable, busy, job, lines, onDecisions }: Props) {
  const [tab, setTab] = useState<Tab>("report");
  const meta = data.trace?.metadata ?? {};
  const facts = [
    ["Model", meta["Model"]],
    ["Steps", meta["Steps"]],
    ["Tool calls", meta["Tool Calls"]],
    ["Tokens", meta["Tokens"]],
    ["Sandbox", meta["Sandbox"]],
  ].filter((pair): pair is [string, string] => typeof pair[1] === "string");
  return (
    <section className="card">
      <h2>Report: {data.name}</h2>
      <p className="muted">
        Saved {when(data.modified)} · bundle SHA-256 <code>{data.report.bundle_sha256 ?? "—"}</code>
      </p>
      {facts.length > 0 && (
        <p className="facts">
          {facts.map(([label, value]) => (
            <span key={label}>
              <span className="muted">{label}</span> {value}
            </span>
          ))}
        </p>
      )}
      <div className="tabs" role="tablist">
        {(["report", "trace", "decisions"] as Tab[]).map((name) => (
          <button
            key={name}
            role="tab"
            aria-selected={tab === name}
            className={tab === name ? "tab active" : "tab"}
            onClick={() => setTab(name)}
          >
            {name === "report" ? "Report" : name === "trace" ? `Trace (${data.trace?.calls.length ?? 0})` : "Decision support"}
          </button>
        ))}
      </div>
      {tab === "report" && <Report data={data} />}
      {tab === "trace" && <TraceView data={data} />}
      {tab === "decisions" && (
        <DecisionsView
          decisions={data.decisions}
          stale={data.decisionsStale}
          available={decisionsAvailable}
          busy={busy}
          job={job !== null && job.report === data.name ? job : null}
          lines={lines}
          onRun={onDecisions}
        />
      )}
    </section>
  );
}
