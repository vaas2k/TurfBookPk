# TurfBookPK Task Journal

## 2026-10-01 - Admin API foundation

- Reverted the unresponsive experimental draggable player-search filter behavior; no other UI changes were rolled back.
- Added protected `/api/admin` endpoints, database-backed administrator authorization, audit logs, vendor/ground review decisions, review-report resolution, and user suspension.
- Added migration `0020_admin_foundation`; it backfills current vendors and grounds as approved to preserve existing player discovery.
- Applied and tested the migration locally. Public visibility gating remains disabled until an initial admin is seeded and operational acceptance testing is complete. New vendor/ground records retain the current automatic approval behavior during this staged rollout.
- Added `Admin_Panel_TurfbookPK`, a minimal Next.js internal web console with OTP login, dashboard counts, verification queues, review moderation, logout, and direct use of the protected admin API. Production build passed.
- Added live desktop Ground Listings and Users & Owners screens based on the supplied references: searchable records, listing detail drawer, approval/rejection, audited listing suspension/restoration, and audited user suspension/restoration.
- Hardened the Next.js admin panel: access tokens are now HttpOnly, `SameSite=Strict` cookies; the browser talks only to same-origin Next routes; the server-side proxy adds same-origin validation and no-store responses; dashboard routes require a session cookie and return standard security headers.
- Added a read-only admin Transactions screen and protected API endpoint built from payment-attempt and booking records. It deliberately has no payout/refund mutation while gateway webhooks remain unimplemented.
- Completed the remaining data-backed internal-admin views: refund records, payout-ledger visibility, and operations analytics (GMV, refunds, booking volume, commission configuration, and bookings by city). These are read-only by design until the payment provider is integrated; no screen claims to release funds, pay vendors, or execute refunds.
- Next: seed an administrator through a controlled deployment procedure, set the production panel URL in server CORS, then enable approval gating after acceptance testing.

## 2026-09-12 - Final verification and release preparation

### Accomplished

- Replaced legacy payment-flow back handlers with safe fallback navigation.
- Ran mobile TypeScript, mobile lint, server typecheck, server test suite, and Core MVP PostgreSQL smoke test.
- Reproduced and corrected the smoke-test contract mismatch caused by the earnings API redesign: it now asserts `available_to_withdraw` rather than the removed `total_earnings` summary field.

### Key decisions

- The earnings API remains intentionally explicit, avoiding a misleading generic total in favor of balances a vendor can act on.

### Next immediate step

- Continue with physical mobile verification of dialogs, back navigation, vendor overview, and the redesigned earnings experience.

### Critical paths and commands

- `Server/scripts/core-mvp-smoke.mjs`
- `PitchBook/src/lib/navigation.ts`
- `npx tsc --noEmit` (passed)
- `npx eslint src --no-cache` (0 errors, 24 warnings)
- `npm run typecheck` (passed), `npm test` (18/18 passed), `npm run test:e2e` (passed)
- Released as commit `5057eff` to `origin/main`.

## 2026-09-12 - Safe back-navigation repair

### Accomplished

- Diagnosed back-button failures as an empty navigation history caused by primary tab navigation using `router.replace` and by direct/deep-linked screen entry.
- Added `goBackOrReplace`, which returns normally when history exists and otherwise opens a deliberate safe destination.
- Applied the safe fallback to core vendor management, booking details, player ground details, primary booking screens, and authentication back flows.

### Key decisions

- Back actions now preserve history when available; a fallback is only used when there is genuinely nowhere to return to.
- Fallbacks reflect the owning workflow: vendor ground forms return to Grounds, slot management returns to Grounds, booking details return to the relevant booking list, and auth verification returns to phone entry.

### Next immediate step

- Continue replacing the remaining isolated legacy payment-screen back handlers, then test direct navigation and tab navigation on device.

### Critical paths and commands

- `PitchBook/src/lib/navigation.ts`
- `PitchBook/src/components/booking/BookingDetails.tsx`
- `PitchBook/src/app/(vendor)/grounds.tsx`
- `PitchBook/src/app/(vendor)/ground-slots.tsx`
- `PitchBook/src/app/(vendor)/add-ground.tsx`
- `npx tsc --noEmit` (passed), `git diff --check` (passed)

## 2026-09-12 - Vendor dashboard redesigned for operational clarity

### Accomplished

- Rebuilt the vendor home as a focused venue overview: available balance, today’s bookings, active grounds, notifications, and short, labelled management actions.
- Made All grounds, Booking schedule, and Earnings & payouts explicit dashboard actions rather than functionality hidden behind a text link.
- Updated the vendor bottom bar labels to `Overview`, `Grounds`, `Schedule`, `Money`, and `Profile`, making Grounds and Money permanent one-tap destinations.
- Kept only two current-ground previews on the overview; the full management inventory belongs in the dedicated Grounds screen.

### Key decisions

- The bottom bar has five distinct operational destinations and uses `router.replace`, so switching primary work areas does not create a confusing back-stack.
- Sign-out and player-mode switching are intentionally placed below core venue actions to keep daily operations clean while remaining reachable.

### Next immediate step

- Run the redesigned vendor flow on an iOS and Android device, then continue the P1 vendor scheduling/slot-management UX work.

### Critical paths and commands

- `PitchBook/src/app/(vendor)/index.tsx`
- `PitchBook/src/app/(vendor)/_layout.tsx`
- `npx tsc --noEmit` (passed), `npx eslint src --no-cache` (0 errors, 18 existing warnings), `git diff --check` (passed)

## 2026-09-12 - Vendor earnings semantics and activity redesign

### Accomplished

- Replaced the ambiguous earnings card with distinct available-to-withdraw, pending-after-match, paid-out, and pending-player-refund balances.
- Enriched ledger API entries with ground title and booking number and sorted them newest-first.
- Replaced raw ledger descriptions with plain-language activity cards that explain pending earnings, reversals, refunds, payouts, adjustments, and available earnings.
- Updated the vendor dashboard balance to use the same server-calculated available-to-withdraw value.

### Key decisions

- A pending player refund is displayed separately from available funds. It is not shown as an additional deduction because the original pending earning is already reversed during cancellation.
- Payout capability remains visibly future-facing because the payment/payout provider is not integrated; the screen does not pretend that payouts can be initiated yet.

### Next immediate step

- Add a manual mobile verification checklist for the new dialog/accessibility work and earnings scenarios, then proceed with the next P1 product workflow.

### Critical paths and commands

- `Server/src/controllers/vendorController.ts`
- `PitchBook/src/lib/api/vendors.ts`
- `PitchBook/src/app/(vendor)/earnings.tsx`
- `PitchBook/src/app/(vendor)/index.tsx`
- `npm run typecheck` (server passed), `npx tsc --noEmit` (mobile passed), `npm test` (18/18 passed)

## 2026-09-12 - Remaining P0 code accessibility controls completed

### Accomplished

- Added labelled, minimum-size back controls to OTP and profile-setup flows.
- Made vendor registration close, vendor role/sign-out actions, and player mode switching accessible with clear labels.
- Removed the misleading non-functional city dropdown treatment from player home.
- Added labels and adequate touch targets to vendor ground tag/image management controls and the add-ground header.

### Key decisions

- The static P0 implementation work is complete. Real-device validation remains explicitly open because it is the only reliable way to verify VoiceOver/TalkBack, text scaling, keyboard overlap, and safe-area behavior.

### Next immediate step

- Redesign vendor earnings and ledger activity using the actual ledger states and amounts, then add the required manual device test checklist.

### Critical paths and commands

- `PitchBook/src/app/(auth)/otp-verification.tsx`
- `PitchBook/src/app/(auth)/profile-setup.tsx`
- `PitchBook/src/app/(player)/index.tsx`
- `PitchBook/src/app/(vendor)/add-ground.tsx`
- `npx tsc --noEmit` (passed), `npx eslint src --no-cache` (0 errors), `git diff --check` (passed)

## 2026-09-12 - Navigation and profile-form accessibility increment

### Accomplished

- Added a consistent 44px accessible back control to the player bookings header.
- Reworked player and vendor profile-edit headers to use visible 44px back controls instead of text-only cancel actions.
- Added accessibility labels to profile form fields and save actions, with visible disabled-save treatment.

### Key decisions

- Kept physical screen-reader, font-scaling, keyboard, and device safe-area validation as a manual/device-only follow-up; code review cannot reliably certify those behaviors.

### Next immediate step

- Continue the accessibility audit through remaining icon-only controls and then start the next P1 user-facing workflow task: vendor earnings clarity.

### Critical paths and commands

- `PitchBook/src/app/(player)/bookings.tsx`
- `PitchBook/src/app/(player)/edit-profile.tsx`
- `PitchBook/src/app/(vendor)/edit-profile.tsx`
- `npx tsc --noEmit`

## 2026-09-12 - Modern cross-platform dialogs implemented

### Accomplished

- Replaced every React Native `Alert.alert` call with a shared, accessible app dialog across auth, booking, role switching, ground availability, logout, calendar, and isolated legacy payment screens.
- Mounted the dialog host at the app root so confirmation and informational dialogs have the same visual treatment on iOS and Android.
- Dialog actions use 48px touch targets, destructive styling, a dismissible backdrop, and prevent duplicate action taps while an async action is running.

### Key decisions

- Used one small app-level dialog service instead of duplicating modal state in every screen; this preserves existing flows while making future dialog styling and accessibility changes centralized.
- Kept the final physical-device accessibility audit open: static checks can verify labels and target sizes in changed controls, but cannot prove screen-reader, text-scaling, and device safe-area behavior.

### Next immediate step

- Perform the physical iOS/Android dialog, back-navigation, and bottom-bar pass; code-level and backend verification are complete.

### Critical paths and commands

- `PitchBook/src/components/ui/app-dialog.tsx`
- `PitchBook/src/app/_layout.tsx`
- `PitchBook/src/app/(auth)/*`, `PitchBook/src/app/(player)/*`, `PitchBook/src/app/(vendor)/*`
- `npx tsc --noEmit`, `npx eslint src --no-cache`, `npm test`

### Verification

- Mobile TypeScript passed.
- Mobile lint passed with 0 errors and 18 pre-existing warnings. The normal lint command could not write its Expo cache in the sandbox, so lint was rerun successfully with `--no-cache`.
- Server typecheck passed; backend tests passed 18/18; Core MVP PostgreSQL smoke test passed.

## 2026-09-12 - Final code-side P0 UX controls completed

### Accomplished

- Removed the disconnected player discovery settings control.
- Added an accessible earnings back header.
- Added vendor-ground action labels and destructive-action loading/disabled feedback.
- Marked disconnected discovery controls and vendor action-state work complete.

### Key decisions

- Retained the remaining global header/accessibility checklist items for device verification rather than falsely asserting full screen-reader, font scaling, and touch-target coverage from static inspection alone.

### Next immediate step

- Perform the physical iOS/Android navigation/accessibility test pass, then close the audit items if it succeeds.

### Critical paths and commands

- `PitchBook/src/app/(player)/index.tsx`
- `PitchBook/src/app/(vendor)/earnings.tsx`
- `PitchBook/src/app/(vendor)/grounds.tsx`
- `npx tsc --noEmit` (passed)
- `npm run lint` (0 errors; 19 existing warnings)

## 2026-09-12 - Bottom navigation cross-platform responsiveness improved

### Accomplished

- Updated player and vendor tab bars to use safe-area-aware minimum heights and bottom padding on both iOS and Android.
- Added clear active-tab pills, consistent 44px minimum tab touch targets, and elevated visual separation from screen content.
- Removed the extra vendor mode-switch control from the tab bar to prevent excess height; vendor-to-player switching remains available from vendor UI actions.

### Key decisions

- Static type checking confirms the layout implementation, but iOS device/simulator and Android device/emulator checks remain required to validate home-indicator spacing, gesture navigation, font scaling, and keyboard interaction physically.

### Next immediate step

- Run mobile platform checks for the bottom bars and complete manual accessibility/navigation verification before closing the final audit checklist items.

### Critical paths and commands

- `PitchBook/src/app/(player)/_layout.tsx`
- `PitchBook/src/app/(vendor)/_layout.tsx`
- `npx tsc --noEmit` (passed)

## 2026-09-12 - Next priority recommendation

### Accomplished

- Identified the remaining P0 UI/UX audit as the next priority after implementing real dashboard data and slot-policy guidance.

### Key decisions

- Do not treat a code-only review as proof of complete accessibility or navigation correctness; validate the primary player and vendor routes on a device before closing the final P0 audit items.

### Next immediate step

