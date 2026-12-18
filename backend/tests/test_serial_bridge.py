import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "serial_bridge", Path(__file__).resolve().parents[2] / "hardware" / "serial_bridge.py"
)
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)


def test_parse_line_reads_both_sensors():
    assert bridge.parse_line("D1: 75 cm | D2: 7 cm | Display: 0:2\r\n") == (75, 7)
    assert bridge.parse_line("Display init") is None


def test_timeout_reading_is_free():
    assert bridge.is_occupied(5, 15)
    assert not bridge.is_occupied(0, 15)
    assert not bridge.is_occupied(80, 15)


def test_debouncer_ignores_a_single_spike():
    debouncer = bridge.Debouncer(2)
    assert [debouncer.update(s) for s in (False, False, True, False, True, True, True)] == [
        False, True, False, False, False, True, False,
    ]


def test_only_a_parked_car_is_reasserted():
    debouncer = bridge.Debouncer(1)
    debouncer.update(False)
    assert not debouncer.needs_reassert(100)
    debouncer.update(True)
    debouncer.sent_at = 100
    assert not debouncer.needs_reassert(101)
    assert debouncer.needs_reassert(100 + bridge.REASSERT_S)


def test_find_port_prefers_an_arduino():
    assert bridge.find_port([("COM1", None), ("COM4", 0x1A86)]) == "COM4"
    assert bridge.find_port([("COM7", None)]) == "COM7"
    assert bridge.find_port([("COM1", None), ("COM2", 0x0403)]) is None
    assert bridge.find_port([]) is None
