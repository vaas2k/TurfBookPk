# TurfBookPK legal and support drafts — team handoff

Review and publish each item at a separate, stable HTTPS URL under one website Legal & Support area:

1. [Privacy Policy](../PRIVACY_POLICY_DRAFT.md) — required in both apps and both store listings.
2. [Terms of Use](./TERMS_OF_USE_DRAFT.md) — general app rules for all users; link to the role-specific terms below.
3. [Player Terms of Service](./PLAYER_TERMS_DRAFT.md) — user booking and conduct rules.
4. [Cancellation and Refund Policy](./CANCELLATION_REFUND_POLICY_DRAFT.md) — link from ground details and checkout after approval.
5. [Vendor Agreement](./VENDOR_AGREEMENT_DRAFT.md) — vendor authority and commercial rules; decide how acceptance/version is recorded.
6. [Account Deletion Request](./ACCOUNT_DELETION_PAGE_DRAFT.md) — a functioning public request path outside the app.

These are **drafts**, not approved terms. Resolve every `[BRACKETED ITEM]`, verify current app and provider behavior, and obtain business/legal review before publication. In particular, agree on legal operator details, data retention periods, refund transfer timing, Clink service charges, commission, vendor payout timing, safety responsibilities and the deletion support process. Do not state that live Clink payments or real SMS delivery are active until they are deployed.

Separate Word copies for team review are in `word/`. Run `python export_word.py` after editing a Markdown source to refresh them. The Word copies remain drafts and should not be used as Google Play privacy-policy URLs; publish approved HTML pages on the website.

After publication, send the six final URLs to the app team. Add the privacy and relevant policy links in both Android and iOS app screens, and enter the required privacy and deletion URLs in Play Console and App Store Connect. Complete each store's data-disclosure form from the final policy and deployed services.

Replace the relative Markdown links between these drafts with the final public URLs when transferring the text to the website.
