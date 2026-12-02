# Lab 0 — Setup and preflight

**Time:** normally 5–7 minutes of hands-on work, plus reading and review.
Sandbox creation may occasionally take longer.
**You build:** nothing; everything in this lab is provided.
**Runs on:** your machine and OCI.

> **Working directory:** Run all terminal commands in this guide from the
> project root (`ai-fraud-detective/`), the directory containing `README.md`,
> `config/`, and `fraud_detective/`. Do not change into `labs/`.

## Goal

Prepare everything the next labs need, and prove that it works:

- a Python environment with the required packages;
- an OCI Generative AI project with server-side conversations, short-term
  memory, and sandboxes with no outbound network;
- the configuration of the agent (model, region, project);
- a model that answers through the Responses API and calls a function tool;
- a sandbox that starts, runs commands, moves files and cannot reach the
  internet.

The **preflight** (`python -m fraud_detective.preflight`) checks all of this in one
run and tells you what to fix.

## Concepts

- **OCI Generative AI project.** Conversations and sandboxes belong to a
  project. The project decides how long conversations are kept, whether
  sandboxes are enabled and what network they get.
- **Server-side conversation.** The agent calls the Responses API with
  `store=True`: OCI keeps the conversation, and each call continues it with
  `previous_response_id` instead of resending the whole history.
- **Short-term memory.** As an investigation grows, OCI condenses the older
  part of the conversation with a compaction model
  (`openai.gpt-oss-120b`), so long conversations stay within the context of
  the model. We enable only short-term memory; long-term memory (across
  conversations) is not used.
- **Network policy.** We use `MANAGED` networking with `DENY_ALL`: code in the
  sandbox cannot reach the internet, so a hostile bundle cannot send data out.
  The policy limits only outbound traffic; your machine still drives the
  sandbox through the OCI API. The policy cannot be changed after the project
  is created.
- **Responses API on two providers.** The agent uses the official `openai`
  library. With `provider = "oci"` it calls OCI Generative AI (an OpenAI GPT
  model hosted on OCI); with `provider = "openai"` it calls OpenAI. Only the
  configuration changes, not the code.
- **Secrets vs configuration.** API keys go in `.env`, which is never
  committed. Everything else is in `config/settings.toml`, which is versioned.

## Prerequisites

- An OCI tenancy and a compartment where you can create Generative AI projects
  and sandboxes (ask your tenancy administrator for the policies).
- The OCI SDK configured on your machine (`~/.oci/config`, API key or
  session token) and the OCI CLI 3.96.3 or later, to create the project.
  `requirements.txt` installs this version in the workshop environment.
