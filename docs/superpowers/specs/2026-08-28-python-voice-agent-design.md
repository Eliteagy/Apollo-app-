# Apollo — Agente de voz local em Python (router Claude/Gemini)

Estende a adenda "Apollo — agente real, Claude + Gemini, conta própria, voz a definir" com as decisões
tomadas em brainstorming. O documento original `apollo-spec-claude-code.md` referido pela adenda não
existe neste repositório — este spec cobre o pipeline completo de ponta a ponta, construído do zero.

## Contexto

O repositório `Apollo AI local` já contém uma app React + TypeScript + Vite + Electron com o seu
próprio sistema de troca de provider (`localStorage.getItem('ai-provider')`), hooks `useClaude`/
`useGemini`/`useOllama`, e um vocabulário de comandos locais (`detectIntent`/`executeIntent` em
`src/components/views/AssistantView.tsx`). Esse sistema **não** implementa o contrato JSON
`{speech, mood, intensity, actions}` nem usa variáveis de ambiente para as chaves (usa `localStorage`).

Este novo subsistema é **Python, isolado, numa subpasta `agent/`** do mesmo repositório git — não
substitui nem liga (por agora) à app Electron. Reaproveita o vocabulário de actions e o texto base do
`APOLLO_SUPER_PROMPT` (`src/constants/prompts.ts`) como ponto de partida da personalidade, adaptado ao
novo contrato JSON.

## Estrutura de ficheiros

```
Apollo AI local/
  agent/
    brain/
      __init__.py
      llm_router.py          # resolve_provider() + orquestra a chamada ao provider ativo
      personality.py         # SYSTEM_PROMPT (baseado no APOLLO_SUPER_PROMPT) + schema do contrato
      providers/
        __init__.py
        base_provider.py     # BaseProvider.generate(system_prompt, history) -> dict
        claude_provider.py   # Anthropic SDK, JSON mode / structured output
        gemini_provider.py   # google-genai SDK, response_schema
    stt_engine.py             # wake word local + transcrição + fallback Gemini
    tts_engine.py             # speak(text, voice_id) — pyttsx3 por omissão
    cast_bridge.py            # descoberta + cast para Google Home/Nest na rede local
    pc_actions.py             # executa o vocabulário de actions no Windows
    main.py                   # orquestrador / loop principal
    apollo-ui.html            # janela pywebview, expõe Apollo.setMood / Apollo.setState
    config.yaml
    .env.example
    requirements.txt
```

## Fluxo de dados (um ciclo completo)

1. `main.py` mantém um `sounddevice.InputStream` a correr; a cada ~1.5s passa o buffer recente a
   `stt_engine.detect_wake_word()` (Whisper local, modelo `tiny`, só compara se "apollo" aparece no
   texto — case/acento-insensitive). Nenhuma chamada a LLM nesta fase.
2. Wake word detetada → `stt_engine.record_command()` grava até deteção de silêncio (mesma lógica de
   energia/silêncio já usada em `AssistantView.tsx::recordUntilSilence`, portada para Python).
3. `stt_engine.transcribe(audio)`:
   - tenta Whisper local (modelo `base`/`small`, configurável);
   - se falhar (exceção, texto vazio após strip, ou `avg_logprob` médio dos segmentos abaixo de
     `-1.0` — heurística do próprio faster-whisper para transcrição pouco fiável) → fallback: envia o
     áudio à API Gemini (mesmo padrão multimodal já usado em `AssistantView.tsx::transcribeAudio`),
     usando a `GEMINI_API_KEY` do `.env`.
4. `llm_router.resolve_provider(transcript, config)` — regex simples (sem LLM):
   - `"muda para o gemini"` / `"usa o gemini"` → `"gemini"`
   - `"muda para o claude"` / `"usa o claude"` → `"claude"`
   - caso contrário → `config["llm"]["default_provider"]` ou o provider da sessão atual
   - Se for comando de troca: atualiza o provider da sessão (mantém-se até nova troca ou reinício),
     gera confirmação por voz curta (`mood="neutral"`) **sem** chamar o LLM, salta para o passo 7.
5. Caso contrário: `llm_router.generate(provider, personality.SYSTEM_PROMPT, history)` chama
   `providers[provider].generate(...)`.
