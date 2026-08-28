import re

from .providers.base_provider import BaseProvider

SWITCH_TO_GEMINI = re.compile(r"muda(?:r)? para o gemini|usa(?:r)? o gemini")
SWITCH_TO_CLAUDE = re.compile(r"muda(?:r)? para o claude|usa(?:r)? o claude")

SWITCH_CONFIRMATIONS = {
    "gemini": {"speech": "Passei a usar o Gemini, Bilionário.", "mood": "neutral", "intensity": 0.3, "actions": []},
    "claude": {"speech": "Passei a usar o Claude, Bilionário.", "mood": "neutral", "intensity": 0.3, "actions": []},
}


def is_switch_command(transcript: str) -> bool:
    t = transcript.lower()
    return bool(SWITCH_TO_GEMINI.search(t) or SWITCH_TO_CLAUDE.search(t))


def resolve_provider(transcript: str, current_provider: str) -> str:
    t = transcript.lower()
    if SWITCH_TO_GEMINI.search(t):
        return "gemini"
    if SWITCH_TO_CLAUDE.search(t):
        return "claude"
    return current_provider


class LLMRouter:
    def __init__(self, providers: dict[str, BaseProvider], default_provider: str):
        self._providers = providers
        self.active_provider = default_provider

    def handle(self, transcript: str, system_prompt: str, history: list[dict]) -> dict:
        if is_switch_command(transcript):
            self.active_provider = resolve_provider(transcript, self.active_provider)
            return SWITCH_CONFIRMATIONS[self.active_provider]
        provider = self._providers[self.active_provider]
        return provider.generate(system_prompt, history)
