# Closed-test store reviewer access

Use a dedicated synthetic phone number and mailbox that are **not** the admin account. Never put the phone, email, or reusable code in Git, screenshots, or public app text.

## Prepare the account

1. On the Google VM, add `CLOSED_TEST_REVIEWER_PHONE=923XXXXXXXXX`, `CLOSED_TEST_REVIEWER_EMAIL=reviewer@example.com`, and `CLOSED_TEST_REVIEWER_CODE=XXXXXX` to the private `Server/deploy/.env.google`. Generate a random six-digit code; do not use `AUTH_OTP_FIXED_CODE`. These settings are accepted only with `CLOSED_TEST_MODE=true` and a database ending in `_closedtest`.
2. Restart the API container. The reviewer enters the ten-digit phone portion and the paired email in the app, taps **Email My Code**, then enters the reusable code. The API still creates a short-lived OTP challenge, sends the code by email, enforces the usual request and verification limits, and requires the exact phone/email pair. Other accounts continue to get random email codes.
3. Sign in once on a test device. Complete the profile. If reviewers need vendor access, use this same account to complete test vendor verification, approve it in Admin, and create and approve one test ground with upcoming slots. The reviewer can switch between vendor and player mode in Profile. Use only synthetic identity and business documents.
4. Test sign-out and a fresh login with the same code. Keep the API, SMTP, worker, and approved test ground available throughout review. Do not use this account for admin access or real transactions.

## Private review notes template

Paste the following only into Play Console **App access** and App Store Connect **App Review Notes**. Replace placeholders there, not in this repository:

> TurfBookPK is in invited closed testing. Enter phone **[TEN-DIGIT PHONE WITHOUT LEADING ZERO]** and email **[REVIEWER EMAIL]**, then tap **Email My Code**. Enter code **[REUSABLE REVIEW CODE]**. The code remains the same for this review account; request a fresh code challenge each time you sign in. In Profile, use **Switch to vendor mode** to inspect the approved test ground and its slots; switch back to player mode to book. All payments and bookings are simulated: no money moves and no real ground access is granted. The backend is available at `https://api.turfbookpk.com/api`. For review assistance contact **[SUPPORT EMAIL]**.

Apple may require the code in review notes, and Google Play requires reusable, always-available login details. If the store review period ends, remove all three reviewer environment values and restart the API. Disable this closed-test environment before live launch.
