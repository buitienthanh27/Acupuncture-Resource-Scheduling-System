import unittest
import observe as monitor


def sample(second):
    return dict(at=second, available=8192 - second, total=16384, ticks=100 * second,
                idle=60 * second, wait=5 * second, current=2048 * monitor.MIB,
                peak=2500 * monitor.MIB, disk=(50e9, 25e9),
                cpu=dict(usage_usec=second * 300000, nr_throttled=0),
                events=dict(oom_kill=0, oom=0, high=0))


class TestObservation(unittest.TestCase):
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
        self.assertTrue(status[5432])
        self.assertFalse(status[443])


if __name__ == "__main__":
    unittest.main()
