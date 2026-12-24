#!/usr/bin/env bash
# Google Cloud stays on the free tier (owner, 24.12.2026; docs/rules/cloud-free-tier.md).
#   guard                      stops the job when automatic image scanning is on (0.26 USD for every image pushed)
#   prune <package> <image>    deletes every image of one app except <image>, and is red when it may not
#   report                     red when scanning is on, a service keeps an instance warm, or the images pass MAX_GB
# Reads P (project), R (region), REPO (repository).
set -euo pipefail
: "${P:?project}" "${R:?region}" "${REPO:?repository}"
BASE="$R-docker.pkg.dev/$P/$REPO"
MAX_GB="${MAX_GB:-6}"

repository() {
  curl -fsS -H "Authorization: Bearer $(gcloud auth print-access-token)" \
    "https://artifactregistry.googleapis.com/v1/projects/$P/locations/$R/repositories/$REPO"
}

# only an explicit "off" passes: an answer that says nothing about scanning counts as on
guard() {
  local state
  state=$(repository | jq -r '.vulnerabilityScanningConfig.enablementState // "UNKNOWN"')
  if [ "$state" != "SCANNING_DISABLED" ]; then
    echo "::error title=Google Cloud would bill::image scanning is $state on $REPO; turn the Container Scanning API off before anything is pushed"
    return 1
  fi
  echo "image scanning: off"
}

prune() {
  local package="$1" keep="$2" live n=0 d
  live=$(gcloud artifacts docker images describe "$keep" --format 'value(image_summary.digest)')
  [ -n "$live" ] || { echo "::error title=Artifact Registry::the live digest was not found, nothing was deleted"; return 1; }
  # an image pushed with its attestation is an index over its parts, so the index goes first and a second pass takes the parts
  for _ in 1 2; do
    for d in $(gcloud artifacts docker images list "$BASE/$package" --format 'value(version)'); do
      [ "$d" = "$live" ] && continue
      if gcloud artifacts docker images delete "$BASE/$package@$d" --delete-tags --quiet 2>/tmp/ar.err; then n=$((n+1))
      elif grep -q PERMISSION_DENIED /tmp/ar.err; then
        echo "::error title=Old images stay and are billed::the deploy account needs roles/artifactregistry.repoAdmin on the repository $REPO"
        return 1
      fi
    done
  done
  echo "::notice title=Artifact Registry::$package: kept $live, deleted $n"
}

report() {
  local bad=0 gb warm
  guard || bad=1
  gb=$(repository | jq -r '((.sizeBytes // "0") | tonumber) / 1e9 * 10 | round / 10')
  echo "images: $gb GB (free: 0.5 GB, alarm above $MAX_GB GB)"
  if awk "BEGIN{exit !($gb > $MAX_GB)}"; then echo "::error title=Artifact Registry::$gb GB of images are stored"; bad=1; fi
  warm=$(gcloud run services list --project "$P" --region "$R" --format json \
    | jq -r '.[] | select(((.spec.template.metadata.annotations["autoscaling.knative.dev/minScale"] // .metadata.annotations["run.googleapis.com/minScale"] // "0") | tonumber) > 0) | .metadata.name')
  if [ -n "$warm" ]; then echo "::error title=Cloud Run::always-on instances are billed: $warm"; bad=1; else echo "always-on instances: none"; fi
  return "$bad"
}

"$@"
