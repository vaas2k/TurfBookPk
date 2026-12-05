# Clink acknowledgment authentication: local sandbox test

The provider's documented callback contains only `Clink_ID` (18 digits) and `Payment_DateTime` (`YYYY-MM-DD HH:mm:ss` in Pakistan local time). The Clink ID is the exact value returned by reference generation, normally beginning with the configured client ID. Do **not** send the six-digit biller prefix or the 24-digit consumer number to this endpoint.

TurfBookPK proposes a shared secret in the `X-TurfBookPK-Webhook-Token` request header. The secret is kept only in server configuration and sent to Clink through a protected credential channel. A different value must be used for sandbox and live environments. The header name and whether Clink can send it on every retry still need provider confirmation.

## Set up a local test

1. Generate a secret locally, for example `openssl rand -hex 32`. Put it in the ignored `Server/.env` as `CLINK_CALLBACK_SECRET=<generated value>`. Do not paste the value into a chat, issue, log or tracked document.
2. Use `PAYMENT_PROVIDER=clink`, `PAYMENT_ENVIRONMENT=sandbox` and `CLINK_ALLOW_UNVERIFIED_SANDBOX_ACK=false`. Restart the local API. Keep the worker running separately.
3. Create a test booking and generate its Clink reference in the app. Copy the **18-digit Clink ID**, not the 24-digit 1-Bill consumer number. Use a disposable test booking; this callback records a paid payment and can confirm its slot.
4. In Git Bash, run the following with the actual ID and a Pakistan-local payment time:

```bash
export CLINK_TEST_SECRET='paste-the-value-from-your-own-env-file-here'
export CLINK_TEST_ID='123456789012345678'
curl -i --request POST 'http://localhost:5000/api/payments/clink/acknowledgment' \
  --header 'Content-Type: text/plain' \
  --header "X-TurfBookPK-Webhook-Token: $CLINK_TEST_SECRET" \
  --data-raw "{\"Clink_ID\":\"$CLINK_TEST_ID\",\"Payment_DateTime\":\"2026-12-05 15:30:00\"}"
```

Replace the example date/time with the payment time in `YYYY-MM-DD HH:mm:ss` format. In PowerShell, use `$env:CLINK_TEST_SECRET` and `$env:CLINK_TEST_ID` instead of Bash `export` syntax, and use `curl.exe` or `Invoke-RestMethod` with PowerShell quoting.

Expected outcomes:

| Request | HTTP | Body |
| --- | ---: | --- |
| First valid paid callback | 200 | `[{"Status_Code":"1","Status_Desc":"Acknowledged"}]` or manual-review wording if the hold has expired |
| Same paid callback again | 200 | `[{"Status_Code":"2","Status_Desc":"Already Acknowledged"}]` |
| Missing or wrong header | 401 | `[{"Status_Code":"0","Status_Desc":"Unauthorized acknowledgment."}]` |
| Unknown/invalid Clink ID or invalid date | 200 | `Status_Code: "0"` with a short reason |

After the first valid callback, verify the payment status in the app and booking, slot, ledger and notifications in the admin view. A late payment must enter manual review and must not take a slot from another player. When Clink confirms the header contract, repeat the test from their system to a restricted public HTTPS sandbox endpoint. Do not make the unsigned sandbox mode publicly reachable.
