/**
 * The workshop commands.
 *
 * GET    /api/jobs?since=N  the current job, with its output from line N
 * POST   /api/jobs          start an investigation or the decision support
 * DELETE /api/jobs          stop the running command, as Ctrl+C
 */
import path from "node:path";

import { rejectForeign } from "@/lib/guard";
import { busy, current, start, stop } from "@/lib/jobs";
import { bundlePath, labModules, reportFiles, validSandboxId } from "@/lib/paths";

export const dynamic = "force-dynamic";

const MAX_STEPS_LIMIT = 50;
const MAX_TASK_LENGTH = 2000;

function bad(message: string, status = 400): Response {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request): Promise<Response> {
  const refused = rejectForeign(request);
  if (refused !== null) {
    return refused;
  }
  const since = Number(new URL(request.url).searchParams.get("since") ?? "0");
  return Response.json({ job: current(Number.isFinite(since) && since > 0 ? since : 0) });
}

async function missing(modules: string[]): Promise<string | null> {
  const absent = (await labModules()).filter(
    (info) => modules.includes(info.module) && !info.present,
  );
  if (absent.length === 0) {
    return null;
  }
  const names = absent.map((info) => `fraud_detective/${info.module} (${info.lab})`);
  return `Missing ${names.join(", ")}: complete the lab or copy its reference solution.`;
}

async function investigation(body: Record<string, unknown>): Promise<Response> {
  const problem = await missing(["tools.py", "agent.py", "report.py", "cli.py"]);
  if (problem !== null) {
    return bad(problem, 409);
  }
  const bundle = await bundlePath(body.bundle);
  if (bundle === null) {
    return bad("Choose a bundle from bundles/.");
  }
  const args = ["-m", "fraud_detective.cli", path.join("bundles", path.basename(bundle))];
  if (body.maxSteps !== undefined && body.maxSteps !== null && body.maxSteps !== "") {
    const steps = Number(body.maxSteps);
    if (!Number.isInteger(steps) || steps < 1 || steps > MAX_STEPS_LIMIT) {
      return bad(`Max steps must be a whole number from 1 to ${MAX_STEPS_LIMIT}.`);
    }
    args.push("--max-steps", String(steps));
  }
  if (typeof body.task === "string" && body.task.trim() !== "") {
    if (body.task.length > MAX_TASK_LENGTH) {
      return bad(`The task can have at most ${MAX_TASK_LENGTH} characters.`);
    }
    args.push("--task", body.task.trim());
  }
  if (typeof body.sandboxId === "string" && body.sandboxId.trim() !== "") {
    if (!validSandboxId(body.sandboxId.trim())) {
      return bad("The sandbox id has unexpected characters.");
    }
    args.push("--sandbox-id", body.sandboxId.trim());
  } else if (body.keep === true) {
    args.push("--keep");
  }
  const name = path.basename(bundle, ".zip");
  const job = start("investigation", `Investigation of ${path.basename(bundle)}`, name, args);
  return job === null ? bad("Another command is running.", 409) : Response.json({ job });
}

async function decisions(body: Record<string, unknown>): Promise<Response> {
  const problem = await missing(["decisions.py"]);
  if (problem !== null) {
    return bad(problem, 409);
  }
  const files = await reportFiles(body.report);
  if (files === null || typeof body.report !== "string") {
    return bad("Choose a saved report.");
  }
  const args = ["-m", "fraud_detective.decisions", path.join("out", path.basename(files.report))];
  const job = start("decisions", `Decision support on ${body.report}`, body.report, args);
  return job === null ? bad("Another command is running.", 409) : Response.json({ job });
}

export async function POST(request: Request): Promise<Response> {
  const refused = rejectForeign(request);
  if (refused !== null) {
    return refused;
  }
  if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) {
    return bad("Send JSON.", 415);
  }
  if (busy()) {
    return bad("Another command is running.", 409);
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return bad("Send JSON.");
  }
  if (body.kind === "investigation") {
    return investigation(body);
  }
  if (body.kind === "decisions") {
    return decisions(body);
  }
  return bad("Unknown command.");
}

export async function DELETE(request: Request): Promise<Response> {
  const refused = rejectForeign(request);
  if (refused !== null) {
    return refused;
  }
  return Response.json({ job: stop() });
}
