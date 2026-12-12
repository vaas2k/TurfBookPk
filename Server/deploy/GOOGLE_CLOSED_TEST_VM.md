# Google Cloud closed-test VM

This invited-tester environment uses email OTP and mock payments in a separate `turfbookpk_closedtest` database. It must not be used for live payments.

## Before starting containers

1. Point `api.turfbookpk.com` at the VM's static IPv4 address. Wait until `dig +short api.turfbookpk.com` returns that address. When moving to Nayatel later, update this record only after the new API and database are ready. Old test app builds will keep using the same hostname, so retire those builds before enabling real payments.
2. Allow inbound TCP 80 and 443 to this VM in Google Cloud firewall rules. Keep ports 5000, 5432, 6379, and Docker's socket private. Arrange restricted SSH access before removing any broad SSH rule; Google browser SSH to a VM with an external IP uses that public SSH path.
3. Clone a reviewed repository revision on the VM. Never copy a local `.env` or `credentials/` directory into Git.
4. From `Server/`, copy `deploy/.env.google.example` to `deploy/.env.google`, set mode `600`, and fill all values on the VM. Use `openssl rand -hex 24` for `GOOGLE_DB_PASSWORD` and `openssl rand -hex 32` independently for each application secret. Save the original encryption/HMAC keys safely; changing them later makes existing encrypted data unreadable or fingerprints inconsistent.
5. Set `API_HOST` to the DNS name without `https://`. Set `FRONTEND_ORIGINS` to the exact HTTPS admin-panel origin when hosted. Set SMTP and Cloudinary credentials on the VM only. Keep `NODE_ENV=production`, `CLOSED_TEST_MODE=true`, `PAYMENT_PROVIDER=mock`, and `AUTH_OTP_FIXED_CODE=`.

## Start and check

```bash
cd ~/TurfBookPk/Server
sudo docker compose --env-file deploy/.env.google -f deploy/compose.google-closedtest.yml config --quiet
sudo docker compose --env-file deploy/.env.google -f deploy/compose.google-closedtest.yml build
sudo docker compose --env-file deploy/.env.google -f deploy/compose.google-closedtest.yml up -d
sudo docker compose --env-file deploy/.env.google -f deploy/compose.google-closedtest.yml ps
curl -fsS https://api.turfbookpk.com/api/ready
```

The first start applies migrations before starting the API and worker. The proxy obtains a TLS certificate after DNS resolves and ports 80/443 are reachable. Do not publish a mobile test build until `/api/ready` succeeds over HTTPS and email OTP, booking, cancellation, worker push, and upload smoke tests pass.

## Operations still required before inviting testers

- Create and restore-check a backup from `Server/`:

  ```bash
  bash deploy/backup-google-closedtest.sh
  bash deploy/restore-check-google-closedtest.sh backups/turfbookpk-closedtest-YYYYMMDDTHHMMSSZ.dump
  ```

  Replace the example filename with the one printed by the backup command. The restore check removes its disposable database after the check. These archives contain private account and verification data: keep them restricted, copy them to encrypted storage outside the VM, schedule daily backups, and periodically repeat the restore check. Do not commit archives or copy them into a public bucket.
- Monitor API readiness, worker heartbeat, disk usage, and SMTP delivery.
- Restrict SSH to IAP or a trusted source range; do not leave a broad public SSH rule in place.
- Publish the reviewed privacy and account-deletion pages at stable HTTPS URLs.
