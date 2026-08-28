from abc import ABC, abstractmethod

VALID_ACTION_TYPES = {
    "launch_app", "search_web", "volume", "media_key",
    "screenshot", "clipboard_write", "clipboard_read", "power", "shell",
}


class ContractError(ValueError):
    pass


def validate_contract(data: dict) -> dict:
    if not isinstance(data, dict):
        raise ContractError("resposta não é um objeto JSON")
    if not isinstance(data.get("speech"), str) or not data["speech"].strip():
        raise ContractError("campo 'speech' em falta ou vazio")
    if not isinstance(data.get("mood"), str) or not data["mood"]:
        raise ContractError("campo 'mood' em falta")

    intensity = data.get("intensity")
    if not isinstance(intensity, (int, float)) or not (0.0 <= float(intensity) <= 1.0):
        raise ContractError("campo 'intensity' tem de ser um número entre 0.0 e 1.0")

    actions = data.get("actions")
    if not isinstance(actions, list):
        raise ContractError("campo 'actions' tem de ser uma lista")
    for action in actions:
        if not isinstance(action, dict) or "type" not in action:
            raise ContractError(f"action inválida: {action!r}")
        if action["type"] not in VALID_ACTION_TYPES:
            raise ContractError(f"tipo de action desconhecido: {action['type']!r}")

    return {
        "speech": data["speech"],
        "mood": data["mood"],
        "intensity": float(intensity),
        "actions": actions,
    }


def alert_fallback(message: str) -> dict:
    return {"speech": message, "mood": "alert", "intensity": 0.5, "actions": []}


class BaseProvider(ABC):
    @abstractmethod
    def generate(self, system_prompt: str, history: list[dict]) -> dict:
        """Devolve sempre o contrato {speech, mood, intensity, actions}."""
        raise NotImplementedError
