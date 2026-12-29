"""Read-only Linux snapshot or timed sample. No command lines, identities or network addresses."""
import argparse
import json
import math
import os
from pathlib import Path
import sys
import time

SLICE = Path("/sys/fs/cgroup/clinicflow.slice")
VOLUME = Path("/srv/clinicflow-uat")
MIB = 1024 ** 2


def read(path):
    try:
        return Path(path).read_text(encoding="utf-8")
    except OSError:
        return ""


def number(path):
    text = read(path).strip()
    return int(text) if text.isdigit() else None


def counters(text):
    return {parts[0].rstrip(":"): int(parts[1]) for parts in map(str.split, text.splitlines())
            if len(parts) >= 2 and parts[1].isdigit()}


def ports(tables):
    if not any(tables):
        return None
    listening = {int(fields[1].split(":")[-1], 16) for table in tables
                 for fields in map(str.split, table.splitlines()) if len(fields) > 3 and fields[3] == "0A"}
    return {port: port in listening for port in [80, 443, 5432, 18443, 55439]}


def disk():
    if not VOLUME.is_mount() or VOLUME.stat().st_dev == VOLUME.parent.stat().st_dev:
        return None
    fs = os.statvfs(VOLUME)
    return fs.f_blocks * fs.f_frsize, fs.f_bavail * fs.f_frsize


def snapshot():
    mem = counters(read("/proc/meminfo"))
    cpu = list(map(int, read("/proc/stat").splitlines()[0].split()[1:9]))
    return dict(at=time.monotonic(), available=mem["MemAvailable"] / 1024,
                total=mem["MemTotal"] / 1024, ticks=sum(cpu), idle=cpu[3], wait=cpu[4],
                current=number(SLICE / "memory.current"), peak=number(SLICE / "memory.peak"),
                events=counters(read(SLICE / "memory.events")), cpu=counters(read(SLICE / "cpu.stat")),
                disk=disk())


def summarize(rows):
    first, last = rows[0], rows[-1]
    elapsed = last["at"] - first["at"]
    ticks = last["ticks"] - first["ticks"]
    result = dict(samples=len(rows), seconds=round(elapsed, 2), host_mib=round(last["total"]),
                  min_available_mib=math.floor(min(r["available"] for r in rows)))
    if ticks > 0:
        io = max(0, last["wait"] - first["wait"])
        result["host_busy_pct"] = round(100 * (1 - (last["idle"] - first["idle"] + io) / ticks), 2)
        result["host_iowait_pct"] = round(100 * io / ticks, 2)
    if all(r["disk"] is not None for r in rows):
        size = last["disk"][0]
        free = min(r["disk"][1] for r in rows)
        result["volume_gb"] = round(size / 1e9, 3)
        result["volume_min_free_gb"] = round(free / 1e9, 3)
        result["disk_estimate_gb"] = math.ceil((size - free + 8e9 + 2e9) / 0.75 / 1e9)
    if any(r["current"] is None for r in rows):
        result["slice"] = "absent_or_interrupted"
        return result
    peak = max(r["current"] for r in rows)
    result["slice_sample_max_mib"] = math.ceil(peak / MIB)
    if last["peak"] is not None:
        result["slice_lifetime_peak_mib"] = math.ceil(last["peak"] / MIB)
    for group, key in (("events", "oom_kill"), ("events", "oom"), ("events", "high"),
                       ("cpu", "nr_throttled"), ("cpu", "usage_usec")):
        series = [r[group].get(key) for r in rows]
        if None in series or any(a > b for a, b in zip(series, series[1:])):
            result["slice"] = "unknown_or_reset"
            return result
        result[key] = series[-1] - series[0]
    if elapsed > 0:
        result["slice_mean_cores"] = round(result["usage_usec"] / elapsed / 1e6, 3)
    if result["oom_kill"] or result["oom"] or result["high"]:
        result["slice"] = "memory_pressure"
    elif elapsed >= 60 and len(rows) >= 3:
        result["slice"] = "sample_only"
        result["ram_estimate_mib"] = math.ceil(1024 + 1.25 * peak / MIB)
    else:
        result["slice"] = "short_sample"
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--seconds", type=int, default=0)
    parser.add_argument("--interval", type=int, default=5)
    args = parser.parse_args()
    if not sys.platform.startswith("linux") or not 0 <= args.seconds <= 86400 or not 1 <= args.interval <= 300:
        parser.error("Linux required, seconds 0..86400, interval 1..300")
    system = {k: v.strip('"') for k, _, v in (line.partition("=") for line in read("/etc/os-release").splitlines())
              if k in ("ID", "VERSION_ID")}
    root = os.statvfs("/srv" if Path("/srv").is_dir() else "/")
    system.update(srv_free_gb=round(root.f_bavail * root.f_frsize / 1e9, 2),
                  cpus=os.cpu_count(), systemd=Path("/run/systemd/system").is_dir(),
                  controllers=read("/sys/fs/cgroup/cgroup.controllers").split(),
                  listening=ports([read("/proc/net/tcp"), read("/proc/net/tcp6")]),
                  existing_volume=VOLUME.exists(), slice_present=SLICE.is_dir(),
                  timestamp_utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
    rows = [snapshot()]
    deadline = rows[0]["at"] + args.seconds
    while rows[-1]["at"] < deadline:
        time.sleep(min(args.interval, max(0, deadline - time.monotonic())))
        rows.append(snapshot())
    print(json.dumps(dict(host=system, measurements=summarize(rows)), indent=2))


if __name__ == "__main__":
    main()
