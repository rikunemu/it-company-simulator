import unittest
from issue_status import classify


class StatusTest(unittest.TestCase):
    issue = dict(number=11, state="open", labels=[dict(name="ai:ready")])
    request = dict(body="@codex 実装", user=dict(login="owner"))

    def test_ready(self):
        self.assertIn("未検出", classify(self.issue, [], [dict(body="Closes #110")]))

    def test_stop(self):
        self.assertIn("再送停止", classify(self.issue, [self.request] * 2, []))

    def test_response(self):
        bot = dict(body="結果", user=dict(login="chatgpt-codex-connector[bot]"))
        self.assertIn("Botコメントあり", classify(self.issue, [self.request, bot], []))

    def test_pr(self):
        self.assertIn("[12]", classify(self.issue, [], [dict(number=12, body="Fixes #11")]))

    def test_blocked(self):
        issue = dict(self.issue, labels=self.issue["labels"] + [dict(name="ai:blocked")])
        self.assertEqual("着手待ち", classify(issue, [], []))


if __name__ == "__main__":
    unittest.main()
