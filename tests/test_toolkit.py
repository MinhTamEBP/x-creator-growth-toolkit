import io
import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

from analytics import analyze_csv, summarize
from content_planner import load_hooks, plan, write_csv
from post_formatter import format_post
from post_scheduler import convert_time, localize

class SchedulerTests(unittest.TestCase):
    def test_vietnam_to_new_york(self):
        self.assertEqual(convert_time("2027-01-01T20:30", "Asia/Ho_Chi_Minh", ["America/New_York"])["America/New_York"], "2027-01-01T08:30-05:00")
    def test_day_rollover(self):
        self.assertEqual(convert_time("2027-01-01T23:30", "America/New_York", ["Asia/Tokyo"])["Asia/Tokyo"], "2027-01-02T13:30+09:00")
    def test_summer_offset(self):
        self.assertEqual(convert_time("2027-07-01T20:30", "Asia/Ho_Chi_Minh", ["America/New_York"])["America/New_York"], "2027-07-01T09:30-04:00")
    def test_ambiguous(self):
        with self.assertRaisesRegex(ValueError, "Ambiguous"):
            localize("2027-11-07T01:30", "America/New_York")
    def test_fold(self):
        self.assertNotEqual(localize("2027-11-07T01:30", "America/New_York", 0).utcoffset(), localize("2027-11-07T01:30", "America/New_York", 1).utcoffset())
    def test_nonexistent(self):
        with self.assertRaisesRegex(ValueError, "does not exist"):
            localize("2027-03-14T02:30", "America/New_York")
    def test_offset_rejected(self):
        with self.assertRaises(ValueError):
            localize("2027-01-01T20:30+07:00", "Asia/Ho_Chi_Minh")
    def test_invalid_fold(self):
        with self.assertRaises(ValueError):
            convert_time("2027-01-01T20:30", "Asia/Ho_Chi_Minh", fold=2)

class AnalyticsTests(unittest.TestCase):
    def test_sample(self):
        result = analyze_csv(Path(__file__).parents[1] / "examples" / "analytics_sample.csv")
        self.assertEqual(result["posts"], 2)
        self.assertEqual(result["impressions"], 3000)
        self.assertEqual(result["engagements"], 80)
        self.assertEqual(result["engagement_rate_percent"], 2.67)
    def test_zero(self):
        self.assertIsNone(summarize([])["engagement_rate_percent"])
    def test_negative(self):
        with self.assertRaises(ValueError):
            summarize([dict(impressions="-1", likes="0", replies="0", reposts="0", bookmarks="0")])
    def test_decimal(self):
        with self.assertRaises(ValueError):
            summarize([dict(impressions="1.5", likes="0", replies="0", reposts="0", bookmarks="0")])
    def test_missing_column(self):
        with TemporaryDirectory() as directory:
            file = Path(directory) / "bad.csv"
            file.write_text("impressions,likes\n1,2\n")
            with self.assertRaisesRegex(ValueError, "Missing"):
                analyze_csv(file)

class PlannerTests(unittest.TestCase):
    def test_thirty_days(self):
        rows = plan(date(2027, 1, 30), ["AI", "Media"])
        self.assertEqual(len(rows), 30)
        self.assertEqual(rows[2]["date"], "2027-02-01")
        self.assertEqual(rows[1]["topic"], "Media")
        self.assertTrue(all(row["status"] == "draft" for row in rows))
    def test_empty_topic(self):
        with self.assertRaises(ValueError):
            plan(date(2027, 1, 1), [" "])
    def test_days(self):
        with self.assertRaises(ValueError):
            plan(date(2027, 1, 1), ["AI"], days=0)
    def test_hooks(self):
        hooks = load_hooks()
        self.assertEqual(len(hooks), 12)
        self.assertEqual(len({hook["id"] for hook in hooks}), 12)
        self.assertTrue(all("{topic}" in hook["template"] for hook in hooks))
    def test_csv_quoting(self):
        output = io.StringIO()
        write_csv(plan(date(2027, 1, 1), ["AI, agents"], days=1), output)
        self.assertIn('"AI, agents"', output.getvalue())

class FormatterTests(unittest.TestCase):
    def test_multilingual(self):
        self.assertEqual(format_post("  Tiếng Việt  \r\n\r\n日本語 🐱  "), "Tiếng Việt\n\n日本語 🐱")
    def test_empty(self):
        self.assertEqual(format_post("  \n\t"), "")
    def test_line_structure(self):
        self.assertEqual(format_post("First\n\n- second\n  indented  "), "First\n\n- second\n  indented")

if __name__ == "__main__":
    unittest.main()
