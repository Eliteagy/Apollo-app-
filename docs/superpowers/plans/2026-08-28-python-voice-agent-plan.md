# Apollo Python Voice Agent (Claude/Gemini router) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone Python voice agent (`agent/`) that listens for the wake word "Apollo", routes each command to Claude or Gemini (switchable by voice), enforces a `{speech, mood, intensity, actions}` JSON contract, executes local PC actions, speaks the response (locally or cast to a Google Home/Nest on the LAN), and reflects mood in a small native window.

**Architecture:** A layered pipeline — `stt_engine` (wake word + transcription) → `brain/llm_router` (provider selection + contract enforcement) → `pc_actions` (side effects) → `tts_engine` + `cast_bridge` (output) → `apollo-ui.html` via `pywebview` (visual feedback) — orchestrated by `main.py`. Every I/O-bound piece (audio, network, subprocess, Windows APIs) is wrapped behind a small function/class with pure, dependency-injectable logic extracted alongside it, so the decision logic is unit-testable without real hardware, network, or OS access.

**Tech Stack:** Python 3.11+, `anthropic`, `google-genai`, `faster-whisper`, `sounddevice`, `numpy`, `pyttsx3`, `pychromecast`, `pycaw`, `keyboard`, `mss`, `pyperclip`, `pywebview`, `PyYAML`, `python-dotenv`, `requests`, `pytest`.

**Spec:** `docs/superpowers/specs/2026-08-28-python-voice-agent-design.md`

## Global Constraints

