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