- Perform the on-device navigation/accessibility pass, then implement the P1 vendor earnings redesign already captured in the checklist.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`
- `PitchBook/src/app/(player)/`
- `PitchBook/src/app/(vendor)/`

## 2026-09-12 - Remaining P0 vendor dashboard and slot-policy UX completed

### Accomplished

- Replaced vendor dashboard placeholder figures with live ground count, confirmed-today booking count, available balance, and vendor rating.
- Returned the authoritative scheduling policy with ground responses and displayed operating hours, maximum slot duration, and advance-window limits before vendor slot creation/editing.
- Added duplicate-submit prevention and accessible labels to the primary vendor slot form and recurrence actions.
- Added an accessible back header to vendor bookings.

### Key decisions

- A truly complete device accessibility audit (screen-reader traversal, dynamic type, contrast under platform settings) cannot be asserted from static code checks, so that cross-screen P0 checklist item remains open for manual on-device verification.

### Next immediate step

- Run manual accessibility checks on physical devices, then complete the remaining cross-screen header and touch-target audit.

### Critical paths and commands

- `Server/src/controllers/groundController.ts`
- `PitchBook/src/app/(vendor)/index.tsx`
- `PitchBook/src/app/(vendor)/ground-slots.tsx`
- `PitchBook/src/app/(vendor)/bookings.tsx`
- `npm run test:e2e` (passed)
- `npx tsc --noEmit` (passed)
- `npm run lint` (0 errors; 21 warnings before import cleanup)

## 2026-09-12 - P0 notification and destructive-action UX completed

### Accomplished

- Connected player and vendor notification screens to persisted notification data with unread visual state, count badges, mark-one/read-all actions, pull-to-refresh, timestamps, and booking deep links.
- Removed the disconnected player-home notification modal; both bells now lead to the dedicated notification resource.
- Added clear activation/deactivation confirmation copy explaining player discovery/booking consequences.

### Key decisions

- Kept remaining P0 UX items unchecked because dashboard accuracy, global accessibility, policy guidance, and every pushed-screen header require separate work; completion status remains evidence-based.

### Next immediate step

- Continue P0 UX work with replacing hardcoded vendor dashboard figures and exposing slot policy guidance, then finish the global navigation/accessibility audit.

### Critical paths and commands

- `PitchBook/src/app/(player)/notifications.tsx`
- `PitchBook/src/app/(vendor)/notifications.tsx`
- `PitchBook/src/app/(player)/index.tsx`
- `PitchBook/src/app/(vendor)/index.tsx`
- `PitchBook/src/app/(vendor)/grounds.tsx`
- `npx tsc --noEmit` (passed)
- `npm run lint` (0 errors; 19 existing warnings)

## 2026-09-12 - Peak pricing converted to percentage uplift and verified

### Accomplished

- Converted peak pricing from a fixed PKR override to a vendor-entered percentage uplift.
- Renamed the database field to `peak_percentage`; migration `0011_peak_percentage` clears old fixed-price configurations so they cannot be misinterpreted as percentages.
- Updated vendor configuration copy/validation, player labels, public slot prices, booking/order totals, vendor earnings, refunds, unit tests, and PostgreSQL smoke assertions.
- Reproduced the initial smoke assertion mismatch after the semantic change and corrected it to calculate each selected slot independently (PKR 4,125 for PKR 1,600 and PKR 1,700 slots at +25%).

### Key decisions

- Peak increase is constrained to a whole number from 1% to 500%; a price is calculated as `round(base slot price × (100 + percentage) / 100)`.
- Old absolute peak settings are intentionally cleared during migration and must be configured again using the percentage UI.

### Next immediate step

- Manually verify a vendor-entered percentage and player price display, then continue to the next requested task.

### Critical paths and commands

- `Server/drizzle/0011_peak_percentage.sql`
- `Server/src/services/peakPricing.ts`
- `PitchBook/src/app/(vendor)/add-ground.tsx`
- `npm test` (18/18 passed)
- `npm run test:e2e` (passed)
- `npx tsc --noEmit` (passed)

## 2026-09-12 - Peak-pricing semantics require product confirmation

### Accomplished

- Clarified that the current implementation interprets `peak_price` as an absolute PKR amount that replaces the normal slot price during a configured peak window.

### Key decisions

- Do not change payment-affecting pricing semantics without confirming whether the business wants an absolute peak rate or a percentage/surge markup.

### Next immediate step

- Confirm the desired peak-pricing model, then adjust schema, vendor wording, price calculation, tests, and existing configuration migration as needed.

### Critical paths and commands

- `Server/src/services/peakPricing.ts`
- `PitchBook/src/app/(vendor)/add-ground.tsx`
- `Server/src/controllers/bookingController.ts`

## 2026-09-12 - Vendor-configured peak pricing completed and verified

### Accomplished

- Added `peak_windows` to grounds, migration `0010_peak_pricing`, validated vendor configuration, and exposed it through ground APIs.
- Added server-authoritative peak-price calculation to public slot responses and single/multi-slot booking totals, vendor earnings, and refunds.
- Added vendor controls for peak days and start/end times plus player-facing peak-price labels.
- Reproduced and fixed the PostgreSQL `HH:MM:SS` boundary comparison bug that incorrectly treated a slot ending at a peak window boundary as regular price.
- Marked peak pricing complete in the P1 checklist.

### Key decisions

- A peak price applies only when the entire slot is inside a configured Pakistan-local day/time window; partial overlaps retain normal pricing to prevent charging a whole-slot peak rate for only part of a booking.
- Peak configuration requires both a price and at least one window, preventing unused or ambiguous pricing data.

### Next immediate step

- Manually verify vendor peak configuration and player checkout, then continue with the next prioritized UX/core task.

### Critical paths and commands

- `Server/drizzle/0010_peak_pricing.sql`
- `Server/src/services/peakPricing.ts`
- `Server/src/controllers/groundController.ts`
- `Server/src/controllers/bookingController.ts`
- `PitchBook/src/app/(vendor)/add-ground.tsx`
- `PitchBook/src/app/(player)/ground/[id].tsx`
- `npm test` (18/18 passed)
- `npm run test:e2e` (passed)
- `npx tsc --noEmit` (passed)
- `npm run lint` (0 errors; 19 existing warnings)

## 2026-09-12 - Verified implementation pushed to GitHub

### Accomplished

- Committed and pushed the accumulated verified mobile, backend, migration, test, checklist, and continuity changes to `origin/main` as commit `d26e565` (`Complete core MVP booking and role safety`).

### Key decisions

- Included the current in-scope work as one coherent commit; no environment files or database test data were staged.

### Next immediate step

- Continue with the next prioritized implementation task when requested.

### Critical paths and commands

- `git status --short`
- `git diff --check`

## 2026-09-15 - Vendor scheduling, blackout dates, and reviews completed

### Accomplished

- Added a vendor-first repeating schedule wizard: choose operating hours, slot duration, days, price, and the times to offer; saved templates materialize future dated slots automatically.
- Redirected new-ground creation into schedule setup and replaced the prior recurrence-focused flow with calendar-led daily slot management.
- Added a 31-day vendor calendar with clear available, booked, blocked, club-reserved, and closed-day states.
- Added venue club reservations and safe daily slot actions. Booked or payment-held slots remain protected.
- Added persisted blackout-date records. Closing a date blocks unbooked generated slots and prevents the schedule materializer from recreating them; dates containing a booking or active hold cannot be closed. Reopening restores eligible non-club-reserved slots.
- Added completed-booking player reviews/ratings, ground rating rollups, public review display, and a vendor ground-review screen.
- Applied migrations `0013_reviews.sql`, `0014_slot_schedule_templates.sql`, and `0015_ground_blackout_dates.sql` locally.
- Pushed verified work to GitHub: commit `6ef0465 Add vendor scheduling, blackouts, and reviews` on `origin/main`.

### Verification

- `npx tsc --noEmit` passed for PitchBook.
- `npm run typecheck` passed for Server.
- `npm test` passed for Server: 18/18 tests.
- Database migrations applied successfully.

### Next immediate step

- Continue vendor operations with the Today dashboard and actionable booking controls, or take the next P1 task selected by the product owner.
- `git add PitchBook Server agent-continuity`
- `git commit -m "Complete core MVP booking and role safety"`
- `git push origin main`

## 2026-09-12 - Vendor earnings UX issue added to backlog

### Accomplished

- Added a dedicated P1 mobile UI/UX task to redesign the vendor earnings experience around understandable balances and transactions.

### Key decisions

- The current ledger is technically accurate but inappropriate as the primary vendor interface because raw accounting states, negative refund rows, and booking IDs lack business context.

### Next immediate step

- Keep earnings redesign queued behind the current core-priority work, or begin it when requested.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`
- `PitchBook/src/app/(vendor)/earnings.tsx`

## 2026-09-12 - Role preference scoped to the authenticated account

### Accomplished

- Fixed role routing so a persisted vendor-mode preference is now stored per user ID instead of globally.
- OTP sign-in and refresh now verify the current account's vendor profile before restoring vendor mode.
- Cleared stale vendor-store state when vendor-profile verification fails.
- Mobile TypeScript validation passed.

### Key decisions

- A remembered mode is a UI preference only; it is never authorization. Only the current account's `/vendors/me` result can permit vendor-mode routing.

### Next immediate step

- Manually test signing out from a vendor account and signing in with a player-only account, then retest the original vendor account's persisted vendor mode.

### Critical paths and commands

- `PitchBook/src/store/authStore.ts`
- `PitchBook/src/store/vendorStore.ts`
- `PitchBook/src/app/(auth)/otp-verification.tsx`
- `npx tsc --noEmit` (passed)

## 2026-09-12 - Recommended next priority

### Accomplished

- Prioritized the next backlog work after verified multi-slot checkout.

### Key decisions

- Peak pricing is the next P1 core-MVP implementation because it directly affects what players pay and what vendors earn; UI safety/navigation work remains the next P0 quality track.

### Next immediate step

- If continuing core functionality, implement vendor-configured peak days/times and deterministic peak-price calculation end to end.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`
- `Server/src/database/schema.ts`
- `Server/src/controllers/groundController.ts`
- `Server/src/controllers/bookingController.ts`

## 2026-09-12 - Manual test handoff for multi-slot checkout

### Accomplished

- Prepared the manual mobile verification checklist for the recently completed atomic multi-slot checkout flow.

### Key decisions

- Peak pricing is not marked implemented: the existing `peak_price` column is not yet driven by vendor-configured peak day/time windows or used to calculate slot prices.

### Next immediate step

- Manually verify multi-slot checkout, then implement the separately prioritized vendor-configured peak-pricing workflow when requested.

### Critical paths and commands

- `PitchBook/src/app/(player)/ground/[id].tsx`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `Server/src/controllers/bookingController.ts`

## 2026-09-12 - Atomic multi-slot orders verified end-to-end

### Accomplished

- Fixed the multi-slot slot lookup to generate a valid typed SQL `IN (...)` clause instead of invalid `ANY(($1, $2))` SQL.
- Corrected smoke-test cleanup order for ledger/payment foreign keys.
- Verified the full PostgreSQL workflow: order creation and holds, one order-level payment attempt, all-or-nothing confirmation, child booking/slot updates, vendor earnings, notifications, and independent cancellation of each order item.
- Marked the P1 atomic multi-slot order task complete.

### Key decisions

- Preserved one-vendor-per-order settlement. This remains necessary until multi-vendor payment routing and split settlement are explicitly designed.

### Next immediate step

- Continue with the next unchecked P1 Core MVP task: vendor-configured peak pricing, or switch to the prioritized UI/UX backlog if preferred.

### Critical paths and commands

- `Server/src/controllers/bookingController.ts`
- `Server/scripts/core-mvp-smoke.mjs`
- `PitchBook/src/app/(player)/ground/[id].tsx`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `npm test` (17/17 passed)
- `npm run test:e2e` (passed)

## 2026-09-12 - Final verification status for multi-slot work

### Accomplished

- Re-ran mobile TypeScript and lint validation: both passed with no errors; lint reports 19 existing warnings.
- Ran backend unit tests: 14 non-database tests passed.

### Key decisions

- Did not mark the multi-slot checklist item complete yet because PostgreSQL-dependent integration and smoke coverage cannot execute while port 5432 refuses connections.

### Next immediate step

- Start or expose PostgreSQL at the configured `DATABASE_URL`, then run `npm run test:e2e` and `npm test` from `Server` to complete verification.

### Critical paths and commands

- `PitchBook`: `npx tsc --noEmit` (passed), `npm run lint` (0 errors, 19 warnings)
- `Server`: `npm run typecheck` (passed), `npm test` (14 passed; 3 DB integration tests blocked by `ECONNREFUSED`), `npm run test:e2e` (blocked by `ECONNREFUSED`)

## 2026-09-12 - Multi-slot mobile selection and verification status

### Accomplished

- Connected the player ground screen to retain selections across dates and submit either a single booking or atomic multi-slot order.
- Added a weekly-repeat shortcut that adds available matching slots over the next three weeks.
- Added multi-slot creation, payment confirmation, earnings, and independent item-cancellation coverage to the PostgreSQL smoke script.
- Passed backend and mobile TypeScript checks.

### Key decisions

- Checkout remains one-venue-per-payment because the gateway settlement model is vendor-specific.
- The order confirmation screen routes to My Bookings, where every separately cancellable child booking is visible.

### Next immediate step

- Restore PostgreSQL reachability on port 5432, then rerun `npm run test:e2e`; the current run is blocked by `ECONNREFUSED`, not an assertion failure.

### Critical paths and commands

- `PitchBook/src/app/(player)/ground/[id].tsx`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `PitchBook/src/lib/api/bookings.ts`
- `Server/scripts/core-mvp-smoke.mjs`
- `npm run typecheck` (passed)
- `npx tsc --noEmit` (passed)
- `npm run test:e2e` (blocked: PostgreSQL `ECONNREFUSED` on port 5432)

## 2026-09-12 - Booking-order migration applied and settlement scope secured

### Accomplished

- Applied migration `0009_booking_orders` to the local PostgreSQL database successfully.
- Restricted a single multi-slot payment order to slots belonging to one vendor, matching the future gateway's vendor-settlement requirement.

### Key decisions

- A cross-vendor cart would require split settlement/payment-attempt semantics. Until that is deliberately designed, the API rejects it rather than recording a misleading single-vendor payment attempt.

### Next immediate step

- Connect player multi-select UI to order creation/confirmation, then add and execute end-to-end coverage.

### Critical paths and commands

- `Server/drizzle/0009_booking_orders.sql`
- `Server/src/controllers/bookingController.ts`
- `npm run db:migrate`

## 2026-09-11 - Atomic multi-slot order confirmation API

### Accomplished

- Added order-level mock confirmation: one payment attempt confirms every held child booking atomically.
- Confirmation claims all slots, posts one pending ledger entry per booking, updates vendor pending balances, and sends player/vendor notifications.

### Key decisions

- If any held child slot is no longer valid, the transaction rejects the order and does not partially confirm or charge it.

### Next immediate step

- Apply the new booking-order migration, add/execute order E2E coverage, then build the player multi-select checkout UI.

### Critical paths and commands

- `Server/src/controllers/bookingController.ts`
- `Server/src/router/bookingRoutes.ts`
- `Server/drizzle/0009_booking_orders.sql`
- `npm run typecheck` (passed)

## 2026-09-11 - Atomic multi-slot order creation API

### Accomplished

- Added `POST /api/bookings/orders` for atomic creation of an order with 2–20 selected slots.
- The endpoint validates every slot, creates all child bookings and holds in one transaction, and creates one order-level payment attempt.

### Key decisions

- Any unavailable/invalid slot aborts the whole order; no partial booking order is created.

### Next immediate step

- Implement atomic order payment confirmation, ledger posting, notifications, and then expose player multi-select checkout UI.

### Critical paths and commands

- `Server/src/controllers/bookingController.ts`
- `Server/src/router/bookingRoutes.ts`
- `npm run typecheck` (passed)

## 2026-09-11 - Multi-slot booking order schema foundation

### Accomplished

- Added the `booking_orders` schema and migration.
- Linked bookings optionally to an order and made payment attempts target exactly one booking or one order.

### Key decisions

- Existing single-booking payment attempts remain compatible; the database check prevents an ambiguous payment attempt from targeting both a booking and an order.

### Next immediate step

- Implement atomic order creation/confirmation APIs and then the player multi-select checkout UI.

### Critical paths and commands

- `Server/src/database/schema.ts`
- `Server/drizzle/0009_booking_orders.sql`
- `npm run typecheck` (passed)

## 2026-09-11 - Approved multi-slot checkout and peak-pricing contract

### Accomplished

- Confirmed the product contract for vendor-configured peak windows and atomic multi-slot checkout.
- Updated the pending P1 checklist language to specify the agreed behavior rather than leaving ambiguous feature names.

### Key decisions

- Peak price overrides base price only for vendor-configured days/times.
- Multi-slot checkout is all-or-nothing, uses one payment attempt, supports manual selection plus weekly repeat, and preserves independent cancellation/refund per booking.

### Next immediate step

- Add the booking-order schema/migration and provider-neutral order payment attempt, then implement atomic order confirmation before exposing mobile multi-select UI.

### Critical paths and commands

- `Server/src/database/schema.ts`
- `Server/drizzle/`
- `Server/src/controllers/bookingController.ts`
- `PitchBook/src/app/(player)/ground/[id].tsx`

## 2026-09-11 - Pending product decisions for peak pricing and multi-slot checkout

### Accomplished

- Captured the intended use case: players select recurring or arbitrary future slots across dates/times, pay once, and receive all confirmed slots after payment success.

### Key decisions

- Implementation is paused pending explicit peak-hour rules, all-or-nothing availability behavior, and cancellation/refund rules for a multi-slot order.

### Next immediate step

- Receive the product decisions and implement the order, payment attempt, atomic slot allocation, and mobile multi-select checkout flow.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`
- `Server/src/database/schema.ts`
- `Server/src/controllers/bookingController.ts`
- `PitchBook/src/app/(player)/ground/[id].tsx`

## 2026-09-11 - P1 Core MVP checklist reconciliation

### Accomplished

- Reconciled recent implementation work with P1 Core MVP checkboxes.
- Marked complete only the notification read/resource work, recurring/bulk slot creation, scheduling-policy enforcement, and Pakistan-local date defaults.

### Key decisions

- Left profile/avatar, vendor media, real SMS/storage, peak pricing, and multi-slot payment unchecked because each remains partially implemented or needs an explicit product/provider decision.

### Next immediate step

- Begin the prioritized P0 mobile UI/UX backlog or proceed when the outstanding product decisions are provided.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`

## 2026-09-11 - Mobile UI/UX audit and prioritized backlog

### Accomplished

- Audited the player and vendor mobile routes, navigation, notifications, forms, dashboard actions, and slot-management UI.
- Added a separate P0/P1/P2 mobile UI/UX checklist with concrete, route-level issues and follow-up work.

### Key decisions

- Kept UI/UX remediation separate from Core MVP/backend tasks so visible completeness is not confused with business-rule completion.
- Kept provider-dependent and product-decision-dependent work explicitly deferred rather than representing placeholders as complete features.

### Next immediate step

- Start P0 UI/UX work with notification read-state integration, reliable navigation/back headers, and disconnected controls.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`
- `PitchBook/src/app/(player)/notifications.tsx`
- `PitchBook/src/app/(vendor)/notifications.tsx`
- `PitchBook/src/app/(player)/index.tsx`
- `PitchBook/src/app/(vendor)/index.tsx`

## 2026-09-11 - Scheduling policies completed and verified

### Accomplished

- Applied operating-hour, maximum-duration, and advance-window policies to single-slot creation, recurring creation, and slot edits.
- Updated the PostgreSQL smoke test to generate policy-compliant future dates.

### Key decisions

- Did not invent peak hours or a multi-slot checkout/payment rule; both require a product decision because they directly affect money and booking behavior.

### Next immediate step

- Obtain the desired peak-hour rule and multi-slot checkout UX/payment policy before implementing the final P1 core items.

### Critical paths and commands

- `Server/src/controllers/groundController.ts`
- `Server/src/configs/env.ts`
- `Server/scripts/core-mvp-smoke.mjs`
- `npm run typecheck`, `npm test`, and `npm run test:e2e` (passed; 17/17 tests and E2E)

## 2026-09-11 - Slot scheduling policy foundation

### Accomplished

- Added configurable maximum slot duration and advance-booking window environment settings.
- Enforced those rules and the ground's operating hours for new single-slot creation.

### Key decisions

- Defaults are 06:00–23:00 ground hours, 240-minute maximum slots, and a 90-day advance window; deployment configuration can tighten these without code changes.

