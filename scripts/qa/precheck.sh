#!/bin/bash
# Precheck this commit on GitHub's machines before pushing it: `bash scripts/qa/precheck.sh`. Exit 0 = push it.
# It pushes a throwaway branch `precheck/<branch>`, waits for its result, prints what failed, and removes the branch.
set -uo pipefail
[ -n "$(git status --porcelain | grep -v '^??')" ] && { echo 'precheck: commit first (this checks the commit, not the folder)'; exit 2; }
git fetch -q origin +refs/heads/main:refs/remotes/origin/main
git merge-tree --write-tree HEAD origin/main >/dev/null 2>&1 || { echo 'precheck: CONFLICT with main; merge origin/main first'; exit 1; }
REPO=$(git remote get-url origin | sed -E 's#(\.git)?/?$##; s#.*[/:]([^/]+/[^/]+)$#\1#'); SHA=$(git rev-parse HEAD); B="precheck/$(git branch --show-current)"
git push -qf origin "HEAD:refs/heads/$B" || exit 1
echo "precheck: $SHA on $B"
for ((i = 0; i < 180; i++)); do
  sleep 20
  R=$(gh api "repos/$REPO/actions/runs?head_sha=$SHA&per_page=30" --jq '[.workflow_runs[]|select(.name=="Precheck")][0]|"\(.id) \(.status) \(.conclusion)"' 2>/dev/null) || continue
  read -r ID ST CO <<< "$R"
  [ "$ST" = completed ] || continue
  git push -q origin --delete "$B" 2>/dev/null
  [ "$CO" = success ] && { echo "precheck: PASS $SHA"; exit 0; }
  for J in $(gh api "repos/$REPO/actions/runs/$ID/jobs" --jq '.jobs[]|select(.conclusion=="failure")|.id'); do gh api "repos/$REPO/actions/jobs/$J/logs" | sed 's/^[^ ]* //' | grep -E 'FAIL |AssertionError|Error:|error TS' | head -30; done
  echo "precheck: FAILED ($CO), do not push"; exit 1
done
echo 'precheck: no result after an hour'; exit 1