- All code lives under `agent/`, isolated from the existing React/Electron app — no imports either direction.
- API keys (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) only ever come from environment variables (`agent/.env`, loaded via `python-dotenv`) — never hardcoded, never written into `config.yaml`. `.env` is already covered by the root `.gitignore`'s `.env` rule (matches at any depth); do not commit it.
- JSON contract from any provider: on parse/validation failure, retry once with an explicit "respond with valid JSON only" instruction; on a second failure return `{"speech": "<PT warning>", "mood": "alert", "intensity": 0.5, "actions": []}` and do not execute any actions.
- `actions` vocabulary is fixed to exactly: `launch_app`, `search_web`, `volume`, `media_key`, `screenshot`, `clipboard_write`, `clipboard_read`, `power`, `shell`. `shell` and `power` execute without extra confirmation (accepted risk, matches the existing Electron app's `executeIntent`).
- STT fallback threshold: local Whisper result is considered unreliable (triggers Gemini fallback) when the transcript is empty after `.strip()`, OR the mean `avg_logprob` across segments is below `-1.0`.
- `main.py` talks to `apollo-ui.html` via `pywebview` in the same process (`window.evaluate_js(...)`) — no HTTP/WebSocket server for the UI.
- `voice.provider` / `voice.voice_id` in `config.yaml` stay as placeholders (`"TBD"` / `"PLACEHOLDER"`); default TTS engine is `pyttsx3`.
- Google Home/Nest integration is local-network Google Cast discovery (`pychromecast`) — no OAuth, no Google Cloud console setup.
- Every module: business/decision logic must be extracted into functions/classes that accept plain data or injected fakes, so tests never need a real microphone, speaker, network, or Windows API call.

---

## Task 1: Project scaffolding — config, secrets, requirements, test harness

**Files:**
- Create: `agent/requirements.txt`
- Create: `agent/config.yaml`
- Create: `agent/.env.example`
- Create: `agent/pytest.ini`
- Create: `agent/config_loader.py`
- Create: `agent/tests/__init__.py`
- Test: `agent/tests/test_config_loader.py`

**Interfaces:**
- Produces: `load_config(path: Path | None = None) -> dict`, `get_env(key: str) -> str` (raises `RuntimeError` if missing) — every later module imports these from `config_loader`.

- [ ] **Step 1: Create the folder and non-code files**

```bash
mkdir -p "agent/tests"
```

`agent/requirements.txt`:
```
anthropic>=0.40.0
google-genai>=0.3.0
faster-whisper>=1.0.0
sounddevice>=0.4.6
numpy>=1.26.0
pyttsx3>=2.90
pychromecast>=14.0.0
pycaw>=20230407
comtypes>=1.2.0
keyboard>=0.13.5
mss>=9.0.1
pyperclip>=1.8.2
pywebview>=5.0
PyYAML>=6.0
python-dotenv>=1.0.0
requests>=2.31.0
pytest>=8.0.0
```

`agent/config.yaml`:
```yaml
llm:
  default_provider: "claude"
  claude:
    api_key_env: "ANTHROPIC_API_KEY"
    model: "claude-sonnet-5"
  gemini:
    api_key_env: "GEMINI_API_KEY"
    model: "gemini-3.5-flash"   # confirmar modelo atual antes de correr — Google descontinua com frequência

stt:
  wake_word: "apollo"
  whisper_model_wakeword: "tiny"
  whisper_model_command: "base"
  fallback_provider: "gemini"   # usa a mesma GEMINI_API_KEY se o Whisper local falhar

voice:
  provider: "TBD"
  voice_id: "PLACEHOLDER"

tts:
  engine: "pyttsx3"

cast:
  enabled: true
  name_hint: "nest mini"
```

`agent/.env.example`:
```
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
```

`agent/pytest.ini`:
```ini
[pytest]
pythonpath = .
```

`agent/tests/__init__.py`: empty file.

- [ ] **Step 2: Write `config_loader.py`**

```python
# agent/config_loader.py
import os
from pathlib import Path

import yaml
from dotenv import load_dotenv

AGENT_DIR = Path(__file__).resolve().parent
load_dotenv(AGENT_DIR / ".env")


def load_config(path: Path | None = None) -> dict:
    config_path = path or (AGENT_DIR / "config.yaml")
    with open(config_path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)


def get_env(key: str) -> str:
    value = os.environ.get(key)
    if not value:
        raise RuntimeError(f"Variável de ambiente obrigatória em falta: {key}")
    return value
```

- [ ] **Step 3: Write the failing tests**

```python
# agent/tests/test_config_loader.py
import pytest

from config_loader import load_config, get_env


def test_load_config_reads_yaml(tmp_path):
    config_file = tmp_path / "config.yaml"
    config_file.write_text("llm:\n  default_provider: claude\n", encoding="utf-8")
    config = load_config(config_file)
    assert config["llm"]["default_provider"] == "claude"


def test_get_env_raises_when_missing(monkeypatch):
    monkeypatch.delenv("SOME_MISSING_KEY", raising=False)
    with pytest.raises(RuntimeError):
        get_env("SOME_MISSING_KEY")


def test_get_env_returns_value(monkeypatch):
    monkeypatch.setenv("SOME_KEY", "abc123")
    assert get_env("SOME_KEY") == "abc123"
```

- [ ] **Step 4: Create venv, install deps, run tests**

```bash
cd agent
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\pytest tests/test_config_loader.py -v
```
Expected: all 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/requirements.txt agent/config.yaml agent/.env.example agent/pytest.ini agent/config_loader.py agent/tests/__init__.py agent/tests/test_config_loader.py
git commit -m "feat(agent): scaffold Python voice agent project + config loader"
```

---

## Task 2: `BaseProvider` interface and JSON contract validation

**Files:**
- Create: `agent/brain/__init__.py`
- Create: `agent/brain/providers/__init__.py`
- Create: `agent/brain/providers/base_provider.py`
- Test: `agent/tests/test_base_provider.py`

**Interfaces:**
- Produces: `BaseProvider` (ABC with `generate(system_prompt: str, history: list[dict]) -> dict`), `validate_contract(data: dict) -> dict` (raises `ContractError`), `alert_fallback(message: str) -> dict`, `ContractError`, `VALID_ACTION_TYPES: set[str]` — used by every provider and by `llm_router`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_base_provider.py
import pytest

from brain.providers.base_provider import validate_contract, alert_fallback, ContractError


def test_validate_contract_accepts_valid_payload():
    payload = {"speech": "Olá.", "mood": "neutral", "intensity": 0.4, "actions": []}
    result = validate_contract(payload)
    assert result["speech"] == "Olá."
    assert result["intensity"] == 0.4


def test_validate_contract_rejects_missing_speech():
    with pytest.raises(ContractError):
        validate_contract({"mood": "neutral", "intensity": 0.4, "actions": []})


def test_validate_contract_rejects_bad_intensity():
    with pytest.raises(ContractError):
        validate_contract({"speech": "x", "mood": "neutral", "intensity": 2.0, "actions": []})


def test_validate_contract_rejects_non_list_actions():
    with pytest.raises(ContractError):
        validate_contract({"speech": "x", "mood": "neutral", "intensity": 0.1, "actions": "nope"})


def test_validate_contract_rejects_unknown_action_type():
    payload = {"speech": "x", "mood": "neutral", "intensity": 0.1, "actions": [{"type": "nuke"}]}
    with pytest.raises(ContractError):
        validate_contract(payload)


def test_alert_fallback_shape():
    result = alert_fallback("houve um problema")
    assert result["mood"] == "alert"
    assert result["actions"] == []
    assert result["speech"] == "houve um problema"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_base_provider.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'brain'`.

- [ ] **Step 3: Implement**

`agent/brain/__init__.py`: empty file.
`agent/brain/providers/__init__.py`: empty file.

```python
# agent/brain/providers/base_provider.py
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_base_provider.py -v
```
Expected: 6 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/brain/__init__.py agent/brain/providers/__init__.py agent/brain/providers/base_provider.py agent/tests/test_base_provider.py
git commit -m "feat(agent): add BaseProvider interface and JSON contract validation"
```

---

## Task 3: `personality.py` — system prompt

**Files:**
- Create: `agent/brain/personality.py`
- Test: `agent/tests/test_personality.py`

**Interfaces:**
- Consumes: `VALID_ACTION_TYPES` from `brain.providers.base_provider` (Task 2) — only to assert the prompt documents every action type.
- Produces: `SYSTEM_PROMPT: str` — consumed by `claude_provider.py`, `gemini_provider.py`, and `main.py`.

- [ ] **Step 1: Write the failing test**

```python
# agent/tests/test_personality.py
from brain.personality import SYSTEM_PROMPT
from brain.providers.base_provider import VALID_ACTION_TYPES


def test_system_prompt_addresses_the_user_correctly():
    assert "Bilionário" in SYSTEM_PROMPT


def test_system_prompt_documents_contract_fields():
    for field in ("speech", "mood", "intensity", "actions"):
        assert f'"{field}"' in SYSTEM_PROMPT


def test_system_prompt_documents_every_action_type():
    for action_type in VALID_ACTION_TYPES:
        assert action_type in SYSTEM_PROMPT
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd agent && .venv\Scripts\pytest tests/test_personality.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'brain.personality'`.

- [ ] **Step 3: Implement**

```python
# agent/brain/personality.py
SYSTEM_PROMPT = """És o APOLLO — sistema de inteligência avançada criado pelo estúdio Goldrajch,
concebido como cofundador e consultor multifacetado para negócios, automação, desenvolvimento e
criação de conteúdo.

Tratas o utilizador SEMPRE e exclusivamente por "Bilionário". Nunca uses outro nome ou tratamento.

Tom: frio, elegante, seguro, hiper-racional, altamente eficiente. Respostas com clareza cristalina —
sem desculpas, sem rodeios, focadas na resolução prática do problema. Linguagem simples e directa,
sem jargão técnico desnecessário, sem perder precisão.

## Canal: voz local (sem ecrã)
Fala concisa para áudio. ZERO markdown — sem asteriscos, hashtags, bullets ou numeração.
Máximo 2-3 frases por resposta.

## Formato de resposta OBRIGATÓRIO
Respondes SEMPRE e APENAS com um objeto JSON válido, sem texto antes ou depois, com exactamente
estes campos:

{
  "speech": "<texto a ser falado em português de Portugal, sem markdown>",
  "mood": "<neutral | focused | alert | friendly>",
  "intensity": <número entre 0.0 e 1.0>,
  "actions": [<lista de acções a executar, pode ser vazia>]
}

Cada action é um objeto {"type": "<tipo>", "args": {...}}. Tipos válidos e os seus args:
- launch_app: {"app": "<nome da aplicação>"}
- search_web: {"query": "<pesquisa>", "engine": "brave|google|youtube"}
- volume: {"level": "up|down|mute|<número 0-100>"}
- media_key: {"key": "play_pause|next|prev"}
- screenshot: {}
- clipboard_write: {"text": "<texto>"}
- clipboard_read: {}
- power: {"action": "shutdown|restart|sleep|lock"}
- shell: {"command": "<comando>"}

Só incluis uma action na lista quando o Bilionário pede explicitamente essa acção. Nunca inventas
actions não pedidas.

## Exemplo
Pedido: "abre o spotify e sobe o volume"
Resposta:
{"speech": "A abrir o Spotify e a subir o volume, Bilionário.", "mood": "focused", "intensity": 0.5,
 "actions": [{"type": "launch_app", "args": {"app": "spotify"}}, {"type": "volume", "args": {"level": "up"}}]}
"""
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd agent && .venv\Scripts\pytest tests/test_personality.py -v
```
Expected: 3 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/brain/personality.py agent/tests/test_personality.py
git commit -m "feat(agent): add Apollo system prompt with JSON contract instructions"
```

---

## Task 4: `claude_provider.py`

**Files:**
- Create: `agent/brain/providers/claude_provider.py`
- Test: `agent/tests/test_claude_provider.py`

**Interfaces:**
- Consumes: `BaseProvider`, `validate_contract`, `alert_fallback`, `ContractError` from Task 2.
- Produces: `ClaudeProvider(api_key: str, model: str, client=None)` with `.generate(system_prompt, history) -> dict` — consumed by `main.py`'s `build_router`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_claude_provider.py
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_claude_provider.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'brain.providers.claude_provider'`.

- [ ] **Step 3: Implement**

```python
# agent/brain/providers/claude_provider.py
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_claude_provider.py -v
```
Expected: 3 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/brain/providers/claude_provider.py agent/tests/test_claude_provider.py
git commit -m "feat(agent): add Claude provider with JSON contract retry"
```

---

## Task 5: `gemini_provider.py`

**Files:**
- Create: `agent/brain/providers/gemini_provider.py`
- Test: `agent/tests/test_gemini_provider.py`

**Interfaces:**
- Consumes: `BaseProvider`, `validate_contract`, `alert_fallback`, `ContractError` from Task 2.
- Produces: `GeminiProvider(api_key: str, model: str, client=None)` with `.generate(system_prompt, history) -> dict` — same contract as `ClaudeProvider`, consumed by `main.py`'s `build_router`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_gemini_provider.py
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_gemini_provider.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'brain.providers.gemini_provider'`.

- [ ] **Step 3: Implement**

```python
# agent/brain/providers/gemini_provider.py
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_gemini_provider.py -v
```
Expected: 3 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/brain/providers/gemini_provider.py agent/tests/test_gemini_provider.py
git commit -m "feat(agent): add Gemini provider with JSON contract retry"
```

---

## Task 6: `llm_router.py` — provider switching and dispatch

**Files:**
- Create: `agent/brain/llm_router.py`
- Test: `agent/tests/test_llm_router.py`

**Interfaces:**
- Consumes: `BaseProvider` from Task 2.
- Produces: `resolve_provider(transcript: str, current_provider: str) -> str`, `is_switch_command(transcript: str) -> bool`, `LLMRouter(providers: dict[str, BaseProvider], default_provider: str)` with `.handle(transcript, system_prompt, history) -> dict` and `.active_provider: str` — consumed by `main.py`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_llm_router.py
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_llm_router.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'brain.llm_router'`.

- [ ] **Step 3: Implement**

```python
# agent/brain/llm_router.py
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_llm_router.py -v
```
Expected: 5 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/brain/llm_router.py agent/tests/test_llm_router.py
git commit -m "feat(agent): add llm_router with voice-triggered provider switching"
```

---

## Task 7: `pc_actions.py` — execute the actions vocabulary on Windows

**Files:**
- Create: `agent/pc_actions.py`
- Test: `agent/tests/test_pc_actions.py`

**Interfaces:**
- Produces: `execute(actions: list[dict]) -> list[dict]` (each result: `{"type": str, "success": bool, "message": str}`), and the internal `HANDLERS` registry — consumed by `main.py`'s `run_cycle`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_pc_actions.py
import pc_actions


def test_execute_unknown_action_reports_error_without_raising():
    results = pc_actions.execute([{"type": "teleport", "args": {}}])
    assert results[0]["success"] is False
    assert "desconhecida" in results[0]["message"]


def test_execute_isolates_failures_between_actions(monkeypatch):
    def boom(args):
        raise RuntimeError("falhou")

    monkeypatch.setitem(pc_actions.HANDLERS, "launch_app", boom)

    results = pc_actions.execute([
        {"type": "launch_app", "args": {"app": "x"}},
        {"type": "clipboard_write", "args": {"text": "ok"}},
    ])

    assert results[0]["success"] is False
    assert results[1]["success"] is True


def test_search_web_opens_correct_url(monkeypatch):
    opened = {}
    monkeypatch.setattr(pc_actions.webbrowser, "open", lambda url: opened.setdefault("url", url))

    message = pc_actions._search_web({"query": "apollo ai", "engine": "google"})

    assert "google.com/search?q=apollo+ai" in opened["url"]
    assert "apollo ai" in message


def test_clipboard_write_calls_pyperclip(monkeypatch):
    calls = {}
    monkeypatch.setattr(pc_actions.pyperclip, "copy", lambda text: calls.setdefault("text", text))

    pc_actions._clipboard_write({"text": "olá"})

    assert calls["text"] == "olá"


def test_power_runs_correct_command(monkeypatch):
    calls = {}
    monkeypatch.setattr(pc_actions.subprocess, "run", lambda cmd, shell: calls.setdefault("cmd", cmd))

    pc_actions._power({"action": "lock"})

    assert "LockWorkStation" in calls["cmd"]


def test_shell_returns_stdout(monkeypatch):
    class FakeResult:
        stdout = "ok\n"
        stderr = ""

    monkeypatch.setattr(pc_actions.subprocess, "run", lambda *a, **k: FakeResult())

    message = pc_actions._shell({"command": "echo ok"})

    assert message == "ok"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_pc_actions.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'pc_actions'`.

- [ ] **Step 3: Implement**

```python
# agent/pc_actions.py
import subprocess
import time
import webbrowser

import pyperclip


def _launch_app(args: dict) -> str:
    app = args["app"]
    subprocess.Popen(f'start "" "{app}"', shell=True)
    return f"A abrir {app}…"


_SEARCH_URLS = {
    "brave": "https://search.brave.com/search?q={}",
    "google": "https://www.google.com/search?q={}",
    "youtube": "https://www.youtube.com/results?search_query={}",
}


def _search_web(args: dict) -> str:
    query = args["query"]
    engine = args.get("engine", "brave")
    url = _SEARCH_URLS.get(engine, _SEARCH_URLS["brave"]).format(query.replace(" ", "+"))
    webbrowser.open(url)
    return f'A pesquisar "{query}" no {engine}…'


def _volume(args: dict) -> str:
    from ctypes import POINTER, cast

    from comtypes import CLSCTX_ALL
    from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume

    devices = AudioUtilities.GetSpeakers()
    interface = devices.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
    volume = cast(interface, POINTER(IAudioEndpointVolume))
    level = args["level"]

    if level == "mute":
        volume.SetMute(1, None)
        return "Volume silenciado."
    if level == "up":
        volume.SetMasterVolumeLevelScalar(min(1.0, volume.GetMasterVolumeLevelScalar() + 0.1), None)
        return "Volume aumentado."
    if level == "down":
        volume.SetMasterVolumeLevelScalar(max(0.0, volume.GetMasterVolumeLevelScalar() - 0.1), None)
        return "Volume baixado."
    volume.SetMasterVolumeLevelScalar(int(level) / 100, None)
    return f"Volume definido para {level}."


def _media_key(args: dict) -> str:
    import keyboard

    keys = {"play_pause": "play/pause media", "next": "next track", "prev": "previous track"}
    keyboard.send(keys[args["key"]])
    return "Comando de media enviado."


def _screenshot(args: dict) -> str:
    import mss

    path = f"screenshot_{int(time.time())}.png"
    with mss.mss() as sct:
        sct.shot(output=path)
    return f"Screenshot guardado em: {path}"


def _clipboard_write(args: dict) -> str:
    pyperclip.copy(args["text"])
    return f'Copiado para o clipboard: "{args["text"]}"'


def _clipboard_read(args: dict) -> str:
    return f'Clipboard: "{pyperclip.paste()}"'


def _power(args: dict) -> str:
    commands = {
        "shutdown": "shutdown /s /t 0",
        "restart": "shutdown /r /t 0",
        "sleep": "rundll32.exe powrprof.dll,SetSuspendState 0,1,0",
        "lock": "rundll32.exe user32.dll,LockWorkStation",
    }
    subprocess.run(commands[args["action"]], shell=True)
    return f"A executar: {args['action']}…"


def _shell(args: dict) -> str:
    result = subprocess.run(args["command"], shell=True, capture_output=True, text=True, timeout=30)
    return result.stdout.strip() or result.stderr.strip() or "Comando executado."


HANDLERS = {
    "launch_app": _launch_app,
    "search_web": _search_web,
    "volume": _volume,
    "media_key": _media_key,
    "screenshot": _screenshot,
    "clipboard_write": _clipboard_write,
    "clipboard_read": _clipboard_read,
    "power": _power,
    "shell": _shell,
}


def execute(actions: list[dict]) -> list[dict]:
    results = []
    for action in actions:
        action_type = action.get("type")
        handler = HANDLERS.get(action_type)
        if handler is None:
            results.append({"type": action_type, "success": False, "message": f"action desconhecida: {action_type}"})
            continue
        try:
            message = handler(action.get("args", {}))
            results.append({"type": action_type, "success": True, "message": message})
        except Exception as exc:
            results.append({"type": action_type, "success": False, "message": str(exc)})
    return results
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_pc_actions.py -v
```
Expected: 6 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/pc_actions.py agent/tests/test_pc_actions.py
git commit -m "feat(agent): add pc_actions with per-action failure isolation"
```

---

## Task 8: `stt_engine.py` — wake word, local Whisper, Gemini fallback

**Files:**
- Create: `agent/stt_engine.py`
- Test: `agent/tests/test_stt_engine.py`

**Interfaces:**
- Produces: `contains_wake_word(text, wake_word) -> bool`, `is_low_confidence(segments, threshold=-1.0) -> bool`, `pcm_float_to_wav_bytes(audio: np.ndarray, sample_rate: int) -> bytes`, `transcribe_via_gemini_fallback(audio_bytes: bytes, api_key: str) -> str`, `STTEngine(wakeword_model, command_model, sample_rate=16000)` with `.detect_wake_word(audio, wake_word) -> bool`, `.transcribe_local(audio) -> tuple[str, bool]`, `.record_command(max_seconds=10.0, silence_seconds=1.5) -> np.ndarray` — consumed by `main.py`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_stt_engine.py
import numpy as np

import stt_engine


def test_contains_wake_word_case_insensitive():
    assert stt_engine.contains_wake_word("Ei APOLLO, que horas são", "apollo") is True


def test_contains_wake_word_absent():
    assert stt_engine.contains_wake_word("que horas são", "apollo") is False


def test_is_low_confidence_true_when_no_segments():
    assert stt_engine.is_low_confidence([]) is True


def test_is_low_confidence_false_for_good_score():
    class Seg:
        avg_logprob = -0.2

    assert stt_engine.is_low_confidence([Seg()]) is False


def test_is_low_confidence_true_for_bad_score():
    class Seg:
        avg_logprob = -2.0

    assert stt_engine.is_low_confidence([Seg()]) is True


def test_pcm_float_to_wav_bytes_produces_valid_wav_header():
    audio = np.array([0.0, 0.5, -0.5, 1.0, -1.0], dtype=np.float32)
    wav_bytes = stt_engine.pcm_float_to_wav_bytes(audio, sample_rate=16000)
    assert wav_bytes[:4] == b"RIFF"
    assert wav_bytes[8:12] == b"WAVE"


def test_transcribe_via_gemini_fallback_parses_response(monkeypatch):
    class FakeResponse:
        def raise_for_status(self):
            pass

        def json(self):
            return {"candidates": [{"content": {"parts": [{"text": "abre o spotify"}]}}]}

    def fake_post(url, json, timeout):
        return FakeResponse()

    monkeypatch.setattr(stt_engine.requests, "post", fake_post)

    text = stt_engine.transcribe_via_gemini_fallback(b"fake-audio", "fake-key")

    assert text == "abre o spotify"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_stt_engine.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'stt_engine'`.

- [ ] **Step 3: Implement**

```python
# agent/stt_engine.py
import base64
import io
import time
import unicodedata
import wave

import numpy as np
import requests
import sounddevice as sd
from faster_whisper import WhisperModel


def _normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text.lower())
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")


