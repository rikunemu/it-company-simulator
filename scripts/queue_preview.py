"""GitHub の読み取りだけで次の作業を一件選ぶ。外部タスクは起動しない。"""
import re
from issue_status import api


def labels(issue):
    return {label["name"] for label in issue["labels"]}


def priority(issue):
    names = labels(issue)
    return (next((i for i in range(3) if f"priority:P{i}" in names), 3),
            issue["number"])


def choose(issues, pulls, comments):
    for issue in sorted(issues, key=priority):
        if issue["state"] != "open" or "pull_request" in issue:
            continue
        names = labels(issue)
        if {n for n in names if n.startswith("ai:")} != {"ai:ready"}:
            continue
        if {n for n in names if n.startswith("risk:")} != {"risk:low"}:
            continue
        if "human:required" in names or issue.get("author_association") != "OWNER":
            continue
        number = issue["number"]
        if any(re.search(rf"(?:#|/issues/){number}\b",
                         (pr.get("title") or "") + " " + (pr.get("body") or ""))
               for pr in pulls):
            continue
        if any(re.search(r"(?i)@codex\b", item.get("body") or "")
               for item in [issue, *comments(number)]):
            continue
        return number
    return None


if __name__ == "__main__":
    candidate = choose(
        api("issues?state=open&labels=ai%3Aready&per_page=100", True),
        api("pulls?state=open&per_page=100", True),
        lambda n: api(f"issues/{n}/comments?per_page=100", True))
    if candidate is None:
        print("候補なし。タスクは起動していません。")
    else:
        print(f"候補 #{candidate}。依存関係・既存タスク・実際の変更リスクを確認してください。")