### Next immediate step

- Apply the same policy to recurring and edited slots, then expose operating-hour configuration in the vendor ground editor.

### Critical paths and commands

- `Server/src/configs/env.ts`
- `Server/src/controllers/groundController.ts`
- `npm run typecheck` (passed)

## 2026-09-11 - Vendor recurring slot UI

### Accomplished

- Added recurring-slot controls to vendor slot management.
- Vendors can repeat the current valid slot details every N days for 1–60 occurrences.

### Key decisions

- Recurrence uses the same validated date, start/end time, and price as the normal slot form to avoid divergent scheduling logic.

### Next immediate step

- Implement server-side operating hours, maximum duration, and advance-booking policies.

### Critical paths and commands

- `PitchBook/src/app/(vendor)/ground-slots.tsx`
- `npx tsc --noEmit` and `npm run lint` (passed; 0 errors)

## 2026-09-11 - Atomic recurring slot creation API

### Accomplished

- Added an authenticated recurring-slot endpoint and mobile API method.
- The server creates 1–60 slots at a chosen day interval in one transaction; any invalid/future-date/overlap failure rolls back the entire batch.

### Key decisions

- Recurrence is interval-based rather than a complex weekly-rule engine for the first MVP version.

### Next immediate step

- Add the recurring controls to the vendor slot-management UI, then implement operating-hour and advance-booking policies.

### Critical paths and commands

- `Server/src/controllers/groundController.ts`
- `Server/src/router/groundRoutes.ts`
- `PitchBook/src/lib/api/vendors.ts`
- `npm run typecheck` and `npm test` (Server: 17/17 passed)

## 2026-09-11 - Player and vendor profile editing UI

### Accomplished

- Added player profile editing for name, city, and bio.
- Added vendor business editing for name, phone, city, and description.
- Added navigation from both profile pages to their edit screens.

### Key decisions

- Avatar, vendor logo, and cover-image upload remain explicitly deferred until object storage provides durable URLs.

### Next immediate step

- Continue with recurring/bulk slot creation and server-side operating-hour, duration, advance-window, and peak-pricing policies.

### Critical paths and commands

- `PitchBook/src/app/(player)/edit-profile.tsx`
- `PitchBook/src/app/(vendor)/edit-profile.tsx`
- `Server/src/controllers/vendorController.ts`
- `npm run typecheck` (Server: passed)
- `npx tsc --noEmit` and `npm run lint` (PitchBook: passed; 0 errors)

## 2026-09-11 - Vendor profile API update capability

### Accomplished

- Added authenticated vendor profile updates for business name, phone, city, description, and active status.
- Added the matching mobile API method.

### Key decisions

- Kept media fields out of this update operation until the cloud-storage upload contract is implemented; local device URIs are not accepted as durable media.
- Player profile UI work remains incomplete; an attempted replacement was not applied due to a file-operation limitation, so the existing screen was preserved.

### Next immediate step

- Add the vendor-profile form and player-profile editing UI, then proceed to recurring/bulk slots and scheduling policies.

### Critical paths and commands

- `Server/src/controllers/vendorController.ts`
- `Server/src/router/vendorRoutes.ts`
- `PitchBook/src/lib/api/vendors.ts`
- `npm run typecheck` (Server: passed)
- `npx tsc --noEmit` (PitchBook: passed)

## 2026-09-11 - Future provider boundaries added

### Accomplished

- Added an SMS-provider contract with a safe development implementation for future OTP delivery integration.
- Added an object-storage contract for server-issued upload targets and owner-scoped deletion, covering avatars, ground images, and vendor media.

### Key decisions

- Did not wire a real provider without credentials or a selected vendor; production integrations must implement these contracts and use short-lived upload targets.

### Next immediate step

- Continue P1 with profile editing and scheduling/slot policy functionality.

### Critical paths and commands

- `Server/src/services/smsProvider.ts`
- `Server/src/services/objectStorageProvider.ts`
- `npm run typecheck` (passed)

## 2026-09-11 - P1 notification API and vendor-mode persistence

### Accomplished

- Preserved the user's selected mode across sign-out; an existing vendor now returns directly to vendor mode after OTP sign-in.
- Added the dedicated authenticated notification API with list, unread count, mark-one-read, and mark-all-read operations.
- Corrected vendor slot creation defaults to use Pakistan-local dates.

### Key decisions

- The stored preferred mode is intentionally retained after sign-out, while all authentication tokens and profile data are still cleared.
- The legacy booking notification endpoint remains temporarily compatible while mobile moves to the dedicated resource.

### Next immediate step

- Add credential-independent provider interfaces for SMS and image storage, then continue profile and scheduling functionality.

### Critical paths and commands

- `PitchBook/src/store/authStore.ts`
- `PitchBook/src/app/index.tsx`
- `PitchBook/src/app/(auth)/otp-verification.tsx`
- `Server/src/controllers/notificationController.ts`
- `Server/src/router/notificationRoutes.ts`
- `Server/src/server.ts`
- `npm run typecheck`, `npm test`, `npm run test:e2e` (all passed)
- `npx tsc --noEmit`, `npm run lint` (passed; 0 errors)

## 2026-09-11 - Vendor and ground management gaps completed

### Accomplished

- Added explicit ground activation/deactivation controls, full available-slot editing, a connected vendor notification screen, and vendor-dashboard sign-out.
- Removed the checkout countdown and pre-created checkout reservation; booking creation now begins only when Confirm is pressed.
- Expanded PostgreSQL E2E coverage for activation visibility and slot edits.

### Key decisions

- Retained the server's short internal payment-safety reservation between create and mock-confirm to preserve double-booking protection, but removed it as a user-facing timed checkout feature.
- Booked slots remain non-editable.

### Next immediate step

- Restart Expo with a cleared cache and manually verify the four corrected vendor/player flows.

### Critical paths and commands

- `PitchBook/src/app/(vendor)/grounds.tsx`
- `PitchBook/src/app/(vendor)/ground-slots.tsx`
- `PitchBook/src/app/(vendor)/notifications.tsx`
- `PitchBook/src/app/(vendor)/index.tsx`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `Server/scripts/core-mvp-smoke.mjs`
- Server tests/E2E passed; mobile TypeScript and lint passed with zero errors.

## 2026-09-11 - Ground edit and slot creation validation fix

### Accomplished

- Replaced the mobile slot form's brittle combined validation with normalized date, time, and price parsing plus field-specific error messages.
- Slot entry now safely accepts surrounding whitespace, one-digit hours such as `9:00`, and comma-formatted whole-number prices such as `2,000`.
- Added defensive server-side date/time normalization and strict real-calendar-date validation.
- Expanded the PostgreSQL smoke test to verify ground edits persist and are publicly visible, and that normalized slot times persist correctly.

### Key decisions

- Kept the API's canonical stored time format as zero-padded 24-hour time while allowing reasonable human input variants at the boundary.
- Continued requiring positive integer PKR prices; decimal and negative prices remain invalid.

### Next immediate step

- Restart the server and Expo bundler, then manually retry ground editing and slot creation before continuing the broader mobile checklist.

### Critical paths and commands

- `PitchBook/src/app/(vendor)/ground-slots.tsx`
- `Server/src/controllers/groundController.ts`
- `Server/scripts/core-mvp-smoke.mjs`
- `npm run typecheck`, `npm test`, and `npm run test:e2e` (passed; 17/17 unit/integration tests)
- `npx tsc --noEmit` and `npm run lint` (passed; 0 lint errors, 19 existing warnings)

## 2026-09-11 - Mobile manual verification handoff

### Accomplished

- Prepared a concise manual mobile smoke-test checklist covering authentication, role switching, ground/slot management, booking, cancellation, notifications, no-show, and earnings.

### Key decisions

- Prioritized end-to-end behavior and persistence checks; payment and uploads remain mocked/deferred integrations.

### Next immediate step

