"""GitHub に見える委任状況を読み取る。依頼や再送はしない。"""
import json
import re
import subprocess
import sys


def classify(issue, comments, pulls):
    number = issue["number"]
    linked = [pr["number"] for pr in pulls if re.search(
        rf"(?i)\b(?:closes|fixes|resolves)\s+#{number}\b", pr.get("body") or "")]
    if linked:
        return f"関連PR候補 {linked}。重複実装を避けて確認"
    if issue["state"] != "open" or "pull_request" in issue:
        return "対象外"
    requests = [i for i, c in enumerate(comments)
                if re.search(r"(?im)^\s*@codex\b", c.get("body") or "")]
    if requests:
        last = requests[-1]
        response = any(c["user"]["login"] == "chatgpt-codex-connector[bot]"
                       for c in comments[last + 1:])
        reacted = comments[last].get("reactions", {}).get("total_count", 0)
        result = "Botコメントあり。内容を確認" if response else "Bot返信未確認"
        return f"依頼候補 {len(requests)}件、最新コメントへの反応 {reacted}件、{result}。再送停止"
    labels = {x["name"] for x in issue["labels"]}
    if {x for x in labels if x.startswith("ai:")} != {"ai:ready"}:
        return "着手待ち"
    return "依頼コメント未検出。既存タスクと所有者の許可を確認"


def api(path, many=False):
    cmd = ["gh", "api", f"repos/{{owner}}/{{repo}}/{path}"]
    if many:
        cmd += ["--paginate", "--jq", ".[] | @json"]
    data = subprocess.check_output(cmd)
    return [json.loads(line) for line in data.splitlines()] if many else json.loads(data)


if __name__ == "__main__":
    if len(sys.argv) != 2 or not re.fullmatch("[1-9][0-9]*", sys.argv[1]):
        sys.exit("使い方: python3 scripts/issue_status.py Issue番号")
    path = "issues/" + sys.argv[1]
    print(classify(api(path), api(path + "/comments", True),
                   api("pulls?state=open&per_page=100", True)))