- An OCI Generative AI API key (or an OpenAI API key, to use OpenAI). The
  optional Lab 4 works with either: with OCI, set `[decisions]` as in
  [Lab 4](lab4.md#before-you-start).
- Python 3.11 or later (we use conda in the examples; to use uv or venv
  instead, see the [uv guide](../docs/setup-uv.md) or the
  [venv guide](../docs/setup-venv.md)).
- Codex, for the next labs. The prompts were tested with the Codex extension
  for VS Code and `gpt-6.1-sol` with medium reasoning: see
  [Work through Labs 1–3](../README.md#work-through-labs-13).

## Steps

### 1. Create the Python environment

From the repository root:

```bash
conda create -n ai-fraud-detective python=3.12 -y
conda activate ai-fraud-detective
pip install -r requirements.txt -r requirements-dev.txt
```

### 2. Create the Generative AI project

Run the commands in the terminal where the workshop environment is active,
so that `oci` is the CLI installed from `requirements.txt`. Check it:

```bash
oci --version
```

It must print 3.96.3 or later. An older CLI, such as one installed with
Homebrew, does not know the `--sandbox-config` option.

The project settings are in `config/`:

| Setting | File | Value |
|---------|------|-------|
| Conversation | `project-conversation.json` | enabled, conversations and responses kept 720 hours |
| Short-term memory | `project-short-term-memory.json` | enabled, compaction model `openai.gpt-oss-120b` |
| Long-term memory | — | not enabled |
| Sandboxes | `sandbox-project-deny-all.json` | enabled, `MANAGED` network, `DENY_ALL` |

```bash
oci generative-ai generative-ai-project create \
  --compartment-id <compartment-ocid> \
  --display-name fraud-detective \
  --conversation-config file://config/project-conversation.json \
  --short-term-memory-optimization-config file://config/project-short-term-memory.json \
  --sandbox-config file://config/sandbox-project-deny-all.json
```

Or, in the OCI Console: create the project, enable conversations and
short-term memory with `openai.gpt-oss-120b` as the compaction model, leave
long-term memory off, enable sandboxes with managed networking and
`DENY_ALL`.

Write down the OCID of the new project (`ocid1.generativeaiproject...`).
The network policy cannot be changed later: if it is wrong, create a new
project.

### 3. Configure the agent

Secrets:

```bash
cp .env.example .env
```

Edit `.env` and set `OCI_GENAI_API_KEY` (or `OPENAI_API_KEY` for OpenAI).

Configuration: edit `config/settings.toml`:

- `[model]`: `provider` and `model_id`.
- `[oci]`: `region`, `project_id` (the OCID from step 2), the OCI SDK
  `profile` and `auth`.
- `[sandbox]`: leave the defaults.
- `[decisions]`, for the optional Lab 4: the default uses `OPENAI_API_KEY`.
  With OCI only, set `provider = "oci"` and `model_id = "openai.gpt-6-luna"`.

### 4. Run the quick preflight

```bash
python -m fraud_detective.preflight --quick
```

It checks your environment, the configuration (with a warning if Lab 4
has no key), the OCI credentials, the
project (conversations, short-term memory, sandboxes, network) and your
permissions. Then it calls the model twice: the model calls a tool, and the
second call continues the same conversation on the server, sending only the
tool output and `previous_response_id`, as the agent will do. It takes a few seconds
and creates no sandbox. Each failed check prints a hint (`→ ...`): fix it and
run the preflight again.

### 5. Run the full preflight

```bash
python -m fraud_detective.preflight
```

It adds the sandbox checks: it creates a test sandbox, looks for the tools
the agent needs, writes and reads back a 1 MiB file, tries an outbound
request (which must be blocked), and deletes the sandbox.

Under normal conditions, sandbox creation and deletion together take less
than 20 seconds. Creation may occasionally take several minutes; the preflight
shows the state while you wait. You can read Lab 1 meanwhile: it does not need
a sandbox.

A successful run looks like this (shortened):

```
 ✔ [ 1/12] Local environment  Python 3.12.0 (...), oci 2.192.0, openai 3.55.1, ...
 ✔ [ 5/12] Project            fraud-detective: ACTIVE, conversations 720 h, short-term memory (openai.gpt-oss-120b), sandboxes enabled, network MANAGED/DENY_ALL
 ✔ [ 7/12] Model              openai.gpt-... called get_utc_time, conversation continued on the server (4.4 s)
 ✔ [ 8/12] Sandbox            RUNNING in ... s (python-3.11, SMALL)
 ✔ [ 9/12] Runtime tools      python3 grep awk sed timeout unzip curl
 ✔ [10/12] File transfer      1 MiB written and read back intact (2.0 s)
 ✔ [11/12] Network isolation  outbound blocked in ... s (...)
 ✔ [12/12] Cleanup            test sandbox stopped and deleted

All checks passed. You are ready for Lab 1.
```

If the cleanup only warns that the sandbox is still stopping, the stop was
requested and the service is slow to finish it: delete the sandbox later
with `python -m fraud_detective.cleanup --delete` (see Lab 3, "Clean up").

You do not need to keep this sandbox: in Lab 3 the investigation command creates
its own, and can keep it for reuse. To leave the test sandbox running and
explore it now, add `--keep`: the preflight prints its id, and the sandbox
expires after 20 minutes (it then becomes `STOPPED`: delete it with
`python -m fraud_detective.cleanup --delete`).

### 6. Read AGENTS.md

`AGENTS.md` holds the rules Codex follows in this repository: which files it
must not change, the code style, the sandbox and security rules, the commands
it runs before saying it is done. Read it once: in the next labs you will
check that Codex followed it.

## Done when

- `python -m fraud_detective.preflight` ends with "All checks passed" (a cleanup
  warning is acceptable).
- You can explain why the project uses `DENY_ALL` and where secrets and
  configuration live.

## Troubleshooting

| Symptom | What to do |
|---------|------------|
| `Local environment` fails | The wrong Python is active: `conda activate ai-fraud-detective`, then `pip install -r requirements.txt`. |
| `No such option: --sandbox-config` when you create the project | The OCI CLI is too old. Activate the workshop environment and check that `oci --version` prints 3.96.3 or later; `which oci` shows which CLI runs. |
| `Configuration` fails | A key in `.env` or `config/settings.toml` is missing: the message names it. |
| `Project` fails with 404 | Check `project_id` and `region` in `config/settings.toml`. |
| `Network isolation` fails | The project was not created with `DENY_ALL`; create a new project (step 2). |
| `Sandbox` times out | The start is slower than `ready_timeout_seconds`: raise it in `config/settings.toml` and retry. |
