#!/usr/bin/env bash
# Deletes this project's Vercel preview deployments.
#
#   prune-previews.sh pr <number>                deployments made for that PR
#   prune-previews.sh older-than-hours <hours>   deployments older than that
#
# Needs VERCEL_TOKEN, VERCEL_ORG_ID and VERCEL_PROJECT_ID. Production
# deployments are never listed, so they are never deleted.
set -euo pipefail

: "${VERCEL_TOKEN:?}" "${VERCEL_ORG_ID:?}" "${VERCEL_PROJECT_ID:?}"
command -v jq >/dev/null || { echo "jq is required" >&2; exit 1; }
mode=${1:-}
value=${2:-}

# The API is asked for previews only, and the filter checks it again: preview
# deployments are the ones without a target (production, staging, ...).
case "$mode" in
  pr) filter='select(.target == null and .meta.previewPr == $v)' ;;
  older-than-hours) filter='select(.target == null and .created < ($now - ($v | tonumber) * 3600000))' ;;
  *)
    echo "usage: $0 pr <number> | older-than-hours <hours>" >&2
    exit 2
    ;;
esac
[[ -n "$value" ]] || { echo "missing value for $mode" >&2; exit 2; }

api=https://api.vercel.com
auth=(-H "Authorization: Bearer $VERCEL_TOKEN")
now_ms=$(( $(date +%s) * 1000 ))

ids=()
page_param=""
while :; do
  page=$(curl -fsS "${auth[@]}" \
    "$api/v6/deployments?projectId=$VERCEL_PROJECT_ID&teamId=$VERCEL_ORG_ID&target=preview&limit=100$page_param")
  mapfile -t batch < <(jq -r --arg v "$value" --argjson now "$now_ms" \
    ".deployments[] | $filter | .uid" <<<"$page")
  ids+=("${batch[@]}")
  next=$(jq -r '.pagination.next // empty' <<<"$page")
  [[ -n "$next" ]] || break
  page_param="&until=$next"
done

echo "Deleting ${#ids[@]} preview deployment(s)."
for id in "${ids[@]}"; do
  code=$(curl -sS -o /dev/null -w '%{http_code}' -X DELETE "${auth[@]}" \
    "$api/v13/deployments/$id?teamId=$VERCEL_ORG_ID")
  case "$code" in
    2*) echo "Deleted $id" ;;
    # Another cleanup run (PR close or the schedule) got there first.
    404) echo "Already deleted $id" ;;
    *) echo "Deleting $id failed with HTTP $code" >&2; exit 1 ;;
  esac
done
