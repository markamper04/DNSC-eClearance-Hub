# DNSC e-Clearance Hub

Integrates Registrar (REST API), Library (XML), Accounting (CSV), Student Affairs (web form), and Nager.Date PH Holidays into one clearance hub with role-based access, HMAC-signed manifests/slips, and a mobile-friendly PWA.

## Setup

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
2. Create `.env` from `.env.example` (never commit `.env`):
   ```bash
   cp .env.example .env
   ```

## Environment Variables (`.env.example`)

- `HUB_SECRET_KEY` — Secret key for signing auth tokens and QR clearance slips
- `REGISTRAR_API_URL` — Base URL of the mock Registrar API (`http://127.0.0.1:8001/api/v1`)
- `REGISTRAR_API_KEY` — API key sent in `X-API-Key` header to Registrar API
- `IMPORT_HMAC_KEY` — HMAC key for production drop-folder manifests
- `STARTER_HMAC_KEY` — Demo HMAC key for `starter_kit/drop_folder/`
- `DEADLINE_WORKING_DAYS` — Working days before clearance deadline (default `5`)
- `DB_PATH` — SQLite database file path (default `clearance.db`)
- `DEV_SEED_PASSWORD` — Password used for seeded demo accounts (`admin`, `staff_lib`, `staff_acc`, `staff_osa`, `2023-59928`)

## Run Locally

1. **Mock Registrar API** (Terminal 1):
   ```bash
   python starter_kit/registrar_mock_api.py
   ```
2. **Drop-Folder Automation** (run on demand or scheduled):
   ```bash
   python automate.py
   ```
3. **Hub Server & PWA Client** (Terminal 2):
   ```bash
   python app.py
   ```
   Open `http://127.0.0.1:5000`.

## Scheduled Automation

- **Windows Task Scheduler:** Schedule `run_automate.bat` daily.
- **Linux/macOS cron (daily at 23:00):**
  ```cron
  0 23 * * * cd /path/to/DNSC-eClearance-Hub && python3 automate.py
  ```

## Run Tests

```bash
pytest -v
```
