#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for file in scripts/labels.sh scripts/test.sh .github/ISSUE_TEMPLATE/{idea,bug}.md .agents/skills/{issue-planning,implementation,code-review}/SKILL.md README.md AGENTS.md docs/ROADMAP.md .agents/skills/project-bootstrap/SKILL.md .github/ISSUE_TEMPLATE/task.md .github/pull_request_template.md; do
  test -s "$file" || { echo "不足または空のファイル: $file" >&2; exit 1; }
done
python3 -B scripts/repair.py
for script in scripts/*.sh; do bash -n "$script"; done
npm test
npm run build
