# Hub REST API Specification

Base URL: `http://127.0.0.1:5000` (or deployed HTTPS origin). Protected endpoints require `Authorization: Bearer <token>`.

| Method | Path | Role | Request | Response & Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | — | `200` `{"status":"ok"}` |
| `POST` | `/api/auth/login` | Public | `{"username":"2023-59928","password":"..."}` | `200` `{"token":"...","user":{...}}`; `400` invalid format; `401` bad credentials |
| `GET` | `/api/auth/me` | Any auth | Bearer token | `200` `{"user":{...}}`; `401` missing/invalid/expired token |
| `GET` | `/api/clearance/me` | `student` | Bearer token | `200` `{"student":{...},"overall_status":"CLEARED\|HOLD","deadline":"YYYY-MM-DD","offices":[...]}`; `403` wrong role; `404` not found |
| `GET` | `/api/clearance/slip` | `student` | Bearer token | `200` `{"student_id":"...","overall_status":"CLEARED","slip_token":"..."}`; `409` still on `HOLD`; `403` wrong role |
| `GET` | `/api/clearance/verify` | Public | Query `?token=<slip_token>` | `200` `{"valid":true,"student_id":"...","overall_status":"CLEARED"}`; `400` missing token; `401` invalid/expired slip |
| `GET` | `/api/staff/students` | `staff`, `admin` | Optional `?q=<search>` | `200` `{"students":[...]}`; `400` query too long; `403` wrong role |
| `POST` | `/api/staff/clearance` | `staff`, `admin` | `{"student_id":"2023-59928","office":"Library","status":"CLEARED\|HOLD","reason":"..."}` | `200` updated record; `400` invalid input; `403` wrong role/office; `404` student not found |
| `POST` | `/api/admin/sync-registrar` | `admin` | Bearer token | `200` `{"synced":40}`; `403` wrong role; `502` Registrar API error |
| `GET` | `/api/admin/audit` | `admin` | Bearer token | `200` `{"audit_log":[...]}`; `403` wrong role |
| `GET` | `/api/admin/reports` | `admin` | Query `?format=csv\|json\|xml` | `200` report with masked student IDs (`2023-***28`); `400` invalid format; `403` wrong role |
