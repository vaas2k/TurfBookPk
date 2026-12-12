# Google Cloud closed-test deployment plan

**Status:** Deployment plan, 11 December 2026. This environment is for invited store testers only. It uses emailed OTPs and mock payments in an isolated database. Test bookings have no real payment or ground-access entitlement.

## Verified locally

- Backend typecheck, production TypeScript build, and `Dockerfile.vm` image build pass.
- Fresh PostgreSQL database migrations pass through `0049_closed_test_otp_email`; `0050_push_token_sessions` was added later and must also be applied on the VM.
- Closed-test startup tests enforce a `_closedtest` database, emailed OTP configuration, no fixed OTP, and mock-only payment. Booking, refund-tier, recurring-payment, and token-safety unit tests pass.
- Full backend suite passes: **92/92 tests** against a fresh, migrated `turfbookpk_deploy_audit_test` database and local Redis. This includes booking integrity, payments, notifications, manager access, slot occupancy, retention, and the closed-test safeguards.
- Mobile TypeScript and lint pass. Admin TypeScript and production Next.js build pass.

## Blockers to clear before deploying

1. Rotate the SMTP app password that was placed in the tracked `Server/.env.example` working copy. The example has been cleared; keep the replacement only in local or VM secrets. Check that no previous commit or shared copy contains the old value.
2. Complete an HTTPS deployment smoke test for OTP, admin login, mock booking, cancellation, worker notifications, uploads, and account deletion. The local automated suite is green, but it does not prove the public VM, DNS, SMTP, Cloudinary, or native push configuration.
3. Publish the reviewed privacy policy and working public account-deletion request page at stable HTTPS URLs. Replace draft legal placeholders before public use.
4. Obtain DNS control for a stable API hostname such as `api.yourdomain.com`. Do not build store binaries with a temporary IP or tunnel URL. Retire old mock-payment test builds before this hostname is switched to the real payment service.
5. Keep the test database, storage uploads, and test ledger separate from future production data. Never pay out test earnings.
6. Clean repository packaging before deployment: `Server/node_modules` has thousands of tracked files. The Docker build excludes it, but it increases repository size and can obscure dependency changes. Do this as a reviewed Git cleanup, without deleting the local install needed for development.

## Suggested first deployment

Use **one `e2-standard-2` Compute Engine VM (2 vCPU, 8 GB RAM)** with a persistent SSD disk for a small invited test. Run the existing Dockerized API, one worker, PostgreSQL, and Redis on that VM; this is the lowest-complexity path that matches the VirtualBox rehearsal. Give PostgreSQL a persistent volume and keep its port private. Move PostgreSQL to Cloud SQL later only if availability, backups, operations, or measured load justify the added cost. If the one-VM test runs slowly, measure CPU, memory, disk latency, API p95 and database connections before resizing.

Choose a region after checking latency from Pakistan and the Google Cloud price estimator; `asia-south1` is Mumbai. Set a billing budget and alerts before creating resources. Reserve a static external IP. Limit inbound traffic to HTTPS (and HTTP only for certificate issuance/redirect), with SSH through a restricted access method. Do not expose PostgreSQL, Redis, metrics, or the Docker API publicly.

## Deployment order

1. Create the VM, persistent disk, restricted firewall rules, static IP, and budget alerts. Install Docker and Compose. Put VM secrets in a protected local environment file or a secret manager; never in Git or the mobile app. Use `Server/deploy/GOOGLE_CLOSED_TEST_VM.md` for the VM-specific configuration.
2. Point an `api-test` subdomain to the static IP. Put a TLS reverse proxy in front of the API, verify the certificate and `/api/ready`, then configure `TRUST_PROXY_HOPS` for the actual proxy count.
3. Deploy PostgreSQL and Redis privately. Create only the `_closedtest` database; run the migration job once. Start API and worker. Confirm readiness and worker heartbeat. Keep admin access restricted to the team; host the Next.js admin panel separately or behind the same protected proxy once its HTTPS hostname is ready.
4. Set `NODE_ENV=production`, `CLOSED_TEST_MODE=true`, `PAYMENT_PROVIDER=mock`, `PAYMENT_ENVIRONMENT=sandbox`, `AUTH_OTP_FIXED_CODE=` and all required production secrets/SMTP/Cloudinary settings. Use the exact admin HTTPS origin in `FRONTEND_ORIGINS`. Do not enable Clink callbacks for mock testing.
5. Test a complete real-device flow against the HTTPS API: email OTP, player and vendor setup, vendor/ground approval, media upload, pitch schedule, discovery, booking, duplicate booking rejection, mock confirmation, cancellation, refunds marked pending, push notification, and account deletion request. Check the admin panel against the same test database.
6. Schedule daily database backups, retain copies outside the VM, and perform one restore into a disposable database. Add basic uptime, worker, disk, database, and email-delivery monitoring. Rehearse VM restart and rollback before inviting store testers.

## Store sequence

1. Publish approved privacy, terms, refund and deletion pages on stable HTTPS URLs; finish Play Console and App Store Connect disclosures.
2. Set EAS `EXPO_PUBLIC_API_URL` to the stable HTTPS test API and `EXPO_PUBLIC_PRIVACY_POLICY_URL` to the published page. The `closed-test` profile requires HTTPS for both.
3. Build and install store-delivered Android closed-test and iOS TestFlight builds. Give reviewers a dedicated phone/email pair and instructions for receiving fresh OTPs and using test payments.
4. Keep API, worker, SMTP, DNS and the website pages continuously available during review and testing. Record tester issues. Prepare a separate production database, real SMS and contracted live payment flow before public launch; do not promote closed-test records.

## Decisions needed

- Final domain and who controls DNS.
- VM region, disk size and monthly budget ceiling after viewing the Google Cloud estimator.
- Whether the admin panel is hosted alongside the API for team access or restricted to a private/VPN route.
- Email sender and replacement SMTP credential after rotation.
- Final privacy/deletion URLs and who will publish them.
