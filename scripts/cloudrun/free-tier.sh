#!/usr/bin/env bash
# Google Cloud stays on the free tier (owner, 24.12.2026; docs/rules/cloud-free-tier.md).
#   guard                      stops the job when automatic image scanning is on (0.26 USD for every image pushed)
#   prune <package> <image>    deletes every image of one app except <image>, and is red when it may not
#   sweep                      deletes every image that no live service runs and that is older than two hours
#   sizes                      the stored images by app
#   report                     red when scanning is on, a service keeps an instance warm, the images pass MAX_GB, or usage is red
#   usage                      this month's Cloud Run seconds and requests against the free tier, red from USAGE_MAX percent
# Reads P (project), R (region), REPO (repository).
set -euo pipefail
: "${P:?project}" "${R:?region}" "${REPO:?repository}"
BASE="$R-docker.pkg.dev/$P/$REPO"
MAX_GB="${MAX_GB:-6}"
USAGE_MAX="${USAGE_MAX:-80}"

# an answer from Google, or its own words about why not: "error: 403" alone hid that the whole project was refused (31.12.2026)
google() {
  local out
  if out=$(curl -sS --fail-with-body -H "Authorization: Bearer $(gcloud auth print-access-token)" "$@"); then printf '%s' "$out"; return 0; fi
  echo "::error title=Google refused::$(jq -r '.error | "\(.status // "") \(.message // "")"' <<<"$out" 2>/dev/null | tr '\n' ' ' || true)" >&2
  return 22
}

repository() {
  google \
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

# the digests that serve traffic now, one a line; fails when a service cannot be read, so nothing is deleted on a guess
in_use() {
  local services rev digest
  services=$(gcloud run services list --project "$P" --region "$R" --format json)
  [ "$(jq length <<<"$services")" -gt 0 ] || return 1
  for rev in $(jq -r '.[] | .status.latestReadyRevisionName, (.status.traffic[]? | select((.percent // 0) > 0) | .revisionName) | select(. != null)' <<<"$services" | sort -u); do
    digest=$(gcloud run revisions describe "$rev" --project "$P" --region "$R" --format 'value(status.imageDigest)')
    [[ "$digest" == *@sha256:* ]] || return 1
    echo "${digest##*@}"
  done
}

images() { gcloud artifacts docker images list "$BASE" --format json 2>/dev/null; }

sweep() {
  local live before n=0 pkg d all
  live=$(in_use) && [ -n "$live" ] || { echo "::error title=Artifact Registry::the images in use were not read, nothing was deleted"; return 1; }
  before=$(date -u -d '2 hours ago' +%Y-%m-%dT%H:%M:%S)
  # twice, as in prune: the index first, then its parts; the parts of a live index are refused by the registry and stay
  for _ in 1 2; do
    all=$(images)
    while read -r pkg d; do
      [ -n "$d" ] || continue
      grep -qxF "$d" <<<"$live" && continue
      if gcloud artifacts docker images delete "$pkg@$d" --delete-tags --quiet 2>/tmp/ar.err; then n=$((n+1)); fi
    done < <(jq -r --arg b "$before" '.[] | select(.createTime < $b) | "\(.package) \(.version)"' <<<"$all")
  done
  echo "::notice title=Artifact Registry::$(wc -l <<<"$live") images in use, deleted $n"
}

sizes() {
  images | jq -r --arg base "$BASE/" 'group_by(.package)[] | "\(.[0].package | ltrimstr($base)): \(length) images, \([.[].metadata.imageSizeBytes | (tonumber? // 0)] | add / 1e8 | round / 10) GB"' || true
}

# month to date by service: <metric> → {"fanlife": 1234, ...}
month_of() {
  google -G "https://monitoring.googleapis.com/v3/projects/$P/timeSeries" \
    --data-urlencode "filter=metric.type=\"run.googleapis.com/$1\"" \
    --data-urlencode "interval.startTime=$(date -u +%Y-%m-01T00:00:00Z)" --data-urlencode "interval.endTime=$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    --data-urlencode 'aggregation.alignmentPeriod=86400s' --data-urlencode 'aggregation.perSeriesAligner=ALIGN_SUM' \
    --data-urlencode 'aggregation.crossSeriesReducer=REDUCE_SUM' --data-urlencode 'aggregation.groupByFields=resource.label.service_name' \
    | jq -c '[.timeSeries[]? | {key: .resource.labels.service_name, value: ([.points[].value | (.doubleValue // (.int64Value | tonumber))] | add | round)}] | from_entries'
}

# the last 48 hours of one metric, hour by hour: {"last24": n, "before24": n, "hours": [[hour, n], ...], "by": {service: n}}
lately() {
  google -G "https://monitoring.googleapis.com/v3/projects/$P/timeSeries" \
    --data-urlencode "filter=metric.type=\"run.googleapis.com/$1\"" \
    --data-urlencode "interval.startTime=$(date -u -d '48 hours ago' +%Y-%m-%dT%H:00:00Z)" --data-urlencode "interval.endTime=$(date -u +%Y-%m-%dT%H:00:00Z)" \
    --data-urlencode 'aggregation.alignmentPeriod=3600s' --data-urlencode 'aggregation.perSeriesAligner=ALIGN_SUM' \
    --data-urlencode 'aggregation.crossSeriesReducer=REDUCE_SUM' --data-urlencode 'aggregation.groupByFields=resource.label.service_name' \
    | jq -c --arg cut "$(date -u -d '24 hours ago' +%Y-%m-%dT%H:00:00Z)" '[.timeSeries[]? | .resource.labels.service_name as $s | .points[] | {s: $s, t: .interval.endTime, v: (.value | (.doubleValue // (.int64Value | tonumber)))}]
      | {last24: (map(select(.t > $cut).v) | add // 0 | round), before24: (map(select(.t <= $cut).v) | add // 0 | round),
         by: (map(select(.t > $cut)) | group_by(.s) | map({key: .[0].s, value: (map(.v) | add | round)}) | from_entries),
         hours: (map(select(.t > $cut)) | group_by(.t) | map([.[0].t[11:13], (map(.v) | add | round)]))}'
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
    echo "  a free day is $((free / days)); the last 24 hours: $(lately "$metric" || echo 'not read')"
    if [ "$pct" -ge "$USAGE_MAX" ]; then echo "::error title=Cloud Run nears its free tier::$name at $pct% on day $day of $days"; bad=1; fi
  done
  return "$bad"
}

report() {
  local bad=0 gb warm
  guard || bad=1
  gb=$(repository | jq -r '((.sizeBytes // "0") | tonumber) / 1e9 * 10 | round / 10')
  echo "images: $gb GB (free: 0.5 GB, alarm above $MAX_GB GB)"
  sizes
  if awk "BEGIN{exit !($gb > $MAX_GB)}"; then echo "::error title=Artifact Registry::$gb GB of images are stored"; bad=1; fi
  warm=$(gcloud run services list --project "$P" --region "$R" --format json \
    | jq -r '.[] | select(((.spec.template.metadata.annotations["autoscaling.knative.dev/minScale"] // .metadata.annotations["run.googleapis.com/minScale"] // "0") | tonumber) > 0) | .metadata.name')
  if [ -n "$warm" ]; then echo "::error title=Cloud Run::always-on instances are billed: $warm"; bad=1; else echo "always-on instances: none"; fi
  usage || bad=1
  return "$bad"
}

"$@"
