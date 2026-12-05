#!/usr/bin/env bash
# Creates and deletes the Neon database for a PR preview.
#
#   neon-preview-db.sh create <pr> <expires-at>   fresh database; URLs go to $GITHUB_OUTPUT
#   neon-preview-db.sh delete <pr>
#
# Each preview gets the branch preview/pr-<n>, a schema-only copy of the
# production branch, so no production rows (users, sessions) are copied. The
# app uses a new, empty database named `preview` in that branch, and the
# deployment's `pnpm db:migrate` builds it from drizzle/ like a fresh install.
# The branch's role gets a new password, so production's is never exposed.
# The tables copied into `neondb` have an empty migration history, so
# migrating them would fail.
#
# Needs NEON_API_KEY and NEON_PROJECT_ID.
set -euo pipefail

: "${NEON_API_KEY:?}" "${NEON_PROJECT_ID:?}"
command -v jq >/dev/null || { echo "jq is required" >&2; exit 1; }

cmd=${1:-}
pr=${2:-}
[[ "$pr" =~ ^[0-9]+$ ]] || { echo "usage: $0 create <pr> <expires-at> | delete <pr>" >&2; exit 2; }

api="https://console.neon.tech/api/v2/projects/$NEON_PROJECT_ID"
branch="preview/pr-$pr"
database=preview
role=neondb_owner

# neon METHOD PATH [JSON]: prints the response body. Retries while the branch
# is busy with another operation (HTTP 423). Fails on any other error.
neon() {
  local method=$1 path=$2 data=${3:-} body code
  for _ in $(seq 1 60); do
    body=$(curl -sS -X "$method" -w '\n%{http_code}' \
      -H "Authorization: Bearer $NEON_API_KEY" \
      -H "Accept: application/json" -H "Content-Type: application/json" \
      ${data:+--data "$data"} "$api$path")
    code=${body##*$'\n'}
    body=${body%$'\n'*}
    if [[ "$code" == 423 ]]; then sleep 2; continue; fi
    if [[ "$code" != 2* ]]; then
      echo "Neon API $method $path failed with HTTP $code: $(jq -r '.message // .' <<<"$body" 2>/dev/null || echo "$body")" >&2
      return 1
    fi
    printf '%s' "$body"
    return 0
  done
  echo "Neon API $method $path: branch stayed busy" >&2
  return 1
}

branch_id() {
  neon GET /branches | jq -r --arg name "$branch" '.branches[] | select(.name == $name) | .id'
}

delete_branch() {
  local id
  id=$(branch_id)
  if [[ -z "$id" ]]; then
    echo "No database branch $branch."
    return
  fi
  neon DELETE "/branches/$id" >/dev/null
  echo "Deleted database branch $branch."
}

case "$cmd" in
  delete)
    delete_branch
    ;;
  create)
    expires_at=${3:?expires-at is required}
    # Start from a clean copy every time.
    delete_branch

    production=$(neon GET /branches | jq -r '.branches[] | select(.default) | .id')
    id=$(neon POST /branches "$(jq -nc --arg name "$branch" --arg parent "$production" --arg exp "$expires_at" \
      '{branch: {name: $name, parent_id: $parent, init_source: "schema-only", expires_at: $exp},
        endpoints: [{type: "read_write"}]}')" | jq -r .branch.id)
    echo "Created database branch $branch ($id), expires $expires_at."

    neon POST "/branches/$id/databases" \
      "$(jq -nc --arg db "$database" --arg role "$role" '{database: {name: $db, owner_name: $role}}')" >/dev/null

    # A new branch inherits production's role passwords, and those must never
    # reach a PR build. The reset only affects this branch.
    neon POST "/branches/$id/roles/$role/reset_password" >/dev/null

    uri() {
      neon GET "/connection_uri?branch_id=$id&database_name=$database&role_name=$role&pooled=$1" | jq -r .uri
    }
    pooled=$(uri true)
    direct=$(uri false)
    echo "::add-mask::$pooled"
    echo "::add-mask::$direct"
    {
      echo "db_url_pooled=$pooled"
      echo "db_url=$direct"
    } >> "${GITHUB_OUTPUT:-/dev/stdout}"
    ;;
  *)
    echo "usage: $0 create <pr> <expires-at> | delete <pr>" >&2
    exit 2
    ;;
esac
