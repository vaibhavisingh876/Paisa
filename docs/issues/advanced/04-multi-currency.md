# Support multiple currencies with manual exchange rates

**Area:** backend + frontend · **Difficulty:** advanced

## Context

Paisa is INR-only by design: amounts are integer paise, formatted with `Intl.NumberFormat('en-IN')`, and the ₹ symbol is hard-coded in inputs and labels. That is perfect for everyday Indian spending, but a user who pays for a foreign subscription in USD, travels abroad, or receives a small freelance payment in EUR has to guess the rupee value and write the conversion in the notes. This issue adds foreign-currency transactions **without breaking the INR-first model**: every transaction still contributes a precise INR (paise) value to budgets, summaries and trends, while keeping the original amount and the rate used.

## Current behaviour

- `transactions.amount_paise` is the only money column; `MAX_AMOUNT_PAISE = 1_000_000_000` (₹1 crore).
- `GET /api/meta` returns `{ currency: 'INR', expenseCategories, incomeCategories, maxAmountPaise }`.
- Client: `rupeesToPaise`, `paiseToRupeeInput`, `formatINR` in `client/src/utils/money.js`; inputs show a `₹` prefix; the budget is stored as INR paise.
- No rates, currencies or conversion code exists anywhere.

## Scope

### Model (suggested)
- Keep **INR as the base currency** for the whole app (budget, summary, trend, category breakdown all stay in paise).
- Add a `currencies` table with a small supported set: code (ISO 4217), name, symbol, minor-unit exponent (INR/USD/EUR/GBP/AED/SGD/AUD/CAD = 2, JPY = 0, KWD = 3 if you include it), and whether it is the base.
- Add `exchange_rates (currency_code PRIMARY KEY, rate_to_inr TEXT NOT NULL, updated_at)` where `rate_to_inr` is the number of INR per 1 unit of foreign currency stored as a **decimal string** (e.g. `"83.42"`, at least 6 significant decimals) so no floating-point drift creeps into storage.
- Extend `transactions` with: `currency TEXT NOT NULL DEFAULT 'INR'`, `original_amount_minor INTEGER` (amount in the currency’s minor units, e.g. cents for USD), `exchange_rate TEXT` (rate used, decimal string; `"1"` for INR), while `amount_paise` **remains the base INR value** used everywhere else. For INR rows `original_amount_minor = amount_paise` and `exchange_rate = '1'`.
- Conversion: `amount_paise = round_half_up(original_amount_minor / 10^exponent × rate_to_inr × 100)`. Put this in a pure, well-tested helper with integer/string arithmetic (BigInt or careful decimal parsing — no `parseFloat` on money). Reject results that exceed the ₹1 crore cap.

### API
- `GET /api/meta` additionally returns `currencies` (with exponents/symbols) and current `exchangeRates`.
- `GET /api/rates` and `PUT /api/rates/:code` `{ rateToInr: "83.42" }` to set/update a manual rate (validate decimal string, positive, reasonable bounds, reject the base currency with a clear message); optionally `DELETE` to clear.
- `POST /api/transactions` and `PATCH`: accept `currency` (default INR), `amountMinor` (or `originalAmount` as a decimal string — pick one and document) and optional `exchangeRate`. If currency ≠ INR and no rate is supplied, use the stored rate and fail with a clear `400` (`No exchange rate set for USD. Add one before saving this transaction.`). Store the rate actually used with the transaction so editing rates later does not silently revalue history. Changing the rate only affects new transactions.
- Responses include `currency`, `originalAmountMinor`, `exchangeRate` and the unchanged base `amountPaise`. Filters/search unchanged (amounts displayed/summaries unchanged in INR).
- Validation for exponents (JPY has no decimals), currency code allowlist, rate format, amount limits.

### Frontend
- Transaction form: a currency selector next to the amount (default INR, remembers last choice in a simple way is optional). When non-INR is selected, the symbol/prefix and decimal places follow the currency, and a live line below shows the INR equivalent (`≈ ₹4,171.00 at ₹83.42/USD`). If no rate exists, show an inline hint with a link/button to set it.
- Where rates are edited: a small “Exchange rates” panel on the Budgets page or in a modal from the settings area (no new top-level nav item required) with each supported currency, rate input, last updated, validation and save toast.
- Lists: show the original amount as secondary text (`$50.00 · ₹4,171.00`) for non-INR entries; totals, budget, breakdown and trend remain INR.
- Formatting: extend or add to `client/src/utils/money.js` (keep `formatINR` behaviour identical) with a generic minor-unit formatter using `Intl.NumberFormat` per currency.

## Acceptance criteria

- [ ] A USD expense of `$50.00` with rate `83.42` is stored as `amountPaise = 417100`, appears in summary/totals/budget as ₹4,171.00, and displays `$50.00` as its original amount.
- [ ] Changing the rate later does not change any existing transaction’s INR value.
- [ ] Zero-decimal (JPY) and two-decimal currencies convert and format correctly; INR transactions behave exactly as before.
- [ ] Missing rate, malformed rate, negative/zero rate, base-currency rate and over-limit conversions return specific `400` errors.
- [ ] Conversion helper has unit tests for rounding (half-up), large values, zero-decimal currencies and max-cap rejection; API tests cover create/update/list/summary with foreign currency and rate CRUD.
- [ ] Existing INR-only tests and UI behaviour are unchanged (the transactions table default and API default stay INR).
- [ ] Screen-reader text for amounts includes currency context; mobile layout still works.
- [ ] README documents the schema, conversion formula, endpoints, one-manual-rate-per-currency rule and limitations. `npm test` and `npm run build` pass.

## Hints

- Simplest robust conversion: parse the rate string into an integer of millionths (`"83.42"` → `83420000`), multiply with minor units using `BigInt`, divide by `10^(6 + exponent)` for paise, and round half-up on the remainder.
- Manual rates only — no external FX API, which would add network flakiness and new runtime dependencies.
- Keep `amount_paise` as the source of truth for all analytics queries; resist touching `summary.js` beyond nothing at all.

## Out of scope

- Automatic/real-time exchange rates or historical rate tables per date.
- A user-selectable base currency (INR stays the base).
- Multi-currency budgets, bank accounts or gains/losses on currency moves.
- Revaluing historical transactions when rates change.
