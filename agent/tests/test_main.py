import main


class FakeRouter:
    def __init__(self, response):
        self._response = response
        self.calls = []

    def handle(self, transcript, system_prompt, history):
        self.calls.append((transcript, system_prompt, history))
        return self._response


class FakeTTS:
    def __init__(self):
        self.spoken = []

    def speak(self, text, voice_id, cast_device):
        self.spoken.append((text, voice_id, cast_device))


def test_run_cycle_executes_actions_and_speaks(monkeypatch):
    response = {
        "speech": "A abrir o spotify.",
        "mood": "focused",
        "intensity": 0.5,
        "actions": [{"type": "launch_app", "args": {"app": "spotify"}}],
    }
    router = FakeRouter(response)
    tts = FakeTTS()
    executed = {}

    def fake_execute(actions):
        executed["actions"] = actions
        return [{"type": "launch_app", "success": True, "message": "ok"}]

    monkeypatch.setattr(main.pc_actions, "execute", fake_execute)

    result = main.run_cycle(router, "abre o spotify", [], tts, None, None)

    assert result["speech"] == "A abrir o spotify."
    assert result["action_results"][0]["success"] is True
    assert tts.spoken[0][0] == "A abrir o spotify."
    assert executed["actions"] == response["actions"]
    assert router.calls[0][0] == "abre o spotify"


def test_build_router_reads_config_and_env(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "fake-claude-key")
    monkeypatch.setenv("GEMINI_API_KEY", "fake-gemini-key")
    config = {
        "llm": {
            "default_provider": "claude",
            "claude": {"api_key_env": "ANTHROPIC_API_KEY", "model": "claude-sonnet-5"},
            "gemini": {"api_key_env": "GEMINI_API_KEY", "model": "gemini-3.5-flash"},
        }
    }

    router = main.build_router(config)

    assert router.active_provider == "claude"
    assert set(router._providers.keys()) == {"claude", "gemini"}
