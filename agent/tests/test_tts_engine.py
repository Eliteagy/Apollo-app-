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
