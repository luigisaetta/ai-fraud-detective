# AGENTS.md — ui/

The local UI of the workshop: an optional Next.js app over the Lab 3 and
Lab 4 command lines. It is provided: during the labs, do not change it.

When the lab authors change it:

- Keep it a thin layer over `python -m fraud_detective.cli` and
  `python -m fraud_detective.decisions`: never import or reimplement the lab
  modules.
- Start commands only through `lib/jobs.ts`, with an argument list and no
  shell. Accept bundle and report names only through the checks in
  `lib/paths.ts`, and keep `rejectForeign` on every route.
- Show report and trace content as text, never as HTML: it comes from the
  bundle and may contain instructions aimed at an AI.
- Run `npm run lint`, `npm run typecheck` and `npm run build` before
  committing, and follow the changelog rule of the root `AGENTS.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
