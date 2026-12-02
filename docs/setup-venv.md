# Set up the workshop with Python venv

Use this guide as an alternative to the Conda setup in the
[main README](../README.md). It takes you through the same preparation using
Python's built-in `venv` module. Run **one command at a time** and complete
each step before continuing.

The commands below use Bash or Zsh on macOS or Linux. On Windows, use WSL
and run the commands inside your Linux environment.

## Before you start

Have these ready:

- Python 3.11 or later installed. The labs were tested with 3.12, and the
  installation and the unit tests also with 3.14. If you have no suitable Python,
  the [uv setup guide](setup-uv.md) installs one for you.
- Git and Codex.
- Access to an OCI compartment where you can create Generative AI projects
  and sandboxes.
- OCI credentials configured in `~/.oci/config`. The OCI CLI 3.96.3 is
  installed in the virtual environment from `requirements.txt`.
- An OCI Generative AI API key, or an OpenAI API key for the model.

You need OCI for the sandboxes even if the model provider is OpenAI.
The [Lab 0 guide](../labs/lab0.md) explains the OCI prerequisites and project
settings in more detail.

## 1. Get the workshop files

Clone the repository. Skip this command if you already have a checkout:

```bash
git clone https://github.com/luigisaetta/ai-fraud-detective.git
```

Enter the repository directory, or open your existing checkout. Run all
subsequent setup commands from this directory:

```bash
cd ai-fraud-detective
```

## 2. Check the Python interpreter

Start in a terminal with no other virtual environment active. Check the
version of your Python:

```bash
python3 --version
```

Any version from `Python 3.11` up works, for example `Python 3.12.x` or
`Python 3.14.x`. If it prints an older version, check whether a newer one is
installed under its own name, for example `python3.12 --version`, and use
that name instead of `python3` in the next step. If none is 3.11 or later,
install a recent Python, or follow the [uv setup guide](setup-uv.md).

`venv` uses an existing Python installation; it does not install a Python
version for you.

## 3. Create the virtual environment

Create a local environment in `.venv`, with the Python you checked:

```bash
python3 -m venv .venv
```

This creates a directory for this project's Python environment and packages.
The repository already excludes `.venv/` from version control. Create the
environment once per checkout; you will activate it again in future sessions.

If Python reports that `venv` or `ensurepip` is unavailable, install your
operating system's venv package for the selected Python version, then retry.

## 4. Activate the environment

Activate `.venv` in your current terminal:

```bash
source .venv/bin/activate
```

Your prompt will usually show `(.venv)`. From this point, use `python` for
the commands in this guide and in the labs.

Check which interpreter the terminal will use:

```bash
python -c "import sys; print(sys.executable)"
```

The printed path should point to `.venv/bin/python` inside your checkout.
If it points elsewhere, activate the environment before installing packages
or running the labs.

## 5. Install the dependencies

Install the application packages and the test, formatting and lint tools
into the active environment:

```bash
python -m pip install -r requirements.txt -r requirements-dev.txt
```

Wait for the installation to finish successfully. Using `python -m pip`
ensures that packages are installed for the same interpreter you will use
to run the agent.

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
command before continuing. If the hint mentions Conda activation, use the
venv activation command from step 4 instead.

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
Keep `.venv` active while working through Labs 1–3. The `python` commands
in the guides work with this environment too.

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
