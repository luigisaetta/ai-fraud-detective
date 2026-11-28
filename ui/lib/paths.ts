/**
 * Where the workshop lives, and safe lookups of bundles and reports.
 *
 * Every name that comes from the browser is checked against a strict pattern
 * and against the files that actually exist: no free path ever reaches the
 * file system or the command line.
 */
import { promises as fs } from "node:fs";
import path from "node:path";

import type { BundleInfo, ModuleInfo } from "./types";

/** The repository root: the parent of ui/, unless FRAUD_DETECTIVE_ROOT is set. */
export const ROOT = path.resolve(
  process.env.FRAUD_DETECTIVE_ROOT ?? path.join(process.cwd(), ".."),
);
export const BUNDLES_DIR = path.join(ROOT, "bundles");
export const OUT_DIR = path.join(ROOT, "out");

/** The workshop interpreter: the active environment's python, unless overridden. */
export const PYTHON = process.env.FRAUD_DETECTIVE_PYTHON ?? "python";

const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

const LAB_MODULES: [string, string][] = [
  ["tools.py", "Lab 1"],
  ["agent.py", "Lab 2"],
  ["report.py", "Lab 3"],
  ["cli.py", "Lab 3"],
  ["decisions.py", "Lab 4"],
];

async function exists(file: string): Promise<boolean> {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

/** Which lab modules are in fraud_detective/. */
export async function labModules(): Promise<ModuleInfo[]> {
  return Promise.all(
    LAB_MODULES.map(async ([module, lab]) => ({
      module,
      lab,
      present: await exists(path.join(ROOT, "fraud_detective", module)),
    })),
  );
}

/** The bundles in bundles/, with the reference hash written next to each. */
export async function listBundles(): Promise<BundleInfo[]> {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(BUNDLES_DIR);
  } catch {
    return [];
  }
  const zips = entries.filter((entry) => entry.endsWith(".zip") && NAME.test(entry));
  return Promise.all(
    zips.sort().map(async (name) => {
      const stat = await fs.stat(path.join(BUNDLES_DIR, name));
      let sha256: string | null = null;
      try {
        const text = await fs.readFile(
          path.join(BUNDLES_DIR, name.replace(/\.zip$/, ".sha256")),
          "utf-8",
        );
        sha256 = /^[0-9a-f]{64}/i.exec(text.trim())?.[0] ?? null;
      } catch {
        sha256 = null;
      }
      return { name, sha256, size: stat.size };
    }),
  );
}

/** The bundle file for a name chosen in the browser, or null if it is not listed. */
export async function bundlePath(name: unknown): Promise<string | null> {
  if (typeof name !== "string" || !NAME.test(name) || !name.endsWith(".zip")) {
    return null;
  }
  const bundles = await listBundles();
  return bundles.some((bundle) => bundle.name === name)
    ? path.join(BUNDLES_DIR, name)
    : null;
}

/** The reports saved in out/, newest first. */
export async function listReports(): Promise<
  { name: string; modified: string; decisions: boolean }[]
> {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(OUT_DIR);
  } catch {
    return [];
  }
  const reports = await Promise.all(
    entries
      .filter((entry) => entry.endsWith("-report.json"))
      .map((entry) => entry.slice(0, -"-report.json".length))
      .filter((name) => NAME.test(name))
      .map(async (name) => {
        const stat = await fs.stat(path.join(OUT_DIR, `${name}-report.json`));
        return {
          name,
          modified: stat.mtime.toISOString(),
          decisions: await exists(path.join(OUT_DIR, `${name}-decisions.json`)),
        };
      }),
  );
  return reports.sort((a, b) => b.modified.localeCompare(a.modified));
}

/** The files of a report chosen in the browser, or null if it does not exist. */
export async function reportFiles(name: unknown): Promise<{
  report: string;
  trace: string;
  decisions: string;
} | null> {
  if (typeof name !== "string" || !NAME.test(name)) {
    return null;
  }
  const report = path.join(OUT_DIR, `${name}-report.json`);
  if (!(await exists(report))) {
    return null;
  }
  return {
    report,
    trace: path.join(OUT_DIR, `${name}-trace.md`),
    decisions: path.join(OUT_DIR, `${name}-decisions.json`),
  };
}

/** A sandbox id typed in the browser: an OCID or a short id, nothing else. */
export function validSandboxId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{2,255}$/.test(value);
}
