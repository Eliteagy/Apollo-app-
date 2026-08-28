import cast_bridge


class FakeDevice:
    def __init__(self, name):
        self.name = name


def test_pick_device_matches_name_hint():
    devices = [FakeDevice("Living Room speaker"), FakeDevice("Nest Mini Quarto")]
    picked = cast_bridge.pick_device(devices, "nest mini")
    assert picked.name == "Nest Mini Quarto"


def test_pick_device_falls_back_to_first_when_no_match():
    devices = [FakeDevice("Living Room speaker")]
    picked = cast_bridge.pick_device(devices, "nest mini")
    assert picked.name == "Living Room speaker"


def test_pick_device_returns_none_when_empty():
    assert cast_bridge.pick_device([], "nest mini") is None


def test_discover_device_returns_none_on_exception(monkeypatch):
    bridge = cast_bridge.CastBridge()

    def boom(timeout):
        raise RuntimeError("network down")

    monkeypatch.setattr(cast_bridge.pychromecast, "get_chromecasts", boom)

    result = bridge.discover_device()

    assert result is None
    assert bridge.get_active_device() is None