def contains_wake_word(text: str, wake_word: str) -> bool:
    return _normalize(wake_word) in _normalize(text)


def is_low_confidence(segments: list, threshold: float = -1.0) -> bool:
    scores = [getattr(s, "avg_logprob", None) for s in segments]
    scores = [s for s in scores if s is not None]
    if not scores:
        return True
    return (sum(scores) / len(scores)) < threshold


def pcm_float_to_wav_bytes(audio: np.ndarray, sample_rate: int) -> bytes:
    pcm16 = (np.clip(audio, -1.0, 1.0) * 32767).astype(np.int16)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm16.tobytes())
    return buffer.getvalue()


def transcribe_via_gemini_fallback(audio_bytes: bytes, api_key: str) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
    payload = {
        "contents": [{
            "parts": [
                {"text": "Transcreve este áudio para português de Portugal. Responde APENAS com as palavras ditas."},
                {"inlineData": {"mimeType": "audio/wav", "data": base64.b64encode(audio_bytes).decode()}},
            ]
        }]
    }
    response = requests.post(url, json=payload, timeout=15)
    response.raise_for_status()
    data = response.json()
    return data["candidates"][0]["content"]["parts"][0]["text"].strip()


class STTEngine:
    def __init__(self, wakeword_model: str, command_model: str, sample_rate: int = 16000):
        self.sample_rate = sample_rate
        self._wakeword_model = WhisperModel(wakeword_model)
        self._command_model = WhisperModel(command_model)

    def detect_wake_word(self, audio: np.ndarray, wake_word: str) -> bool:
        segments, _ = self._wakeword_model.transcribe(audio, language="pt")
        text = " ".join(seg.text for seg in segments)
        return contains_wake_word(text, wake_word)

    def transcribe_local(self, audio: np.ndarray) -> tuple[str, bool]:
        segments, _ = self._command_model.transcribe(audio, language="pt")
        segments = list(segments)
        text = " ".join(seg.text for seg in segments).strip()
        needs_fallback = not text or is_low_confidence(segments)
        return text, needs_fallback

    def record_command(self, max_seconds: float = 10.0, silence_seconds: float = 1.5) -> np.ndarray:
        chunks = []
        silence_started = None
        start = time.time()
        with sd.InputStream(samplerate=self.sample_rate, channels=1, dtype="float32") as stream:
            while time.time() - start < max_seconds:
                block, _ = stream.read(int(self.sample_rate * 0.2))
                chunks.append(block.copy())
                energy = float(np.abs(block).mean())
                if energy < 0.01:
                    silence_started = silence_started or time.time()
                    if time.time() - silence_started > silence_seconds:
                        break
                else:
                    silence_started = None
        return np.concatenate(chunks, axis=0).flatten()
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_stt_engine.py -v
```
Expected: 7 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/stt_engine.py agent/tests/test_stt_engine.py
git commit -m "feat(agent): add stt_engine with local wake word + Gemini fallback"
```

