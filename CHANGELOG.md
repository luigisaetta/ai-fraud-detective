# Changelog

All significant changes to the workshop are recorded here, newest first.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/).

## What to record

Record every change that a participant, an instructor or an administrator
would notice:

- the lab guides, the Codex prompts and the acceptance tests;
- the provided code, the CLI and the preflight;
- the sample case, its bundle and hash, and the answer key;
- the setup, the configuration and the OCI policies;
- the supported model providers and models.

Typos, wording fixes and internal refactorings with no visible effect need
no entry. Add the entry in the same commit as the change, under
**Unreleased**. On release, rename **Unreleased** to the new version and
date, update `version` in `pyproject.toml` and tag the commit `vX.Y.Z`.

A change to the sample bundle changes its hash: say so in the entry, because
the reference runs in [Tested LLMs](docs/tested-llms.md) and the published
LiveLab refer to the old one.

## [Unreleased]

## [1.2.0] - 2026-12-02

### Added

- The preflight has a *Lab 4 settings* step: it checks `[decisions]` and
  its API key without calling the model, and only warns, because Labs 1–3
  do not need it. The hint names the setup on OCI.
- [A setup guide with uv](docs/setup-uv.md), for those who have never used
  it: it installs uv and Python 3.12, creates `.venv` with `pip` and
  installs the requirements. The README, Lab 0 and the UI guide link it.
- `python -m fraud_detective.try_agent`, a provided command for Lab 2: it
  runs the participant's agent with the real model on a small bundle, in a
  real sandbox with outbound traffic denied, prints every step and deletes
  the sandbox at the end. `AGENTS.md` lists it among the provided files.

### Changed

- Lab 4 runs on OCI Generative AI too, with `[decisions] provider = "oci"`,
  `model_id = "openai.gpt-6-luna"` and `OCI_GENAI_API_KEY`: the code
  supported it, but Lab 4, Lab 0, the README, the OCI policies, the easy
  path and `.env.example` said that an OpenAI key was needed in any case.
  Tested LLMs records a run on each provider, with the same answers.
- Lab 2, step 4, "Watch the agent investigate", is no longer optional: it
  runs `python -m fraud_detective.try_agent` instead of a 40-line script to
  copy, and "Done when" asks questions about its output. Before, after Lab 2
  a participant had only run checks on code written by Codex. The old script
  also ran the model's commands on the local machine, in a fake sandbox.

### Fixed

- The preflight and the CLI recognize the example `oci.project_id` of
  `config/settings.toml` and ask for the OCID of the project created in
  Lab 0. Before, the example value reached OCI, and the preflight failed
  with `HTTP 404: NotAuthorizedOrNotFound` and a hint about regions and
  policies.
- The venv guide no longer requires a `python3.12` command: any Python 3.11
  or later works, with `python3`. A participant with only Python 3.14 could
  not go on.
- The README badge says Python 3.11+, the supported minimum, instead of
  3.12+.
- The preflight transcript in Lab 0 numbers the 12 checks of the preflight,
  not 11.
- The UI guide names the API key of Lab 4 on either provider, not only
  `OPENAI_API_KEY`, and its `FRAUD_DETECTIVE_PYTHON` example uses an
  absolute path: the relative one did not work, because the UI runs Python
  from the repository root.
- The lab overview says that Lab 2 ends in a real sandbox, and that Lab 4
  runs on OpenAI or OCI.
- The uv guide accepts a reused `.venv` with Python 3.11 or later, instead
  of asking it to show 3.12.

## [1.1.0] - 2026-11-30

### Added

- An optional local UI in `ui/`, built with Next.js: it runs the Lab 3
  investigation and the Lab 4 decision support, and shows the report, the
  trace and the answers of the Decisions API. It needs Node.js 20.9 or
  later; the labs do not. See [the UI guide](ui/README.md).
- [Save your work](docs/save-your-work.md): why the lab modules are not
  versioned, and how to commit them on a branch of your own. Lab 1 links
  it, and `AGENTS.md` tells Codex how to list them.

### Changed

- The README, Lab 0 and Tested LLMs state the Codex setup the prompts were
  tested with: the Codex extension for VS Code 26.1120.50957, model
  `gpt-6.1-sol` with medium reasoning.
  The README adds that a lighter model may need more time, and what to do if
  the code still fails the tests.
- Lab 2 says that `previous_response_id` is the id of the response just
  received, and that a smaller request does not mean fewer input tokens.
- Lab 3 says that a ✔ on the evidence only means that the first cited line
  exists, not that it supports the finding.

### Fixed

- `black --check fraud_detective tests` now checks the lab modules. Black
  skipped them because `.gitignore` lists them; `pyproject.toml` now sets
  `exclude`, so black no longer reads `.gitignore`. The command in the labs
  and the prompts is unchanged.
- Lab 0, the venv guide and the README state the OCI CLI version needed,
  3.96.3 or later, and Lab 0 has a troubleshooting row for
  `No such option: --sandbox-config`, the error of an older CLI.
- pylint no longer reports `import-outside-toplevel` in the provided
  preflight, so a clean run has no messages, as Lab 1 says.
- The banner in the Lab 3 prompt shows the tested model,
  `openai.gpt-6.1-sol`, instead of `openai.gpt-5.2`.

## [1.0.0] - 2026-11-27

First release of the workshop.

### Added

- Labs 0–3: setup and preflight, sandbox tools, agent loop, report and
  end-to-end run. Participants build each module with Codex from a prompt in
  `prompts/` and check it with the acceptance tests in `tests/`.
- Optional Lab 4: decision support with the OpenAI Decisions API.
- The sample case of Halden Manufacturing: a deterministic generator for the
  accounts payable bundle (`python -m fraud_detective.make_bundle`), the
  reference hash and the answer key, with a reference solver.
- Analysis in an OCI Sandbox with outbound network denied, with integrity
  checks of the bundle before and after the upload.
- A forensic report in JSON and Markdown with verified `file:line`
  evidence, and a trace of every tool call.
- Two model providers: OpenAI and OCI Generative AI.
- A preflight with a quick mode, hints for refused calls, and a cleanup
  command for leftover sandboxes.
- Setup with Conda or Python venv, the OCI policies for the workshop
  compartment, and the instructor pages: scenario design, expected findings,
  data preview and tested models.

[Unreleased]: https://github.com/luigisaetta/ai-fraud-detective/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/luigisaetta/ai-fraud-detective/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/luigisaetta/ai-fraud-detective/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/luigisaetta/ai-fraud-detective/releases/tag/v1.0.0
