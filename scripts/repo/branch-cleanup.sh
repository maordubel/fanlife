#!/usr/bin/env bash
# Deletes the branches in scripts/repo/old-branches.tsv (branch, commit, why). A branch goes only while it still stands at
# the commit in the list, so one that somebody pushed to since is left alone; a branch of an open pull request is never
# touched. Without APPLY=true it only lists. To bring one back: git push origin <commit>:refs/heads/<branch>
set -euo pipefail
list="$(dirname "$0")/old-branches.tsv"; now="$(mktemp)"; open="$(mktemp)"
git ls-remote --heads origin | sed 's#refs/heads/##' > "$now"
gh api "repos/$GITHUB_REPOSITORY/pulls?state=open&per_page=100" -q '.[].head.ref' > "$open"
mapfile -t go < <(awk -F'\t' 'FILENAME==ARGV[1]{at[$2]=$1;next} FILENAME==ARGV[2]{busy[$1]=1;next} at[$1]==$2 && !($1 in busy) && $1!="main"{print $1"\t"$2}' "$now" "$open" "$list")
echo "in the list: $(wc -l < "$list") · still at the listed commit: ${#go[@]}"
if [ "${APPLY:-false}" != true ]; then printf '%s\n' "${go[@]}"; exit 0; fi
failed=0
for ((i = 0; i < ${#go[@]}; i += 40)); do
  leases=(); refs=(); for row in "${go[@]:i:40}"; do b="${row%%$'\t'*}"; s="${row##*$'\t'}"; leases+=("--force-with-lease=refs/heads/$b:$s"); refs+=(":refs/heads/$b"); done
  git push -q "${leases[@]}" origin "${refs[@]}" || failed=1
done
echo "branches left: $(git ls-remote --heads origin | wc -l)"
exit "$failed"