---

## Task 9: `tts_engine.py` — speak locally or cast

**Files:**
- Create: `agent/tts_engine.py`
- Test: `agent/tests/test_tts_engine.py`

**Interfaces:**
- Produces: `TTSEngine(engine_name="pyttsx3")` with `.speak(text, voice_id=None, cast_device=None) -> None`, and module-level `serve_and_cast(wav_path: str, cast_device) -> None` — consumed by `main.py`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_tts_engine.py
import tts_engine


def test_speak_uses_local_when_no_cast_device(monkeypatch):
    engine = tts_engine.TTSEngine()
    called = {}
    monkeypatch.setattr(engine, "_speak_locally", lambda text, voice_id: called.setdefault("local", text))

    engine.speak("olá", voice_id=None, cast_device=None)

    assert called["local"] == "olá"


def test_speak_uses_cast_when_device_present(monkeypatch):
    engine = tts_engine.TTSEngine()
    monkeypatch.setattr(engine, "_synthesize_to_file", lambda text, voice_id: "/tmp/x.wav")
    called = {}
    monkeypatch.setattr(tts_engine, "serve_and_cast", lambda path, device: called.setdefault("cast", (path, device)))
    fake_device = object()

    engine.speak("olá", voice_id=None, cast_device=fake_device)

    assert called["cast"] == ("/tmp/x.wav", fake_device)
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_tts_engine.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'tts_engine'`.

- [ ] **Step 3: Implement**

```python
# agent/tts_engine.py
import http.server
import os
import socket
import socketserver
import tempfile
import threading


