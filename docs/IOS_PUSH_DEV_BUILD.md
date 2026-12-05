# iPhone development build and push test

The iOS development build uses the same Expo project and API as Android. Use a physical iPhone; Expo Go cannot validate this app's remote push flow.

## One-time Apple setup

1. In `PitchBook/`, run `eas whoami` and confirm the intended Expo account.
2. Run `eas device:create` on your own terminal. Sign in to the Apple Developer team when prompted and open the registration link on the iPhone that will run the app. Never paste Apple credentials or a push key into chat or the repository.
3. Run `eas build --platform ios --profile development`. Let EAS create or reuse the iOS distribution certificate, ad hoc provisioning profile, and APNs push key. Approve the Push Notifications capability prompt. The APNs key belongs in Expo credentials, not the repository.
4. Install the build from its Expo link on the registered iPhone. Enable iOS Developer Mode if the device requests it.
5. Set `EXPO_PUBLIC_API_URL` in the EAS development environment to an API URL reachable from the iPhone. A computer LAN IP works for a same-Wi-Fi local rehearsal; use HTTPS for a hosted API. For local Metro, run `npx expo start --dev-client --tunnel` and open the development build.

If the iPhone is registered after a build, make a new development build so its provisioning profile includes that device. Do not use a production App Store build for this test.

## Test the complete flow

1. Apply the latest server migration with `npm run db:migrate`, then run the API and worker. Sign in with a player account and allow notifications. The app registers an Expo push token with `/api/notifications/push-token`.
2. Sign in as a vendor on another device, or use a second account. Confirm a booking and check that both devices receive the expected player/vendor push while the app is foregrounded, backgrounded, and closed.
3. Tap each notification. It should open the linked booking, payment, verification, manager booking, or Match Hub screen as appropriate. A cold-start tap should navigate only once.
4. Cancel a booking and test a refund/payment-status update. Confirm the in-app notification and remote push match the new state.
5. Test a recurring reservation payment window and a scheduled match reminder. Cancelling a booking must cancel its local reminders.
6. Sign out. The device's push token should be removed from the signed-out account and local booking reminders should be cleared. Sign in as a different user and confirm only that user's alerts arrive.
7. Open Profile → Notification settings on player and vendor screens. Turn off booking updates, make another booking, and confirm the in-app record remains while the remote push is suppressed. Test the other toggles in the same way; turning off match reminders must clear scheduled local reminders.
8. If delivery fails, inspect the worker's outbox and Expo ticket/receipt status. `DeviceNotRegistered` tokens are deleted by the worker.

The API and worker must be running for server-originated pushes. The Clink provider is not needed for the booking mock/test-mode notification rehearsal. Keep live payment testing separate.

## Current boundary

The code and EAS configuration are ready for this rehearsal. Real iPhone delivery, APNs credential creation, and device-specific tap behavior remain unverified until the Apple team is linked and the build is installed.

The supplied logo currently used as the native app icon is 120 × 120 pixels. Prepare a square 1024 × 1024 export of the same logo before the App Store release; this does not block the development-build push test.
