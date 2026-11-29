# Solution Design — DNSC e-Clearance Hub

## Problem Statement
Students currently carry a paper clearance form across multiple DNSC offices (Registrar, Library, Accounting, Student Affairs). Each office uses a separate system and file format, lines peak before deadlines, students miss Philippine holidays, and lost forms force students to start over.

## Stakeholders
- **Students:** Check one unified clearance status (`CLEARED` or `HOLD`), view the deadline, and obtain a verifiable QR clearance slip from any phone.
- **Office Staff (Library, Accounting, Student Affairs):** Clear or place holds on students for their assigned office and verify QR clearance slips.
- **Registrar / Admin:** Sync the official student masterlist, monitor the audit log, and export masked clearance reports (CSV, JSON, XML).

## Architecture & Data Flow

```text
  [Registrar REST API (JSON)] ──► clients.py ──┐
  [Library Export (XML)]       ──►              │
  [Accounting Export (CSV)]    ──► automate.py  ├──► [SQLite DB] ──► [Flask REST API (app.py)] ──► [PWA Client (static/)]
  [Nager.Date PH Holidays]     ──► clients.py ──┘                        (PBKDF2, RBAC, HMAC)       (Student, Staff, Admin)
```

1. **Ingestion:** `clients.py` pulls the Registrar masterlist (with `503 Retry-After` retries) and PH holidays. `automate.py` + `importers.py` verify HMAC-SHA256 manifests, validate XML/CSV rows against the masterlist, log rejects, archive processed files, and write a daily HOLD summary.
2. **Core Hub (`app.py` + `schema.sql`):** Stores normalized `CLEARED`/`HOLD` records per office in SQLite using parameterized queries, enforces PBKDF2 login and 3-role RBAC (`student`, `staff`, `admin`), records an audit log, and masks student IDs in reports.
3. **Clients (`static/`):** Consumes only the Hub REST API with no direct database access.

## Emerging Technology Justification (R4)
1. **QR Clearance Slip:** Replaces paper signatures with an HMAC-SHA256 signed token rendered as a scannable QR code. Any office can verify authenticity through `/api/clearance/verify` in seconds, preventing forged or tampered slips.
2. **Mobile-Friendly Progressive Web App (PWA):** Provides a single responsive web interface (`manifest.json` + responsive CSS) that students can install or open on any phone browser without app-store friction.

## Digital Transformation Impact
Eliminates physical queuing between offices, surfaces exact hold reasons and holiday-aware deadlines early, and gives the Registrar auditable, format-unified reports in CSV, JSON, and XML.
