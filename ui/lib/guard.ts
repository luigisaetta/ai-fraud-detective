/**
 * Accept only requests from this machine.
 *
 * The server listens on 127.0.0.1, but a web page open in the same browser
 * could still send requests to it. Checking Host blocks DNS rebinding, and
 * checking Origin blocks other sites: only the UI itself can start a run,
 * which uses sandboxes and model calls.
 */
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

function hostname(value: string): string {
  return value.replace(/:\d+$/, "").toLowerCase();
}

/** A 403 response when the request does not come from the local UI, else null. */
export function rejectForeign(request: Request): Response | null {
  const host = request.headers.get("host") ?? "";
  if (!LOCAL_HOSTS.has(hostname(host))) {
    return Response.json({ error: "Local requests only." }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (origin !== null) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      originHost = "";
    }
    if (originHost.toLowerCase() !== host.toLowerCase()) {
      return Response.json({ error: "Cross-origin requests are refused." }, { status: 403 });
    }
  }
  return null;
}
