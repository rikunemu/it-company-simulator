import unittest
from merge_preview import reasons


def connection(*nodes):
    return dict(nodes=list(nodes), pageInfo=dict(hasNextPage=False))


class Preview(unittest.TestCase):
    def setUp(self):
        run = dict(event="pull_request", workflow=dict(databaseId=42))
        self.check = dict(name="verify", status="COMPLETED", conclusion="SUCCESS",
                          checkSuite=dict(app=dict(slug="github-actions"), workflowRun=run))
        self.check["__typename"] = "CheckRun"
        self.rollup = dict(state="SUCCESS", contexts=connection(self.check))
        commit = dict(oid="a", statusCheckRollup=self.rollup)
        self.pr = dict(state="OPEN", isDraft=False, isCrossRepository=False,
                       author=dict(login="owner"), baseRefName="main", headRefOid="a",
                       labels=connection(dict(name="risk:low")), changedFiles=1,
                       mergeable="MERGEABLE", mergeStateStatus="CLEAN", reviewDecision=None,
                       reviewThreads=connection(), commits=connection(dict(commit=commit)))
        self.repo = dict(owner=dict(login="owner"), defaultBranchRef=dict(name="main"),
                         pullRequest=self.pr)
        self.file = dict(filename="docs/guide.md", status="modified", changes=50, patch="+ok")
        self.review = dict(commit_sha="a", status="completed", has_unresolved_findings=False)

    def blocked(self):
        return reasons(self.repo, [self.file], self.review, 42)

    def test_candidate(self):
        self.assertEqual(self.blocked(), [])

    def test_pr(self):
        for field, value in dict(state="CLOSED", isDraft=True, isCrossRepository=True,
                                 author=None, baseRefName="dev", changedFiles=2,
                                 mergeable="UNKNOWN", mergeStateStatus="BEHIND",
                                 reviewDecision="CHANGES_REQUESTED").items():
            original = self.pr[field]
            self.pr[field] = value
            self.assertTrue(self.blocked(), field)
            self.pr[field] = original

    def test_labels(self):
        for extra in ("risk:high", "human:required", "ai:blocked"):
            self.pr["labels"] = connection(dict(name="risk:low"), dict(name=extra))
            self.assertTrue(self.blocked())
        self.pr["labels"] = connection()
        self.assertTrue(self.blocked())

    def test_threads(self):
        self.pr["reviewThreads"] = connection(dict(isResolved=False))
        self.assertTrue(self.blocked())
        self.pr["reviewThreads"]["nodes"].clear()
        self.pr["reviewThreads"]["pageInfo"]["hasNextPage"] = True
        self.assertTrue(self.blocked())

    def test_files(self):
        for field, value in dict(filename="AGENTS.md", changes=51, status="renamed", patch=None).items():
            original = self.file[field]
            self.file[field] = value
            self.assertTrue(self.blocked())
            self.file[field] = original

    def test_ci(self):
        self.assertTrue(reasons(self.repo, [self.file], self.review, 99))
        self.check["conclusion"] = "SKIPPED"
        self.assertTrue(self.blocked())
        self.rollup["contexts"] = connection()
        self.assertTrue(self.blocked())

    def test_summary(self):
        for change in [dict(commit_sha="b"), dict(status="running"), dict(has_unresolved_findings=True)]:
            self.assertTrue(reasons(self.repo, [self.file], {**self.review, **change}, 42))


if __name__ == "__main__":
    unittest.main()
