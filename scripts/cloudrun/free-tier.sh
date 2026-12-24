#!/usr/bin/env bash
# Google Cloud stays on the free tier (owner, 24.12.2026; docs/rules/cloud-free-tier.md).
#   guard                      stops the job when automatic image scanning is on (0.26 USD for every image pushed)
#   prune <package> <image>    deletes every image of one app except <image>, and is red when it may not
#   report                     red when scanning is on, a service keeps an instance warm, the images pass MAX_GB, or usage is red
#   usage                      this month's Cloud Run seconds and requests against the free tier, red from USAGE_MAX percent
# Reads P (project), R (region), REPO (repository).
set -euo pipefail
: "${P:?project}" "${R:?region}" "${REPO:?repository}"
BASE="$R-docker.pkg.dev/$P/$REPO"
MAX_GB="${MAX_GB:-6}"
USAGE_MAX="${USAGE_MAX:-80}"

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

# month to date by service: <metric> → {"fanlife": 1234, ...}
month_of() {
  curl -fsS -G -H "Authorization: Bearer $(gcloud auth print-access-token)" "https://monitoring.googleapis.com/v3/projects/$P/timeSeries" \
    --data-urlencode "filter=metric.type=\"run.googleapis.com/$1\"" \
    --data-urlencode "interval.startTime=$(date -u +%Y-%m-01T00:00:00Z)" --data-urlencode "interval.endTime=$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    --data-urlencode 'aggregation.alignmentPeriod=86400s' --data-urlencode 'aggregation.perSeriesAligner=ALIGN_SUM' \
    --data-urlencode 'aggregation.crossSeriesReducer=REDUCE_SUM' --data-urlencode 'aggregation.groupByFields=resource.label.service_name' \
    | jq -c '[.timeSeries[]? | {key: .resource.labels.service_name, value: ([.points[].value | (.doubleValue // (.int64Value | tonumber))] | add | round)}] | from_entries'
}

# the free tier of the whole billing account, request-based: 180,000 vCPU-seconds, 360,000 GiB-seconds, 2,000,000 requests a month
usage() {
  local bad=0 line name metric free by sum pct day days
  day=$(date -u +%-d); days=$(date -u -d "$(date -u +%Y-%m-01) +1 month -1 day" +%-d)
  for line in 'vCPU-seconds container/cpu/allocation_time 180000' 'GiB-seconds container/memory/allocation_time 360000' 'requests request_count 2000000'; do
    read -r name metric free <<<"$line"
    if ! by=$(month_of "$metric"); then
      echo "::warning title=Cloud Run usage not read::the account needs roles/monitoring.viewer on $P"
      return 0
    fi
    sum=$(jq -r '[.[]] | add // 0' <<<"$by"); pct=$((sum * 100 / free))
    echo "$name: $sum of $free free ($pct%), $((sum * days / day)) by the end of the month at this pace · $by"
    if [ "$pct" -ge "$USAGE_MAX" ]; then echo "::error title=Cloud Run nears its free tier::$name at $pct% on day $day of $days"; bad=1; fi
  done
  return "$bad"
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
  usage || bad=1
  return "$bad"
}

"$@"
