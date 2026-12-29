import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import observe as monitor


def sample(second):
    return dict(at=second, available=8192 - second, total=16384, ticks=100 * second,
                idle=60 * second, wait=5 * second, current=2048 * monitor.MIB,
                peak=2500 * monitor.MIB, volume_status="separate_block", disk=(50e9, 25e9, 1),
                cpu=dict(usage_usec=second * 300000, nr_throttled=0),
                events=dict(oom_kill=0, oom=0, high=0))


class TestObservation(unittest.TestCase):
    def test_verify_for_deployment(self):
        with patch.object(monitor.sys, "platform", "linux"), patch.object(
                monitor.sys, "argv", ["observe.py", "--verify-volume"]), patch("builtins.print") as output:
            for status in ("not_mounted", "unknown", "non_block", "shared", "changed"):
                with patch.object(monitor, "disk", return_value=(status, None)):
                    with self.assertRaisesRegex(SystemExit, "VOLUME_REQUIRED " + status):
                        monitor.main()
            output.assert_not_called()
            with patch.object(monitor, "disk", return_value=("separate_block", (50e9, 25e9, 2523))):
                monitor.main()
            output.assert_called_once_with(2523)

    def test_device_io(self):
        with patch.object(monitor.os, "major", return_value=8, create=True), patch.object(
                monitor.os, "minor", return_value=16, create=True), patch.object(monitor, "read") as read:
            read.return_value = "1 2 3 4 5 6 7 8 9 10 11"
            self.assertEqual(monitor.block_counters(1), (1, 3, 4, 5, 7, 8))
            for invalid in ("", "1 2", "1 2 x 4 5 6 7 8 9 10 11"):
                read.return_value = invalid
                self.assertIsNone(monitor.block_counters(1))
        a = dict(sample(0), block_io=(4, 8, 12, 1, 3, 5))
        b = dict(sample(2), block_io=(4, 8, 12, 11, 4099, 25))
        result = monitor.summarize([a, b])["volume_io"]
        self.assertEqual(result["read"]["requests"], 0)
        self.assertIsNone(result["read"]["mean_wait_ms"])
        self.assertEqual(result["write"], dict(requests=10, bytes=2*monitor.MIB, mib_per_second=1, mean_wait_ms=2))
        self.assertEqual(monitor.summarize([a, sample(1), b])["volume_io"]["status"], "unavailable")
        self.assertEqual(monitor.summarize([a, dict(b, block_io=(4, 8, 10, 11, 4099, 25)), b])["volume_io"]["status"],
                         "counter_reset")
        self.assertEqual(monitor.summarize([a])["volume_io"]["status"], "short_sample")

    def test_tmpfs_no_disk_estimate(self):
        with patch.object(monitor, "VOLUME") as mount, patch.object(monitor.os, "major", return_value=0, create=True):
            mount.is_symlink.return_value = False
            mount.is_mount.return_value = True
            self.assertEqual(monitor.disk(), ("non_block", None))
        result = monitor.summarize([dict(sample(0), volume_status="non_block", disk=None)])
        self.assertNotIn("disk_estimate_gb", result)
        self.assertNotIn("volume_io", result)

    def test_block_device_isolation(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            for name in ("vda", "vdb", "loop0", "dm-1"):
                (root / name / "slaves").mkdir(parents=True)
            for name in ("vda1", "vda2"):
                (root / "vda" / name).mkdir()
                (root / "vda" / name / "partition").touch()
            system = root / "vda" / "vda1"
            for name, expected in (("vda/vda2", "shared"), ("vdb", "separate_block"),
                                   ("loop0", "unknown"), ("dm-1", "unknown"), ("missing", "unknown")):
                self.assertEqual(monitor.volume_status(root / name, system, system), expected)
            self.assertEqual(monitor.volume_status(root / "vdb", system, root / "vdb"), "shared")

    def test_volume_replaced_mid_run(self):
        for change in (dict(disk=(50e9, 25e9, 2)), dict(disk=(60e9, 25e9, 1)),
                       dict(volume_status="unknown", disk=None)):
            result = monitor.summarize([sample(0), dict(sample(30), **change), sample(60)])
            self.assertEqual(result["volume_status"], "changed")
            self.assertNotIn("disk_estimate_gb", result)
            self.assertNotIn("volume_io", result)

    def test_baseline(self):
        result = monitor.summarize([dict(sample(0), current=None, disk=None)])
        self.assertEqual(result["slice"], "absent_or_interrupted")
        self.assertNotIn("ram_estimate_mib", result)
        self.assertNotIn("disk_estimate_gb", result)

    def test_sample(self):
        result = monitor.summarize([sample(0), sample(30), sample(60)])
        self.assertEqual(result["host_busy_pct"], 35)
        self.assertEqual(result["host_iowait_pct"], 5)
        self.assertEqual(result["min_available_mib"], 8132)
        self.assertEqual(result["slice_mean_cores"], 0.3)
        self.assertEqual(result["ram_estimate_mib"], 3584)
        self.assertEqual(result["disk_estimate_gb"], 47)

    def test_suppress_estimate(self):
        self.assertNotIn("ram_estimate_mib", monitor.summarize([sample(0)]))
        for key in ("high", "oom", "oom_kill"):
            rows = [sample(0), sample(30), sample(60)]
            rows[-1]["events"][key] = 1
            self.assertEqual(monitor.summarize(rows)["slice"], "memory_pressure")
            self.assertNotIn("ram_estimate_mib", monitor.summarize(rows))
            rows[1]["events"][key] = 2
            self.assertEqual(monitor.summarize(rows)["slice"], "unknown_or_reset")

    def test_ports(self):
        self.assertIsNone(monitor.ports(["", ""]))
        status = monitor.ports(["0: 0100007F:480B 0 0A", "1: 0000:01BB 0 01\n2: 0000:1538 0 0A"])
        self.assertTrue(status[18443])
        self.assertFalse(status[18444])
        self.assertTrue(monitor.ports(["0: 0100007F:480C 0 0A"])[18444])
        self.assertTrue(status[5432])
        self.assertFalse(status[443])


if __name__ == "__main__":
    unittest.main()
