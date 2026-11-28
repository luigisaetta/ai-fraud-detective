/**
 * Read the trace written by the Lab 3 CLI (out/<bundle>-trace.md).
 *
 * The trace is Markdown with a metadata table, then one "## N. tool" section
 * per call: a fenced block with the arguments (the Python code for
 * run_python), "Output:" and a fenced block with the output. The parser keeps
 * the text as it is; the page shows it as plain text, never as HTML.
 */
import type { Trace, TraceCall } from "./types";

const HEADING = /^## (\d+)\. (\S+)\s*$/;
const FENCE = /^(`{3,})(\S*)\s*$/;
const ROW = /^\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$/;

function readFence(lines: string[], start: number): { language: string; text: string; next: number } | null {
  let index = start;
  while (index < lines.length && lines[index].trim() === "") {
    index += 1;
  }
  const open = FENCE.exec(lines[index] ?? "");
  if (open === null) {
    return null;
  }
  const [, fence, language] = open;
  const body: string[] = [];
  for (index += 1; index < lines.length; index += 1) {
    if (lines[index] === fence) {
      return { language, text: body.join("\n"), next: index + 1 };
    }
    body.push(lines[index]);
  }
  return { language, text: body.join("\n"), next: index };
}

/** Parse the trace Markdown into its metadata and calls. */
export function parseTrace(markdown: string): Trace {
  const lines = markdown.split(/\r?\n/);
  const metadata: Record<string, string> = {};
  const calls: TraceCall[] = [];
  let index = 0;
  for (; index < lines.length && !HEADING.test(lines[index]); index += 1) {
    const row = ROW.exec(lines[index]);
    if (row !== null && row[1] !== "Metadata" && !/^-+$/.test(row[1])) {
      metadata[row[1]] = row[2];
    }
  }
  while (index < lines.length) {
    const heading = HEADING.exec(lines[index]);
    if (heading === null) {
      index += 1;
      continue;
    }
    const args = readFence(lines, index + 1);
    if (args === null) {
      index += 1;
      continue;
    }
    let cursor = args.next;
    while (cursor < lines.length && lines[cursor].trim() !== "Output:" && !HEADING.test(lines[cursor])) {
      cursor += 1;
    }
    const output = lines[cursor]?.trim() === "Output:" ? readFence(lines, cursor + 1) : null;
    calls.push({
      number: Number(heading[1]),
      name: heading[2],
      language: args.language || "text",
      arguments: args.text,
      output: output?.text ?? "",
    });
    index = output?.next ?? cursor;
  }
  return { metadata, calls };
}
