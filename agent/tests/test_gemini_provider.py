import json

from brain.providers.gemini_provider import GeminiProvider


class FakeGeminiResponse:
    def __init__(self, text):
        self.text = text


class FakeGeminiModels:
    def __init__(self, replies):
        self._replies = list(replies)
        self.calls = []

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        return FakeGeminiResponse(self._replies.pop(0))


class FakeGeminiClient:
    def __init__(self, replies):
        self.models = FakeGeminiModels(replies)


def test_generate_returns_valid_contract_first_try():
    valid = json.dumps({"speech": "Olá.", "mood": "neutral", "intensity": 0.3, "actions": []})
    client = FakeGeminiClient([valid])
    provider = GeminiProvider(api_key="x", model="gemini-3.5-flash", client=client)

    result = provider.generate("system", [{"role": "user", "content": "oi"}])

    assert result["speech"] == "Olá."
    assert len(client.models.calls) == 1


def test_generate_retries_once_on_invalid_json():
    valid = json.dumps({"speech": "Certo.", "mood": "focused", "intensity": 0.6, "actions": []})
    client = FakeGeminiClient(["isto não é json", valid])
    provider = GeminiProvider(api_key="x", model="gemini-3.5-flash", client=client)

    result = provider.generate("system", [{"role": "user", "content": "oi"}])

    assert result["speech"] == "Certo."
    assert len(client.models.calls) == 2


def test_generate_falls_back_to_alert_after_two_failures():
    client = FakeGeminiClient(["lixo", "ainda lixo"])
    provider = GeminiProvider(api_key="x", model="gemini-3.5-flash", client=client)

    result = provider.generate("system", [{"role": "user", "content": "oi"}])

    assert result["mood"] == "alert"
    assert result["actions"] == []
