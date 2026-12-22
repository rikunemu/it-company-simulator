import unittest
from queue_preview import choose


def issue(n, *extra, **changes):
    data = dict(number=n, state="open", author_association="OWNER",
                labels=[{"name": x} for x in ("ai:ready", "risk:low", *extra)])
    return {**data, **changes}


class QueueTest(unittest.TestCase):
    def test_priority_and_tie(self):
        rows = [issue(1), issue(3, "priority:P0"), issue(2, "priority:P0")]
        self.assertEqual(choose(rows, [], lambda _: []), 2)

    def test_ineligible(self):
        rows = [issue(1, "ai:blocked"), issue(2, "risk:high"),
                issue(3, "human:required"), issue(4, author_association="NONE"),
                issue(5, state="closed"), issue(6, pull_request={}),
                issue(7, labels=[{"name": "ai:ready"}])]
        self.assertIsNone(choose(rows, [], lambda _: self.fail()))

    def test_existing_work(self):
        rows = [issue(1), issue(2), issue(3, body="@Codex task"), issue(4)]
        pulls = [{"body": "Refs #1 and #40"}]
        comments = lambda n: [{"body": "please @codex"}] if n == 2 else []
        self.assertEqual(choose(rows, pulls, comments), 4)

    def test_unavailable_comments_stop_selection(self):
        def unavailable(_):
            raise RuntimeError("offline")
        with self.assertRaises(RuntimeError):
            choose([issue(1)], [], unavailable)


if __name__ == "__main__":
    unittest.main()
