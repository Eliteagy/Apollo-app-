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
