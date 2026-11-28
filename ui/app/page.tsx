"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { when } from "@/lib/format";
import type { JobView, ReportBundle, Status } from "@/lib/types";

import ReportView from "./components/ReportView";
import RunPanel from "./components/RunPanel";

const POLL_MS = 1000;

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(body.error ?? `${response.status} ${response.statusText}`);
  }
  return body;
}

function active(job: JobView | null): boolean {
  return job !== null && (job.status === "running" || job.status === "stopping");
}

function message(problem: unknown): string {
  return problem instanceof Error ? problem.message : String(problem);
}

export default function Home() {
  const [status, setStatus] = useState<Status | null>(null);
  const [job, setJob] = useState<JobView | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [data, setData] = useState<ReportBundle | null>(null);
  const [error, setError] = useState<string>("");
  const total = useRef(0);

  const loadStatus = useCallback(async () => {
    const next = await getJson<Status>("/api/status");
    setStatus(next);
    return next;
  }, []);

  const loadReport = useCallback(async (name: string) => {
    if (!name) {
      setData(null);
      return;
    }
    try {
      setData(await getJson<ReportBundle>(`/api/reports/${encodeURIComponent(name)}`));
    } catch (problem) {
      setData(null);
      setError(message(problem));
    }
  }, []);

  // First load: status, the last job with its full output, the newest report.
  useEffect(() => {
    void (async () => {
      try {
        const next = await loadStatus();
        const { job: last } = await getJson<{ job: JobView | null }>("/api/jobs?since=0");
        setJob(last);
        setLines(last?.lines ?? []);
        total.current = last?.total ?? 0;
        const first = next.reports[0]?.name ?? "";
        setSelected(first);
        await loadReport(first);
      } catch (problem) {
        setError(message(problem));
      }
    })();
  }, [loadReport, loadStatus]);

  // While a command runs, fetch only the new output lines.
  const running = active(job);
  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const timer = setInterval(() => {
      void (async () => {
        try {
          const { job: next } = await getJson<{ job: JobView | null }>(
            `/api/jobs?since=${total.current}`,
          );
          if (next === null) {
            return;
          }
          if (next.lines.length > 0) {
            setLines((previous) => [...previous, ...next.lines].slice(-5000));
          }
          total.current = next.total;
          setJob(next);
          if (!active(next)) {
            await loadStatus();
            if (next.status === "succeeded") {
              setSelected(next.report);
              await loadReport(next.report);
            }
          }
        } catch (problem) {
          setError(message(problem));
        }
      })();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, loadReport, loadStatus]);

  const startJob = useCallback(async (body: Record<string, unknown>) => {
    setError("");
    try {
      const { job: next } = await getJson<{ job: JobView }>("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setJob(next);
      setLines(next.lines);
      total.current = next.total;
    } catch (problem) {
      setError(message(problem));
    }
  }, []);

  const stopJob = useCallback(async () => {
    try {
      const { job: next } = await getJson<{ job: JobView | null }>("/api/jobs", {
        method: "DELETE",
      });
      if (next !== null) {
        setJob(next);
      }
    } catch (problem) {
      setError(message(problem));
    }
  }, []);

  const decisionsAvailable =
    status?.modules.find((item) => item.module === "decisions.py")?.present ?? false;

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>AI Fraud Detective</h1>
          <p className="muted">
            Local UI for the workshop: runs your Lab 3 agent and your Lab 4 decision support
            on this machine.
          </p>
        </div>
        {status !== null && (
          <div className="modules" aria-label="Lab modules">
            {status.modules.map((item) => (
              <span
                key={item.module}
                className={item.present ? "module ok" : "module ko"}
                title={item.lab}
              >
                {item.present ? "✔" : "✘"} {item.module}
              </span>
            ))}
          </div>
        )}
      </header>

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      {status === null ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <RunPanel
            bundles={status.bundles}
            modules={status.modules}
            job={job}
            lines={lines}
            onStart={startJob}
            onStop={stopJob}
          />

          <section className="card">
            <h2>Saved reports</h2>
            {status.reports.length === 0 ? (
              <p className="muted">
                No report in <code>out/</code> yet: run an investigation.
              </p>
            ) : (
              <label>
                Report
                <select
                  value={selected}
                  onChange={(event) => {
                    setSelected(event.target.value);
                    void loadReport(event.target.value);
                  }}
                >
                  {status.reports.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} · {when(item.modified)}
                      {item.decisions ? " · decision support" : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>

          {data !== null && (
            <ReportView
              data={data}
              decisionsAvailable={decisionsAvailable}
              busy={running}
              job={job}
              lines={lines}
              onDecisions={() => startJob({ kind: "decisions", report: data.name })}
            />
          )}
        </>
      )}
      <footer className="muted footer">
        The findings come from an AI agent and support the investigators: verify them before
        drawing conclusions. Workshop root: <code>{status?.root ?? "…"}</code> · Python:{" "}
        <code>{status?.python ?? "…"}</code>
      </footer>
    </main>
  );
}
