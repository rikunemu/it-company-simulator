from pathlib import Path
import tempfile
import unittest
from repair import repair


class Repairs(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.state = self.root / "attempts"
        self.folder = self.root / "scripts"
        self.folder.mkdir()
        self.test = self.folder / "test.sh"
        self.test.write_bytes(b"exit 0\n")

    def run_check(self):
        return repair(self.root, self.state)

    def test_success(self):
        self.test.write_bytes(b"exit 0\r\n")
        self.test.chmod(0o755)
        self.assertEqual(self.run_check(), 0)
        self.assertEqual(self.test.read_bytes(), b"exit 0\n")
        self.assertEqual(self.test.stat().st_mode & 0o777, 0o755)
        self.assertEqual(self.run_check(), 0)
        self.assertEqual(len(list(self.state.iterdir())), 1)

    def test_cap_survives_restart(self):
        for n in range(4):
            (self.folder / f"{n}.sh").write_bytes(b"true\r\n")
        for _ in range(2):
            self.assertEqual(self.run_check(), 1)
            self.assertEqual(len(list(self.state.iterdir())), 3)
            self.assertEqual((self.folder / "3.sh").read_bytes(), b"true\r\n")

    def test_other_failure(self):
        self.test.write_bytes(b"exit 7\n")
        self.assertEqual(self.run_check(), 7)
        self.assertFalse(self.state.exists())

    def test_link(self):
        (self.folder / "link.sh").symlink_to(self.test)
        with self.assertRaises(ValueError):
            self.run_check()
        self.assertFalse(self.state.exists())


if __name__ == "__main__":
    unittest.main()
