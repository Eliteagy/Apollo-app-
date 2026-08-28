import json

from anthropic import Anthropic

from .base_provider import BaseProvider, validate_contract, alert_fallback, ContractError

RETRY_INSTRUCTION = (
    "A tua última resposta não era um JSON válido. "
    "Responde apenas com JSON válido, sem texto à volta."
)


class ClaudeProvider(BaseProvider):
    def __init__(self, api_key: str, model: str, client=None):
        self.model = model
        self._client = client or Anthropic(api_key=api_key)

    def _call(self, system_prompt: str, history: list[dict]) -> str:
        response = self._client.messages.create(
            model=self.model,
            max_tokens=1024,
            system=system_prompt,
            messages=history,
        )
        return "".join(block.text for block in response.content if block.type == "text")

    def generate(self, system_prompt: str, history: list[dict]) -> dict:
        raw = self._call(system_prompt, history)
        try:
            return validate_contract(json.loads(raw))
        except (json.JSONDecodeError, ContractError):
            pass

        retry_history = history + [
            {"role": "assistant", "content": raw},
            {"role": "user", "content": RETRY_INSTRUCTION},
        ]
        raw_retry = self._call(system_prompt, retry_history)
        try:
            return validate_contract(json.loads(raw_retry))
        except (json.JSONDecodeError, ContractError):
            return alert_fallback("Tive um problema a gerar uma resposta válida, Bilionário.")
