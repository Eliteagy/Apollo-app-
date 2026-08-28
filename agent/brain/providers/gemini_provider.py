import json

from google import genai
from google.genai import types

from .base_provider import BaseProvider, validate_contract, alert_fallback, ContractError

RETRY_INSTRUCTION = (
    "A tua última resposta não era um JSON válido. "
    "Responde apenas com JSON válido, sem texto à volta."
)


class GeminiProvider(BaseProvider):
    def __init__(self, api_key: str, model: str, client=None):
        self.model = model
        self._client = client or genai.Client(api_key=api_key)

    def _call(self, system_prompt: str, history: list[dict]) -> str:
        contents = "\n".join(f"{turn['role']}: {turn['content']}" for turn in history)
        response = self._client.models.generate_content(
            model=self.model,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                response_mime_type="application/json",
            ),
        )
        return response.text

    def generate(self, system_prompt: str, history: list[dict]) -> dict:
        raw = self._call(system_prompt, history)
        try:
            return validate_contract(json.loads(raw))
        except (json.JSONDecodeError, ContractError):
            pass

        retry_history = history + [{"role": "user", "content": RETRY_INSTRUCTION}]
        raw_retry = self._call(system_prompt, retry_history)
        try:
            return validate_contract(json.loads(raw_retry))
        except (json.JSONDecodeError, ContractError):
            return alert_fallback("Tive um problema a gerar uma resposta válida, Bilionário.")
