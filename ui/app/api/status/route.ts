/** GET /api/status: interpreter, lab modules, bundles, saved reports and the current job. */
import { rejectForeign } from "@/lib/guard";
import { current } from "@/lib/jobs";
import { PYTHON, ROOT, labModules, listBundles, listReports } from "@/lib/paths";
import type { Status } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const refused = rejectForeign(request);
  if (refused !== null) {
    return refused;
  }
  const [modules, bundles, reports] = await Promise.all([
    labModules(),
    listBundles(),
    listReports(),
  ]);
  const status: Status = {
    root: ROOT,
    python: PYTHON,
    modules,
    bundles,
    reports,
    job: current(Number.MAX_SAFE_INTEGER),
  };
  return Response.json(status);
}
