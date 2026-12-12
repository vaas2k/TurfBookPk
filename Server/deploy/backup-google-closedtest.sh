#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p backups
output="backups/turfbookpk-closedtest-$(date -u +%Y%m%dT%H%M%SZ).dump"
temporary="${output}.partial"
container_temporary="/tmp/turfbookpk-closedtest-backup-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
compose=(sudo docker compose --env-file deploy/.env.google -f deploy/compose.google-closedtest.yml)
cleanup() {
  rm -f "$temporary"
  "${compose[@]}" exec -T db rm -f "$container_temporary" > /dev/null 2>&1 || true
}
trap cleanup EXIT
sudo -v
echo "Creating closed-test database archive..."
"${compose[@]}" exec -T db pg_dump -U turfbookpk -d turfbookpk_closedtest -Fc -f "$container_temporary"
"${compose[@]}" exec -T db pg_restore --list "$container_temporary" > /dev/null
"${compose[@]}" cp "db:$container_temporary" "$temporary"
sudo chown "$(id -u):$(id -g)" "$temporary"
chmod 600 "$temporary"
mv "$temporary" "$output"
sha256sum "$output" > "${output}.sha256"
echo "Backup created: $output"
