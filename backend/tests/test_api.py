from datetime import date
from io import BytesIO
from uuid import uuid4

import httpx
import pytest
from pydantic import SecretStr
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from app.analysis import skills
from app.auth import COOKIE
from app.database import settings

credentials = {"email": "student@example.com", "password": "test phrase 2026"}
job = {
    "role": "Junior developer",
    "company": "Acme",
    "status": "Applied",
    "applied": date.today().isoformat(),
    "score": 70,
}
description = {
    "role": "Backend engineer",
    "description": "Use Python and Django with SQL, Docker and Git.",
    "company": "Acme",
}


def file_bytes():
    pdf = PdfWriter()
    page = pdf.add_blank_page(500, 500)
    font = DictionaryObject(
        {
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        }
    )
    page[NameObject("/Resources")] = DictionaryObject(
        {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})}
    )
    stream = DecodedStreamObject()
    stream.set_data(
        b"BT /F1 12 Tf 30 400 Td (Student resume with Python SQL and Git skills) Tj ET"
    )
    page[NameObject("/Contents")] = pdf._add_object(stream)
    out = BytesIO()
    pdf.write(out)
    return out.getvalue()


def register(client, email=credentials["email"]):
    result = client.post(
        "/api/auth/register", json={**credentials, "name": "Alex", "email": email}
    )
    assert result.status_code == 201, result.text
    assert "HttpOnly" in result.headers["set-cookie"]
    assert "password" not in result.text


@pytest.fixture()
def signed(client):
    register(client)
    return client


def test_authentication(client):
    assert client.get("/api/workspace").status_code == 401
    register(client)
    old = client.cookies.get(COOKIE)
    assert client.post("/api/auth/logout").status_code == 204
    assert (
        client.get("/api/workspace", headers={"Cookie": f"{COOKIE}={old}"}).status_code
        == 401
    )
    assert (
        client.post(
            "/api/auth/login", json={**credentials, "password": "incorrect password"}
        ).status_code
        == 401
    )
    assert client.post("/api/auth/login", json=credentials).status_code == 200
    assert client.delete("/api/auth/account").status_code == 204
    assert client.post("/api/auth/login", json=credentials).status_code == 401


