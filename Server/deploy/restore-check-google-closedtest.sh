#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
backup="${1:?Usage: bash deploy/restore-check-google-closedtest.sh backups/FILE.dump}"
test -f "$backup"
sha256sum --check "${backup}.sha256"
database="turfbookpk_restoretest_$(date -u +%Y%m%d%H%M%S)_$$"
container_temporary="/tmp/turfbookpk-restore-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
compose=(sudo docker compose --env-file deploy/.env.google -f deploy/compose.google-closedtest.yml)
created=false
cleanup() {
  if [ "$created" = true ]; then
    "${compose[@]}" exec -T db dropdb -U turfbookpk --if-exists "$database" > /dev/null 2>&1 || true
  fi
  "${compose[@]}" exec -T db rm -f "$container_temporary" > /dev/null 2>&1 || true
}
trap cleanup EXIT
sudo -v
"${compose[@]}" cp "$backup" "db:$container_temporary"
"${compose[@]}" exec -T db createdb -U turfbookpk "$database"
created=true
"${compose[@]}" exec -T db pg_restore -U turfbookpk --no-owner --no-acl -d "$database" "$container_temporary"
"${compose[@]}" exec -T db psql -U turfbookpk -d "$database" -Atc 'SELECT count(*) FROM public.users;'
echo "Restore verified in disposable database: $database"
