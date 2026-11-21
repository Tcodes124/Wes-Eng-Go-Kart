"""Run from the pit folder:  python3 -m unittest -v"""

import unittest

import telemetry as tl
from simulator import KartSimulator


def sample():
    return tl.Telemetry(
        seq=65535, uptime_ms=123456, lap=7, current_lap_ms=62400, last_lap_ms=63120,
        best_lap_ms=62810, speed_kmh=45.3, lat=37.1234567, lon=-122.7654321,
        pack_v=48.52, pack_a=-12.3, charge_pct=64, batt_temp_c=41, motor_temp_c=-5,
        ctrl_temp_c=55, max_lat_g=-1.23, max_long_g=0.45, gps_fix=True, sd_ok=False,
        msg_ack=True, msg_echo=11,
    )


class PacketTests(unittest.TestCase):
    def test_sizes_match_architecture_doc(self):
        self.assertEqual(tl.UPLINK_SIZE, 46)
        self.assertEqual(tl.DOWNLINK_SIZE, 5)

    def test_crc_check_value(self):
        # Standard check value for CRC-16/CCITT-FALSE. Use this to test the firmware's CRC too.
        self.assertEqual(tl.crc16_ccitt(b"123456789"), 0x29B1)

    def test_telemetry_round_trip(self):
        t = sample()
        packet = tl.encode_telemetry(t)
        self.assertEqual(len(packet), 46)
        self.assertEqual(tl.decode_telemetry(packet), t)

    def test_corrupted_packet_rejected(self):
        packet = bytearray(tl.encode_telemetry(sample()))
        packet[10] ^= 0x01
        with self.assertRaises(tl.PacketError):
            tl.decode_telemetry(bytes(packet))

    def test_wrong_length_rejected(self):
        with self.assertRaises(tl.PacketError):
            tl.decode_telemetry(b"\x01" * 45)

    def test_out_of_range_values_are_clamped(self):
        t = sample()
        t.charge_pct = 140
        t.batt_temp_c = 300
        out = tl.decode_telemetry(tl.encode_telemetry(t))
        self.assertEqual(out.charge_pct, 100)
        self.assertEqual(out.batt_temp_c, 127)

    def test_driver_message_round_trip(self):
        packet = tl.encode_driver_message(9, 2)
        self.assertEqual(len(packet), 5)
        self.assertEqual(tl.decode_driver_message(packet), (9, 2))

    def test_serial_lines(self):
        packet = tl.encode_driver_message(3, 1)
        self.assertEqual(tl.parse_line(tl.frame_line("M", packet)), ("M", packet))
        self.assertEqual(tl.parse_line(b"LoRa init ok\r\n"), (None, None))
        self.assertEqual(tl.parse_line(b"T:zz\n"), (None, None))


class SimulatorTests(unittest.TestCase):
    def test_laps_and_packets(self):
        sim = KartSimulator(seed=1)
        for _ in range(int(150 / 0.02)):  # 150 simulated seconds
            sim.step(0.02)
        t = tl.decode_telemetry(tl.encode_telemetry(sim.make_telemetry()))
        self.assertGreaterEqual(t.lap, 2)
        self.assertGreater(t.last_lap_ms, 30000)
        self.assertLess(t.charge_pct, 100)

    def test_flat_battery_starts_new_session(self):
        sim = KartSimulator(seed=4)
        for _ in range(int(60 / 0.02)):
            sim.step(0.02)
        sim.soc = 0.0  # pretend the battery just ran out
        for _ in range(int(30 / 0.02)):  # coast to a stop, wait 10 s, restart
            sim.step(0.02)
        t = sim.make_telemetry()
        self.assertGreaterEqual(t.charge_pct, 98)  # full again, minus a few seconds of driving
        self.assertEqual(t.lap, 1)
        self.assertLess(t.uptime_ms, 30000)

    def test_message_waits_for_ok_when_auto_ack_is_off(self):
        sim = KartSimulator(seed=3)
        sim.auto_ack = False  # someone has the driver view open
        sim.receive(tl.encode_driver_message(4, 9))  # RAIN
        for _ in range(int(8 / 0.02)):
            sim.step(0.02)
        t = sim.make_telemetry()
        self.assertEqual(t.msg_echo, 4)   # it reached the kart's screen
        self.assertFalse(t.msg_ack)       # but nobody pressed OK yet
        self.assertTrue(sim.press_ok())
        self.assertTrue(sim.make_telemetry().msg_ack)
        self.assertFalse(sim.press_ok())  # nothing left to clear

    def test_driver_acknowledges_message(self):
        sim = KartSimulator(seed=2)
        sim.receive(tl.encode_driver_message(5, 2))
        self.assertEqual(sim.make_telemetry().msg_echo, 5)
        for _ in range(int(5 / 0.02)):
            sim.step(0.02)
        self.assertTrue(sim.make_telemetry().msg_ack)


class LiveTimingTests(unittest.TestCase):
    def test_time_at_distance_interpolates(self):
        from server import time_at_distance
        trace = [[0, 0], [10, 1000], [30, 2000]]
        self.assertEqual(time_at_distance(trace, 20), 1500)
        self.assertIsNone(time_at_distance(trace, 31))

    def test_sectors_delta_and_reference_from_simulated_laps(self):
        import tempfile
        from server import PitState
        config = {"race_laps": 25, "pack_capacity_wh": 880, "batt_temp_max_c": 50, "motor_temp_max_c": 70,
                  "ctrl_temp_max_c": 65, "temp_warn_margin_c": 5, "min_pack_v": 42, "link_timeout_s": 3,
                  "max_packet_loss_pct": 20}
        with tempfile.TemporaryDirectory() as logs:
            state = PitState(config, "simulator", logs)
            sim = KartSimulator(seed=5)
            for step in range(int(240 / 0.02)):  # 4 simulated minutes, packets at 4 Hz
                sim.step(0.02)
                if step % 12 == 0:
                    state.on_raw_uplink(tl.encode_telemetry(sim.make_telemetry()))
            snap = state.snapshot(include_trail=True)
            state.log.file.close()
        full = [lap for lap in snap["laps"] if lap["complete"]]
        self.assertGreaterEqual(len(full), 2)
        for lap in full[1:]:  # sectors need a reference length, which the first full lap provides
            self.assertNotIn(None, lap["sectors"])
            self.assertEqual(sum(lap["sectors"]), lap["time_ms"])
        self.assertEqual(snap["timing"]["ref"]["time_ms"], min(lap["time_ms"] for lap in full))
        self.assertIsNotNone(snap["timing"]["delta_ms"])
        self.assertLess(abs(snap["timing"]["delta_ms"]), 5000)
        self.assertTrue(snap["ref_trace"])
        self.assertEqual(len(snap["raw_hex"]), tl.UPLINK_SIZE * 2)


if __name__ == "__main__":
    unittest.main()