- Run the checklist on a mobile device against the local API/PostgreSQL instance and report any failing step with its visible error and server log.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`
- `PitchBook/src/lib/api/client.ts`
- `npx expo start -c`
- `npm run dev` (Server)

## 2026-09-08 — Full project audit

### Accomplished

- Re-audited the Expo mobile app, Express server, PostgreSQL/Drizzle schema, migrations, API contracts, state stores, and route structure.
- Traced the vendor-to-ground-to-slot-to-player-to-booking workflow end to end.
- Identified and prioritized current defects, production risks, missing functionality, and UI/UX and non-functional recommendations.
- Confirmed that both `Server` and `PitchBook` currently pass TypeScript checks.
- Confirmed that linting is not operational because no ESLint configuration is committed and Expo attempted unavailable automatic setup.

### Key decisions

- Treat payment, slot holds, cancellation concurrency, completion, refunds, and earnings as the highest-risk domain area because the current mock flow marks bookings paid and confirmed immediately.
- Preserve the existing transactional conditional slot claim because it provides a sound starting point for ordinary double-booking prevention.
- Recommend separate booking, payment, and slot state machines rather than extending the current free-form strings and boolean flags.
- Treat the server/database as authoritative for price, availability, ownership, and payment confirmation; client route parameters remain display-only.

### Next immediate step

- Begin the P0 booking lifecycle work by defining explicit booking/payment/slot states and fixing cancellation so it is conditional, idempotent, and cannot release a slot belonging to a newer booking.

### Critical paths and commands

- `AGENTS.md`
- `PitchBook/AGENTS.md`
- `Server/src/database/schema.ts`
- `Server/src/controllers/bookingController.ts`
- `Server/src/controllers/groundController.ts`
- `Server/drizzle/0005_slot_time_integrity.sql`
- `PitchBook/src/lib/api/client.ts`
- `PitchBook/src/store/authStore.ts`
- `PitchBook/src/app/(player)/ground/[id].tsx`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `PitchBook/src/app/(vendor)/ground-slots.tsx`
- Server validation: `npm run typecheck`
- Mobile validation: `npx tsc --noEmit`
- Mobile lint attempt: `npm run lint`

## 2026-09-08 - Prioritized implementation checklist

### Accomplished

- Converted the full project audit into a priority-ordered implementation backlog in `agent-continuity/CURRENT_CHECKLIST.md`.
- Added atomic checklist items for booking integrity, authentication safety, MVP completion, discovery, mobile UX, marketplace features, and non-functional requirements.
- Added a reusable completion gate covering tests, type checks, migrations, whitespace validation, and journal updates.

### Key decisions

- P0 starts with explicit lifecycle/state design and cancellation concurrency because later payment and earnings work depends on those invariants.
- Real gateway integration remains P2 until the internal payment adapter, payment records, holds, and idempotency are reliable.
- Destructive ground deletion should be replaced by archival so historical booking references remain intact.
- Chat and expansion features remain lower priority until the booking marketplace is reliable.

### Next immediate step

- Start the first unchecked P0 task: document the allowed booking, payment, and slot states and their transitions before implementing schema changes.

### Critical paths and commands

- `agent-continuity/CURRENT_CHECKLIST.md`
- `agent-continuity/TASK_JOURNAL.md`
- Future server validation: `npm run typecheck`
- Future mobile validation: `npx tsc --noEmit`

## 2026-09-08 - P0 booking lifecycle implementation

### Accomplished

- Added explicit database-backed booking and payment states, temporary checkout holds, idempotency keys, cancellation audit fields, and slot-state constraints in migration `0006`.
- Reworked booking creation into a ten-minute unpaid hold; explicit development-only mock confirmation is now required to book a slot.
- Made cancellation conditional/idempotent and slot release scoped to the matching booking/hold, preventing an older cancellation from freeing a newer booking.
- Enforced active ground/vendor checks, hid past public slots, rejected past vendor slots, and archived grounds instead of deleting booking history.
- Updated the mobile checkout call sequence and verified server/mobile TypeScript plus `git diff --check`.

### Key decisions

- The current mock endpoint is intentionally disabled when `NODE_ENV=production`; a future 1Bill adapter must create the PSID from the pending hold and only its verified webhook may mark payment paid/booking confirmed.
- Vendor/ground verification is not currently mandatory because no admin verification workflow exists; active status is enforced consistently instead.
- Paid cancellations enter `refund_pending`, never `refunded`; refund settlement and a ledger/payment-attempt table remain required before real payment release.

### Next immediate step

- Apply migrations `0005` and `0006` to a reviewed database, resolve any existing data conflicts, then add database integration tests for race conditions and webhook/idempotency handling.

### Critical paths and commands

- `Server/src/database/schema.ts`
- `Server/drizzle/0006_booking_lifecycle.sql`
- `Server/src/services/bookingLifecycle.ts`
- `Server/src/controllers/bookingController.ts`
- `Server/src/controllers/groundController.ts`
- `Server/src/router/bookingRoutes.ts`
- `PitchBook/src/lib/api/bookings.ts`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `npm run typecheck` (Server)
- `npx tsc --noEmit` (PitchBook)
- `git diff --check`

## 2026-09-09 - Verified work pushed to GitHub

### Accomplished

- Committed the accumulated P0 authentication/API-safety and P1 core-MVP/mobile-reliability changes.
- Pushed commit `6f184f6` to `origin/main` at `git@github.com:vaas2k/TurfBookPk.git`.

### Key decisions

- Kept the verified changes together in one implementation commit because they form the tested booking/auth lifecycle delivered across the current work sessions.

### Next immediate step

- Resume from the next incomplete P1 item after deciding whether to configure external SMS/image providers or defer those integrations.

### Critical paths and commands

- `agent-continuity/TASK_JOURNAL.md`
- `git commit -m "Complete booking integrity, auth safety, and core MVP flows"`
- `git push origin main`

## 2026-09-09 - P1 core MVP handoff audit and verification

### Accomplished

- Audited and preserved the mobile reliability changes made during the interrupted session.
- Completed and checked the first nine internally actionable P1 core-MVP items: payment attempts, provider-neutral mock payment, player/vendor booking details and cancellation actions, cancellation/refund policy, counterparty notifications, completion/no-show processing, vendor ledger/balances, and the real earnings screen.
- Fixed vendor-mode activation requests to send an explicit JSON object, satisfying the server's JSON-only mutation contract.
- Fixed the checkout timer so the server creates the booking hold when checkout opens and the UI counts down from the returned `hold_expires_at`; checkout now revalidates the persisted booking on screen focus.
- Fixed Pakistan-local booking grouping, corrupted separator characters, and a leftover mode-switch debug log.
- Fixed paid cancellations with no eligible refund so they remain `paid` instead of becoming stuck in `refund_pending`.
- Added configurable commission calculation through `PLATFORM_COMMISSION_BPS` (default `0`) and unit coverage without changing current prices silently.
- Removed request body/content-type debug logging from the JSON validation middleware.
- Expanded the PostgreSQL smoke test to verify vendor no-show, player notification, and pending-to-posted earnings transitions.
- Removed duplicate P1 mobile-reliability checklist entries and reconciled completed items with verified behavior.

### Key decisions

- Commission uses integer basis points and is snapshotted into each booking; the default remains zero until the business chooses a rate.
- Real SMS (P1 item 10) and cloud image storage (P1 item 11) remain intentionally incomplete because they require provider selection/contracts and credentials, and image storage was explicitly deferred. They were not falsely marked complete.
- A checkout countdown is only presented after a real server-side hold exists; a client-only timer is not treated as reservation protection.

### Next immediate step

- Obtain/select the SMS provider and cloud storage configuration before P1 items 10-12, or explicitly proceed to the next independent P1 feature while those external integrations remain deferred.

### Critical paths and commands

- `Server/src/controllers/bookingController.ts`
- `Server/src/services/bookingPricing.ts`
- `Server/src/services/bookingPricing.test.ts`
- `Server/src/services/bookingMaintenance.ts`
- `Server/scripts/core-mvp-smoke.mjs`
- `Server/src/configs/env.ts`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `PitchBook/src/app/(player)/bookings.tsx`
- `PitchBook/src/app/(vendor)/bookings.tsx`
- `agent-continuity/CURRENT_CHECKLIST.md`
- `npm run typecheck` and `npm test` (Server: 17/17 passed)
- `npm run test:e2e` (PostgreSQL core-MVP smoke passed)
- `npx tsc --noEmit` (PitchBook: passed)
- `npm run lint` (PitchBook: 0 errors, 19 existing warnings)

## 2026-09-08 - P0 migration and test verification attempt

### Accomplished

- Added database-error normalization so PostgreSQL overlap, active-booking, and invalid slot-state constraints return clear HTTP `409` responses.
- Added and ran four server tests covering lifecycle transitions and database constraint error mapping; all passed.
- Ran server and mobile TypeScript validation successfully, plus whitespace validation.

### Key decisions

- Database migration and end-to-end integration testing are deliberately not marked complete: `localhost:5432` is unavailable and Docker Desktop's Linux engine is stopped. Applying/claiming migration success without a reachable PostgreSQL target would be unsafe and inaccurate.

### Next immediate step

- Start the local PostgreSQL service (or Docker Desktop), then run `npm run db:migrate` from `Server` and execute database-backed booking race tests against a disposable test database.

### Critical paths and commands

- `Server/drizzle/0005_slot_time_integrity.sql`
- `Server/drizzle/0006_booking_lifecycle.sql`
- `Server/src/helpers/errors.ts`
- `Server/src/helpers/errors.test.ts`
- `Server/src/services/bookingLifecycle.test.ts`
- `npm run db:migrate`
- `npm test`
- `npm run typecheck`
- `npx tsc --noEmit`

## 2026-09-08 - P0 database migration and integration verification complete

### Accomplished

- Confirmed PostgreSQL became reachable on `localhost:5432` and applied migrations through `0006_booking_lifecycle` successfully.
- Added rollback-only PostgreSQL integration tests for exclusion-constraint overlap rejection, contradictory slot state rejection, and the one-active-booking-per-slot invariant.
- Ran the complete server suite: 7 tests passed. Server and mobile TypeScript validation also passed.

### Key decisions

- Integration fixtures are deliberately inserted inside transactions that always roll back; validation leaves no test users, vendors, grounds, slots, or bookings in the local database.
- Successful application of migration `0005` confirms both that `btree_gist` is available and that existing data met the no-overlap requirement.

### Next immediate step

- Start the next unchecked P0 area: authentication and API safety hardening.

### Critical paths and commands

- `Server/drizzle/0005_slot_time_integrity.sql`
- `Server/drizzle/0006_booking_lifecycle.sql`
- `Server/src/database/bookingIntegrity.integration.test.ts`
- `Server/src/services/bookingLifecycle.test.ts`
- `Server/src/helpers/errors.test.ts`
- `npm run db:migrate`
- `npm test`
- `npm run typecheck`
- `npx tsc --noEmit`

## 2026-09-08 - CI quality gate complete

### Accomplished

- Added a GitHub Actions workflow for server migrations/type checks/tests and mobile lint/type checks/Expo configuration validation.
- Added committed npm lockfiles for reproducible `npm ci` installs and configured Expo ESLint.
- Renamed the SecureStore availability helper so it is no longer interpreted as a React Hook by linting.
- Final local validation passed: mobile lint (0 errors, 26 pre-existing warnings), mobile TypeScript, Expo config, server typecheck, server test suite (7/7), and whitespace checks.

### Key decisions

- CI runs migrations against an isolated GitHub Actions PostgreSQL service; it never touches a deployed database.
- Existing async-loading React screens retain warning visibility. React Compiler-only lint rules are disabled temporarily because enabling them would require a broad unrelated UI refactor.

### Next immediate step

- The booking/data-integrity P0 block and CI task are complete. Resume with the separate authentication/API-safety P0 checklist when work continues.

### Critical paths and commands

- `.github/workflows/quality.yml`
- `PitchBook/eslint.config.js`
- `PitchBook/package-lock.json`
- `Server/package-lock.json`
- `npm run lint`
- `npx tsc --noEmit`
- `npx expo config --type public`
- `npm run typecheck`
- `npm test`

## 2026-09-09 - P0 authentication and API safety complete

### Accomplished

- Added per-IP OTP request/verification limits plus persistent per-phone resend cooldown, request-window counters, and verification-attempt preservation.
- Added migration `0007_auth_safety.sql` and applied it successfully to the running PostgreSQL database.
- Made refresh-token rotation an atomic PostgreSQL operation so concurrent reuse has exactly one winner.
- Changed protected API authentication to verify the backing refresh session, making logout and token rotation invalidate old access tokens immediately.
- Connected access-token signing and response expiry to the validated `JWT_ACCESS_TTL` configuration.
- Added mobile single-flight refresh handling and revision checks so concurrent refreshes deduplicate and stale failures cannot erase newer credentials.
- Added startup validation and a user-readable configuration screen for missing or invalid `EXPO_PUBLIC_API_URL`.
- Added a 32 KB JSON request limit, JSON-object/content-type validation for mutation endpoints, and consistent malformed/oversized payload errors.
- Removed mobile debug logging that exposed phone numbers and OTP codes.

### Key decisions

- Logout uses immediate session invalidation rather than waiting for the access JWT to expire; protected requests now perform a database session check.
- Rate limiting is layered: in-memory per-IP protection limits route abuse, while PostgreSQL-backed per-phone state prevents OTP re-request from resetting brute-force attempts.
- The mobile app uses one shared refresh promise and a session revision guard; credential cleanup is conditional on the attempted token still being current.
- API configuration failures are displayed as an actionable startup state rather than surfacing later as generic network failures.

### Next immediate step

- P0 booking integrity and P0 authentication/API safety are complete. Continue with the highest-priority unchecked P1 core-MVP task in the next session.

### Critical paths and commands

- `Server/drizzle/0007_auth_safety.sql`
- `Server/src/services/otpService.ts`
- `Server/src/services/tokenService.ts`
- `Server/src/database/drizzleAuthRepository.ts`
- `Server/src/middleware/auth.ts`
- `Server/src/middleware/rateLimit.ts`
- `Server/src/middleware/requestValidation.ts`
- `Server/src/services/authSafety.test.ts`
- `PitchBook/src/lib/api/client.ts`
- `PitchBook/src/app/_layout.tsx`
- `npm run db:migrate`
- `npm test` (11/11 passed)
- `npm run typecheck`
- `npx tsc --noEmit`
- `npm run lint` (0 errors; 25 warnings)
- `npx expo config --type public`
- `git diff --check`

## 2026-09-09 - OTP verification limit window adjusted

### Accomplished

- Changed only the per-IP OTP verification rate-limit window from 15 minutes to 1 minute.

### Key decisions

- Kept the 15-attempt limit, one-minute resend cooldown, persistent five-request phone window, and five incorrect-code limit unchanged.

### Next immediate step

- Continue with the next prioritized checklist task.

### Critical paths and commands

- `Server/src/router/authRoutes.ts`

## 2026-09-09 — P1 Mobile Reliability & UX Cleanup (Phase 1) Complete

### Accomplished

- Created reusable booking components:
  - `CheckoutHoldTimer.tsx`: Live 10-minute hold countdown timer that notifies users before hold expiration and disables stale confirmation.
  - `PricingBreakdown.tsx`: Clean breakdown card with slot price, platform fee, and total in PKR.
  - `BookingStatusBadge.tsx`: Consistent color-coded lifecycle badges (`Confirmed`, `Hold Pending`, `Completed`, `Cancelled`, `Hold Expired`, `No Show`).
- Refactored `PitchBook/src/app/(player)/payment-method.tsx` from condensed single-line JSX into structured, accessible components with hold timer, price breakdown, and single-flight confirmation protection.
- Guarded `PitchBook/src/app/(player)/booking-confirmation.tsx` against unpersisted or missing parameters, showing helpful fallback navigation to "My Bookings" and rendering the real `bookingNumber`.
- Isolated disconnected mock payment screens (`payment-jazzcash.tsx`, `payment-easypaisa.tsx`, `payment-bank-transfer.tsx`, `payment-processing.tsx`) with clear demo/sandbox mode notices, disconnecting fake automatic unpersisted booking completion.
- Refactored `PitchBook/src/app/(player)/bookings.tsx` to use `SectionList` grouped into Upcoming, Pending Payment, Completed & Past, and Cancelled/Expired with count chips and pull-to-refresh.
- Refactored `PitchBook/src/app/(vendor)/bookings.tsx` to use `SectionList` grouped into Today's Schedule, Upcoming, Past, and Cancelled, with player details and net vendor payout.
- Refactored `PitchBook/src/app/(player)/ground/[id].tsx` to display distinct slot unavailability states (`On Hold`, `Booked`, `Unavailable`) and de-minified JSX.
- Refactored `PitchBook/src/components/booking/BookingDetails.tsx` into clean, readable multi-line sub-components.
- Removed spammy debug `console.log` statements from player tab bar and switched tab bar navigation in both `(player)/_layout.tsx` and `(vendor)/_layout.tsx` to `router.replace` to prevent infinite stack history buildup.
- Validated with `npx tsc --noEmit` (PitchBook: 0 errors), `npm run lint` (PitchBook: 0 errors, 19 warnings), `npx expo config --type public`, `npm run typecheck` (Server: 0 errors), `npm test` (Server: 15/15 passed), and `git diff --check` (0 whitespace errors).

### Key decisions

- Isolated rather than deleted `payment-jazzcash.tsx`, `payment-easypaisa.tsx`, and `payment-bank-transfer.tsx` so visual design work is preserved for future payment gateway integration, but barred them from routing to fake confirmations without database state.
- Grouped bookings dynamically based on both booking status and date/time comparison so confirmed bookings whose times have passed automatically show in Completed & Past.
- Used `router.replace` on bottom tab bars to maintain proper tab switching semantics without compounding stack entries.

### Next immediate step

- Proceed with **Phase 2** of P1 Mobile Reliability & UX Cleanup:
  1. Build a weekly calendar/grid for vendor slot management (`ground-slots.tsx`).
  2. Replace raw date/time text fields with accessible date/time pickers.
  3. Virtualize ground discovery and notification lists (`FlatList`).
  4. Accessibility labels, scalable text, and touch target polish.

### Critical paths and commands

- `PitchBook/src/components/booking/CheckoutHoldTimer.tsx`
- `PitchBook/src/components/booking/PricingBreakdown.tsx`
- `PitchBook/src/components/booking/BookingStatusBadge.tsx`
- `PitchBook/src/app/(player)/payment-method.tsx`
- `PitchBook/src/app/(player)/booking-confirmation.tsx`
- `PitchBook/src/app/(player)/bookings.tsx`
- `PitchBook/src/app/(vendor)/bookings.tsx`
- `PitchBook/src/app/(player)/ground/[id].tsx`
- `PitchBook/src/components/booking/BookingDetails.tsx`
- `PitchBook/src/app/(player)/_layout.tsx`
- `PitchBook/src/app/(vendor)/_layout.tsx`
- `PitchBook/src/app/(player)/payment-jazzcash.tsx`
- `PitchBook/src/app/(player)/payment-easypaisa.tsx`
- `PitchBook/src/app/(player)/payment-bank-transfer.tsx`
- `PitchBook/src/app/(player)/payment-processing.tsx`
- `npx tsc --noEmit` (PitchBook)
- `npm run lint` (PitchBook)
- `npx expo config --type public` (PitchBook)
- `npm run typecheck` (Server)
- `npm test` (Server)
- `git diff --check`

## 2026-09-16 - Core MVP P1 completion and provider-neutral image storage

### Completed

- Added a storage-provider abstraction and a Cloudinary implementation so the app can later move to R2, S3, or another provider without changing mobile screens or API contracts.
- Added authenticated provider-neutral media endpoints for signed image uploads and owned-image deletion; Cloudinary credentials remain server-side.
- Enforced image MIME type, 8 MB size, owner-scoped storage keys, and deletion ownership at the API boundary.
- Wired real image upload, replacement, and removal into vendor ground cover/gallery management.
- Added player avatar upload and vendor logo/cover upload to their profile screens.
- Added vendor business visibility activation/deactivation controls.
- Added ground operating hours to create/edit, API validation, persistence, and public ground display.
- Added cancellation previews showing cancellation fee and expected refund before confirmation.
- Prevented attendance/no-show actions before a booking's slot has ended.
- Added public availability summaries, removed the home-screen per-ground slot request pattern, and kept public slots deterministically ordered.
- Updated the active MVP checklist for the completed non-payment P1 items.

### Verification

- `npm run typecheck` in `Server/`: passed.
- `npx tsc --noEmit` in `PitchBook/`: passed.
- `npm run db:migrate`: passed against local PostgreSQL.
- `npm test` in `Server/`: 18/18 passed, including database integration tests.
- `npm run build` in `Server/`: passed.
- Cloudinary configuration presence check: passed without exposing any credentials.
- Fixed Expo SDK 57 image uploads: Expo's fetch rejects React Native's legacy URI FormData parts, so uploads now attach an `expo-file-system` `File` (a supported Blob-compatible part).

### Next immediate step

- Execute the full real-device Cloudinary upload/replacement/delete flow using a player avatar, vendor branding image, and ground gallery image.
- Continue the remaining non-payment MVP reliability work: list pagination, shared UI/API contract cleanup, accessibility polish, and final end-to-end regression testing.

## 2026-09-16 - Deterministic paginated API lists

### Completed

- Added validated `page` and `limit` query handling plus pagination metadata (`page`, `limit`, `total`, `has_more`) to player bookings, vendor bookings, and notifications.
- Added deterministic secondary ID ordering to booking and notification lists so records cannot jump between pages when timestamps are equal.
- Completed public-ground list pagination for the no-date discovery route and corrected low/high price sorting.
- Added pagination metadata to vendor grounds and public ground slot lists while keeping their existing mobile response fields compatible.

### Verification

- `npm run typecheck` in `Server/`: passed.
- `npm test` in `Server/`: 18/18 passed against local PostgreSQL.

### Next immediate step

- Add mobile load-more/pull-to-refresh behavior for booking and notification histories, then convert their potentially long scroll views to `FlatList`/`SectionList`.

## 2026-09-16 - Mobile booking and notification pagination

### Completed

- Added mobile paginated API helpers for player/vendor bookings and notifications.
- Added automatic load-more footers and pull-to-refresh reset behavior to both booking histories.
- Converted player and vendor notification feeds from `ScrollView` to virtualized `FlatList` components with stable keys, pull-to-refresh, and load-more behavior.
- Kept booking notification deep links and mark-read actions intact while paginating the feed.

### Verification

- `npx tsc --noEmit` in `PitchBook/`: passed.
- `git diff --check`: passed with no whitespace errors (line-ending warnings only).

### Next immediate step

- Apply the same virtualized-list and load-more treatment to ground discovery, vendor ground/slot management, and earnings where record volume can grow.

## 2026-09-16 - Paginated player ground discovery

### Completed

- Added typed pagination metadata to the public-ground mobile API contract.
- Added a player-home load-more control that fetches subsequent discovery pages with their availability summaries.
- Preserved location permission behavior and re-sorts the combined discovery set nearest-to-farthest when distance is available.

### Verification

- `npx tsc --noEmit` in `PitchBook/`: passed.

### Next immediate step

- Refactor the multi-section player home layout to a virtualized list, then add pagination/virtualization to vendor ground and earnings histories.

## 2026-09-16 - Paginated vendor ground management

### Completed

- Added typed paginated vendor-ground API access.
- Updated vendor ground management to load the first page, reset cleanly on refresh, and load more grounds on demand.
- Loads slot summaries only for the newly fetched grounds so availability and booked counts remain correct on later pages.

### Verification

- `npx tsc --noEmit` in `PitchBook/`: passed.
- `git diff --check`: passed with no whitespace errors (line-ending warnings only).

### Next immediate step

- Refactor the multi-section player home and vendor ground layouts to virtualized list containers, then paginate the earnings API and activity feed.

## 2026-09-16 - Player recurring reservation and pay-later lifecycle

### Completed

- Added a dedicated recurring-reservation path to multi-slot checkout. Players can pay only the earliest slot and reserve later selected slots.
- Future reservations remain unavailable to other players until their per-slot reservation expiry, instead of using the ordinary short checkout hold.
- Added configurable payment windows: opening 120 minutes before slot start and lasting 30 minutes by default (`RECURRING_PAYMENT_OPENS_BEFORE_MINUTES`, `RECURRING_PAYMENT_WINDOW_MINUTES`).
- Added the initial payment path, later per-booking payment endpoint, atomic slot claim, ledger entry, and vendor/player booking notifications.
- Maintenance now creates one in-app payment-window notification per future reservation and safely expires/releases the slot when its payment window ends.
- Added player checkout control and booking-detail payment call-to-action for an open future payment window.
- Added and applied `0016_recurring_payment_reservations.sql` locally.
- Refined payment grouping: every selected slot on the earliest selected calendar date is paid together; only selected slots on later dates are reserved for their future payment windows.

### Verification

- `npm run db:migrate`: passed.
- `npm run typecheck` in `Server/`: passed.
- `npm test` in `Server/`: 18/18 passed.
- `npx tsc --noEmit` in `PitchBook/`: passed.
- `git diff --check`: passed with no whitespace errors (line-ending warnings only).

### Next immediate step

- Run a manual recurring-reservation flow with test slots whose payment window is near, then add remote push delivery to the same maintenance notification event once development builds are available.

## 2026-09-24 - P0 recurring reservation regression coverage

### Completed

- Added PostgreSQL-backed tests verifying that recurring reservation expiry marks the booking expired and releases its held slot.
- Added regression coverage that the recurring payment-window notification is created once only, even when maintenance runs repeatedly.
- Corrected test cleanup to release slot hold fields before deleting test bookings, matching the database hold-consistency constraint.
- Audited stale checklist items: server-backed Search and the vendor dashboard's real operational summaries were already implemented.

### Verification

- `npm test` in `Server/`: 20/20 passed.
- `npm run typecheck` in `Server/`: passed.

### Next immediate step

- Complete vendor earnings pagination and transaction-detail presentation.
## 2026-09-24 - Vendor earnings history completed

- Added paginated vendor earnings activity loading with refresh-safe reset and an explicit load-more action.
- Added a transaction-detail sheet with a plain-language explanation, amount, ground, booking reference, status, and timestamp.
- Confirmed mobile and server TypeScript checks pass.
## 2026-09-24 - P0 regression and navigation hardening

- Replaced unsafe direct back navigation in profile editing and review flows with `goBackOrReplace`, ensuring a safe destination for deep-linked users.
- Added accessibility role/label/state metadata to the updated review controls and safe back headers.
- Corrected the splash animation state initialization so the current React lint rules no longer report a ref-during-render error.
- Verified server P0 regression suite: 20 passing tests, including booking constraints, holds, cancellation safety, recurring reservation expiry, auth safety, pricing, payment adapter, and peak pricing.
- Verified server production build and mobile TypeScript checks. Mobile lint has zero errors; remaining warnings are non-blocking pre-existing cleanup items.

## 2026-09-26 - Cancellation and refund policy engine

### Completed

- Vendors now select Lenient, Standard, or Strict when creating or editing a ground; arbitrary free-text policy values are rejected by the API.
- The selected policy is copied into each booking at creation, so later vendor policy changes never alter an existing booking.
- Replaced the previous fixed cancellation logic with the specified grace windows and tier boundaries, calculated in UTC from the paid booking amount.
- Cancellation previews now return the locked policy, refund percentage, exact refund amount, cancellation fee, and grace-window state before confirmation.
- Added player-facing policy information on ground detail, checkout estimates, post-booking grace countdown, and cancellation confirmation.
- Added no-show strike tracking; the third strike is explicitly flagged in the player notification.
- Added and applied migrations `0017_cancellation_policy_snapshot.sql` and `0018_no_show_strikes.sql` to the local PostgreSQL database.

### Verification

- `npm run db:migrate` in `Server/`: passed.
- `npm run typecheck` in `Server/`: passed.
- `npm test -- --test-name-pattern="cancellation"` in `Server/`: 21/21 passed.
- `npx tsc --noEmit` in `PitchBook/`: passed.

### Follow-up

- Actual payment-gateway refunds, account-credit fallback, force-majeure review, and an enforcement action after three strikes remain payment/admin workflows.

## 2026-09-26 - Review safety and player ground library

- Added review reports, vendor-owned-ground hide/unhide moderation endpoints, and public review filtering for hidden content.
- Added persisted favorites and recently viewed grounds, including player ground-detail heart controls and a saved-grounds screen API route.
- Applied `0019_reviews_and_ground_engagement.sql` locally.
- Verified server and mobile TypeScript checks pass.

## 2026-09-30 - Push notification delivery hardening

- Added safe app-owned-build push registration and booking tap navigation. Expo Go is explicitly bypassed so Android SDK 53+ remote-push APIs cannot crash the app.
- Added Expo push delivery for multi-slot confirmation, vendor new-booking alerts, recurring-payment confirmation/window open/window expiry, cancellations, and existing no-show events.
- Added `push_receipts` migration `0014_push_receipts.sql`; Expo ticket IDs are persisted and polled every five minutes. Tokens are removed on immediate or receipt-confirmed `DeviceNotRegistered` responses.
- Verified `Server/npm run typecheck` and `PitchBook/npx tsc --noEmit` pass.

### Remaining push rollout

- Apply migration `0014_push_receipts.sql` to each environment.
- Create/install an Android development build (or release build for launch-from-notification testing), configure FCM credentials in EAS, then test permission, token registration, foreground/background delivery, tap routing, and token invalidation.

## 2026-10-01 - Vendor ground form: pitch and amenities

- Replaced the free-text pitch-type field with clear selectable pitch-size options (5 through 11-a-side), while keeping an Other option for uncommon formats.
- Added a vendor-friendly amenity chooser with common ground facilities, visible selected state, a maximum of 12 amenities, and an Add another amenity field for facilities not listed.
- Confirmed the live scheduling flow already uses touch-based time selection and a month calendar; the remaining raw date/time editor is legacy code that is intentionally unreachable.

### Queued follow-up

- Add Google Sign-In and Sign in with Apple with verified backend token handling.
- Complete iOS push configuration and real-device validation after APNs/EAS credentials are available.

## 2026-10-01 - OTP-only MVP authentication

- Removed the inactive Google sign-in control from the authentication screen. TurfBookPK now presents phone OTP as the sole account sign-in method.
- Kept Google Sign-In and Sign in with Apple in the future-additions checklist; neither is required for an iOS release while the app exclusively uses its own phone-OTP account system.

## 2026-10-01 - Documentation and static review

- Updated root/mobile agent guides and the mobile README to match the OTP-only MVP, Cloudinary media flow, vendor scheduling, push rollout, and deferred admin/payment/iOS work.
- Server type-check passed. In this sandbox, `npm test` cannot spawn Node test child processes (`EPERM`) and `npm run build` cannot write to a locked `Server/dist/`; these are environment/process blockers, not TypeScript failures.
- Static-review follow-up includes removing stale Supabase Expo config, stopping production database connection logs, and progressively replacing legacy `any` types/UI code.
- Re-ran tests with the required host permission: all 21 backend tests pass. Mobile lint has 0 errors and 41 warnings, including an unreachable legacy vendor-ground layout, duplicate imports, unused values, and a few hook dependency warnings. Mobile TypeScript and visual/device checks remain the next validation layer.
- Emulator validation confirmed the OTP-only entry screen loads and no longer exposes Google sign-in. Metro reported a missing Expo deep-link scheme; added `turfbookpk` to app config. It requires the next Android/iOS native build before production deep links use it.
- Manual Android-emulator smoke test passed for phone entry, OTP request, fixed-code verification, and transition into profile setup. The first OTP request correctly surfaced a connection error while the local API was stopped; after starting the API, the same flow succeeded. Safe-area layout and the visible resend countdown were also confirmed.
- Player home previously abandoned its full discovery request when Android location services were unavailable. Location is now an optional enhancement: the home feed loads with no distance/city refinement when GPS fails, including on emulators or devices with location turned off.
- Made notification and recently-viewed loading non-blocking for Player Home, so an expired/auth-failed optional request cannot hide public nearby grounds.
- Android-emulator player pass confirmed public search, ground detail, date selection, 1.5-hour slot duration labels, peak-price presentation, visible selected-slot state, player profile, and the vendor-registration entry screen. The actual vendor dashboard/ground editor still needs a pre-existing vendor test account; no fake venue was created during this pass.

## 2026-10-02 - Vendor verification workflow

- Added the vendor verification schema and migration `0021_vendor_verification.sql`: status-driven identity, business, and payout records plus document metadata.
- Vendor sign-in remains phone OTP only. The multi-step mobile flow collects business details, CNIC, business proof, authorization proof where needed, and payout details without collecting a password.
- CNIC and business numbers are stored only as keyed fingerprints plus their final four characters; payout account values use AES-256-GCM encryption. Raw sensitive identifiers are never returned through the vendor or admin APIs.
- Added Cloudinary authenticated/private uploads for verification documents (JPEG, PNG, WebP, or PDF) and time-limited, admin-only document download URLs.
- The flow resumes from the first incomplete/revision-requested step after the modal closes or the app restarts. Document controls now use the native file picker and support PDFs as well as images.
- Added protected vendor APIs to save each step and submit for review, and protected admin APIs/UI for identity, business, and payout approval, rejection, or requested changes with audit records.
- Ground creation now requires a verified/approved vendor. Separate ground authority verification is the next implementation chunk.
- Tightened document-key validation so a submitted document must belong to the authenticated vendor and its declared purpose; activated OTP request/verify rate limits that had been declared but not attached to the routes.

### Draft-mode correction

- Fixed the draft-vendor routing bug: saving business details creates only a draft application, not vendor mode. The mobile store now treats only `verification_status: approved` as an eligible vendor, and the backend rejects vendor-mode activation for draft, under-review, rejected, or suspended applications.
- Reopening a draft application returns to the next incomplete verification step while keeping the user in player mode. Existing affected sessions correct themselves on the next vendor-status refresh or sign-in.
- Added a vendor-route guard: direct navigation to the vendor stack now rechecks the server-approved verification status and returns a draft applicant to player profile.
- Fixed private Cloudinary document uploads: the prior target incorrectly put `authenticated` into the Upload API path. The correct endpoint uses resource type `auto` (`/auto/upload`) and sends signed `type=authenticated` as a form field. Added safe provider-error parsing on mobile so any future Cloudinary rejection is visible instead of the generic upload failure.
- Replaced the live vendor-verification modal with a safe-area-aware, scrollable flow. It has an explicit final `Submit for review` action, one-step header Back navigation for revising saved information, and displays structured API errors rather than masking submit failures.
- Fixed admin private-document viewing: generated Cloudinary links now use the valid `image/download` endpoint for authenticated image/PDF assets rather than invalid `auto/download` links that returned JSON errors. Improved the verification review drawer/table for narrow screens, long document filenames, and action-button wrapping.
- Replaced the vendor-verification drawer with a dedicated per-vendor review page. The queue now uses compact truncating rows with an explicit Open review action; the review page presents identity, business, and payout as separate full-width decision cards with document controls and no overflow-prone table layout.
- Completed the request-changes state transition: admin review now updates both the vendor and detailed verification status to draft. On mobile, a requested-change application opens the affected section with the reviewer reason, permits that section alone to be corrected, then returns straight to final resubmission.
- Added compatibility for applications that were already marked `under_review` before the state-transition fix: a section flagged `changes_requested` is now editable even when the old aggregate status remains under review. The admin queue also includes draft applications with requested changes, so they remain visible rather than disappearing during correction.
- Admin identity/business/payout decisions now create a vendor in-app notification and send a privacy-safe Expo push. Tapping either routes the player to profile and opens the verification flow, which then resolves the relevant current status/correction step. Reviewer reasons remain only in the authenticated in-app path and are not sent to Expo.
- Split final approval from section checks: individual identity/business/payout approvals do not notify or activate a vendor. Once all three are approved, the admin review page reveals one final Approve vendor action, which activates the account and sends the single approval notification/push.
- Added an admin Vendors directory and dedicated vendor-detail page with business/owner/account details, verification state, and the complete list of grounds managed by that vendor.

## 2026-10-03 - Ground verification workflow

- Replaced temporary auto-approval on ground creation with a separate draft → under review → approved verification workflow. Grounds require 4–8 submitted photos, complete listing/location/pricing/timing details, and a relationship-specific authority proof before submission.
- Added `0022_ground_verification.sql`, authority-proof metadata, expiry-date support, and private Cloudinary uploads for ownership/control, lease/rental, or operator authorization documents. Documents are restricted to authenticated admin review and signed, short-lived download links.
- Added vendor ground-verification APIs and mobile screen for drafts, requested corrections, secure proof upload, resubmission, and approval state. Vendors cannot schedule/player-list an unapproved ground through the public booking flow.
- Public discovery, public ground details/slots, and both booking creation paths now require an active, approved vendor and an active, approved ground; server-side checks protect against stale-client availability.
- Added dedicated Ground verification admin queue and review workspace. Admins can inspect listing details, photos, coordinates, pricing, hours, and private proof; approve/reject/request changes for proof, then explicitly perform final ground approval. Every action is audited and request/reject/final-approval updates create an in-app notification plus privacy-safe push deep link.
- Fixed the vendor Grounds reload path for unapproved listings: draft/review grounds no longer make public slot-summary calls that are intentionally denied by the approval gate, and each such card exposes a direct Verify this ground / View verification status action.
- Added a standalone admin `typecheck` command and a GitHub Actions Admin panel checks job (`npm ci`, TypeScript validation, and production build).
- Validation: server, mobile, and admin TypeScript checks passed; migration `0022_ground_verification` applied successfully. The local Windows Next production build initializes but does not progress or report a compile error, so the new clean-Linux CI build is the authoritative build check.

## 2026-10-04 - Admin P0 verification hardening

- Removed the legacy admin vendor/ground verification mutation routes that could bypass section-level evidence review and final approval. Dashboard queues and Ground Listings now direct staff into the dedicated verification review workspaces instead.
- Corrected dashboard review counts and queue requests to use `under_review` plus `changes_requested` records, excluding untouched drafts.
- Added a protected audit-log API with actor/action/target filters and pagination, together with an Admin Audit log screen. It exposes the existing verification, moderation, suspension, and activation audit records without exposing sensitive verification identifiers.
- Server and admin TypeScript checks passed after the P0 changes. The server test suite passed all 21 tests after allowing the runner to create child test processes.

## 2026-10-04 - Admin P1 review moderation workspace

- Added a dedicated, protected Reviews Moderation screen with search, open/resolved/dismissed filters, reported-review context, hidden-state visibility, and explicit keep/hide/dismiss actions.
- Reused the existing audited moderation API, preserving required review-hide reasons and avoiding a duplicate resolution workflow. The admin navigation now routes directly to this workspace.
- Admin TypeScript validation passed.

## 2026-10-04 - Vendor-centred ground operations

- Removed standalone Ground Listings from primary admin navigation. Grounds are now managed in the owning vendor’s detail view, so staff can see the responsible business and all its grounds together.
- Added per-ground Review and Suspend/Restore actions to the vendor’s managed-grounds cards. Review opens the protected ground-verification workspace; availability updates retain the existing audited admin API and require a suspension reason.
- Admin TypeScript validation and whitespace checks passed.

## 2026-10-04 - Ground detail and feedback visibility

- Added a protected admin ground-detail API that returns the selected ground's complete operational information, managing vendor summary, and up to 100 player reviews, including internal hidden-review state. It does not expose private verification documents.
- Each managed-ground card now opens its own vendor-scoped detail page. Admins can review photos, location coordinates, pricing, hours, amenities, rules, cancellation policy, verification state, and feedback, then open the existing verification workspace or use the audited Suspend/Restore action.
- Validation: server and admin TypeScript checks, plus `git diff --check`, passed.

## 2026-10-04 - Live admin dashboard analytics

- Expanded the protected dashboard response with 30-day paid-GMV trend data, paid booking totals, booking distribution by city, and top ground performance. The figures are calculated from persisted booking and ground data; no dashboard mock values were introduced.

## 2026-10-04 - Admin financial operations visibility

- Added protected Payouts and Commission & Configuration admin routes. Payouts provides searchable ledger visibility and totals; configuration exposes the live commission rate, GMV, and refund exposure with a controlled-release procedure.
- Settlement-changing actions intentionally remain unavailable: a payout/refund must be executed and reconciled by the future payment provider webhook, not by changing an internal database record from the admin UI.

## 2026-10-05 - Mobile list and image performance pass

- Replaced the player Saved Grounds and Nearby Grounds `ScrollView` list rendering with virtualized section/list components, preserving favorites, recently viewed, location messaging, empty states, and ground navigation.
- Search result imagery now uses Expo Image memory/disk caching with recycling keys; long Search and Earnings containers also clip off-screen children and preserve keyboard interaction.
- Validation: mobile TypeScript and Expo lint pass.

## 2026-10-05 - Mobile reliability and cleanup pass

- Removed dead imports and duplicate module imports across the active mobile flows, fixed an OTP error-reset effect dependency, and consolidated active vendor ground/slot UI onto the current management paths.
- Kept the date-based vendor slot manager as the supported flow and isolated the obsolete editor from the shipped code path; inactive historical variants no longer participate in TypeScript builds.
- Validation: `npx tsc --noEmit` and `git diff --check` pass. Expo lint has no errors; remaining warnings are legacy/unreachable UI candidates and a small number of hook-dependency follow-ups.

## 2026-10-05 - Discovery and notification follow-up

- Hardened player discovery pagination by clearing stale retry errors on a fresh query and deduplicating grounds returned on subsequent pages. The retry card now respects the active player theme and exposes an accessible retry action.
- Normalized notification booking identifiers (`bookingId` and `booking_id`) and route navigation for both player and vendor notification screens, so booking-linked in-app notifications reliably open the typed booking-detail route.
- Player booking list loading now schedules reminders for every confirmed booking returned across pages and cancels saved local reminders for cancelled/expired bookings. Booking detail reinforces this when opened and cancels reminders immediately after cancellation.
- Validation: mobile TypeScript passes; Expo lint has zero errors.

## 2026-10-05 - Player home refresh policy

- Replaced destructive player tab switching with route-preserving navigation and removed an unreachable legacy home-feed effect that made a second discovery request on each Home mount.
- Home now uses a 15-second stale-while-revalidate window only for volatile data (availability, unread count, and recent activity); pull-to-refresh always forces a live request. Static presentation is preserved during short tab changes without treating slots or booking state as durable cache.
- Validation: mobile TypeScript and whitespace checks pass.

## 2026-10-05 - Persisted player discovery cache

- Added splash-time preload and persisted, user/date-scoped player-home card cache. Cached ground cards and recently viewed metadata render immediately after a cold start or route remount; live discovery revalidates them in the background.
- Added a bounded cache for previously opened public ground metadata. Ground-detail slots are explicitly excluded: every ground-detail request still fetches and sorts current slots live before a player can select or book one.

## 2026-10-05 - Booking start reminder

- Added a third local booking reminder scheduled at the slot start time. It is stored with the existing 24-hour and one-hour reminder IDs, so the existing cancellation/rescheduling cleanup removes all three.

## 2026-10-06 - Mobile cleanup, reliability, and accessibility pass

- Removed the unreachable legacy player Home, vendor dashboard, duplicate ground-card, and outdated slot-editor implementations. Active screens now own the only rendered implementations, reducing startup parsing and duplicate network work.
- Resolved all mobile lint warnings, including stale imports, duplicate imports, hook dependencies, and API-client Axios type checks.
- Strengthened active first-run/error behavior with Home loading/retry states, and added screen-reader labels/states to OTP and phone authentication controls. Player profile editing now avoids the keyboard and preserves tap behavior while editing.
## 2026-10-06 - Operations and security baseline

- Added structured JSON server logging with per-request `X-Request-Id` correlation and safe redaction for sensitive field names, common bearer/JWT tokens, Expo tokens, Pakistani phone numbers, CNICs, and IBANs.
- Replaced remaining server operational console output with structured events for database startup, development OTP issuance, and Expo push failures.
- Added `Server/OPERATIONS.md` covering production log handling, alerting guidance, UTC/Pakistan-local time rules, PostgreSQL backup/restore drills, safe migration rollout, and privacy/access boundaries.
- Deferred external error-monitoring delivery until a vetted provider and retention/access policy are selected; no arbitrary error webhook is enabled.

## 2026-10-17 - Clink 1-Bill sandbox payment flow

- Added a provider-neutral server payment path with a Clink sandbox adapter, fresh-token generation, unique TurfBookPK applicant references, 18-digit Clink IDs, derived 24-digit consumer numbers, and an explicit live-mode startup block.
- Added encrypted private payer billing profiles, immutable acknowledgment events, 30-minute payment holds, 45-minute booking lead enforcement, safe regeneration, duplicate callback serialization, and paid-but-unallocated manual review for late acknowledgments.
- Replaced the active player mock-payment checkout with 1-Bill profile/review and instruction screens containing QR/copy/countdown/status polling. Pending recurring reservations reuse the same flow, and payment notifications can deep-link to it.
- Expanded admin transaction visibility to booking/order attempts, Clink references, provider states, expiry, and manual-review queues without exposing CNIC or billing addresses.
- Added the provider-facing refund/cancellation and missing-technical-question documents under `docs/payment-gateway/`. Confidential provider files remain under ignored `credentials/`.
- Added an authenticated, owner-scoped sandbox payment simulator because the provider's 1-Bill references cannot be paid from public bank applications before deployment. The mobile instruction screen exposes it only when the server explicitly enables unsigned Clink sandbox acknowledgments; it uses the same transactional confirmation, ledger, notification, and immutable-event path and is unavailable in live mode.
- Applied migration `0023` locally and reran the complete server suite with PostgreSQL available: all 27 tests passed.
- Added payment workflow observability: named structured events cover configuration, billing profile, token generation, reference generation, status checks, acknowledgment processing, duplicate callbacks, and sandbox simulation. Payment API responses now include a clear message, workflow stage, next action, and request ID; mobile errors surface these details. Provider payloads, tokens, credentials, CNICs, phone numbers, addresses, and full consumer references are not logged.
- Manually contract-tested the live Clink sandbox URLs with deliberately invalid credentials: documented GET-with-form-body and POST token calls both return structured `invalid_grant`; generation without/with an invalid bearer returns structured HTTP 401. Updated the adapter to distinguish authentication failure and accept `Error_Msg`, `Error_detail`, and authorization `Message`. Results are documented in `docs/payment-gateway/API_CONTRACT_TEST_RESULTS.md` without confidential values.
- Retested after Clink whitelisted the development IP: the issued credentials now return a bearer token successfully. A reference request with synthetic payer data is parsed but rejected because the document's Master Category and Challan Category are not valid for the issued client; Clink must activate those mappings or supply the assigned replacement identifiers.
- Inspected the revised provider document and retested with its corrected fixed values, Client `1050` and Challan `105001`. The sandbox returned a valid 18-digit Clink ID, producing the expected 24-digit biller-prefixed consumer number. Updated server defaults and payload tests to the corrected mapping; no token, credentials, payer identity, or full reference was recorded.
- Implemented the Clink v1.1 1-Bill expiration contract and reduced payment/slot holds to 15 minutes. Expired pending attempts are checked every 15 seconds; TurfBookPK obtains a fresh token, expires the provider bill, and only then releases the slot. The mobile shortcut no longer confirms payment: it waits for the public acknowledgment callback. Added sandbox-only failed-payment callback handling for terminal testing while retaining Clink's documented success payload. Live expiration verification remains pending renewed provider IP whitelisting.

## 2026-10-22 - Discovery after today's slots end

- Kept approved grounds visible on Home, Search, and Near You after their final slot for the selected day has passed. Cards now show a clear no-slots-left state while ground details continue to expose valid future dates and slots.
- Corrected date-search pagination and retained price filtering/sorting by falling back to each ground's base hourly price when the selected date has no available slots.

## 2026-10-30 — Local payment correctness and security test start

- Added `docs/payment-gateway/CURRENT_PAYMENT_TEST_PLAN.md` and ran the first cases against a migrated, isolated local `turfbookpk_payment_loadtest` database. Existing concurrent paid-acknowledgment and late-payment tests passed; a new two-slot order test verified two bookings, two earnings totaling the vendor balance change, one payment event, and duplicate-confirmation idempotency.
- Fixed acknowledgment date parsing so impossible Pakistan-local dates cannot silently roll forward. Unexpected callback errors now return a generic public response while operational logs retain diagnostics.
- Production startup now rejects the unsigned sandbox acknowledgment flag even if `PAYMENT_ENVIRONMENT=sandbox`. A targeted subprocess test and payment unit tests passed.
- Full backend suite passed 58/58 against the isolated database; typecheck passed. Test users, bookings, attempts, ledger rows, and payment events were cleaned up. Reference-generation concurrency, provider expiry/acknowledgment races, HTTP authorization, and real provider callback authentication remain to be tested before live payments.

## 2026-10-30 — Payment race, HTTP authorization, and reconciliation follow-up

- Added an atomic attempt-state claim before calling Clink for a reference. Two parallel requests against a delayed fake provider produced one provider call, one stored reference, and an in-progress conflict for the second request.
- Rechecked slot ownership/availability before generating a reference. A blocked target was rejected before the provider call. Enforced future recurring payment-window opening and reservation expiry on reference generation.
- A delayed fake expiry response after a paid confirmation did not undo the confirmed slot, ledger, or attempt state. Existing late-acknowledgment behavior still enters paid-unallocated manual review.
- Local API tests verified payment owner access (200), cross-user denial (404), unauthenticated denial (401), disabled sandbox acknowledgment, and rejection of malformed/oversized callbacks without a state change.
- Added read-only per-attempt reconciliation across payment, booking, slot, earning ledger, and event rows. It returned no issues on valid fixtures and detected a deliberately corrupted ledger amount.
- Full isolated backend suite passed 59/59; typecheck and build passed. The payment test database had zero users, bookings, attempts, ledger entries, events, and sessions after cleanup. Real Clink callback authentication, provider timing, refunds/settlement, mobile device behavior, and two-API VM drills remain.

## 2026-10-30 — Isolated VM payment acknowledgment rehearsal

- Created a separate `turfbookpk_payment_loadtest` database and payment-only Compose overlay on the four-vCPU VirtualBox VM. The ordinary API, worker, database, and load-test data were left running independently.
- Ten concurrent sandbox-style PAID acknowledgments through Nginx and two API instances returned one first acknowledgment and nine duplicates. The booking and attempt confirmed once, with one ledger row, one payment event, two player/vendor notifications, and one vendor earnings increment. The fixture was removed after the check.
- Stopped one isolated API and repeated the same test through the surviving instance. All ten requests completed with the same single-effect invariants. The isolated payment containers were stopped afterward.
- This verifies callback idempotency and API failover with synthetic payment evidence. It does not verify Clink-origin authenticity, actual banking payment, provider expiry, refunds, settlement, or mobile device behavior.
- Added a second two-API VM case for payment after the local hold expired. Ten concurrent callbacks resulted in one paid-unallocated/manual-review event, one player notification, no booking allocation, no ledger entry, and no vendor earnings. The isolated services were stopped after testing.
- Ran an isolated worker recovery drill on the VM. While the worker was stopped, created a pending payment notification and an expired processing lease. After starting the worker, both outbox jobs became sent (attempt counts 1 and 2); a repeat check showed no duplicate processing. Removed fixtures and stopped the isolated worker. This tests the outbox recovery path, not a live Clink expiry call.
- Reviewed the mobile 1-Bill payment-state screen. A failed initial status fetch previously left an empty instructions view; it now shows an explicit retry/back state. Manual-review status now takes precedence over a generic failed label. Mobile typecheck and lint (without ESLint cache, which was permission-blocked) passed. Physical-device transitions still require a running development build and controlled callbacks.
## 2026-10-31 — Expo SDK 58 mobile upgrade

- Upgraded the Expo mobile app from SDK 57 to SDK 58 with Expo-aligned React 19.3, React Native 0.88, Expo Router, native modules, TypeScript types, and ESLint config. Regenerated the npm lockfile.
- Moved the legacy splash configuration to the `expo-splash-screen` plugin and made the dynamic Expo config consume the static config for SDK 58 validation.
- Updated React Native 0.88 compatibility: removed unsupported StatusBar props, aligned OTP input refs and color-scheme handling, and made virtualized-list optional components return `undefined`. Switched calendar calls to the SDK 58 legacy entry point so the existing add-to-calendar action still resolves at runtime.
- Expo Doctor passed 20/20 checks, TypeScript passed, ESLint passed, and an iOS JavaScript export bundled successfully. Physical-device Expo Go behavior and native development builds still need device verification; generated Android native files are local and were not rebuilt here.

## 2026-10-31 — Backend security checks

- Fixed suspended accounts retaining access to ordinary authenticated routes. Access, refresh, and new sessions now reject suspension; admin suspension revokes active refresh sessions transactionally.
- Added HTTP checks for admin authorization, vendor document and ground-verification access, suspended-session revocation, and spoofed forwarding headers against OTP rate limiting.
- Added production startup checks for a missing database URL and short authentication secrets. Extended signed-upload tests for private-document owner scope, disallowed public PDFs, and oversize documents.
- Full server suite passed 61/61, including database integration tests. Server typecheck, build, and diff checks passed. The emulator was not needed for these backend checks. Live Clink callback authentication and physical-device checks remain separate external tests.
- Checked the mobile and admin production paths. Mobile release configuration now rejects an HTTP API URL; development builds can still use local HTTP. Mobile TypeScript, ESLint without its unwritable cache, and an iOS release bundle passed. Admin TypeScript and production build passed. No emulator was attached, so interactive checkout, app restart, notification routing, and offline behavior remain device checks.

## 2026-11-01 — Android emulator payment rehearsal

- Installed Expo Go 58 on the emulator after confirming the old installed development build used React Native 0.86.3 while SDK 58 JavaScript uses 0.88.1. A fresh native build was attempted twice; Reanimated CMake failed on a deeply nested Windows path, including through a short drive mapping. Native push and development-build checks therefore remain open.
- Used a temporary local API with a fixed test OTP and signed in with a disposable player. Verified Search, ground detail, tomorrow's 1.5-hour slots, checkout validation, private billing-profile save, booking hold, and pending booking detail. Clink reference generation returned 502 in the current sandbox environment, consistent with the provider IP whitelist limitation.
- For a local-only UI rehearsal, attached a fake 18-digit reference to that player's unresolved attempt while its slot hold was still owned by the player. The app showed the 24-digit consumer number, QR code, countdown, and pending state. After an app restart, the pending booking remained available through Bookings and reopened its payment screen.
- Sent a controlled sandbox acknowledgment to the local API: first response status `1`, duplicate status `2`. The app showed Payment confirmed; the database had one confirmed booking, one booked slot, one earning ledger row, and one payment event. The Bookings tab moved the item to Upcoming/Confirmed.
- Removed the disposable user, booking, attempt, ledger/event rows, and slot claim; a follow-up database check found zero matching rows. Fixed dark checkout date/time contrast, hid refund-grace countdown until a booking is paid, and limited the player check-in code to confirmed bookings. Mobile TypeScript and targeted lint passed after these edits.
- Real Clink reference generation, provider-origin callback authentication, live bank payment, push behavior, iOS device behavior, and offline/slow-network payment behavior still require separate tests.

## 2026-11-01 — Mobile reliability and broader security pass

- Hardened the active 1-Bill screens against duplicate checkout taps and overlapping refresh requests. Status polling/countdown now pause while the app is backgrounded and refresh immediately on return; offline failures retain the last known payment and expose an in-place retry state.
- Re-ran the full backend suite: 61/61 passed. The HTTP and service checks cover cross-user and role authorization, suspended sessions, spoofed forwarding headers, callback parsing/size limits, upload MIME/size/ownership rules, payment concurrency/idempotency, log redaction, and production startup guards.
- Removed unused mobile Google Sign-In/Auth Session/Zod packages and applied compatible transitive patches. Production audit results are now server 0 findings, mobile 0 critical/high with 12 Expo-toolchain moderate findings, and admin 0 critical with one high PostCSS finding requiring a planned Next 16 migration.
- Updated Next.js from 15.5.0 to 15.5.28, moved nodemon to server development dependencies, made the runtime container use the unprivileged `node` user, and removed `/api/test` from production. The hardened Docker image built successfully and reports user `node` with zero production dependency findings.
- Added `docs/SECURITY_RELIABILITY_REVIEW_2026-11-01.md` with the completed evidence and the remaining physical-device/provider checks. No emulator was attached during this pass, so interactive offline/background behavior remains a short manual confirmation rather than a claimed result.

## 2026-11-01 — Windows Android native-build repair

- Traced the SDK 58 Android failure to Windows `MAX_PATH` limits in Reanimated and React Native New Architecture autolinking, rather than application code, Firebase, Gradle, or the installed JDK.
- Added a reproducible `patch-package` fix for Reanimated and an Expo config plugin that shortens the app CMake staging directory and enables safe CMake object-path hashing after future prebuilds.
- Verified Reanimated's ARM64 native target and the complete x86_64 debug APK build. The APK was generated at `PitchBook/android/app/build/outputs/apk/debug/app-debug.apk`; mobile TypeScript, ESLint without cache, Expo prebuild config resolution, and diff checks passed.

## 2026-11-01 — Pitch changeover scheduling

- Implemented a 10-minute default gap between teams, with 5/10/15-minute choices in the vendor schedule wizard. Playing time remains the advertised slot start and end; generated slot starts advance by playing duration plus the gap.
- Added per-ground configuration and per-slot/per-booking snapshots. The SQL exclusion constraint covers playing time plus changeover, while manual/recurring slot actions and schedule replacement validate existing occupied periods. Schedule replacement preserves bookings, holds, club reservations, blackout-blocked slots, and booking history.
- Added changeover guidance in player slot selection, checkout, booking details, and vendor daily slots. Vendors review how many generated slots will be replaced or protected before confirming schedule changes. Vendors can record a delayed actual start with a reason during a confirmed match; the player sees the record and receives a booking notification. The recorded delay never extends the next booking.
- Server and mobile typechecks, targeted mobile lint, and targeted timing tests passed. The migration applied successfully in an isolated schema-copy database, then in the local development database (migration record 0034). A rollback-only SQL test confirmed that a 2:05 PM start after a 2:00 PM finish is rejected and a 2:10 PM start is accepted in both databases; the disposable database was removed afterward. A PostgreSQL integration test also passed for preview-only behavior, preserving an old booked slot, rejecting a too-early new slot, and generating the next slot at the 10-minute boundary. Device testing of the vendor schedule wizard and delayed-start action remains before release.
- On 2026-11-02, the user checked slot timing on a physical device and confirmed it looks good. Device checks for changing a schedule around an old booking and recording a delayed start remain.

## 2026-11-02 — Server quality-check repair

- Reproduced the failed GitHub server `npm test` step under Node 22 with a CI-like environment. The payment reference integration test depended on Clink settings from the local `.env`, and its temporary HTTP API readiness probe could time out under parallel test startup.
- Added a cross-platform test runner that sets inert Clink sandbox credentials only for tests and extended the HTTP test readiness deadline to 20 seconds. It does not call the real Clink provider.
- Verified `npm test` on the local machine and the full suite under Node 22 without local Clink credentials: 65/65 passed in both runs. Server typecheck and diff checks passed. The fix still needs a new GitHub Actions run after commit/push.
## 2026-11-04 — Multiple pitches and overnight hours

- Added per-ground pitches, including independent 7/9/11-side options and combined 9/11-side options backed by two independent 7-side pitches. Each pitch has its own recurring slot program and price.
- Migrated existing slots, templates, and bookings to a default pitch. Booking records retain the pitch name. Physical-pitch occupancy is enforced by a PostgreSQL exclusion constraint, so overlapping holds/bookings/blocks cannot claim the same 7-side pitch through different offers.
- Added next-day closing hours and schedule offsets. A Monday program can generate slots after midnight on Tuesday, with actual calendar dates stored on slots and bookings.
- Vendor pitch setup, pitch selection in slot management, and player pitch selection in ground details are wired. Search availability excludes offers whose physical pitches are occupied.
- Applied the migration to a disposable local database. Server/mobile typechecks, server build, mobile lint, and focused overnight/occupancy integration tests passed. Physical-device workflow testing and migration rehearsal against a representative copy of existing data remain before rollout.

## 2026-11-04 — Ground loading after pitch migration

- Traced vendor/player ground failures to the active local development database missing migration 0035. Saved a validated custom-format backup in ignored `Server/backups/`, applied the migration, and verified pitch tables plus successful public ground list/detail API responses.
- Corrected the mobile API fallback to identify an HTTP server failure instead of falsely reporting a connection failure.

## 2026-11-04 — Second pitch schedule save

- Reproduced the 500 when a second pitch reused the first pitch's daily time. A legacy unique index still keyed schedule templates by ground and time.
- Migration 0036 replaces it with pitch-and-time uniqueness. Applied it to the disposable test database, then the local development database. The new two-pitch regression test and existing schedule tests pass; server typecheck passes.

## 2026-11-04 — Extended next-day schedules

- Added an explicit `close_next_day` operating-hours value so venues can represent ranges such as 6 AM through 1 PM the following day, rather than inferring overnight operation only from an earlier clock time.
- Slot schedule requests now preserve a 0/1 calendar-day offset for every selected start. Materialization therefore publishes morning and afternoon starts after the following sunrise on the correct player calendar date.
- Existing overnight grounds remain compatible through legacy inference. Server build/typecheck and four schedule integration cases pass, including same-time schedules on two pitches, midnight crossing, and next-day afternoon closing.
- Fixed schedule review for older grounds whose saved venue close was earlier than the newly selected pitch close. The final confirmed save can extend the venue closing time, while preview remains read-only and narrower pitch schedules never shrink venue hours. Five schedule integration cases now pass, including extending 11 PM to 1 AM next day.
## 2026-11-04 — 15-minute booking cutoff

- Reduced the minimum booking lead from 45 to 15 minutes in the server default, local development environment, and environment template.
- Public discovery, dated search pricing, ground detail, standalone slot lists, single booking, and multi-slot booking now use the same cutoff. A slot remains available with 16 minutes left and becomes unavailable exactly 15 minutes before its start.
- Added a boundary unit test. Server/mobile typechecks and the server production build pass.

## 2026-11-04 — Vendor-friendly exact ground location

- Replaced coordinate-first ground entry with an authenticated Maps Share-link resolver. Google Maps and Apple Maps links are supported, including allowlisted short-link redirects; unsupported hosts and unsafe redirects are rejected server-side.
- Added current-device location as the secondary capture method and retained manual latitude/longitude only as an advanced fallback. Ground creation now requires valid coordinates at both the mobile and API boundaries.
- Added focused resolver tests covering Google, Apple, and rejected-host inputs. Server/mobile typechecks, mobile lint, and the focused resolver test pass.

## 2026-11-05 — Persistent admin verification decisions

- Vendor identity, business, and payout decisions now render their persisted database status as a locked selected action after refresh; partial approvals remain separate from final vendor approval.
- Ground authority-proof decisions use the same persistent selected state, while final ground publication remains a separate action.
- Admin verification reads are explicitly uncached in both the browser client and API responses. Admin and server typechecks pass; the admin project has no lint script.
# 2026-11-05 — Manual refunds, disputes, and vendor payouts

- Added encrypted player refund-bank profiles and made refundable cancellations require bank details before submission.
- Added refund cases with calculated/approved amounts, vendor/platform funding splits, private receipt evidence, transfer references, failure/retry handling, and audit events.
- Added financial disputes that hold vendor earnings while open and can resolve into a refund case or release the hold.
- Added vendor payout balances and booking-level eligible earnings, partial payout reasons, payout preparation, private receipt evidence, failure/retry handling, and exactly-once payout ledger entries.
- Added admin Refunds, Disputes, and Vendor payouts workspaces with clearer status and action messages.
- Corrected cancellation accounting so vendors retain only their commission-adjusted share rather than the platform portion.
- Added migration `0037_manual_financial_operations.sql`.
- Verification: Server, admin, and mobile TypeScript checks pass; all 73 backend tests pass.

## 2026-11-05 — Development payment bypass

- Connected the protected server-side mock payment provider to mobile checkout for local testing without Clink IP whitelisting.
- Single-slot, multi-slot, and recurring-reservation test payments still use transactional confirmation, slot locking, ledger entries, vendor earnings, and notifications.
- Test checkout is visibly labelled and skips Clink billing details. Mock payment remains forbidden in production; changing `PAYMENT_PROVIDER` back to `clink` restores 1-Bill.

## 2026-11-05 — Small post-test corrections

- Added explicit same-day/next-day peak-price endings. Overnight windows such as 8 PM–1 AM now apply to eligible slots on both sides of midnight, including dated discovery pricing.
- Vendor slot management now labels physical slots occupied through another combined pitch offer instead of presenting them as ordinary holds or generic unavailability.
- Vendor-specific admin transaction activity now reports cancelled and refunded booking states instead of leaving completed cancellations displayed as pending provider activity.

## 2026-11-06 — Booking follow-up and live issue handling

- Fixed whole-ground blackout dates for multi-pitch venues by blocking physical pitches only; combined offers now inherit unavailability without overlapping occupancy records.
- Recurring checkout now pays same-day selections by default and reserves later dates. Future payments open 24 hours before kickoff and close 2 hours before kickoff, with an explicit pay-all-now option.
- Completed and failed manual refunds now create player notifications through the durable push outbox.
- Added a player Match Hub with check-in details, directions, and issue reporting from kickoff until two hours after the match.
- Worker maintenance now creates an exactly-once “match starting now” notification and routes player taps directly into Match Hub; local reminders remain as an on-device fallback.
- Added player-created disputes, vendor responses and one-time appeals, admin visibility, payout holds, and resolution notifications. Migrations: `0038_player_vendor_disputes.sql` and `0039_match_start_notification.sql`.
- Search results now use the compact image-card layout used by the player home feed.

## 2026-11-07 — Booking classification, vendor player access, and admin attention

- Fixed player booking classification to compare confirmed booking end instants in Pakistan time, preventing active/upcoming confirmed bookings from incorrectly appearing under Past on devices in another timezone.
- Added a visible Book action to the vendor dashboard. It safely switches the same account into player mode so ground owners can book other vendors' grounds, while their vendor profile remains available when they switch back.
- Added a protected lightweight admin attention-count endpoint and sidebar badges for vendor verification, ground verification, actionable refunds/disputes, payout actions, and reported reviews. Counts refresh once per minute.
- Server, mobile, and admin typechecks pass; all 75 backend tests pass.

## 2026-11-07 — Recurring payment commitment window

- Recurring checkout now charges every selected occurrence starting within the next 36 hours, even when those occurrences cross into the next calendar day.
- When every selected occurrence is beyond 36 hours, the earliest occurrence is still paid immediately so a recurring order always begins with a confirmed commitment.
- Later occurrences remain reserved; their payment window opens 24 hours before kickoff and closes 12 hours before kickoff, after which the worker releases unpaid slots.
- Persisted recurring-payment classification now controls both mock and Clink confirmation, preventing delayed acknowledgments from changing which occurrences belong to the initial payment.
- Initial Clink reference generation, failure, and expiry now leave later recurring reservations untouched.
- Checkout wording and amount previews use the same policy returned by the server. Server/mobile typechecks and all 77 backend tests pass.
- Added an exactly-once in-app and push reminder two hours before a future recurring payment deadline, backed by migration `0040_recurring_deadline_reminder.sql`.
- Vendor booking cards now distinguish unpaid recurring reservations with a `Reserved · Unpaid` badge and show the exact Pakistan-local payment deadline; player status badges use the same clear state.
- Applied the migration locally and verified server/mobile typechecks plus all 78 backend tests.
- Added migration `0041_booking_pitch_side_snapshot.sql` so every new booking preserves its actual pitch size; existing bookings are backfilled from their linked pitch for accurate confirmations and history.

## 2026-11-08 — Ground managers and arrival check-in

- Added one ground-scoped manager role assigned by vendor using name and phone. The manager accepts in the existing OTP account, remains a player, and only sees assigned grounds. Approval, account activity, and revocation are checked on operational requests.
- Added player check-in QR with a two-minute token and eight-digit fallback code. Only paid, confirmed bookings can issue a code within 30 minutes of kickoff. A scan records attendance once, invalidates the code, and notifies the player. Manual entry is limited to five attempts per code.
- Added manager booking and daily slot screens plus owner assignment controls. Manager responses omit payment amounts and payout details; attendance and slot actions are audited. Unchecked bookings receive a two-hour post-match window before automatic completion/no-show handling.
- Migrations `0042_ground_manager_checkin.sql` and `0043_manager_slot_actions.sql` applied locally. Server typecheck/build, mobile typecheck/lint, and all 79 backend tests pass. Physical camera and multi-device flow remain to be tested after a native rebuild with `expo-camera`.
- Added a dedicated Manage tab to the player bottom bar after a manager accepts an assignment. It links to assigned grounds, today's bookings, QR scanning, and daily slot controls. The tab refreshes access when routes change, appears immediately on acceptance, and disappears after revocation is reported by the API.
- Manager slot API now returns each pitch with its name, size, and kind plus each slot's pitch identity. The manager's slot screen selects one pitch at a time, so slots from different pitches are no longer mixed. A focused database integration test verifies the pitch mapping; server and mobile typechecks and targeted mobile lint pass.
- Fixed manager dispute review: the manager booking screen now shows the player's issue category and full description before the response form, and shows the venue response after submission. Mobile typecheck and targeted lint pass.

## 2026-11-09 — Manager dispute alerts and repeating-slot removal

- Player issue creation now atomically records the issue and notifies the vendor owner plus accepted, unrevoked managers assigned to that ground. Manager alerts open the manager booking from in-app or push notifications; suspended accounts and the reporting player are excluded.
- Added migration `0044_slot_schedule_exceptions.sql`. Removing a repeating occurrence through manager slot controls stores its template/date exception before deleting the slot; horizon materialization skips that occurrence. Replacing the schedule intentionally replaces its template and clears its old exceptions.
- Added integration assertions for manager dispute alerts and persistent recurring-slot removal. Migration 0044 applied on November 9; the focused manager test and full server suite pass (79/79). Server/mobile typechecks, mobile lint, and diff validation also pass.

## 2026-11-30 — iOS push preparation

- Confirmed the existing Expo push service, durable outbox, receipt processing, and `DeviceNotRegistered` cleanup are platform-neutral. Added a token-unregister endpoint and mobile sign-out cleanup for the device push token and local booking reminders.
- Prevented a cold-start notification response from routing twice when the root auth/role state changes. Added `docs/IOS_PUSH_DEV_BUILD.md` with Apple-team linking, iPhone registration, build, and real-device test steps.
- Server and mobile typechecks, mobile ESLint, and diff validation pass. EAS reached the Apple credential step after correcting its iOS encryption config; the Expo account currently has no linked Apple team or registered iPhone, so no iOS build or APNs delivery test has completed yet.
- Added migration `0045_notification_preferences.sql` and authenticated read/update endpoints. The worker now respects booking, match-reminder, vendor-alert, and promotional push choices while preserving all in-app notifications and critical verification messages. Replaced the vendor's cosmetic switch with a real settings page shared with players; mobile caches the server choices for local reminders.
- Applied migration 0045 to local PostgreSQL. Server build/typecheck, mobile typecheck/lint, and the 81-test backend suite passed; an added database test confirms opting out suppresses Expo delivery but keeps the in-app record. The test runner now serializes database integration files so shared outbox claims do not race across test files. Real APNs delivery remains pending the registered iPhone and Apple credentials.
## 2026-12-04 - Play test-release preparation

- Audited Android configuration and Play requirements. Found 120×120 configured launcher icon, an ignored generated native release project using debug signing, placeholder deletion actions, stale Supabase manifest values, and no published privacy/deletion URLs.
- Added persistent account deletion request intake for authenticated players and vendors, plus an admin-only pending queue endpoint. Requests are idempotent and do not delete booking or financial records automatically.
- Removed stale Supabase manifest values and documented test-AAB versus public-release requirements in `docs/PLAY_STORE_TEST_RELEASE.md`.
- Applied migration 0046 locally. Server and mobile TypeScript checks passed. Release AAB and Play Console review remain outstanding.

## 2026-12-04 - Privacy policy draft

- Audited account, location, booking, vendor KYC, payments, push, uploads, and operational retention paths against Google's current privacy-policy requirements.
- Drafted `docs/PRIVACY_POLICY_DRAFT.md` with explicit placeholders for the legal operator, contact address, actual providers, public URLs, and retention periods. It is not yet a published policy or a completed Play Console disclosure.

## 2026-12-04 - Account deletion fulfilment

- Added `/delete-account` public web request page with phone OTP and a no-account-creation confirmation API. Player/vendor profiles now show request status.
- Admin Users page now shows deletion requests, live blockers, and a guarded completion action. Active bookings, unresolved payments/refunds/disputes, grounds, and vendor payouts block fulfilment.
- Eligible fulfilment deletes sessions, push tokens, saved/recent grounds, billing/refund profiles, notifications, owned media and vendor KYC documents; it deidentifies the user and retains limited booking/payment/ledger history. A database trigger rejects new booking/payment inserts for deleted users.
- Applied migrations 0047 and 0048 locally. Five focused deletion tests, the 87-test server suite, server/mobile/admin typechecks, mobile lint on changed profiles, server build, and admin production build passed. The public URL, final retention policy, and real SMS delivery remain deployment prerequisites.

## 2026-12-04 - External deletion request delegated to TurfBookPK website

- User chose the teammate-managed TurfBookPK website customer-support page for requests made outside the app. Removed the duplicate public OTP page and proxy routes from the internal admin panel.
- Kept the in-app request and admin fulfilment flow. Added an admin-only action to record support requests after staff verify account ownership, with an audit note. Updated launch and privacy-policy draft text to refer to the website support URL once supplied.
## 2026-12-04 - Local push delivery recovery

- Investigated missing pushes on Android and iPhone. Both platforms had registered Expo tokens, but 11 notification outbox entries remained pending and no recent delivery receipts existed.
- Found stale PostgreSQL advisory locks held by a worker using the same three-connection pool for locks and job queries. Moved worker locks to a separate small database pool and suppressed overlapping runs of the same job in one process.
- Started a worker, released stale local lock connections, and verified all 11 queued entries were marked sent. Expo created five eligible delivery tickets, and all five receipts were checked; Android and iOS tokens remained registered. Physical-device display still needs user confirmation.
- Documented that local API and worker must run together for remote push testing.

## 2026-12-05 - Legal and support document handoff

- Drafted player terms, cancellation/refund policy, vendor agreement, and a public account-deletion request page in `docs/legal/`, with one team handoff index linking the existing privacy-policy draft.
- Matched the cancellation table to the current server policy and described refunds and vendor payouts as manual operations. Flagged unresolved business/legal decisions and provider fees rather than inventing timelines or contract terms.
- Publication and in-app/store links wait for team approval, confirmed operator/contact/retention details, live payment terms, and a working website deletion intake.

## 2026-12-05 - Clink sandbox callback authentication

- Clink confirmed that successful-payment callbacks contain the 18-digit `Clink_ID` and `Payment_DateTime`, without `Payment_Status`, and may retry up to five times after delivery failure.
- Added optional server-only `CLINK_CALLBACK_SECRET`. When configured, the sandbox callback requires `X-TurfBookPK-Webhook-Token` before payment lookup; missing/wrong tokens receive HTTP 401 and cannot change a booking. The explicit unsigned local sandbox mode remains available only when no callback secret is set.
- Added focused authentication, startup and integration checks plus a local curl test guide in `docs/payment-gateway/ACKNOWLEDGMENT_AUTH_TEST.md`. Four isolated checks, server typecheck and build passed. `curl` against the real callback handler returned HTTP 401 and `Status_Code: 0` for missing and wrong secret headers. After Docker started, all 88 existing server tests passed. The expanded database-backed HTTP integration test then passed: authenticated paid callback returned code 1, duplicate returned code 2, and exactly one booking confirmation, ledger entry and payment event were recorded. Provider confirmation of the header name, retry success codes and timestamp timezone is still required; live mode remains blocked by the existing payment guards.

## 2026-12-05 - Callback-only Cloudflare tunnel rehearsal

- Added a loopback-only Nginx proxy in `Server/deploy/compose.clink-callback.yml` and `nginx-clink-callback.conf` that forwards only POST `/api/payments/clink/acknowledgment` to the API. Nginx configuration validation passed.
- Pulled the proxy onto the local VirtualBox VM and verified locally that unrelated paths return 404, GET on the callback is blocked, and POST without the secret returns 401. Started an account-free Cloudflare Quick Tunnel to this proxy and verified the same 404 and 401 responses over public HTTPS.
- The Quick Tunnel URL is temporary and changes when restarted. The project's domain is not currently on Cloudflare DNS, so a stable named Tunnel on the free plan awaits DNS coordination with the website team. Do not hand the temporary URL to Clink for ongoing callbacks.
## 2026-12-10 - Policy review and Word handoff

- Rechecked the privacy, player terms, cancellation/refund, vendor agreement, and account-deletion drafts against current cancellation, retention, deletion, notification, and admin finance code. The published cancellation percentages and grace windows match the server.
- Clarified vendor access to submitted verification files and the implemented short operational retention thresholds. Removed an overly broad privacy promise about deleting all private verification records; ground authority document retention still needs a business/legal decision.
- Generated five separate, validated `.docx` files in `docs/legal/word/` with the reproducible `docs/legal/export_word.py` script. They remain marked as drafts pending operator/contact details, wider retention periods, live Clink fee/refund terms, payout terms, support URLs, and legal review.

## 2026-12-10 - Closed-test release preparation

- Added an explicit closed-test server mode for phone-based login codes delivered by SMTP email. Testers enter their phone and email, then verifying the code locks the pair in the isolated test database. The mode rejects fixed OTPs, missing SMTP settings, and any database whose name does not end in `_closedtest`.
- Permitted mock payment confirmations in a production-configured API only when closed-test mode and the isolated database are active. The mobile store profile labels test reservations and test earnings clearly; no real payment or ground access is promised.
- Added a `closed-test` EAS store profile, HTTPS API/privacy URL build guards, in-app privacy links when configured, and `docs/CLOSED_TEST_RELEASE.md` for deployment and reviewer handoff.
- Server/mobile TypeScript checks and mobile lint passed; focused authentication/startup tests passed. The complete backend suite requires a running local PostgreSQL and Redis; it could not complete with those services unavailable. Store-delivered builds, SMTP delivery, and external HTTPS reachability remain to be verified after credentials and URLs are configured.
- Follow-up: removed the manual invited-phone list. Testers now enter an email with their phone, the OTP challenge stores that email, and successful verification locks the pair on the test user. Added migration `0049_closed_test_otp_email`; server build/typecheck, mobile typecheck/lint, migration-journal parsing, and 10 focused auth/startup tests passed. Real SMTP delivery still requires configured credentials and a reachable test backend.
- SMTP follow-up: confirmed the local SMTP host, user, password, sender, port, and TLS settings are present without displaying secrets. Nodemailer `verify()` successfully authenticated and negotiated the SMTP connection. No email was sent. The local `.env` still uses the normal development database and fixed OTP with `CLOSED_TEST_MODE=false`; the isolated closed-test database and deployed HTTPS API are needed before the new email login flow can be exercised end to end.
- Database follow-up: after PostgreSQL and Redis became available, created `turfbookpk_closedtest` separately and applied all migrations, including `0049_closed_test_otp_email`. Verified the new database and email column; it had zero users/bookings before and after testing. Ran all 91 server tests against this isolated database with 91 passing. Added repeatable preparation/migration scripts. The normal `turfbookpk` database and local `.env` were not changed.
- Added local API/worker launch commands that override the process environment to use the isolated test database, email OTP, and mock payments without changing `.env`. Started the local test API successfully; `/api/ready` returned 200 and requesting a code without an email returned 422. Stopped the API after smoke testing. An actual email delivery and app login still need an inbox recipient and a manual device check.
- With the user's provided test inbox, started the isolated local API and requested one OTP for a synthetic phone. The API returned 202 after SMTP accepted the message, and one OTP challenge was stored in `turfbookpk_closedtest`; no code or mailbox credential was printed. Stopped the API after the check. Inbox arrival and code verification on the device remain for the user to confirm.
- Local Expo follow-up: narrowed the closed-test HTTPS configuration guard to the EAS store profile. Local Expo development can use the LAN HTTP API while `__DEV__` is true; EAS closed-test builds retain the HTTPS API/privacy guard and release runtime rejects HTTP. Verified local HTTP allowed, store HTTP rejected, and store HTTPS allowed.
- Admin closed-test follow-up: added email to the admin OTP request form and its API helper, set the ignored local admin environment to the test API, repaired the sample admin API URL, and added a guarded command that promotes only an email-verified account in `turfbookpk_closedtest`. Admin TypeScript passed. The test login page returned 200 with the email field, and a request missing email returned the backend's 422 through the admin proxy. The account still needs a completed OTP verification and explicit promotion before dashboard access.
- With the owner's supplied test phone/email pair, seeded an administrator record only in `turfbookpk_closedtest`, initially unverified. Updated the closed-test OTP verification path so a matching emailed code marks that pre-provisioned account verified. The admin dashboard cannot be used until that OTP succeeds. The older promotion command remains available for an account already verified as a player. The owner must complete the inbox OTP login in the panel.
# 2026-12-11 — Terms of Use draft

- Added a general Terms of Use draft covering player, vendor, and manager access, closed-test behavior, bookings, conduct, safety, disputes, and account closure. Linked it from the legal team handoff and generated a separate Word copy for review. Final operator, payment, safety, and acceptance details remain marked for team and legal approval.

# 2026-12-11 — Google closed-test deployment audit

- Verified the server typecheck and production build; migrated a fresh isolated `turfbookpk_deploy_audit_test` PostgreSQL database and passed all 92 backend tests with Redis. Mobile TypeScript/lint and admin TypeScript/production build also pass. Cleared an SMTP credential from the tracked server environment example; the mailbox credential needs rotation before deployment. Added `docs/GOOGLE_CLOSED_TEST_DEPLOYMENT_PLAN.md` with one-VM architecture, HTTPS/DNS, backups, smoke-test gates, and store rollout sequence.
# 2026-12-12 — Vendor booking alert times

- Vendor booking notifications now include the booked date and readable time range for single-slot, multi-slot, recurring, and Clink confirmation flows. Multi-slot pushes show the first confirmed slot and the number of additional slots. Added coverage for ordinary and overnight time ranges.

# 2026-12-12 - Push token cleanup on logout

- Mobile now waits for in-flight push registration, sends this device's token with logout, and blocks late registration. The server revokes the session and deletes only that user's matching token. Other signed-in devices remain subscribed.
- Server and mobile TypeScript checks, focused mobile ESLint, and all 7 focused auth tests passed. Real-device notification delivery after logout remains to be checked with the updated API and app.
- Follow-up after a logged-out device still received a push: linked push tokens to the refresh session that registered them (`0050_push_token_sessions`). The worker now selects only tokens whose session is active and unexpired. Refresh rotation moves token ownership to the replacement session in the same transaction. Logout also removes all tokens bound to its session, even if the mobile client no longer has its saved token. Server typecheck and 8 focused auth/push tests passed. Deploy the migration and restart the API/worker; already installed apps should reopen once to register their tokens against the new session field.
- Logout now stays on the profile with a clear retry message if the API cannot complete logout, instead of taking the user to the login screen while the server still considers their session active.
- Fixed the reported logout button failure: confirmed the local API database lacked `push_tokens.session_id`, applied migration `0050_push_token_sessions` to both the normal and isolated closed-test local databases, and changed player/vendor profile error dialogs to display the actual API failure after the confirmation sheet closes. Mobile lint passed; live device retry remains for the user.

# 2026-12-12 - Google closed-test VM preparation

- Added a dedicated one-VM Compose stack for the isolated closed-test database, API, worker, Redis, and Caddy HTTPS proxy. The database, Redis, and API container port are not published directly. Added a private environment template and VM setup guide; the real environment file is ignored by Git. Updated the existing deployment plan to include the push-session migration.
- `docker compose config --quiet` passed with a temporary placeholder environment. A local image build could not run because Docker Desktop was stopped; the image build must be verified on the new Google VM before test deployment.
- The owner chose a permanent `api` hostname for both Google closed testing and a later Nayatel cutover. Updated the environment template and VM guide to use that hostname; old mock-payment test builds must be retired before the hostname serves real payments.
- Published backend deployment revision `0a1004a` to `origin/main`. On the Google VM, the owner confirmed the API, database, Redis, worker, and Caddy containers running; migration exited 0 and `https://api.turfbookpk.com/api/ready` returned HTTP 200 with PostgreSQL and Redis ready. Worker delivery, SMTP OTP, media uploads, and end-to-end booking still require live checks.
- The owner verified email OTP, admin access, worker heartbeat, private metrics blocking, iPhone login, and vendor/ground approval on the Google VM. The first mock booking exposed a guard mismatch: the booking controller allowed isolated closed-test mock confirmation, but `MockPaymentProvider` rejected all `NODE_ENV=production` processes. Aligned the provider with the same closed-test guard and added a regression test confirming closed-test acceptance and normal production rejection. Server typecheck, build, and 11 focused payment tests pass. Redeploy the API before resuming the booking smoke test.
- Published payment fix `3dea422`; the owner rebuilt the Google API/worker and verified mock booking, vendor alert, admin transaction/earnings, cancellation, slot release, and pending manual refund. Added Google-specific archive and disposable restore-check scripts for the closed-test database, plus restricted/off-VM backup guidance. Git Bash syntax check passed; actual backup and restore still need to run on the VM.
- The owner ran the Google backup and disposable restore check successfully, downloaded an encrypted `.dump.gpg` copy to the laptop, and confirmed the VM/laptop SHA-256 hashes match. Reviewed the pending mobile closed-test configuration: API URL points at `https://api.turfbookpk.com/api`, Expo closed-test profile uses store distribution and HTTPS guards, and mobile TypeScript/lint pass. The public privacy and account-deletion website pages and store build still need confirmation.
- Closed-test mobile release review: set the EAS profile's public API and privacy URLs explicitly, checked the Firebase file matches `com.turfbookpk.app`, fixed checkout's hard-coded pitch label, corrected selected recurring-payment contrast, and made shared test bookings explicitly say no real ground access is reserved. Mobile TypeScript and Expo lint pass; app configuration evaluates with the closed-test HTTPS values. `eas whoami` confirmed the expected Expo account. A fresh public fetch of both legal pages still returned the old text without the closed-test sections, so the website update must be published before store upload.
- Submitted Android closed-test EAS store build `67cf3eee-4b0d-44cd-a3c0-e231cb28fb1a` with build profile URLs and versionCode 3; it is still running. The non-interactive iOS build stopped before upload because Expo requires an interactive Apple distribution-certificate validation. Pushed the reviewed mobile build source as `f06ad8c`; no environment file, Firebase JSON, or private key was committed. Website legal text remains pending publication, so neither artifact is ready for store submission yet.
- The owner completed the interactive Apple provisioning setup and submitted iOS closed-test build `0dc5d36a-1387-4340-8952-e32e364769c7` (build 3). EAS reports both the Android and iOS closed-test builds `IN_PROGRESS`; neither has been submitted to a store.
- EAS now reports both closed-test store builds `FINISHED`: Android `67cf3eee-4b0d-44cd-a3c0-e231cb28fb1a` produced an AAB and iOS `0dc5d36a-1387-4340-8952-e32e364769c7` produced an IPA, both app version 1.0.0/build 3 for `com.turfbookpk.app`. Neither has been submitted to Play Console or TestFlight. A fresh public fetch of the legal pages still showed no closed-test notice and the old current-1-Bill wording, so store submission remains on hold until the website publication is confirmed.
- Prepared store reviewer access: a single configurable reusable six-digit code applies only to an exact reviewer phone/email pair in the isolated closed-test database. Every request still creates a short-lived challenge, sends email, and retains rate/attempt limits; other users keep random codes. Startup rejects incomplete settings and any reviewer code outside closed-test mode. Added a private review-notes template without credentials. Server typecheck/build and 14 focused OTP/startup tests pass. The owner must choose a dedicated non-admin reviewer pair and set its code privately on the VM before live testing.
# 2026-12-15 - Android closed-test startup crash

