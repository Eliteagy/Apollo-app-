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
