"""One explicitly authorized PR per invocation. No polling or retry."""
import argparse
import json
import re
import subprocess
import sys

from issue_status import api
from merge_preview import preview


def snapshot(number):
    pr = api(f"pulls/{number}")
    base = pr["base"]
    repo = base["repo"]
    labels = {label["name"] for label in pr["labels"]}
    if (pr["state"] != "open" or pr["draft"] is not False
            or repo["id"] != pr["head"]["repo"]["id"]
            or repo["owner"]["login"] != pr["user"]["login"]
            or base["ref"] != repo["default_branch"]
            or {name for name in labels if name.startswith("risk:")} != {"risk:low"}
            or labels & {"ai:blocked", "human:required"}):
        raise ValueError("対象外のPR")
    return repo["full_name"], base["ref"], base["sha"], pr["head"]["sha"]


def execute(number, expected):
    if not re.fullmatch("[1-9][0-9]*", number) or not re.fullmatch("[0-9a-f]{40}", expected):
        raise ValueError("PR番号と完全なSHAが必要です")
    initial = snapshot(number)
    repo, branch, base, head = initial
    if head != expected:
        raise ValueError("指定SHAと不一致")
    # Accept only a single commit directly based on the current target.
    commit = api(f"git/commits/{head}")
    if [p["sha"] for p in commit["parents"]] != [base]:
        raise ValueError("ベースが古いか複数コミットです")
    checked, blocks = preview(number)
    if checked != expected or blocks:
        raise ValueError(" / ".join(blocks) or "検証対象が変わりました")
    if snapshot(number) != initial:
        raise ValueError("PRが更新されました")
    result = json.loads(subprocess.check_output([
        "gh", "api", f"repos/{repo}/pulls/{number}/merge", "-X", "PUT",
        "-f", f"sha={expected}", "-f", "merge_method=merge"]))
    if result.get("merged") is not True:
        raise ValueError("マージ完了を確認できません")
    return result["sha"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(allow_abbrev=False)
    parser.add_argument("number")
    parser.add_argument("--execute-sha")
    args = parser.parse_args()
    if not re.fullmatch("[1-9][0-9]*", args.number):
        parser.error("正のPR番号を指定してください")
    try:
        if args.execute_sha is None:
            print("確認のみ", *snapshot(args.number))
            print("実行には単一コミットと最新ベースが必要です")
            sha, reasons = preview(args.number)
            print(sha, reasons or "予備判定通過")
            sys.exit(int(bool(reasons)))
        print("マージ完了", execute(args.number, args.execute_sha))
    except (OSError, subprocess.CalledProcessError, ValueError, TypeError, KeyError, IndexError) as error:
        sys.exit(f"停止：{error}。再送せずGitHubの状態を確認してください。")