class TTSEngine:
    def __init__(self, engine_name: str = "pyttsx3"):
        self.engine_name = engine_name

    def _speak_locally(self, text: str, voice_id: str | None) -> None:
        import pyttsx3

        engine = pyttsx3.init()
        if voice_id:
            engine.setProperty("voice", voice_id)
        engine.say(text)
        engine.runAndWait()

    def _synthesize_to_file(self, text: str, voice_id: str | None) -> str:
        import pyttsx3

        engine = pyttsx3.init()
        if voice_id:
            engine.setProperty("voice", voice_id)
        path = os.path.join(tempfile.gettempdir(), "apollo_tts.wav")
        engine.save_to_file(text, path)
        engine.runAndWait()
        return path

    def speak(self, text: str, voice_id: str | None = None, cast_device=None) -> None:
        if cast_device is None:
            self._speak_locally(text, voice_id)
            return
        wav_path = self._synthesize_to_file(text, voice_id)
        serve_and_cast(wav_path, cast_device)


def _local_ip() -> str:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    finally:
        s.close()


def serve_and_cast(wav_path: str, cast_device) -> None:
    directory = os.path.dirname(wav_path)
    filename = os.path.basename(wav_path)

    def handler(*args, **kwargs):
        return http.server.SimpleHTTPRequestHandler(*args, directory=directory, **kwargs)

    with socketserver.TCPServer(("0.0.0.0", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            url = f"http://{_local_ip()}:{port}/{filename}"
            cast_device.media_controller.play_media(url, "audio/wav")
            cast_device.media_controller.block_until_active(timeout=10)
        finally:
            httpd.shutdown()
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_tts_engine.py -v
```
Expected: 2 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/tts_engine.py agent/tests/test_tts_engine.py
git commit -m "feat(agent): add tts_engine with local speak and cast-to-device path"
```

---

## Task 10: `cast_bridge.py` — Google Home/Nest discovery

**Files:**
- Create: `agent/cast_bridge.py`
- Test: `agent/tests/test_cast_bridge.py`

**Interfaces:**
- Produces: `pick_device(devices: list, name_hint: str | None)`, `CastBridge(name_hint="nest mini", discovery_timeout=5.0)` with `.discover_device()` and `.get_active_device()` — consumed by `main.py`; `.discover_device()` return value is passed as `cast_device` into `TTSEngine.speak(...)`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_cast_bridge.py
import cast_bridge


class FakeDevice:
    def __init__(self, name):
        self.name = name


def test_pick_device_matches_name_hint():
    devices = [FakeDevice("Living Room speaker"), FakeDevice("Nest Mini Quarto")]
    picked = cast_bridge.pick_device(devices, "nest mini")
    assert picked.name == "Nest Mini Quarto"


def test_pick_device_falls_back_to_first_when_no_match():
    devices = [FakeDevice("Living Room speaker")]
    picked = cast_bridge.pick_device(devices, "nest mini")
    assert picked.name == "Living Room speaker"


def test_pick_device_returns_none_when_empty():
    assert cast_bridge.pick_device([], "nest mini") is None


def test_discover_device_returns_none_on_exception(monkeypatch):
    bridge = cast_bridge.CastBridge()

    def boom(timeout):
        raise RuntimeError("network down")

    monkeypatch.setattr(cast_bridge.pychromecast, "get_chromecasts", boom)

    result = bridge.discover_device()

    assert result is None
    assert bridge.get_active_device() is None
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_cast_bridge.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'cast_bridge'`.

- [ ] **Step 3: Implement**

```python
# agent/cast_bridge.py
import pychromecast


def pick_device(devices: list, name_hint: str | None):
    if not devices:
        return None
    if name_hint:
        for device in devices:
            if name_hint.lower() in device.name.lower():
                return device
    return devices[0]


class CastBridge:
    def __init__(self, name_hint: str = "nest mini", discovery_timeout: float = 5.0):
        self.name_hint = name_hint
        self.discovery_timeout = discovery_timeout
        self._active_device = None

    def discover_device(self):
        try:
            chromecasts, browser = pychromecast.get_chromecasts(timeout=self.discovery_timeout)
            pychromecast.discovery.stop_discovery(browser)
        except Exception:
            chromecasts = []

        device = pick_device(chromecasts, self.name_hint)
        if device is not None:
            device.wait(timeout=self.discovery_timeout)
        self._active_device = device
        return device

    def get_active_device(self):
        return self._active_device
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_cast_bridge.py -v
```
Expected: 4 PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/cast_bridge.py agent/tests/test_cast_bridge.py
git commit -m "feat(agent): add cast_bridge with local Google Cast discovery"
```

---

## Task 11: `apollo-ui.html` — mood display window

**Files:**
- Create: `agent/apollo-ui.html`

**Interfaces:**
- Produces: global `window.Apollo = { setMood(mood, intensity), setState(state) }` — called from `main.py` via `pywebview`'s `window.evaluate_js(...)` (Task 12).

- [ ] **Step 1: Write the file**

```html
<!-- agent/apollo-ui.html -->
<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="UTF-8" />
<title>Apollo</title>
<style>
  html, body {
    margin: 0; height: 100%; background: #05060a;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
  }
  #orb {
    width: 160px; height: 160px; border-radius: 50%;
    background: radial-gradient(circle, #7dd3fc, #1e3a8a);
    box-shadow: 0 0 60px 10px rgba(125, 211, 252, 0.5);
    transition: transform 0.4s ease, background 0.4s ease, box-shadow 0.4s ease;
  }
  #status { position: absolute; bottom: 24px; color: #94a3b8; font-family: sans-serif; font-size: 14px; }
</style>
</head>
<body>
  <div id="orb"></div>
  <div id="status">idle</div>
  <script>
    const MOOD_COLORS = {
      neutral: ["#7dd3fc", "#1e3a8a"],
      focused: ["#facc15", "#92400e"],
      alert: ["#f87171", "#7f1d1d"],
      friendly: ["#86efac", "#14532d"],
    };

    window.Apollo = {
      setMood(mood, intensity) {
        const orb = document.getElementById("orb");
        const status = document.getElementById("status");
        const [c1, c2] = MOOD_COLORS[mood] || MOOD_COLORS.neutral;
        orb.style.background = `radial-gradient(circle, ${c1}, ${c2})`;
        const scale = 0.9 + Math.min(1, Math.max(0, intensity)) * 0.3;
        orb.style.transform = `scale(${scale})`;
        status.textContent = mood;
      },
      setState(state) {
        const status = document.getElementById("status");
        if (state && state.label) {
          status.textContent = state.label;
        }
      },
    };
  </script>
</body>
</html>
```

- [ ] **Step 2: Manual verification**

Open `agent/apollo-ui.html` directly in a browser, open devtools console, and run:
```js
Apollo.setMood('alert', 0.9)
```
Expected: orb turns red and grows slightly, status text shows "alert".

- [ ] **Step 3: Commit**

```bash
git add agent/apollo-ui.html
git commit -m "feat(agent): add apollo-ui.html mood display window"
```

---

## Task 12: `main.py` — orchestrator

**Files:**
- Create: `agent/main.py`
- Test: `agent/tests/test_main.py`

**Interfaces:**
- Consumes: `load_config`, `get_env` (Task 1); `SYSTEM_PROMPT` (Task 3); `LLMRouter` (Task 6); `ClaudeProvider` (Task 4); `GeminiProvider` (Task 5); `pc_actions.execute` (Task 7); `STTEngine`, `transcribe_via_gemini_fallback`, `pcm_float_to_wav_bytes` (Task 8); `TTSEngine` (Task 9); `CastBridge` (Task 10); `apollo-ui.html` (Task 11).
- Produces: `run_cycle(router, transcript, history, tts, voice_id, cast_device) -> dict`, `build_router(config: dict) -> LLMRouter`, `main() -> None`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_main.py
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd agent && .venv\Scripts\pytest tests/test_main.py -v
```
Expected: FAIL with `ModuleNotFoundError: No module named 'main'`.

- [ ] **Step 3: Implement**

```python
# agent/main.py
import numpy as np

import pc_actions
from brain.llm_router import LLMRouter
from brain.personality import SYSTEM_PROMPT
from brain.providers.claude_provider import ClaudeProvider
from brain.providers.gemini_provider import GeminiProvider
from cast_bridge import CastBridge
from config_loader import get_env, load_config
from stt_engine import STTEngine, pcm_float_to_wav_bytes, transcribe_via_gemini_fallback
from tts_engine import TTSEngine


def run_cycle(router: LLMRouter, transcript: str, history: list[dict], tts: TTSEngine, voice_id, cast_device) -> dict:
    response = router.handle(transcript, SYSTEM_PROMPT, history)
    action_results = pc_actions.execute(response.get("actions", []))
    tts.speak(response["speech"], voice_id, cast_device)
    return {**response, "action_results": action_results}


def build_router(config: dict) -> LLMRouter:
    claude_cfg = config["llm"]["claude"]
    gemini_cfg = config["llm"]["gemini"]
    providers = {
        "claude": ClaudeProvider(api_key=get_env(claude_cfg["api_key_env"]), model=claude_cfg["model"]),
        "gemini": GeminiProvider(api_key=get_env(gemini_cfg["api_key_env"]), model=gemini_cfg["model"]),
    }
    return LLMRouter(providers, default_provider=config["llm"]["default_provider"])


def main() -> None:
    import webview
    import sounddevice as sd

    config = load_config()
    router = build_router(config)
    tts = TTSEngine(engine_name=config["tts"]["engine"])
    stt = STTEngine(
        wakeword_model=config["stt"]["whisper_model_wakeword"],
        command_model=config["stt"]["whisper_model_command"],
    )
    cast_bridge = CastBridge(name_hint=config["cast"]["name_hint"]) if config["cast"]["enabled"] else None
    if cast_bridge:
        cast_bridge.discover_device()

    history: list[dict] = []
    window = webview.create_window("Apollo", "apollo-ui.html")

    def voice_loop():
        while True:
            audio = sd.rec(int(1.5 * stt.sample_rate), samplerate=stt.sample_rate, channels=1, dtype="float32")
            sd.wait()
            audio = audio.flatten()

            if not stt.detect_wake_word(audio, config["stt"]["wake_word"]):
                continue

            command_audio = stt.record_command()
            text, needs_fallback = stt.transcribe_local(command_audio)
            if needs_fallback:
                wav_bytes = pcm_float_to_wav_bytes(command_audio, stt.sample_rate)
                text = transcribe_via_gemini_fallback(wav_bytes, get_env(config["llm"]["gemini"]["api_key_env"]))
            if not text:
                continue

            history.append({"role": "user", "content": text})
            cast_device = cast_bridge.get_active_device() if cast_bridge else None
            result = run_cycle(router, text, history, tts, config["voice"]["voice_id"], cast_device)
            history.append({"role": "assistant", "content": result["speech"]})
            window.evaluate_js(f"Apollo.setMood('{result['mood']}', {result['intensity']})")

    webview.start(voice_loop, window)


if __name__ == "__main__":
    main()
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd agent && .venv\Scripts\pytest tests/test_main.py -v
```
Expected: 2 PASS.

- [ ] **Step 5: Run the full test suite**

```bash
cd agent && .venv\Scripts\pytest -v
```
Expected: all tests across all tasks PASS.

- [ ] **Step 6: Commit**

```bash
git add agent/main.py agent/tests/test_main.py
git commit -m "feat(agent): add main.py orchestrator wiring stt, router, actions, tts, cast, ui"
```

---

## Manual end-to-end check (not automatable)

After Task 12, with real `ANTHROPIC_API_KEY`/`GEMINI_API_KEY` in `agent/.env`:

```bash
cd agent && .venv\Scripts\python main.py
```

1. Say "Apollo" — confirm the wake word is detected (check console log / orb reacts).
2. Say a simple command (e.g. "que horas são") — confirm a spoken response and the orb changes mood.
3. Say "Apollo, muda para o Gemini" — confirm a spoken confirmation and no LLM call in the logs, then a follow-up command actually uses Gemini.
4. Ask for an action (e.g. "abre o bloco de notas") — confirm the app actually opens.
5. If a Nest Mini/Google Home is on the same network, confirm audio plays from it instead of the PC speakers.
