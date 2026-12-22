import json
import unittest
from unittest.mock import patch
from review_triage import BOT, MARKER, classify, fetch, summary


class Triage(unittest.TestCase):
    def setUp(self):
        self.state = dict(commit_sha="abc", status="completed", has_unresolved_findings=True)
        self.comment = dict(author={"__typename": "Bot", "login": BOT}, body="sample",
                            originalCommit={"oid": "abc"}, url="url")
        self.thread = dict(isResolved=False, isOutdated=False, path="docs/demo.md", line=1,
                           comments={"nodes": [self.comment]})

    def result(self, opened=True):
        return classify([self.thread], "abc", self.state, opened)["状態"]

    def test_document(self):
        self.assertEqual(self.result(), "修正候補あり")
        self.assertEqual(self.result(False), "要確認")

    def test_protected(self):
        for path in ["AGENTS.md", ".github/workflows/test.yml", "scripts/test.sh"]:
            self.thread["path"] = path
            self.assertEqual(self.result(), "要確認")

    def test_stale(self):
        self.thread["isOutdated"] = True
        self.assertEqual(self.result(), "要確認")
        self.thread["isOutdated"] = False
        self.comment["originalCommit"] = None
        self.assertEqual(self.result(), "要確認")

    def test_pending(self):
        self.state["status"] = "running"
        self.assertEqual(self.result(), "最新レビュー未確認")

    def test_resolved(self):
        self.thread["isResolved"] = True
        self.assertIn("要確認", self.result())
        self.state["has_unresolved_findings"] = False
        self.assertEqual(self.result(), "未解決指摘なし")

    def test_impersonation(self):
        self.comment["author"]["__typename"] = "User"
        self.assertFalse(classify([self.thread], "abc", self.state, True)["未解決スレッド"])
        item = dict(user={"login": BOT + "[bot]", "type": "User"},
                    body=MARKER + json.dumps({"code_review": self.state}))
        self.assertFalse(summary([item], "abc"))
        item["user"]["type"] = "Bot"
        self.assertFalse(summary([item], "old"))
        self.assertEqual(summary([item], "abc"), self.state)

    @patch("review_triage.subprocess.check_output")
    def test_changed_head(self, read):
        def page(head):
            threads = dict(nodes=[], pageInfo=dict(hasNextPage=True, endCursor="next"))
            return json.dumps({"data": {"repository": {"pullRequest": dict(
                headRefOid=head, reviewThreads=threads)}}})
        read.side_effect = [page("abc"), page("def")]
        with self.assertRaises(SystemExit):
            fetch(1)


if __name__ == "__main__":
    unittest.main()
