## Summary

Support groups that spend in more than one currency: each group has a base currency, expenses can be entered in a foreign currency with a captured exchange rate, and balances always settle in the base currency.

## Current state

- Everything is hard-coded to Indian rupees (INR) and integer paise: `formatINR` in `client/src/utils/money.js`, `CATEGORIES`/`currency: 'INR'` in `GET /api/meta`, validation messages in `server/src/services/groups.js`, and the `amount_paise` column.
- A trip to Singapore or a remote team spread across countries cannot be tracked accurately.

## What to build

### Currency model

- Create a small currency catalogue (e.g. `server/src/lib/currencies.js`) with at least `INR`, `USD`, `EUR`, `GBP`, `AED`, `SGD`, `JPY` (include **JPY with 0 decimal places** to prove the code handles non-2-decimal currencies). Each entry: code, symbol/name, minor-unit exponent.
- Groups get a **base currency** (default `INR`, immutable after creation or changeable only while the group has no expenses — pick and document). Add `base_currency` to `groups`.
- Expenses record:
  - original amount in the expense currency's **minor units** (e.g. cents; yen has no minor unit),
  - `currency` code,
  - the exchange rate used (base-currency major units per 1 unit of expense currency, stored precisely, e.g. as a decimal string or integer scaled value — avoid float drift),
  - the converted amount in **base-currency minor units** (`amount_base_minor` / keep `amount_paise` semantics renamed or aliased carefully), calculated once at creation with a documented rounding rule (e.g. round half up to the nearest base minor unit).
- Splits, balances, totals, and settlements are always computed in the **base currency**.

### Exchange rates

- Do **not** call a network API from tests. Design a rate provider abstraction:
  - a built-in fallback table of indicative rates in `server/src/lib/exchangeRates.js` (document that these are static/indicative),
  - optional live refresh from an external HTTP API when configured via env (e.g. `EXCHANGE_RATE_API_URL` / key) with caching and graceful fallback to the static table if the request fails — or explicitly defer live fetching to a follow-up if it complicates review too much; in that case the manual rate is the source of truth.
- The expense form fetches the current suggested rate for the chosen currency (e.g. `GET /api/meta` extended with rates, or `GET /api/rates?from=USD&to=INR`) and lets the user **override** it.
- The rate is **snapshotted** onto the expense at creation; later rate changes never alter historical expenses or balances.

### Validation & API

- Creating a group accepts optional `baseCurrency` (validated against the catalogue).
- `POST /api/groups/:id/expenses` accepts `currency` (defaults to group base currency), `amountMinor` or keep `amountPaise` as the field name only for base currency? — choose a clean payload and keep **backward compatibility** for INR groups (`amountPaise` + no `currency` continues to work; document the new fields clearly). Suggested shape: `{ amount, currency, exchangeRate?, split... }` or `{ amountMinor, currency, exchangeRate, ... }` with exact meaning documented.
- If `currency === baseCurrency`, rate must be 1 and conversion is identity. Otherwise `exchangeRate` is required (or defaulted from the current suggested rate if omitted — document), must be a positive number within sane bounds, and converted amount must be ≥ 1 base minor unit.
- Split validation (equal/exact/percentage/shares as available) operates on the **expense currency amount**; stored `expense_splits.share_base_minor` values must sum exactly to the converted base amount. Define how rounding differences between the two layers are handled (e.g. compute splits in expense currency, convert each share and distribute residual base minor units, or convert then split — pick one, explain it in comments and docs, and test it).
- `GET /api/groups/:id` exposes base currency, per-expense original amount/currency/rate/converted amount, and base-currency totals/balances/settlements. `GET /api/meta` lists currencies and base units.
- Existing seed data remains INR-only.

### Frontend

- **Create group modal:** base currency selector (default INR) with a short hint.
- **Expense modal:** currency selector defaulting to the group's base currency; when a foreign currency is selected show:
  - amount input in that currency,
  - an editable "1 USD = ₹83.25" exchange-rate field prefilled with the suggested rate,
  - a live converted preview in the base currency ("≈ ₹8,325.00") and a warning if the rate is missing/invalid.
  - Split inputs and remaining-amount checks work in the **expense currency** (with correct decimal places — e.g. JPY has no decimals).
- **Group page & dashboard:** format all totals/balances/settlements in the group's base currency. `formatINR` becomes a currency-aware formatter (`formatMoney(minorUnits, currency, { locale })`) with correct symbol, grouping, and decimal digits (via `Intl.NumberFormat`). Expense rows show the original amount and, for foreign-currency expenses, the converted base amount subtly beneath.
- Update or retire `formatINR` usages carefully; existing INR displays must remain identical ("₹1,150", "₹287.50").
- If CSV export exists, include original currency/amount/rate alongside base amounts.

### Tests & docs

- Unit tests: currency formatting (INR grouping, JPY 0 decimals, USD 2 decimals), conversion rounding (including half-up edge cases), split conversion residual distribution summing exactly to the base amount.
- API tests: create USD expense in an INR group with a rate → balances correct in INR; invalid currency/rate rejected; rate snapshot unchanged after changing the rates table; INR groups keep working with the old payload; JPY expense with 0-decimal minor units; group base currency validation.
- Update README: supported currencies, payload changes with examples, rate source/override behaviour, rounding rules, and limitations.

## Acceptance criteria

- [ ] Groups have a validated base currency and all totals/balances/settlements render in it.
- [ ] Expenses can be created in a foreign currency with a snapshotted exchange rate and converted base amount; the UI previews the conversion and allows overriding the rate.
- [ ] Conversion and split allocation always sum exactly to the converted base amount (no 1-paise drift), with tests proving it.
- [ ] JPY (0-decimal) and 2-decimal currencies both work in inputs, formatting, and validation.
- [ ] Backward compatibility: existing INR API payloads and all demo data behave exactly as before.
- [ ] Rate provider is deterministic in tests (no network); failures fall back gracefully if live fetching is implemented.
- [ ] Tests cover conversion, formatting, validation, and snapshot behaviour; `npm test` and `npm run build` pass.
- [ ] README documents the model, API changes, and rounding rules.

## Hints

- Store rates as strings or scaled integers (e.g. `exchange_rate` TEXT or `rate_micros` INTEGER = rate × 1,000,000) and do the multiplication with integers/BigInt or a small decimal helper to keep conversions exact.
- Example conversion: USD 100.00 (10,000 cents) at 1 USD = ₹83.25 → 10,000 × 83.25 = 832,500 paise = ₹8,325.00 exactly. Pick an example with rounding (e.g. 1 USD = ₹83.257) to exercise your rule.
- Keep the expense's original amount and base amount clearly named so SQL and UI never confuse them.
- This issue touches many files — consider splitting into PRs: (1) currency catalogue + DB + formatting utils, (2) API conversion & validation, (3) frontend forms & displays.

## Out of scope

- Per-member preferred display currencies or live FX revaluation of old expenses.
- Crypto currencies, historical rate charts, or hedging.
- Changing a group's base currency after expenses exist.
