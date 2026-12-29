#!/usr/bin/env python3
"""Decide which upstream release of mcp-memory-service to take.

Usage: memory_update.py CURRENT WAIT_DAYS RELEASES.json ADVISORIES.json
Prints: update=<version or empty>, major=<version or empty>, security=<advisory ids or empty>

- Normal case: the newest release that is at least WAIT_DAYS old, never simply the latest one.
  Upstream releases every few days, so the latest release is rarely old enough.
- Security case: an advisory covers the current version. An old enough release that fixes it is
  preferred; otherwise the smallest fixed release is taken without waiting.
- `update` stays within the current major version. `major` only asks for approval.
"""
import json
import re
import sys
from datetime import datetime, timedelta, timezone

PACKAGE = "mcp-memory-service"
OPS = {
    "<": lambda a, b: a < b,
    "<=": lambda a, b: a <= b,
    ">": lambda a, b: a > b,
    ">=": lambda a, b: a >= b,
    "=": lambda a, b: a == b,
}


def parse(text):
    """'v13.6.0' -> (13, 6, 0); None for anything else, such as a prerelease."""
    match = re.fullmatch(r"v?(\d+)(?:\.(\d+))?(?:\.(\d+))?", (text or "").strip())
    return tuple(int(part or 0) for part in match.groups()) if match else None


def in_range(version, text):
    """True when every condition of a range such as '>= 13.0.0, < 13.6.0' holds."""
    conditions = []
    for part in (text or "").split(","):
        match = re.fullmatch(r"\s*(<=|>=|<|>|=)?\s*(\S+)\s*", part)
        limit = parse(match.group(2)) if match else None
        if limit is None:
            return False
        conditions.append(OPS[match.group(1) or "="](version, limit))
    return bool(conditions) and all(conditions)


def affecting(version, advisories):
    return sorted({
        advisory["ghsa_id"]
        for advisory in advisories
        for item in advisory.get("vulnerabilities") or []
        if (item.get("package") or {}).get("name") == PACKAGE
        and in_range(version, item.get("vulnerable_version_range"))
    })


def decide(current, wait_days, releases, advisories, now):
    cur = parse(current)
    limit = now - timedelta(days=wait_days)
    newer = {}
    for release in releases:
        version = parse(release["tag_name"])
        if release.get("draft") or release.get("prerelease") or version is None or version <= cur:
            continue
        published = datetime.fromisoformat(release["published_at"].replace("Z", "+00:00"))
        newer[version] = published <= limit

    security = affecting(cur, advisories)

    def pick(versions):
        aged = [v for v in versions if newer[v]]
        if not security:
            return max(aged, default=None)
        fixed = [v for v in versions if not set(security) & set(affecting(v, advisories))]
        return max((v for v in fixed if newer[v]), default=None) or min(fixed, default=None) or max(aged, default=None)

    update = pick([v for v in newer if v[0] == cur[0]])
    major = pick([v for v in newer if v[0] > cur[0]])
    text = lambda v: ".".join(map(str, v)) if v else ""  # noqa: E731
    return {"update": text(update), "major": text(major), "security": ",".join(security)}


def main():
    current, wait_days, releases, advisories = sys.argv[1:5]
    if parse(current) is None:
        sys.exit("could not read the current version")
    with open(releases, encoding="utf-8") as file:
        releases = json.load(file)
    with open(advisories, encoding="utf-8") as file:
        advisories = json.load(file)
    result = decide(current, int(wait_days), releases, advisories, datetime.now(timezone.utc))
    for key, value in result.items():
        print(f"{key}={value}")


if __name__ == "__main__":
    main()
