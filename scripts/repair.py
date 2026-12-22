"""Check shell line endings. Explicit repair runs only in a trusted checkout."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
LIMIT = 3


def failures(root):
    folder = root / "scripts"
    if folder.is_symlink():
        raise ValueError("scripts がシンボリックリンクです")
    found = []
    for path in sorted(folder.glob("*.sh")):
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"通常ファイル以外は対象外: {path.name}")
        data = path.read_bytes()
        if b"\r\n" in data:
            found.append((path, data))
    return found


def normalize(path, original):
    # Only transform text. Never write through a symlink or a hard link.
    if b"\0" in original or path.is_symlink() or path.read_bytes() != original:
        raise ValueError("修正対象が不正、または検査後に変更されました")
    mode = path.stat().st_mode & 0o777
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
        tmp = Path(stream.name)
        try:
            stream.write(original.replace(b"\r\n", b"\n"))
            stream.flush()
            tmp.chmod(mode)
            os.replace(tmp, path)
        finally:
            tmp.unlink(missing_ok=True)


def repair(root, state):
    while True:
        pending = failures(root)
        if not pending:
            return subprocess.run(["bash", "scripts/test.sh"], cwd=root).returncode
        state.mkdir(parents=True, exist_ok=True)
        count = sum((state / str(i)).exists() for i in range(1, LIMIT + 1))
        if count >= LIMIT:
            print("修正上限。ai:blocked として原因を確認してください", file=sys.stderr)
            return 1
        path, data = pending[0]
        # Exclusive reservation before writing. Interrupted attempts count too.
        with (state / str(count + 1)).open("x") as record:
            record.write(path.name)
        print(f"修正 {count + 1}/{LIMIT}: {path.name}", flush=True)
        normalize(path, data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--issue")
    args = parser.parse_args()
    if args.issue is None:
        invalid = failures(ROOT)
        for file, _ in invalid:
            print(f"CRLF を検出: {file.name}", file=sys.stderr)
        sys.exit(int(bool(invalid)))
    if not re.fullmatch("[1-9][0-9]*", args.issue):
        parser.error("正のIssue番号を指定してください")
    git = subprocess.check_output(
        ["git", "rev-parse", "--git-common-dir"], cwd=ROOT, text=True).strip()
    sys.exit(repair(ROOT, ROOT / git / "repair-attempts" / args.issue))
