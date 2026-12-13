# TurfBookPK closed-test release

This track tests real app workflows with invited users and test-only bookings. It does not collect money or reserve real playing time. Never point a closed-test build at the live database.

## Server

1. Deploy the API, worker, PostgreSQL, and Redis behind a stable HTTPS hostname. Create a **separate** PostgreSQL database whose name ends in `_closedtest` and run all Drizzle migrations there. For the local rehearsal, run `node scripts/prepare-closed-test-db.mjs` then `node scripts/migrate-closed-test.mjs` from `Server/`. Add test vendors and grounds to that database; do not copy real CNICs, payout details, or customer data.
2. Set `NODE_ENV=production`, `CLOSED_TEST_MODE=true`, `PAYMENT_PROVIDER=mock`, `PAYMENT_ENVIRONMENT=sandbox`, `DATABASE_URL=.../turfbookpk_closedtest`, and `AUTH_OTP_FIXED_CODE=`. Set the usual production JWT, encryption, Redis, storage, and `FRONTEND_ORIGINS` values. Closed-test startup rejects a shared database, fixed OTP, missing SMTP credentials, and Clink payments. Apply migration `0049_closed_test_otp_email` before starting the API.
3. A tester enters their phone and email in the app. The code is sent to that email. Once entered, the phone and email are locked together in the isolated test database; later codes for that phone can only be sent to the same email. The email code does **not** verify ownership of the phone. Never copy test users, managers, KYC, or booking records into production. SMS OTP must verify phone ownership anew at launch.
4. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL`. For STARTTLS on port 587 use `SMTP_SECURE=false`; for implicit TLS on port 465 use `true`. An address that does not contain “turfbookpk” is fine if the SMTP provider allows it to send. The display name is “TurfBookPK Closed Test”. Use a dedicated mailbox or app password and verify that messages reach tester inboxes.
5. Keep the environment private to invited testers. Mock confirmations write booking and earnings records **inside the test database only**. Never pay out, export into production, or treat those entries as real money. Disable this mode and migrate to the real provider before public release.

For a local rehearsal using `Server/.env` SMTP settings, run `npm run closed-test:api` and `npm run closed-test:worker` in separate terminals. These commands override only their own process environment: they use `turfbookpk_closedtest`, clear the fixed OTP, and enable mock payments. They do not edit `.env`. Point the mobile app at this API and set `EXPO_PUBLIC_CLOSED_TEST_MODE=true` in the app environment for the email field. Expo development mode may use your LAN HTTP API URL; a store build still requires HTTPS and the published privacy URL.

## Local admin panel

The admin panel has its own API URL. Set `Admin_Panel_TurfbookPK/.env.local` to `SERVER_API_URL=http://127.0.0.1:5000/api` and `NEXT_PUBLIC_CLOSED_TEST_MODE=true`, then restart `npm run dev`. The login form will ask for both phone and email, and its server-side proxy will reach the local closed-test API. For a remote admin panel, use the test API's HTTPS URL instead of localhost.

The isolated database starts with no administrator. From `Server/`, run `npm run closed-test:seed-admin -- 03XXXXXXXXX owner@example.com` with the phone and email selected for the test administrator. This creates only a test-database account and marks it unverified. The first admin sign-in must complete an emailed OTP before the account is verified and a session is issued. If the person already created a normal test account, `npm run closed-test:make-admin -- 923XXXXXXXXX` can promote it after its email was verified. Never copy the live admin user or its sessions into this database.

## Store build

1. Publish the reviewed privacy policy at a stable HTTPS URL. Make the public account-deletion request page available on the website and enter that URL in Play Console. Complete the required store disclosures and reviewer access details.
2. The `closed-test` EAS profile sets `EXPO_PUBLIC_API_URL=https://api.turfbookpk.com/api`, `EXPO_PUBLIC_PRIVACY_POLICY_URL=https://www.turfbookpk.com/privacy-policy`, `EXPO_PUBLIC_CLOSED_TEST_MODE=true`, and `EXPO_PUBLIC_CLOSED_TEST_STORE_BUILD=true`. Verify both public URLs before building. App configuration rejects missing or non-HTTPS URLs. Release builds also reject HTTP at runtime.
3. Build Android with `cd PitchBook; eas build --platform android --profile closed-test` and upload the resulting AAB to Google Play closed testing. Build iOS with `eas build --platform ios --profile closed-test` and upload to TestFlight. The app IDs remain `com.turfbookpk.app`; verify signing credentials and version numbers in EAS.
4. Install the **store-delivered** build on physical Android and iPhone devices. Test OTP email, phone/email locking, new account setup, vendor verification, ground discovery, single and recurring test bookings, cancellation, notifications, image upload, check-in, and account-deletion request. A test booking must state that no real payment or ground access was granted.
5. Give reviewers a dedicated test phone and access to its paired email inbox or a reliable way to obtain each fresh code, and describe test payments. Keep the API and email service available throughout review and testing.

## Release gate

- Server startup succeeds with closed-test settings and fails with the production database or a fixed OTP.
- `/api/ready` is healthy on the public HTTPS API; the worker is running.
- OTP arrives by email and a verified phone/email pair cannot be changed by requesting another code or editing the profile. No OTP or SMTP password appears in logs.
- A test booking confirms, appears on player and vendor screens, and creates notifications in the **test database**.
- No test ledger entry is counted as real revenue or paid to a vendor.
- Privacy and deletion URLs work without requiring an app login.

The code cannot complete the external setup: SMTP credentials, the public HTTPS API, the finalized policy and website deletion page, and store signing/reviewer access must be supplied by the TurfBookPK team.
