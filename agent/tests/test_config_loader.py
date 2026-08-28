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
