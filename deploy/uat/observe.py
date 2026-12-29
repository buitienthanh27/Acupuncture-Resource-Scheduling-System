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
    return {port: port in listening for port in [80, 443, 5432, 18443, 18444, 55439]}


def block_roots(device, seen=frozenset()):
    """Follow partitions and stacked block devices. Unknown backing is never proof of isolation."""
    node = device.resolve(strict=True)
    if node in seen:
        raise ValueError("block cycle")
    if (node / "partition").exists():
        return block_roots(node.parent, seen | {node})
    children = list((node / "slaves").iterdir())
    if children:
        return set().union(*(block_roots(child, seen | {node}) for child in children))
    if node.name.startswith(("loop", "ram", "zram", "dm-", "md")):
        raise ValueError("unknown backing")
    return {node}


def volume_status(target, system, parent):
    if target in (system, parent):
        return "shared"
    try:
        if block_roots(target) & (block_roots(system) | block_roots(parent)):
            return "shared"
        return "separate_block"
    except (OSError, ValueError, RuntimeError):
        return "unknown"


def disk():
    try:
        if VOLUME.is_symlink() or not VOLUME.is_mount():
            return "not_mounted", None
        device = VOLUME.stat().st_dev
        if os.major(device) == 0:
            return "non_block", None

        def block(dev):
            return Path("/sys/dev/block") / f"{os.major(dev)}:{os.minor(dev)}"

        status = volume_status(block(device), block(Path("/").stat().st_dev), block(VOLUME.parent.stat().st_dev))
        if status != "separate_block":
            return status, None
        fs = os.statvfs(VOLUME)
        if VOLUME.stat().st_dev != device:
            return "changed", None
        return status, (fs.f_blocks * fs.f_frsize, fs.f_bavail * fs.f_frsize, device)
    except OSError:
        return "unknown", None


def block_counters(device):
    # Linux block/stat counts 512-byte sectors, including on 4K devices.
    path = Path("/sys/dev/block") / f"{os.major(device)}:{os.minor(device)}" / "stat"
    parts = read(path).split()
    if len(parts) < 11 or not all(s.isdigit() for s in parts[:8]):
        return None
    return tuple(int(parts[i]) for i in (0, 2, 3, 4, 6, 7))


def volume_io(rows, elapsed):
    if elapsed <= 0:
        return {"status": "short_sample"}
    samples = [row.get("block_io") for row in rows]
    if any(c is None for c in samples):
        return {"status": "unavailable"}
    if any(x > y for a, b in zip(samples, samples[1:]) for x, y in zip(a, b)):
        return {"status": "counter_reset"}
    delta = [y - x for x, y in zip(samples[0], samples[-1])]
    result = {"status": "measured"}
    for op, (count, sectors, ticks) in (("read", delta[:3]), ("write", delta[3:])):
        result[op] = dict(requests=count, bytes=sectors * 512,
                          mib_per_second=round(sectors * 512 / MIB / elapsed, 3),
                          mean_wait_ms=round(ticks / count, 3) if count else None)
    return result


def snapshot():
    mem = counters(read("/proc/meminfo"))
    cpu = list(map(int, read("/proc/stat").splitlines()[0].split()[1:9]))
    status, volume = disk()
    return dict(at=time.monotonic(), available=mem["MemAvailable"] / 1024,
                total=mem["MemTotal"] / 1024, ticks=sum(cpu), idle=cpu[3], wait=cpu[4],
                current=number(SLICE / "memory.current"), peak=number(SLICE / "memory.peak"),
                events=counters(read(SLICE / "memory.events")), cpu=counters(read(SLICE / "cpu.stat")),
                volume_status=status, disk=volume,
                block_io=block_counters(volume[2]) if volume else None)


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
    statuses = {r["volume_status"] for r in rows}
    result["volume_status"] = statuses.pop() if len(statuses) == 1 else "changed"
    if result["volume_status"] == "separate_block":
        volumes = {(r["disk"][0], r["disk"][2]) if r["disk"] else None for r in rows}
        if len(volumes) != 1 or None in volumes:
            result["volume_status"] = "changed"
    if result["volume_status"] == "separate_block":
        size = last["disk"][0]
        free = min(r["disk"][1] for r in rows)
        result["volume_io"] = volume_io(rows, elapsed)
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
    parser.add_argument("--verify-volume", action="store_true")
    args = parser.parse_args()
    if not sys.platform.startswith("linux") or not 0 <= args.seconds <= 86400 or not 1 <= args.interval <= 300:
        parser.error("Linux required, seconds 0..86400, interval 1..300")
    if args.verify_volume:
        status, volume = disk()
        if status != "separate_block" or not volume:
            sys.exit("VOLUME_REQUIRED " + status)
        print(volume[2])
        return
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
