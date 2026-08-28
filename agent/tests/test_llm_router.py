from brain.llm_router import resolve_provider, LLMRouter
from brain.providers.base_provider import BaseProvider


def test_resolve_provider_switches_to_gemini():
    assert resolve_provider("Apollo, muda para o Gemini", "claude") == "gemini"


def test_resolve_provider_switches_to_claude():
    assert resolve_provider("usa o Claude a partir de agora", "gemini") == "claude"


def test_resolve_provider_keeps_current_when_no_switch():
    assert resolve_provider("que horas são", "claude") == "claude"


class FakeProvider(BaseProvider):
    def __init__(self, response):
        self._response = response
        self.calls = 0

    def generate(self, system_prompt, history):
        self.calls += 1
        return self._response


def test_router_switch_command_does_not_call_any_provider():
    claude = FakeProvider({"speech": "x", "mood": "neutral", "intensity": 0.1, "actions": []})
    gemini = FakeProvider({"speech": "y", "mood": "neutral", "intensity": 0.1, "actions": []})
    router = LLMRouter({"claude": claude, "gemini": gemini}, default_provider="claude")

    result = router.handle("Apollo, muda para o gemini", "system", [])

    assert result["mood"] == "neutral"
    assert claude.calls == 0
    assert gemini.calls == 0
    assert router.active_provider == "gemini"


def test_router_normal_command_calls_active_provider():
    claude = FakeProvider({"speech": "resposta claude", "mood": "focused", "intensity": 0.4, "actions": []})
    gemini = FakeProvider({"speech": "resposta gemini", "mood": "focused", "intensity": 0.4, "actions": []})
    router = LLMRouter({"claude": claude, "gemini": gemini}, default_provider="claude")

    result = router.handle("que horas são", "system", [])

    assert result["speech"] == "resposta claude"
    assert claude.calls == 1
    assert gemini.calls == 0