6. O provider devolve `{"speech": str, "mood": str, "intensity": float, "actions": list}` via JSON
   mode/structured output nativo do SDK. Se a resposta não for JSON válido no contrato esperado:
   - 1 retry, pedindo explicitamente "responde apenas com JSON válido, sem texto à volta";
   - se falhar de novo: `{"speech": "<aviso em PT>", "mood": "alert", "intensity": 0.5, "actions": []}`.
7. `pc_actions.execute(actions)` corre cada action da lista (ver vocabulário abaixo). Erros por action
   são capturados individualmente — uma action falhada não interrompe as restantes nem o `speech`.
8. `tts_engine.speak(response["speech"], config["voice"]["voice_id"], cast_target)`, onde
   `cast_target` vem de `cast_bridge.get_active_device()` — se houver um Google Home/Nest descoberto
   na rede local, a fala é transmitida para lá (via Cast); caso contrário toca nas colunas do PC.
9. `main.py` chama `window.evaluate_js(...)` no `pywebview` para `Apollo.setMood(mood, intensity)` e
   `Apollo.setState(...)`, exatamente como a `apollo-ui.html` espera.
10. Volta ao passo 1.

## Contrato de resposta (igual nos dois providers)

```python
{
  "speech": str,        # texto a ser falado, PT-PT, sem markdown
  "mood": str,           # "neutral" | "focused" | "alert" | "friendly" | ...
  "intensity": float,    # 0.0–1.0
  "actions": [
    {"type": "launch_app", "args": {"app": "..."}},
    # mesmo vocabulário de detectIntent/executeIntent da app React:
    # launch_app, search_web, volume, media_key, screenshot,
    # clipboard_write, clipboard_read, power, shell
  ]
}
```

`personality.py` inclui este schema explicitamente no system prompt (few-shot do formato esperado),
para ambos os providers saberem gerar `actions` corretamente.

## Providers

- **`claude_provider.py`**: Anthropic SDK (`anthropic` package), `model` vindo do `config.yaml`
  (default `claude-sonnet-5`), usa `tools`/structured output ou `response_format` JSON conforme
  suportado pela versão do SDK instalada, para garantir o contrato.
- **`gemini_provider.py`**: `google-genai` SDK, `response_schema` com o mesmo contrato acima.
- Ambos herdam de `BaseProvider` (`base_provider.py`), com a mesma assinatura
  `generate(system_prompt: str, history: list[dict]) -> dict`, para `llm_router.py` não precisar de
  saber qual está ativo.

## Actions no Windows (`pc_actions.py`)

| action | implementação |
|---|---|
| `launch_app` | `subprocess.Popen` / `os.startfile` |
| `search_web` | `webbrowser.open` (engine: brave/google/youtube) |
| `volume` | `pycaw` |
| `media_key` | `keyboard` |
| `screenshot` | `mss` |
| `clipboard_write` / `clipboard_read` | `pyperclip` |
| `power` (shutdown/restart/sleep/lock) | `subprocess` (`shutdown /s`, `rundll32 ... LockWorkStation`) |
| `shell` | `subprocess.run(command, shell=True, capture_output=True)` |

**Risco aceite conscientemente:** `shell` e `power` executam sem confirmação adicional, replicando o
comportamento já existente na app React (`executeIntent`). É uma ferramenta local, de um único
utilizador, na própria máquina — não se adiciona um passo de confirmação que a app irmã também não
tem. Fica documentado aqui para não ser um esquecimento silencioso.

## UI (`apollo-ui.html` + pywebview)

`main.py` abre `apollo-ui.html` numa janela nativa via `pywebview`, no mesmo processo — sem servidor
nem porta. Chama diretamente:

```python
window.evaluate_js(f"Apollo.setMood('{mood}', {intensity})")
window.evaluate_js(f"Apollo.setState({json.dumps(state)})")
```

`apollo-ui.html` é um documento standalone mínimo (HTML/CSS/JS puro, sem build step) que define
`window.Apollo = { setMood(mood, intensity) {...}, setState(state) {...} }` e reage visualmente
(cor/pulso simples) — não é a UI React/Three.js completa da app Electron.

## TTS (`tts_engine.py`)

Interface única: `speak(text: str, voice_id: str | None, cast_device: pychromecast.Chromecast | None = None) -> None`.