- Reproduced the Play Store build crash on a connected Android phone. Logcat shows `androidx.startup.InitializationProvider` failing because R8 removed the constructor needed for WorkManager's `WorkDatabase`; the process exits before React Native starts.
- Added an Expo config plugin that keeps the Room database and WorkManager input-merger constructors in every generated Android release build. Confirmed `expo prebuild` writes both rules and mobile TypeScript passes. Started EAS Android closed-test build `68e0b97f-6f1f-409d-99ad-f6323154a476` (versionCode 5); store-device verification is pending the build and Play update.
# 2026-12-19 - Closed-test notification feedback

- Booking confirmation alerts now include ground, local weekday/date, and readable start/end time. Vendor cancellation alerts include player, ground, and time; player alerts include ground and time without repeating the player's name.
- Added a notification audience column and backfill migration, scoped player/vendor notification feeds and unread counts to the active mode, and included audience in push navigation so taps switch modes before routing.
- Applied migration locally. Server and mobile typechecks, mobile lint, and eight focused notification tests pass. Closed-test deployment and new mobile builds are still needed before testers see these changes.

# 2026-12-26 - Vendor booking schedule and reservation notes

- The vendor dashboard now chooses the nearest confirmed booking whose actual end time has not passed. Added a paginated schedule screen separating current/upcoming bookings from ended bookings still awaiting completion; both lists use Pakistan time and handle overnight end dates.
- Vendor day-slot views now show only current/future slots. Reserve requires a short name or reason, stored on the existing private slot note. Public ground slot responses mask that note. Removed the redundant per-slot Remove action from these day views while retaining Block/Unblock and Reserve/Release.
- Fixed overnight vendor booking details to enable completion after the real next-day end time. Mobile typecheck/lint and server typecheck pass. Local Docker is stopped, so database integration tests remain for the next DB session; device visual checks remain.
- Availability-only slot updates no longer rerun the time-overlap validation, so Block and Reserve can work on combined pitch options without an unrelated overlap rejection. Focused booking-time tests and a direct overnight slot-boundary check pass.
- With Docker running, the isolated `turfbookpk_test` database passed all 97 existing server tests. Added a database integration test confirming reservation-note validation, private vendor response, public masking, and release; its focused file passed all six tests. Device visual checks remain.

# 2026-12-20 - Review action matches booking state

- Added an authenticated per-booking review-status read for the booking owner. The player booking detail hides Rate this ground after the review exists and refreshes that state when the screen regains focus.
- A concurrent duplicate review now returns a clear 409 response rather than a database error. Server typecheck passes; the closed-test server must be updated before the new mobile request can succeed.
