"""Read-only filter for small documentation PRs. Never merges."""
import json
import re
import subprocess
import sys

from issue_status import api
from review_triage import summary

QUERY = """
query($owner:String!, $repo:String!, $number:Int!) {
  repository(owner:$owner, name:$repo) {
    owner { login }
    defaultBranchRef { name }
    pullRequest(number:$number) {
      author { login } state isDraft isCrossRepository baseRefName
      headRefOid baseRefOid mergeable mergeStateStatus reviewDecision changedFiles
      labels(first:100) { nodes { name } pageInfo { hasNextPage } }
      reviewThreads(first:100) { nodes { isResolved } pageInfo { hasNextPage } }
      commits(last:1) { nodes { commit {
        oid statusCheckRollup { state contexts(first:100) {
          pageInfo { hasNextPage }
          nodes { __typename
            ... on StatusContext { state }
            ... on CheckRun {
              name conclusion status
              checkSuite { app { slug } workflowRun { event workflow { databaseId } } }
            }
          }
        } }
      } } }
    }
  }
}
"""


def ci_passed(pr, workflow_id):
    commit = pr["commits"]["nodes"][0]["commit"]
    rollup = commit["statusCheckRollup"]
    if commit["oid"] != pr["headRefOid"] or not rollup or rollup["state"] != "SUCCESS":
        return False
    checks = rollup["contexts"]
    if checks["pageInfo"]["hasNextPage"]:
        return False
    verified = False
    for check in checks["nodes"]:
        if check["__typename"] == "StatusContext":
            if check["state"] != "SUCCESS":
                return False
            continue
        if check["status"] != "COMPLETED" or check["conclusion"] != "SUCCESS":
            return False
        suite = check["checkSuite"] or {}
        run = suite.get("workflowRun") or {}
        if (check["name"] == "verify" and (suite.get("app") or {}).get("slug") == "github-actions"
                and run.get("event") == "pull_request"
                and (run.get("workflow") or {}).get("databaseId") == workflow_id):
            verified = True
    return verified


def reasons(repo, files, review, workflow_id):
    pr = repo["pullRequest"]
    blocked = []
    if pr["state"] != "OPEN" or pr["isDraft"]:
        blocked.append("公開中の通常PRではありません")
    if (pr["isCrossRepository"] is not False or (pr["author"] or {}).get("login") != repo["owner"]["login"]
            or pr["baseRefName"] != repo["defaultBranchRef"]["name"]):
        blocked.append("作成者またはブランチが対象外")
    labels = {item["name"] for item in pr["labels"]["nodes"]}
    if (pr["labels"]["pageInfo"]["hasNextPage"] or
            {l for l in labels if l.startswith("risk:")} != {"risk:low"} or
            labels.intersection({"human:required", "ai:blocked"})):
        blocked.append("PRの低リスク指定が不足または競合")
    if (not 1 <= len(files) == pr["changedFiles"] <= 3
            or not 1 <= sum(f["changes"] for f in files) <= 50
            or any(f["status"] != "modified" or not f.get("patch") or
                   not re.fullmatch(r"README\.md|docs/[\w-]+\.md", f["filename"])
                   for f in files)):
        blocked.append("既存文書3件・合計50行以内の変更に限定")
    if pr["mergeable"] != "MERGEABLE" or pr["mergeStateStatus"] != "CLEAN":
        blocked.append("マージ条件が未達または未確定")
    if not workflow_id or not ci_passed(pr, workflow_id):
        blocked.append("最新のverifyまたは他のチェックが未成功")
    if (pr["reviewDecision"] not in (None, "APPROVED") or
            pr["reviewThreads"]["pageInfo"]["hasNextPage"] or
            any(t["isResolved"] is not True for t in pr["reviewThreads"]["nodes"])):
        blocked.append("レビュー待ち・未解決スレッド・取得件数超過")
    if (review.get("commit_sha") != pr["headRefOid"] or review.get("status") != "completed"
            or review.get("has_unresolved_findings") is not False):
        blocked.append("最新コミットのCodexレビュー未確認または未解決")
    return blocked


def preview(n):
    before = api(f"pulls/{n}")
    files = api(f"pulls/{n}/files", True)
    review = summary(api(f"issues/{n}/comments", True), before["head"]["sha"])
    data = json.loads(subprocess.check_output([
        "gh", "api", "graphql", "-F", "owner={owner}", "-F", "repo={repo}",
        "-F", f"number={n}", "-f", "query=" + QUERY]))
    if data.get("errors"):
        raise ValueError("GraphQL")
    repo = data["data"]["repository"]
    pr = repo["pullRequest"]
    if any(before[k]["sha"] != pr[k + "RefOid"] for k in ("head", "base")):
        raise ValueError("PR changed")
    workflow = api("actions/workflows/template.yml")
    return pr["headRefOid"], reasons(repo, files, review, workflow["id"])


if __name__ == "__main__":
    if len(sys.argv) != 2 or not re.fullmatch("[1-9][0-9]*", sys.argv[1]):
        sys.exit("使い方: python3 -B scripts/merge_preview.py PR番号")
    try:
        sha, blocks = preview(sys.argv[1])
    except (OSError, subprocess.CalledProcessError, KeyError, TypeError, ValueError, IndexError):
        sys.exit("保留：取得失敗または取得中の更新")
    print(sha, "保留" if blocks else "候補（手動確認が必要）")
    for reason in blocks:
        print("-", reason)
    sys.exit(1 if blocks else 0)