def test_invalid(client):
    assert (
        client.post("/api/auth/register", json={"password": "short"}).status_code == 422
    )
    assert (
        client.post(
            "/api/auth/login", json=credentials, headers={"X-CareerPilot": "0"}
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/auth/login",
            json=credentials,
            headers={"Sec-Fetch-Site": "cross-site"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/auth/login", json={**credentials, "extra": "field"}
        ).status_code
        == 422
    )
    assert (
        client.get("/api/workspace", headers={"Cookie": f"{COOKIE}=fake"}).status_code
        == 401
    )


def test_duplicate(signed):
    assert (
        signed.post(
            "/api/auth/register",
            json={**credentials, "email": credentials["email"].upper(), "name": "B"},
        ).status_code
        == 409
    )


@pytest.mark.parametrize(
    "patch",
    [
        {"status": "Made up"},
        {"score": 101},
        {"score": True},
        {"company": "   "},
        {"owner": str(uuid4())},
        {"applied": "bad date"},
        {"status": "Interview", "interview": "2026-01-01T11:00:00"},
    ],
)
def test_bad_jobs(signed, patch):
    assert signed.post("/api/jobs", json={**job, **patch}).status_code == 422


def test_track(signed):
    item = signed.post("/api/jobs", json=job)
    assert item.status_code == 201
    path = "/api/jobs/" + item.json()["id"]
    when = date.today().isoformat() + "T12:00:00+05:30"
    changed = signed.put(path, json={**job, "status": "Interview", "interview": when})
    assert changed.status_code == 200
    assert "06:30" in signed.get("/api/workspace").json()["jobs"][0]["interview"]
    assert signed.delete(path).status_code == 204
    assert signed.get("/api/workspace").json()["jobs"] == []


def test_private(signed):
    path = "/api/jobs/" + signed.post("/api/jobs", json=job).json()["id"]
    assert (
        signed.post(
            "/api/resume", files={"file": ("cv.pdf", file_bytes(), "application/pdf")}
        ).status_code
        == 200
    )
    assert signed.post("/api/analysis", json=description).status_code == 200
    signed.cookies.clear()
    register(signed, "another@example.com")
    state = signed.get("/api/workspace").json()
    assert state["resume"] is None and state["analysis"] is None and state["jobs"] == []
    assert signed.put(path, json=job).status_code == 404
    assert signed.delete(path).status_code == 404


def test_pdf_match_and_progress(signed):
    res = signed.post(
        "/api/resume", files={"file": ("cv.pdf", file_bytes(), "application/pdf")}
    )
    assert res.status_code == 200, res.text
    assert "Student resume" in res.json()["text"]
    report = signed.post("/api/analysis", json=description).json()
    assert report["score"] == 60
    assert set(report["missing"]) == {"Django", "Docker"}
    assert report["source"] == "local"
    patch = {"report_id": report["id"], "completed": [0, 1]}
    assert signed.put("/api/analysis/progress", json=patch).json()["completed"] == [
        0,
        1,
    ]
    assert (
        signed.put(
            "/api/analysis/progress", json={**patch, "completed": [99]}
        ).status_code
        == 422
    )
    assert signed.delete("/api/resume").status_code == 204
    assert signed.put("/api/analysis/progress", json=patch).status_code == 409
    assert signed.get("/api/workspace").json()["analysis"] is None


@pytest.mark.parametrize(
    ("data", "code"),
    [(b"not pdf", 415), (b"%PDF-broken", 422), (b"x" * (5 * 1024**2 + 1), 413)],
)
def test_pdf_validation(signed, data, code):
    assert (
        signed.post(
            "/api/resume", files={"file": ("doc.pdf", data, "application/pdf")}
        ).status_code
        == code
    )


def test_skills():
    assert set(skills("JS / React.js, PostgreSQL, CPP and JavaScript")) == {
        "JavaScript",
        "React",
        "PostgreSQL",
        "C++",
    }
    assert not skills("adjustment githubber outgoing")


def test_no_score_without_evidence(signed):
    result = signed.post("/api/analysis", json=description).json()
    assert result["score"] is None and result["questions"]
    assert (
        signed.post(
            "/api/analysis", json={**description, "description": "hi"}
        ).status_code
        == 422
    )


@pytest.mark.parametrize("case", ["success", "timeout", "invalid"])
def test_generation(signed, monkeypatch, case):
    monkeypatch.setattr(settings, "groq_api_key", SecretStr("test-key"))
    assert (
        signed.post(
            "/api/resume", files={"file": ("cv.pdf", file_bytes(), "application/pdf")}
        ).status_code
        == 200
    )
    import json

    def vendor(url, **kwargs):
        assert "Student resume" not in str(kwargs["json"])
        assert "Django" in str(kwargs["json"])
        if case == "timeout":
            raise httpx.ReadTimeout("offline")
        body = {
            "questions": [
                {
                    "question": "Describe your Django project.",
                    "hint": "Explain a concrete trade-off.",
                }
            ]
            * 3,
            "roadmap": [{"title": "Project", "task": "Design and test an API."}] * 2,
        }
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(body) if case == "success" else "{}"
                        }
                    }
                ]
            },
        )

    monkeypatch.setattr(httpx, "post", vendor)
    res = signed.post("/api/analysis", json={**description, "use_ai": True})
    assert res.json()["source"] == ("groq" if case == "success" else "fallback")
    assert res.json()["score"] == 60
    assert "test-key" not in res.text


def test_persistence_through_new_session(signed):
    created = signed.post("/api/jobs", json=job).json()
    assert (
        signed.post(
            "/api/resume",
            files={"file": ("student.pdf", file_bytes(), "application/pdf")},
        ).status_code
        == 200
    )
    report = signed.post("/api/analysis", json=description).json()
    assert (
        signed.put(
            "/api/analysis/progress", json={"report_id": report["id"], "completed": [1]}
        ).status_code
        == 200
    )
    assert signed.post("/api/auth/logout").status_code == 204
    assert signed.post("/api/auth/login", json=credentials).status_code == 200
    response = signed.get("/api/workspace")
    assert response.headers["Cache-Control"] == "no-store"
    restored = response.json()
    assert restored["jobs"] == [created]
    assert restored["resume"]["filename"] == "student.pdf"
    assert restored["analysis"]["completed"] == [1]
    assert restored["analysis"]["score"] == 60
    assert signed.delete("/api/analysis").status_code == 204
    assert signed.get("/api/workspace").json()["analysis"] is None


def test_private_by_default(signed, monkeypatch):
    monkeypatch.setattr(settings, "groq_api_key", SecretStr("mock"))

    def blocked(*args, **kwargs):
        raise AssertionError("Unexpected external request without consent")

    monkeypatch.setattr(httpx, "post", blocked)
    assert signed.post("/api/analysis", json=description).json()["source"] == "local"
    assert (
        signed.post("/api/analysis", json={**description, "use_ai": "true"}).status_code
        == 422
    )


def test_auth_rate_limit(client):
    for _ in range(20):
        assert client.post("/api/auth/login", json={}).status_code == 422
    response = client.post("/api/auth/login", json=credentials)
    assert response.status_code == 429
    assert response.headers["Retry-After"] == "60"


def test_request_size(client):
    assert (
        client.post("/api/auth/register", json={"email": "a" * 100001}).status_code
        == 413
    )
