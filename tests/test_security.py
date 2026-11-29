import os
import sqlite3
import pytest

os.environ.setdefault("HUB_SECRET_KEY", "test-secret-key")
os.environ.setdefault("DEV_SEED_PASSWORD", "TestPass123!")

import app as hub


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_path = str(tmp_path / "test_sec.db")
    monkeypatch.setenv("DB_PATH", db_path)
    monkeypatch.setenv("HUB_SECRET_KEY", "test-secret-key")
    monkeypatch.setenv("DEV_SEED_PASSWORD", "TestPass123!")
    hub.init_db(db_path)
    return hub.app.test_client()


def _login(client, username, password="TestPass123!"):
    return client.post("/api/auth/login", json={"username": username, "password": password})


def test_unauthenticated_access_returns_401(client):
    assert client.get("/api/clearance/me").status_code == 401
    assert client.get("/api/admin/audit").status_code == 401


def test_bad_login_returns_401(client):
    res = _login(client, "admin", "WrongPassword!")
    assert res.status_code == 401


def test_wrong_role_returns_403(client):
    student_tok = _login(client, "2023-59928").get_json()["token"]
    assert client.get("/api/admin/audit", headers={"Authorization": f"Bearer {student_tok}"}).status_code == 403
    assert client.get("/api/staff/students", headers={"Authorization": f"Bearer {student_tok}"}).status_code == 403


def test_staff_cannot_update_other_office_403(client):
    lib_tok = _login(client, "staff_lib").get_json()["token"]
    res = client.post(
        "/api/staff/clearance",
        headers={"Authorization": f"Bearer {lib_tok}"},
        json={"student_id": "2023-59928", "office": "Accounting", "status": "CLEARED", "reason": ""},
    )
    assert res.status_code == 403


def test_sql_injection_rejected_on_login_and_search(client):
    sqli = _login(client, "admin' OR '1'='1", "anything")
    assert sqli.status_code == 400

    admin_tok = _login(client, "admin").get_json()["token"]
    search = client.get(
        "/api/staff/students?q=' OR 1=1 --",
        headers={"Authorization": f"Bearer {admin_tok}"},
    )
    assert search.status_code == 200
    assert search.get_json()["students"] == []


def test_invalid_student_id_rejected_400(client):
    admin_tok = _login(client, "admin").get_json()["token"]
    res = client.post(
        "/api/staff/clearance",
        headers={"Authorization": f"Bearer {admin_tok}"},
        json={"student_id": "bad-id", "office": "Library", "status": "CLEARED", "reason": ""},
    )
    assert res.status_code == 400


def test_expired_and_tampered_tokens_rejected_401(client):
    expired = hub.sign_token({"sub": "admin", "role": "admin"}, ttl_seconds=-10)
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401

    assert client.get("/api/clearance/verify?token=tampered.token").status_code == 401
    expired_slip = hub.sign_token({"type": "slip", "student_id": "2023-59928", "overall_status": "CLEARED"}, ttl_seconds=-5)
    assert client.get(f"/api/clearance/verify?token={expired_slip}").status_code == 401


def test_signed_slip_and_masked_reports(client):
    admin_tok = _login(client, "admin").get_json()["token"]
    for office in ("Registrar", "Library", "Accounting", "Student Affairs"):
        res = client.post(
            "/api/staff/clearance",
            headers={"Authorization": f"Bearer {admin_tok}"},
            json={"student_id": "2023-59928", "office": office, "status": "CLEARED", "reason": ""},
        )
        assert res.status_code == 200

    student_tok = _login(client, "2023-59928").get_json()["token"]
    slip = client.get("/api/clearance/slip", headers={"Authorization": f"Bearer {student_tok}"})
    assert slip.status_code == 200
    verified = client.get(f"/api/clearance/verify?token={slip.get_json()['slip_token']}")
    assert verified.status_code == 200 and verified.get_json()["valid"] is True

    for fmt in ("json", "csv", "xml"):
        rep = client.get(f"/api/admin/reports?format={fmt}", headers={"Authorization": f"Bearer {admin_tok}"})
        assert rep.status_code == 200
        assert b"2023-***28" in rep.data
        assert b"2023-59928" not in rep.data
