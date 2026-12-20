# Play Store test release readiness

For the current invited email-OTP and mock-payment track, follow `docs/CLOSED_TEST_RELEASE.md`. Its isolated database and HTTPS build guards supersede the older generic test-payment steps below.

Updated 2026-12-04. Scope: Android internal/closed testing first, public release later.

## Done in the repository

- Android application ID is `com.turfbookpk.app`; EAS production profile is configured to increment its version.
- EAS development and preview profiles exist. Android FCM credentials have previously been configured and tested in a development build.
- Player and vendor profiles can submit an authenticated, idempotent account deletion request. The external request route will live on the teammate-managed TurfBookPK website's customer-support page. Admins can record a manually verified support request in Users, review blockers, and complete eligible requests. Completion revokes sessions and removes personal profile data; deidentified transaction history is retained.
- Removed unused Supabase configuration from the Expo manifest. The Express API remains authoritative.

## Before uploading a test AAB

1. Set a test API URL reachable by all testers in the EAS build environment. A LAN address only works for phones on that LAN. Run the API, worker, PostgreSQL, and Redis together.
2. Decide which payment and OTP rehearsal modes testers will use. Do not expose the unsigned Clink acknowledgment simulator on a public endpoint or represent mock payments as real money.
3. Build an Android App Bundle with `cd PitchBook && eas build --platform android --profile production`. Verify EAS uses a dedicated upload key and record the credential recovery procedure. The local generated `android/` directory is ignored and its release build currently references a debug key; do not distribute a locally signed release APK as the store artifact.
4. Inspect the AAB in Play Console for package ID, target SDK (Google currently requires API 36 for new app submissions), permissions, and version code. Install the Play-delivered build and exercise sign-in, discovery, booking, verification, camera, media, notifications, and account deletion request.
5. Complete the Play Console store listing and app-content questions needed to open a closed test. If the developer account is a new personal account, recruit 12 testers for 14 continuous days before seeking production access.

## Before public release

- Publish a truthful privacy policy and a clearly labeled account-deletion request path on the teammate-managed customer-support page. The page must work without the app or login, identify TurfBookPK, explain how to request deletion and what happens next, and use a stable HTTPS URL. Enter that page's full URL in Play Console. Support staff must verify account ownership before recording a request in Admin > Users; never ask for an OTP, CNIC image, or password by email.
- Review `docs/PRIVACY_POLICY_DRAFT.md` with the legal operator/contact details, actual service providers, and approved retention periods before hosting it as a public webpage. Add a link to that webpage inside the app.
- Finalize retention rules for bookings, payouts, KYC documents, and disputes. Test the deletion path against realistic vendor and player histories before public release.
- Replace the 120×120 configured launcher icon with a high-resolution TurfBookPK asset. Prepare Play icon, feature graphic, screenshots, and accurate copy; remove placeholder ground imagery and test/payment wording.
- Complete the real SMS and safe live payment/provider contracts, deploy the production HTTPS API, run end-to-end checks, and complete Play Console Data safety and permissions declarations.
