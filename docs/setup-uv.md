# Set up the workshop with uv

Use this guide as an alternative to the Conda setup in the
[main README](../README.md). It takes you through the same preparation with
[uv](https://docs.astral.sh/uv/), a fast installer for Python and its
packages. **You do not need to know uv**: the guide explains each command.
Run **one command at a time** and complete each step before continuing.

The commands below use Bash or Zsh on macOS or Linux. On Windows, use WSL
and run the commands inside your Linux environment.

## What uv does here

uv replaces three tools that you would otherwise use separately:

- it **installs Python 3.12** if your machine does not have it;
- it **creates the virtual environment** in a `.venv` folder inside the
  checkout, as `python -m venv` does;
- it **installs the packages** from `requirements.txt`, as `pip` does, but
  much faster.

The result is an ordinary virtual environment. After the setup, you activate
it and run the usual `python` commands of the labs: nothing in the labs
changes.

## Before you start

Have these ready:

- Git and Codex. You do not need Conda, nor Python already installed.
- Access to an OCI compartment where you can create Generative AI projects
  and sandboxes.
- OCI credentials configured in `~/.oci/config`. The OCI CLI 3.96.3 is
  installed in the virtual environment from `requirements.txt`.
- An OCI Generative AI API key, or an OpenAI API key for the model.

You need OCI for the sandboxes even if the model provider is OpenAI.
The [Lab 0 guide](../labs/lab0.md) explains the OCI prerequisites and project
settings in more detail.

## 1. Install uv

Skip this step if `uv --version` already prints a version.

Install uv with the official installer. It downloads uv into
`~/.local/bin` and needs no administrator rights:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

If you use Homebrew on macOS, you can run `brew install uv` instead.

The installer adds `~/.local/bin` to your `PATH`, but only for new
terminals. Close the terminal and open a new one, then check that uv is
available:

```bash
uv --version
```

You should see `uv` followed by a version number. If the shell answers
`command not found: uv`, open another new terminal; if it still fails, see
[Troubleshooting](#troubleshooting).

## 2. Get the workshop files

Clone the repository. Skip this command if you already have a checkout:

```bash
git clone https://github.com/luigisaetta/ai-fraud-detective.git
```

Enter the repository directory, or open your existing checkout. Run all
subsequent setup commands from this directory:

```bash
cd ai-fraud-detective
```

## 3. Create the virtual environment

Start in a terminal with no other environment active: if the prompt starts
with `(base)` or another name in brackets, run `conda deactivate` or
`deactivate` first.

Create the environment in `.venv`, with Python 3.12:

```bash
uv venv --python 3.12 --seed
```

What the options do:

- `--python 3.12` uses Python 3.12. If uv does not find it on your machine,
  it downloads it: this happens once, and takes a few seconds.
- `--seed` also installs `pip` in the environment. uv does not need it, but
  some messages of the preflight and `AGENTS.md`, the instructions for Codex,
  use `pip install`: with `--seed` those commands work too.

The command prints the Python version it used and ends with
`Activate with: source .venv/bin/activate`. The repository already excludes
`.venv/` from version control. Create the environment once per checkout.

If a `.venv` folder already exists, for example from the
[venv guide](setup-venv.md), you do not need a new one: skip this step and
reuse it, as long as its Python is 3.11 or later. Step 4 shows which one.

## 4. Activate the environment

Activate `.venv` in your current terminal:

```bash
source .venv/bin/activate
```

Your prompt will usually show `(ai-fraud-detective)` or `(.venv)`. From this
point, use `python` for the commands in this guide and in the labs.

Check which interpreter the terminal will use:

```bash
python -c "import sys; print(sys.version); print(sys.executable)"
```

The first line should start with `3.12`, or with the version of the
`.venv` you reused (3.11 or later), and the path should point to
`.venv/bin/python` inside your checkout. If it points elsewhere, activate
the environment again before continuing.

## 5. Install the dependencies

Install the application packages and the test, formatting and lint tools
into the environment:

```bash
uv pip install -r requirements.txt -r requirements-dev.txt
```

`uv pip install` works like `pip install`: it reads the same files and
installs into `.venv`. It usually finishes in a few seconds and ends with a
list of the installed packages, each one preceded by `+`.

`requirements.txt` also installs the OCI CLI. Check that this terminal uses
it:

```bash
oci --version
```

It must print 3.96.3 or later. If it prints an older version, another CLI
comes first in your `PATH` (`which oci` shows it): with it, creating the
project fails with `No such option: --sandbox-config`. Activate the virtual
environment again, or remove the old CLI.

## 6. Create the OCI Generative AI project

The project holds the conversations and sandboxes used by the agent. The
configuration files below enable server-side conversations, short-term
memory and sandboxes with outbound traffic denied.

Replace `YOUR_COMPARTMENT_OCID` with your compartment OCID, then run this
single command. The backslashes continue it across lines:

```bash
oci generative-ai generative-ai-project create \
  --compartment-id YOUR_COMPARTMENT_OCID \
  --display-name fraud-detective \
  --conversation-config file://config/project-conversation.json \
  --short-term-memory-optimization-config file://config/project-short-term-memory.json \
  --sandbox-config file://config/sandbox-project-deny-all.json
```

Save the **project OCID** returned by the command. You will put it in the
configuration file in the next step.

You can also create the project in the OCI Console using
[Lab 0, step 2](../labs/lab0.md#2-create-the-generative-ai-project). If you
already have a project, check that it has the settings described there
before reusing it.

## 7. Configure the API key and the agent

Create your local secrets file from the example. Skip this command if
`.env` already exists, so you preserve your existing credentials:

```bash
cp .env.example .env
```

Open `.env` in your editor and set `OCI_GENAI_API_KEY`, or `OPENAI_API_KEY`
if you use OpenAI for the model. Never commit this file.

The two similarly named paths serve different purposes: `.venv/` contains
the Python environment, while `.env` contains your API keys.

Open `config/settings.toml` and fill in the configuration:

| Section | What to set | Example |
|---------|-------------|---------|
| `[model]` | `provider` (`oci` or `openai`) and `model_id` | `provider = "openai"`, `model_id = "gpt-6.1-sol"`; on OCI: `provider = "oci"`, `model_id = "openai.gpt-6.1-sol"` |
| `[oci]` | `region`, your `project_id`, and the OCI SDK `profile` and `auth` | `region = "eu-frankfurt-1"`, `project_id = "ocid1.generativeaiproject.oc1.eu-frankfurt-1.<unique-id>"`, `profile = "DEFAULT"`, `auth = "api_key"` |
| `[sandbox]` | Keep the workshop defaults to start with | `runtime = "python-3.11"`, `shape = "SMALL"`, `lifetime_minutes = 60` |

The OCI region and credential profile must match the project you will use.
See [Lab 0, step 3](../labs/lab0.md#3-configure-the-agent) for more context.

## 8. Check the configuration and model

With `.venv` active, run the quick preflight. It checks the local environment,
configuration, OCI credentials, project, permissions and model tool calling.
It calls the model but **does not create a sandbox**:

```bash
python -m fraud_detective.preflight --quick
```

If a check fails, follow the printed hint, fix the problem and rerun this
command before continuing. When a hint says `pip install`, you can run it
as written, or put `uv` in front of it.

## 9. Check the sandbox

Run the full preflight to create a test sandbox, check its tools and file
transfer, verify network isolation, and clean it up:

```bash
python -m fraud_detective.preflight
```

Under normal conditions, sandbox creation and deletion together take less
than 20 seconds. Creation may occasionally take several minutes; the preflight
shows progress while you wait. Continue when the checks pass.

A warning that the sandbox is still stopping is acceptable. Delete it later
with `python -m fraud_detective.cleanup --delete`.

## 10. Continue with the labs

Read [AGENTS.md](../AGENTS.md), then start with the [Lab 1 guide](../labs/lab1.md).
Keep `.venv` active while working through Labs 1–3. Where the labs show
`conda activate ai-fraud-detective`, run `source .venv/bin/activate`
instead; every `python` command works as written.

After completing Lab 1, run its acceptance tests and the infrastructure tests:

```bash
python -m pytest tests/unit tests/lab1 -q
```

These tests use fakes and make no OCI or model calls. Use each subsequent
lab's test command as you progress. The
[main README](../README.md#run-your-finished-agent) explains how to run the
finished agent after Lab 3.

## Return to the workshop in a new terminal

First, enter your checkout. Replace `/path/to/ai-fraud-detective`
with its actual location on your machine:

```bash
cd /path/to/ai-fraud-detective
```

Activate the existing environment again:

```bash
source .venv/bin/activate
```

You can now continue with the lab commands. You do not need to recreate
the environment or reinstall its packages for each session.

When you finish working in this terminal, leave the environment with:

```bash
deactivate
```

Deactivation changes your local shell's Python environment. Follow the
[Lab 3 cleanup instructions](../labs/lab3.md#6-clean-up) to clean up any
sandbox you chose to keep.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `command not found: uv` after the installation | Open a new terminal. If it still fails, run `source $HOME/.local/bin/env` and check again; if your shell is not Bash or Zsh, add `~/.local/bin` to your `PATH`. |
| `curl` or `uv venv` fails with a certificate error behind a corporate proxy | Set `export UV_NATIVE_TLS=1`, so that uv uses the certificates of your operating system, then retry. If you use a proxy, also set `HTTPS_PROXY`. |
| `uv venv` cannot download Python | Install Python 3.12 another way (python.org, Homebrew or your Linux packages), then rerun `uv venv --python 3.12 --seed`: uv uses the Python it finds. |
| `No module named pip` | The environment was created without `--seed`. Use `uv pip install …`, or create the environment again with `--seed`. |
| `python` is older than 3.11, or is not in `.venv` | The environment is not active: `source .venv/bin/activate`. |
| `oci --version` prints a version older than 3.96.3 | Another OCI CLI comes first in `PATH`: activate `.venv` again, or remove the old CLI. |
