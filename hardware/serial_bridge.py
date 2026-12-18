"""Forward the Arduino's HC-SR04 readings from USB serial to the parking API.

The Arduino prints lines like ``D1: 75 cm | D2: 77 cm | Display: 0:2`` about 2-3 times a second.
D1 drives spot A-01 and D2 drives A-02. A change is sent once it holds for DEBOUNCE readings.
A parked car is re-sent every REASSERT_S, so the site's "restore" button cannot free its spot for long.
An empty spot is not re-sent, so the "fill all" button can fill it.

    pip install pyserial
    python hardware/serial_bridge.py            # finds the Arduino on any USB port
    python hardware/serial_bridge.py --port COM3
"""

import argparse
import json
import re
import time
from urllib.request import Request, urlopen

LINE = re.compile(r"D1:\s*(-?\d+)\s*cm\s*\|\s*D2:\s*(-?\d+)\s*cm")

REASSERT_S = 3
# USB vendor IDs of Arduino boards and their clones: WCH CH340, Arduino, Arduino.org.
ARDUINO_VIDS = {0x1A86, 0x2341, 0x2A03}


def parse_line(line):
    """Return (d1_cm, d2_cm) or None for lines that are not a reading."""
    match = LINE.search(line)
    return (int(match[1]), int(match[2])) if match else None


def find_port(ports):
    """Pick the Arduino from (device, vid) pairs: a known board first, else the only port there is."""
    boards = [device for device, vid in ports if vid in ARDUINO_VIDS]
    if boards:
        return boards[0]
    return ports[0][0] if len(ports) == 1 else None


def is_occupied(distance_cm, threshold_cm):
    # The HC-SR04 reports 0 or less on a timeout, which means nothing is in range.
    return 0 < distance_cm < threshold_cm


class Debouncer:
    """Report a new state only after it is seen `count` times in a row."""

    def __init__(self, count):
        self.count, self.candidate, self.seen, self.stable = count, None, 0, None
        self.sent_at = 0

    def update(self, state):
        self.seen = self.seen + 1 if state == self.candidate else 1
        self.candidate = state
        if self.seen >= self.count and state != self.stable:
            self.stable = state
            return True
        return False

    def needs_reassert(self, now):
        return self.stable is True and now - self.sent_at >= REASSERT_S


def send(api, spot, floor, distance, occupied):
    body = json.dumps({
        "device_id": "arduino-uno-serial",
        "spot_code": spot,
        "floor": floor,
        "distance_cm": distance,
        "raw_state": int(occupied),
        "is_occupied": occupied,
        "timestamp": int(time.time()),
    }).encode()
    request = Request(f"{api.rstrip('/')}/telemetry/sensor-event", body, {"Content-Type": "application/json"})
    with urlopen(request, timeout=3) as response:
        response.read()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", help="serial port, such as COM3; found automatically when left out")
    parser.add_argument("--baud", type=int, default=9600)
    parser.add_argument("--api", default="http://127.0.0.1:8000/api/v1")
    parser.add_argument("--floor", type=int, default=1)
    parser.add_argument("--spots", default="A-01,A-02", help="spots for D1 and D2")
    parser.add_argument("--threshold", type=float, default=15, help="occupied below this distance, cm")
    parser.add_argument("--debounce", type=int, default=2, help="equal readings needed before a change")
    args = parser.parse_args()

    import serial  # pyserial
    from serial.tools import list_ports

    spots = args.spots.split(",")
    # Runs unattended at logon: keep waiting for the Arduino to be plugged in or replugged.
    while True:
        debouncers = [Debouncer(args.debounce) for _ in spots]
        # Look again on every attempt: Windows gives the board a new COM number on another USB socket.
        device = args.port or find_port([(p.device, p.vid) for p in list_ports.comports()])
        try:
            if device is None:
                raise serial.SerialException("no Arduino found")
            with serial.Serial(device, args.baud, timeout=2) as port:
                print(f"Listening on {device}, sending to {args.api} (floor {args.floor}, {spots})")
                while True:
                    reading = parse_line(port.readline().decode(errors="ignore"))
                    if not reading:
                        continue
                    for spot, debouncer, distance in zip(spots, debouncers, reading):
                        changed = debouncer.update(is_occupied(distance, args.threshold))
                        now = time.monotonic()
                        if not changed and not debouncer.needs_reassert(now):
                            continue
                        occupied = debouncer.stable
                        try:
                            send(args.api, spot, args.floor, distance, occupied)
                            debouncer.sent_at = now
                            if changed:
                                print(f"{spot}: {'occupied' if occupied else 'free'} ({distance} cm)")
                        except OSError as error:
                            debouncer.stable = None  # resend on the next reading
                            print(f"{spot}: API error, will retry: {error}")
        except serial.SerialException as error:
            print(f"{device or 'Arduino'} unavailable, retrying in 5 s: {error}")
            time.sleep(5)


if __name__ == "__main__":
    main()
