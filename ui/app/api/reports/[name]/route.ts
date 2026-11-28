/** GET /api/reports/<name>: a saved report, its trace and its decision support. */
import { promises as fs } from "node:fs";

import { rejectForeign } from "@/lib/guard";
import { reportFiles } from "@/lib/paths";
import { parseTrace } from "@/lib/trace";
import type { Decisions, Report, ReportBundle } from "@/lib/types";

export const dynamic = "force-dynamic";

async function readOptional(file: string): Promise<string | null> {
  try {
    return await fs.readFile(file, "utf-8");
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: RouteContext<"/api/reports/[name]">,
): Promise<Response> {
  const refused = rejectForeign(request);
  if (refused !== null) {
    return refused;
  }
  const { name } = await context.params;
  const files = await reportFiles(name);
  if (files === null) {
    return Response.json({ error: "Report not found." }, { status: 404 });
  }
  try {
    const [reportText, stat, traceText, decisionsText, decisionsStat] = await Promise.all([
      fs.readFile(files.report, "utf-8"),
      fs.stat(files.report),
      readOptional(files.trace),
      readOptional(files.decisions),
      fs.stat(files.decisions).catch(() => null),
    ]);
    let decisions: Decisions | null = null;
    if (decisionsText !== null) {
      try {
        decisions = JSON.parse(decisionsText) as Decisions;
      } catch {
        decisions = null;
      }
    }
    const bundle: ReportBundle = {
      name,
      report: JSON.parse(reportText) as Report,
      trace: traceText === null ? null : parseTrace(traceText),
      decisions,
      modified: stat.mtime.toISOString(),
      decisionsStale: decisionsStat !== null && decisionsStat.mtimeMs < stat.mtimeMs,
    };
    return Response.json(bundle);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ error: `The report cannot be read: ${message}` }, { status: 500 });
  }
}
