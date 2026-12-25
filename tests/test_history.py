"""The odds history only ever grows: run with  python -m unittest discover -s tests -p 'test_*.py'"""
import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import build_data


class HistoryTest(unittest.TestCase):
    def test_appends_and_never_rewrites(self):
        with tempfile.TemporaryDirectory() as d:
            build_data.HIST_DIR = d
            a = {"k": "2026-12-27|BOS|NYR", "kind": "props", "at": "2026-12-27T14:00:00Z", "hrs": 10.0, "s": [["X", {"FanDuel": [1.5, -120, 100]}]]}
            b = dict(a, at="2026-12-27T19:00:00Z", hrs=5.0)
            c = dict(a, at="2027-01-02T19:00:00Z", hrs=2.0)
            build_data.hist_append([a])
            build_data.hist_append([b, c])
            dec = [json.loads(x) for x in open(os.path.join(d, "odds-2026-12.jsonl"), encoding="utf-8")]
            jan = [json.loads(x) for x in open(os.path.join(d, "odds-2027-01.jsonl"), encoding="utf-8")]
            self.assertEqual([r["hrs"] for r in dec], [10.0, 5.0])          # the earlier check is still there, unchanged
            self.assertEqual([r["hrs"] for r in jan], [2.0])                # each month has its own file
            build_data.hist_append([])                                      # nothing to add leaves the files alone
            self.assertEqual(len(open(os.path.join(d, "odds-2026-12.jsonl")).readlines()), 2)


if __name__ == "__main__":
    unittest.main()
