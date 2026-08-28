import json

from brain.providers.claude_provider import ClaudeProvider


class FakeBlock:
    def __init__(self, text):
        self.type = "text"
        self.text = text


class FakeResponse:
    def __init__(self, text):
        self.content = [FakeBlock(text)]


class FakeMessages:
    def __init__(self, replies):
        self._replies = list(replies)
        self.calls = []

    def create(self, **kwargs):
        self.calls.append(kwargs)
        return FakeResponse(self._replies.pop(0))


class FakeClient:
    def __init__(self, replies):
        self.messages = FakeMessages(replies)


def test_generate_returns_valid_contract_first_try():
    valid = json.dumps({"speech": "Olá.", "mood": "neutral", "intensity": 0.3, "actions": []})
    client = FakeClient([valid])
    provider = ClaudeProvider(api_key="x", model="claude-sonnet-5", client=client)

    result = provider.generate("system", [{"role": "user", "content": "oi"}])

    assert result["speech"] == "Olá."
    assert len(client.messages.calls) == 1


def test_generate_retries_once_on_invalid_json():
    valid = json.dumps({"speech": "Certo.", "mood": "focused", "intensity": 0.6, "actions": []})
    client = FakeClient(["isto não é json", valid])
    provider = ClaudeProvider(api_key="x", model="claude-sonnet-5", client=client)

    result = provider.generate("system", [{"role": "user", "content": "oi"}])

    assert result["speech"] == "Certo."
    assert len(client.messages.calls) == 2


def test_generate_falls_back_to_alert_after_two_failures():
    client = FakeClient(["lixo", "ainda lixo"])
    provider = ClaudeProvider(api_key="x", model="claude-sonnet-5", client=client)

    result = provider.generate("system", [{"role": "user", "content": "oi"}])

    assert result["mood"] == "alert"
    assert result["actions"] == []
