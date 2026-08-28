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
