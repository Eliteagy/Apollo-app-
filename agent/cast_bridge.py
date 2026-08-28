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
