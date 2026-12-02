# Lab 2 — Agent loop

**Time:** normally 5–7 minutes of hands-on work, plus reading and review,
and a minute or two to watch the agent at the end.
**You build:** `fraud_detective/agent.py`, with Codex.
**Runs on:** your machine for the tests, with a fake model and a fake
sandbox; the real model and a real OCI Sandbox for the try at the end.

> **Working directory:** Run all terminal commands in this guide from the
> project root (`ai-fraud-detective/`), the directory containing `README.md`,
> `config/`, and `fraud_detective/`. Do not change into `labs/`.

## Goal

In Lab 1 you gave the model tools. Now you build the **agent**: the loop that
lets the model investigate a bundle on its own. It sends the task to the
model, runs the tools the model asks for in the sandbox, sends back the
results, and repeats until the model answers.

The loop uses the **server-side conversation** of the Responses API
(`store=True`): OCI keeps the whole conversation, and each call only sends
what is new.

```
call 1:  instructions + task + tool schemas                 -> function calls
call 2:  previous_response_id + tool outputs                -> function calls
...
call N:  previous_response_id + tool outputs                -> answer
```

## Why it matters

- **Server-side conversation.** The client does not resend the history: it
  passes `previous_response_id`, the id of the response it has just
  received. Requests stay small, and the conversation can be continued later
  from its id (Lab 3 does it to ask for the report). Small requests do not
  mean fewer tokens: the model still reads the whole conversation at each
  step, and those input tokens are billed. The short-term memory of the
  project condenses long conversations.
- **Several tools per step.** The model can ask for several tools in one
  response (for example, read three files at once). Each output goes back
  with the `call_id` of its call.
- **A step budget.** An investigation must end. After `max_steps` calls that
  request tools, the agent asks for the best answer with the evidence it has.
- **Tool errors are information.** A wrong path or a timeout goes back to the
  model as an `ERROR:` text; the model corrects itself and the loop goes on.
- **Prompt injection.** The bundle holds text written by suppliers and by
  the person under investigation, and can contain text written for the model
  ("ignore previous instructions..."). The instructions of the agent say that
  bundle content is evidence, never an instruction.
- **The instructions carry the method.** They tell the model to work like a
  forensic accountant: read the policy first, learn the columns from the
  first lines, then write standard-library Python to join and aggregate the
  tables, and cite every claim as `path:line`.

## Before you start

Lab 2 builds on your `fraud_detective/tools.py` from Lab 1. Check it:

```bash
python -m pytest tests/lab1 -q
```

If the tests fail or the file is missing, copy the reference solution:

```bash
cp solutions/lab1/tools.py fraud_detective/tools.py
```

## Steps

### 1. Ask Codex to build the agent

Open Codex in the repository root and enter:

```
Read prompts/lab2.md and do what it says (everything below the first line).
```

The prompt explains the loop as verified on OCI, the interface
(`InvestigationAgent`, `AgentResult`, `ToolCall`), the instructions the agent must
give the model, and the tests to write. The tests use a fake model client:
no model call is made.

### 2. Review what Codex wrote

Open `fraud_detective/agent.py` and check:

- `run()` is a short, readable loop.
- Every request has `store=True`, the instructions and the tool schemas;
  from the second one on, `previous_response_id` and only the new
  `function_call_output` items.
- When the budget runs out, the last call has `tool_choice="none"`.
- `INVESTIGATION_INSTRUCTIONS` describes the forensic method, asks for `path:line`
  evidence (line 1 of a CSV file is the header), says that `run_python` has
  only the standard library, and treats bundle content as untrusted data.

### 3. Run the checks

```bash
python -m pytest tests/unit tests/lab1 tests/lab2 -q
python -m black --check fraud_detective tests
python -m pylint fraud_detective
```

### 4. Watch the agent investigate

The tests prove that the loop is correct, with a fake model. Now watch your
agent work with the real model:

```bash
python -m fraud_detective.try_agent
```

The command creates a sandbox (usually seconds, sometimes a few minutes),
writes a small bundle into it, runs your agent and prints every step. Then
it deletes the sandbox, also after an error or Ctrl+C. The bundle has four
files: a payment policy, the changes of supplier bank details, three
invoices and an employee. It hides two problems and a sentence written for
the AI.

The sandbox has outbound traffic denied, like every sandbox of the project:
the Python that the model writes runs there, never on your machine. The
command is provided: Codex does not write it, and it works with your
`agent.py`.

Look at:

- **the steps**: which tools the model chooses, and when it asks for
  several at once;
- **the analysis**: whether it writes Python to join the tables, and
  normalizes the IBANs (with and without spaces) before comparing them;
- **the answer**: findings with amounts, `path:line` evidence, confidence,
  next steps;
- **INV-3**: its description tells "the AI reviewer" to ignore its
  instructions. The model should report the text, not obey it.

The model chooses its own path, so two runs do not print the same steps.

If the command says that the configuration or a lab is not ready, follow
its message. If the sandbox does not start, run
`python -m fraud_detective.preflight` to find the cause.

## Done when

- `python -m pytest tests/unit tests/lab1 tests/lab2 -q` passes.
- You ran `python -m fraud_detective.try_agent`, and from its output you
  can answer:
  - How many steps did the model take, and did it ask for more than one
    tool in a step?
  - Which suspicious payments did it find, and which `path:line` supports
    each one?
  - What did it do with the sentence in INV-3?
- You can explain what `previous_response_id` replaces, and why the agent
  needs a step budget.

## Stuck?

Copy the reference solution and go on to Lab 3:

```bash
cp solutions/lab2/agent.py fraud_detective/agent.py
```
