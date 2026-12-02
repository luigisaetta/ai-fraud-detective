# Local UI (optional)

A web page that runs on your machine and does what the command lines of Lab 3
and Lab 4 do:

- start an investigation of a bundle and follow its six steps as they run;
- read the report: exposure, findings with their evidence and the ✔/✘
  verification marks, cleared items, timeline and next steps;
- browse the trace: every tool call, with the code the model ran and its
  output;
- ask the Decisions API about the report and see the answers as bars.

The UI is a bonus. The labs do not need it, and it changes nothing in the
workshop: it runs `python -m fraud_detective.cli` and
`python -m fraud_detective.decisions`, the same commands as the labs, and
reads the files they write in `out/`. So it works with the code you built
with Codex and with the reference solutions.

## Before you start

- **Lab 3 completed**, or the reference solutions copied as in its *Stuck?*
  section. The decision support also needs **Lab 4** and its API key in
  `.env`: `OPENAI_API_KEY`, or `OCI_GENAI_API_KEY` with the Decisions API on
  OCI (see [Lab 4](../labs/lab4.md#before-you-start)).
- **The sample case**: `python -m fraud_detective.make_bundle`.
- **Node.js 20.9 or later** and npm: check with `node --version`.

## Start the UI

Open a terminal at the repository root and activate the workshop
environment, as for the labs:

```bash
conda activate ai-fraud-detective
```

With uv or venv, run `source .venv/bin/activate` instead. Then go to `ui/`:

```bash
cd ui
```

Install the packages, only the first time:

```bash
npm install
```

Start the UI:

```bash
npm run dev
```

Open <http://127.0.0.1:3000>. Stop the UI with Ctrl+C.

The UI uses the `python` of the terminal where you started it. To use
another interpreter, set its absolute path before `npm run dev`, for example
`FRAUD_DETECTIVE_PYTHON="$PWD/../.venv/bin/python" npm run dev` from `ui/`.
A relative path does not work: the UI runs Python from the repository root.

## Use it

1. **Investigation.** Choose the bundle and select **Start investigation**.
   Under **Options** you can set the step budget and the task, keep the
   sandbox, or reuse a kept one, like `--max-steps`, `--task`, `--keep` and
   `--sandbox-id` of the CLI. **Stop** works like Ctrl+C: the CLI still
   cleans up its sandbox before it exits.
2. **Report.** When the run finishes, the report opens. Earlier reports in
   `out/` are in the **Saved reports** list. The **Trace** tab shows every
   tool call.
3. **Decision support.** In the **Decision support** tab, select
   **Ask the Decisions API**. The bars show the probability of a deliberate
   act and that the money can still be stopped; the marks are the
   thresholds of Lab 4.

Only one command runs at a time. Each run overwrites the files of the same
bundle in `out/`, as the CLI does: copy them elsewhere if you want to keep
them.

## Security

The UI shows financial and personal data, and text from the bundle that may
try to give orders to an AI:

- it listens only on `127.0.0.1` and refuses requests from other sites;
- the API keys stay in `.env`, read by Python: they never reach the browser;
- a bundle can be chosen only from `bundles/`, a report only from `out/`;
- the report and the trace are shown as text, never as HTML.

Do not expose the UI on a network.

## For maintainers

The UI is a Next.js app. Its server routes start the two command lines
without a shell and stream their output; the page polls it.

| Path | What it does |
|------|--------------|
| `app/page.tsx` | The page |
| `app/components/` | Investigation, report, trace and decision support views |
| `app/api/status/` | Lab modules present, bundles, saved reports |
| `app/api/jobs/` | Start, follow and stop a command |
| `app/api/reports/[name]/` | A saved report, its trace and its decision support |
| `lib/` | Paths, the local-only guard, the command runner, the trace parser |

Check a change with:

```bash
npm run lint
npm run typecheck
npm run build
```
