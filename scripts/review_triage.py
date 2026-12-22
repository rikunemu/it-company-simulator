"""Read-only triage of Codex PR review threads."""
import json
import re
import subprocess
import sys
from issue_status import api

BOT = "chatgpt-codex-connector"
MARKER = "<!-- codex-review-state:v1 "
QUERY = """
query($owner:String!, $repo:String!, $number:Int!, $cursor:String) {
  repository(owner:$owner, name:$repo) {
    pullRequest(number:$number) {
      headRefOid state
      reviewThreads(first:50, after:$cursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          isResolved isOutdated path line
          comments(first:1) { nodes {
            author { __typename login } url body originalCommit { oid }
          } }
        }
      }
    }
  }
}
"""


def summary(comments, head):
    for item in reversed(comments):
        user = item.get("user") or {}
        if user.get("login") != BOT + "[bot]" or user.get("type") != "Bot":
            continue
        body = item.get("body") or ""
        if MARKER not in body:
            continue
        state = json.JSONDecoder().raw_decode(body.split(MARKER, 1)[1])[0]["code_review"]
        if state.get("commit_sha") == head:
            return state
    return {}


def classify(threads, head, review, opened):
    complete = review.get("status") == "completed" and review.get("commit_sha") == head
    results = []
    for thread in threads:
        if thread["isResolved"]:
            continue
        comment = thread["comments"]["nodes"][0]
        author = comment["author"] or {}
        if author.get("__typename") != "Bot" or author.get("login") != BOT:
            continue
        path = thread["path"]
        current = (comment["originalCommit"] or {}).get("oid") == head
        docs = re.fullmatch(r"README\.md|docs/[\w/-]+\.md", path)
        candidate = (complete and opened and current and not thread["isOutdated"]
                     and thread["line"] and docs and review.get("has_unresolved_findings") is True)
        results.append({"区分": "修正候補" if candidate else "要確認",
                        "場所": path, "行": thread["line"], "URL": comment["url"],
                        "指摘抜粋": comment["body"][:300]})
    if not complete:
        status = "最新レビュー未確認"
    elif results:
        status = "要確認" if any(r["区分"] == "要確認" for r in results) else "修正候補あり"
    elif review.get("has_unresolved_findings") is False:
        status = "未解決指摘なし"
    else:
        status = "要確認（概要と行コメントを照合できません）"
    return {"状態": status, "対象": head, "未解決スレッド": results}


def fetch(number):
    rows, cursor, head = [], None, None
    while True:
        args = ["gh", "api", "graphql", "-F", "owner={owner}", "-F", "repo={repo}",
                "-F", f"number={number}", "-f", "query=" + QUERY]
        if cursor:
            args.extend(["-f", "cursor=" + cursor])
        data = json.loads(subprocess.check_output(args))
        if data.get("errors"):
            sys.exit("GitHub の取得エラー")
        pr = data["data"]["repository"]["pullRequest"]
        if head and pr["headRefOid"] != head:
            sys.exit("取得中にコミットが変わりました")
        head = pr["headRefOid"]
        page = pr["reviewThreads"]
        rows.extend(page["nodes"])
        if not page["pageInfo"]["hasNextPage"]:
            break
        cursor = page["pageInfo"]["endCursor"]
        if not cursor:
            sys.exit("次ページを取得できません")
    info = summary(api(f"issues/{number}/comments", True), head)
    latest = api(f"pulls/{number}")
    if latest["head"]["sha"] != head:
        sys.exit("取得中にコミットが変わりました")
    return classify(rows, head, info, latest["state"] == "open")


if __name__ == "__main__":
    if len(sys.argv) != 2 or not re.fullmatch("[1-9][0-9]*", sys.argv[1]):
        sys.exit("使い方: python3 -B scripts/review_triage.py PR番号")
    print(json.dumps(fetch(sys.argv[1]), ensure_ascii=False, indent=2))
