import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / "scripts"))
from memory_update import decide, in_range  # noqa: E402

NOW = datetime(2030, 1, 31, tzinfo=timezone.utc)


def rel(tag, days, **extra):
    return {"tag_name": tag, "published_at": (NOW - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ"), **extra}


def adv(text, name="mcp-memory-service"):
    return {"ghsa_id": "GHSA-test", "vulnerabilities": [{"package": {"name": name}, "vulnerable_version_range": text}]}


class Decide(unittest.TestCase):
    def check(self, releases, advisories, update="", major="", current="1.0.0"):
        result = decide(current, 5, releases, advisories, NOW)
        self.assertEqual((result["update"], result["major"]), (update, major))

    def test_steady_releases_do_not_block_updates(self):
        self.check([rel("v1.3.0", 1), rel("v1.2.0", 4), rel("v1.1.0", 7)], [], "1.1.0")

    def test_nothing_old_enough(self):
        self.check([rel("v1.1.0", 4)], [])

    def test_major_does_not_hide_minor(self):
        self.check([rel("v2.0.0", 6), rel("v1.9.0", 8)], [], "1.9.0", "2.0.0")

    def test_security_fix_skips_the_wait(self):
        self.check([rel("v1.3.0", 0), rel("v1.2.0", 1), rel("v1.1.0", 9)], [adv("<= 1.1.0")], "1.2.0")

    def test_old_enough_security_fix_is_preferred(self):
        self.check([rel("v1.3.0", 0), rel("v1.2.0", 6)], [adv("< 1.2.0")], "1.2.0")

    def test_security_fix_only_in_next_major_asks(self):
        self.check([rel("v2.0.0", 0), rel("v1.1.0", 9)], [adv("< 2.0.0")], "1.1.0", "2.0.0")

    def test_other_package_and_prerelease_are_ignored(self):
        self.check([rel("v1.1.0", 0), rel("v1.2.0", 9, prerelease=True), rel("v1.3.0-rc1", 9)], [adv("<= 1.0.0", "other")])

    def test_ranges(self):
        self.assertTrue(in_range((1, 5, 0), ">= 1.0.0, < 2.0.0"))
        self.assertFalse(in_range((2, 0, 0), ">= 1.0.0, < 2.0.0"))
        self.assertFalse(in_range((1, 0, 0), ""))


if __name__ == "__main__":
    unittest.main()
