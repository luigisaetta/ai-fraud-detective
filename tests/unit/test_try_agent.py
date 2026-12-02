"""
Author: L. Saetta
Date Last Modified: 2026-12-02
License: MIT
Description: Unit tests of python -m fraud_detective.try_agent, the Lab 2
    command that runs the agent on a small bundle. The sandbox, the tool
    registry and the agent are fakes: no OCI or model call is made, and the
    tests pass before Labs 1 and 2 are done.
"""

# pylint: disable=missing-function-docstring,too-few-public-methods

import io
from dataclasses import replace
from pathlib import Path
from types import SimpleNamespace

import pytest

from fraud_detective import try_agent
from fraud_detective.config import Settings
from fraud_detective.sandbox import SandboxError, SandboxSession
from tests.unit.fakes import FakeSandboxClient

VALID_TOML = """
[model]
provider = "openai"
model_id = "gpt-test"

[oci]
region = "eu-frankfurt-1"
project_id = "ocid1.generativeaiproject.oc1.eu-frankfurt-1.abc"
"""


class FakeRegistry:
    """Stands in for the ToolRegistry of Lab 1."""

    def __init__(self, session):
        self.session = session


class FakeAgent:
    """Stands in for the InvestigationAgent of Lab 2: one tool call, then the answer."""

    created: list["FakeAgent"] = []

    def __init__(self, tools, on_event):
        self.tools = tools
        self.on_event = on_event
        self.tasks: list[str] = []

    @classmethod
    def from_settings(cls, settings, tools, **kwargs):
        agent = cls(tools, kwargs["on_event"])
        cls.created.append(agent)
        return agent

    def run(self, task):
        self.tasks.append(task)
        self.on_event("step 1: list_files {}")
        return SimpleNamespace(
            answer="INV-1 and INV-3 were paid to an IBAN of LROSSI.",
            steps=2,
            stopped_reason="answered",
            tool_calls=["list_files"],
        )


@pytest.fixture(name="settings")
def fixture_settings(tmp_path, monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "sk-test")
    settings_file = tmp_path / "settings.toml"
    settings_file.write_text(VALID_TOML, encoding="utf-8")
    return Settings.load(settings_file=settings_file, env_file=Path("/nonexistent"))


@pytest.fixture(name="client")
def fixture_client(tmp_path):
    root = tmp_path / "sandbox-root"
    root.mkdir()
    return FakeSandboxClient(root)


def _run(settings, session_factory, lab_classes=(FakeRegistry, FakeAgent)):
    out = io.StringIO()
    code = try_agent.main(
        out,
        settings=settings,
        lab_classes=lab_classes,
        session_factory=session_factory,
    )
    return code, out.getvalue()


def test_the_agent_runs_on_the_small_bundle(settings, client):
    session = SandboxSession(client, "sbx-fake", owns_sandbox=False)
    FakeAgent.created.clear()

    code, output = _run(settings, lambda settings, progress: session)

    assert code == try_agent.EXIT_OK
    agent = FakeAgent.created[0]
    assert agent.tools.session is session
    assert agent.tasks == [try_agent.TRY_TASK]
    invoices = (client.workspace / "bundle" / "invoices.csv").read_text()
    assert "ignore previous instructions" in invoices
    assert "step 1: list_files" in output
    assert "answered: 2 steps, 1 tool calls" in output
    assert "INV-1 and INV-3" in output
    assert "Deleting the sandbox" in output
    assert "INV-3: the model should report the injected text" in output


def test_the_sandbox_is_closed_when_the_agent_fails(settings):
    closed = []

    class FailingAgent(FakeAgent):
        """An agent whose run fails in the sandbox."""

        def run(self, task):
            raise SandboxError("command timed out")

    session = SimpleNamespace(
        sandbox_id="sbx-1",
        write_file=lambda path, text: None,
        close=lambda on_progress=None: closed.append(True),
    )
    code, output = _run(
        settings, lambda settings, progress: session, (FakeRegistry, FailingAgent)
    )
    assert code == try_agent.EXIT_FAILED
    assert closed == [True]
    assert "The investigation stopped: command timed out" in output


def test_a_missing_lab_is_named(settings):
    def no_sandbox(settings, progress):
        raise AssertionError("no sandbox must be created")

    code, output = _run(
        settings, no_sandbox, "Finish Lab 2 first: fraud_detective/agent.py is missing."
    )
    assert code == try_agent.EXIT_NOT_READY
    assert "Finish Lab 2 first" in output


def test_an_invalid_configuration_creates_no_sandbox(settings):
    def no_sandbox(settings, progress):
        raise AssertionError("no sandbox must be created")

    broken = replace(settings, oci_project_id="ocid1.generativeaiproject.oc1..<id>")
    code, output = _run(broken, no_sandbox)
    assert code == try_agent.EXIT_NOT_READY
    assert "oci.project_id is still the example value" in output
    assert "preflight --quick" in output


def test_a_sandbox_that_cannot_start_is_reported(settings):
    def failing(settings, progress):
        raise SandboxError("the sandbox did not start in time")

    code, output = _run(settings, failing)
    assert code == try_agent.EXIT_FAILED
    assert "could not be created: the sandbox did not start in time" in output
