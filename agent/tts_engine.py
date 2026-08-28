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
