import unittest
from unittest.mock import patch

from conditional_merge import execute, snapshot

SHA = "a" * 40
BASE = ("owner/repo", "main", "b", SHA)


class ConditionalMerge(unittest.TestCase):
    def setUp(self):
        def mock(name, value):
            patcher = patch("conditional_merge." + name, return_value=value)
            self.addCleanup(patcher.stop)
            return patcher.start()
        self.read = mock("snapshot", BASE)
        self.commit = mock("api", {"parents": [{"sha": "b"}]})
        self.check = mock("preview", (SHA, []))
        self.put = mock("subprocess.check_output", b'{"merged":true,"sha":"done"}')

    def test_exact_sha(self):
        self.assertEqual(execute("22", SHA), "done")
        self.put.assert_called_once()
        self.assertIn("sha=" + SHA, self.put.call_args[0][0])

    def test_wrong_sha(self):
        for value in ["", "a" * 7, "c" * 40]:
            with self.assertRaises(ValueError):
                execute("22", value)
        self.put.assert_not_called()

    def test_failed_checks(self):
        for result in [(SHA, ["pending"]), ("other", [])]:
            self.check.return_value = result
            with self.assertRaises(ValueError):
                execute("22", SHA)
        self.put.assert_not_called()

    def test_changed_base(self):
        self.read.side_effect = [BASE, ("owner/repo", "main", "new", SHA)]
        with self.assertRaises(ValueError):
            execute("22", SHA)
        self.put.assert_not_called()

    def test_stale(self):
        self.commit.return_value = {"parents": [{"sha": "old"}]}
        with self.assertRaises(ValueError):
            execute("22", SHA)
        self.put.assert_not_called()

    def test_no_retry(self):
        self.put.return_value = b'{"merged":false}'
        with self.assertRaises(ValueError):
            execute("22", SHA)
        self.put.assert_called_once()

    def test_label_removed(self):
        self.commit.return_value = dict(base={"repo": {}}, labels=[], state="open",
            draft=False)
        self.commit.return_value["base"].update(ref="main", repo=dict(
            id=1, owner=dict(login="owner"), default_branch="main"))
        self.commit.return_value.update(head=dict(repo=dict(id=1)), user=dict(login="owner"))
        with self.assertRaises(ValueError):
            snapshot("22")


if __name__ == "__main__":
    unittest.main()
