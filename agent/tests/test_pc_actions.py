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
