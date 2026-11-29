# Starter Kit Deliberate Bugs & Anomalies (Track A)

Reference log of the deliberate errors and dirty records in `starter_kit/` (kept untouched as test fixtures) and how the Hub handles each one.

---

## 1. Mock Registrar API (`starter_kit/registrar_mock_api.py` + `registrar_students.json`)
- **401 Unauthorized:** Missing or invalid `X-API-Key` header → handled in `clients.py` (`ExternalAPIError`).
- **400 Bad Request:** Invalid `page` (`< 1`) or `size` outside `1..20` → `clients.py` requests `size=20` and raises `ExternalAPIError` on `400`.
- **404 Not Found:** Unknown student ID → `clients.py` returns `None`.
- **503 Service Unavailable:** Returned on **every 10th request** with `Retry-After: 2` → `clients.py` reads `Retry-After` and retries up to 3 times.
- **LOA Student:** 1 student in `registrar_students.json` has `status: "LOA"` → `app.py` (`_upsert_students`) maps `LOA` to `Registrar = HOLD ("On Leave of Absence (LOA)")`.

---

## 2. Library XML (`starter_kit/drop_folder/library_export_2026-11-20.xml`, 29 borrowers)
Handled in `importers.py` and documented in `docs/mapping_spec.md` (verified by `tests/test_importers.py`):
- Names not in `"LAST, First M."` format → rejected & logged.
- Malformed student numbers → rejected & logged.
- Unknown program code (`BSHM`) → rejected & logged.
- Impossible date (`31/09/2026`) → rejected & logged.
- Negative fines → rejected & logged.
- Duplicate cards for the same student → rejected & logged.
- Borrowers missing from Registrar masterlist → rejected & logged.

---

## 3. Accounting CSV (`starter_kit/drop_folder/accounting_balances_2026-11-20.csv`, 42 rows)
Handled in `importers.py` and documented in `docs/mapping_spec.md` (verified by `tests/test_importers.py`):
- Amounts with thousands separators (`"10,450.50"`) → normalized/validated per mapping spec.
- Empty payment dates → rejected & logged.
- Unknown student not in Registrar masterlist → rejected & logged.
- Corrupted row with non-numeric amount and invalid date → rejected & logged.

---

## 4. Tampered Manifest (`starter_kit/tamper_tests/`)
- `accounting_balances_2026-11-20.csv` has one balance changed to `0.00` after signing.
- `importers.py` and `automate.py` verify the HMAC-SHA256 `.manifest.json` signature and file SHA-256 hash **before** reading any row, rejecting and quarantining the tampered file (verified by `verify_manifest.py` and `tests/test_importers.py`).