Implementação por omissão: `pyttsx3` (SAPI5, 100% offline, zero conta) — para o pipeline correr de
ponta a ponta já. `config.yaml` mantém `voice.provider` e `voice.voice_id` como placeholders; quando a
skill de voz for definida, troca-se apenas o corpo de `speak()` — o resto do sistema não muda.

Quando `cast_device` é passado: `pyttsx3.save_to_file()` gera um `.wav` temporário em vez de tocar
localmente; `cast_bridge` serve esse ficheiro por um HTTP server efémero (`http.server` numa thread,
porta aleatória) e chama `cast_device.media_controller.play_media(url, "audio/wav")`.

## Google Home / Nest (`cast_bridge.py`)

Replica, em Python, o que `useGoogleHomeAutoConnect.ts` + `castv2-client`/`bonjour-service` já fazem
na app React — descoberta de dispositivo Google Cast na rede local via **mDNS**, sem OAuth nem conta
cloud:

- Usa `pychromecast` (que já inclui a descoberta mDNS por baixo, via `zeroconf`) em vez de
  `bonjour-service` + `castv2-client` (que são bibliotecas Node) — é o equivalente direto em Python.
- `cast_bridge.discover_device(name_hint: str | None) -> pychromecast.Chromecast | None`: procura na
  rede local um dispositivo cujo nome contenha "nest mini", "google home" ou "mini" (mesma heurística
  do hook React); se não encontrar por nome mas houver dispositivos, usa o primeiro como fallback.
  Corre uma vez no arranque do `main.py` (equivalente ao `useEffect` de auto-connect).
- `cast_bridge.get_active_device()`: devolve o dispositivo já descoberto (cacheado em memória, tal
  como o hook React cacheia o host em `localStorage`) ou `None` se nenhum foi encontrado.
- `tts_engine.speak()` recebe esse dispositivo opcionalmente: se presente, transmite o áudio gerado
  (ficheiro temporário local servido por um pequeno HTTP server efémero, porque o protocolo Cast
  precisa de uma URL, não de bytes diretos) para lá via `device.media_controller.play_media(url, ...)`;
  se ausente, toca localmente (`pyttsx3` fala diretamente nas colunas do PC, sem passar por ficheiro).
- Falha de descoberta (nenhum dispositivo na rede, rede diferente, etc.) não bloqueia o arranque —
  `main.py` regista aviso e segue com fala local.

## `config.yaml`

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
  engine: "pyttsx3"              # placeholder até a skill de voz definir o motor final

cast:
  enabled: true
  name_hint: "nest mini"         # substring procurada no nome dos dispositivos Cast na rede local
```

## Segredos

`ANTHROPIC_API_KEY` e `GEMINI_API_KEY` só em `agent/.env` (git-ignored), nunca em `config.yaml` nem no
código. `.env.example` documenta as chaves esperadas sem valores.

## Tratamento de erros

- Contrato JSON inválido → 1 retry → `mood="alert"`, sem executar `actions`.
- Falha de rede/API num provider → mensagem de erro falada em PT, loop continua a ouvir.
- Falha de STT local → fallback Gemini; falha de ambos → aviso falado curto, volta a ouvir.
- Falha de uma `action` individual → regista o erro, não interrompe `speech` nem as restantes actions.
- Falha de descoberta/ligação ao dispositivo Cast → aviso registado, `tts_engine` cai para fala local.
- Nenhuma exceção não tratada deve matar o loop principal de `main.py`.

## Testes

- Testes unitários para `llm_router.resolve_provider()` (casos: troca explícita, sem troca, provider
  por omissão) — não precisam de rede.
- Testes unitários para os providers com a chamada de API mockada, verificando: contrato válido passa,
  contrato inválido dispara retry, segunda falha devolve `mood="alert"`.
- Teste manual de ponta a ponta (não automatizável sem mic/colunas reais): dizer "Apollo", confirmar
  wake word, pedir algo simples, confirmar resposta falada e `actions` executadas.

## Fora de âmbito (por agora)

- Voz TTS específica (ElevenLabs/clonagem) — placeholder, a preencher quando a skill de voz for
  invocada.
- Qualquer ligação entre este agente Python e a app Electron/React existente.
- Deteção de wake word por motor dedicado (Porcupine/openWakeWord) — usa-se Whisper local em rolling
  buffer por simplicidade; pode ser trocado depois se a latência/CPU for um problema.
