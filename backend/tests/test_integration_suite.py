from io import BytesIO
from pathlib import Path
from PIL import Image
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.auth_deps import create_access_token, get_password_hash
from backend.app.core.resilience import CircuitBreaker, CircuitBreakerOpenError, job_queue
from backend.app.database import SessionLocal, ensure_schema_migrations
from backend.app.models import User, Admin


ensure_schema_migrations()
client = TestClient(app)


def _create_test_png_bytes() -> bytes:
    buf = BytesIO()
    img = Image.new("RGB", (120, 90), color=(220, 38, 38))
    img.save(buf, format="PNG")
    return buf.getvalue()


def _ensure_test_users():
    db = SessionLocal()
    try:
        student = db.query(User).filter(User.auid == "TESTSTUDENT01").first()
        if not student:
            student = User(
                name="Test Student",
                auid="TESTSTUDENT01",
                email="teststudent01@acharya.ac.in",
                phone="9876543210",
                department="CSE",
                semester=4,
                section="A",
                role="PARTICIPANT",
                registration_id="AKVNT-TEST-01",
                password_hash=get_password_hash("Test@1234"),
                account_status="ACTIVE",
            )
            db.add(student)
            db.commit()
            db.refresh(student)

        dev_admin = db.query(Admin).filter(Admin.username == "nanu").first()
        if not dev_admin:
            dev_user = User(
                name="Test Developer",
                auid="DEV-NANU",
                email="dev@acharya.ac.in",
                phone="9000000001",
                department="CSE",
                semester=8,
                section="A",
                role="DEVELOPER",
                registration_id="AKVNT-DEV-01",
                password_hash=get_password_hash("nanu@ayush"),
                account_status="ACTIVE",
            )
            db.add(dev_user)
            db.commit()
            db.refresh(dev_user)
            dev_admin = Admin(
                user_id=dev_user.id,
                username="nanu",
                admin_type="DEVELOPER",
                approval_status="APPROVED",
            )
            db.add(dev_admin)
            db.commit()
        else:
            dev_user = db.query(User).filter(User.id == dev_admin.user_id).first()

        return student.id, dev_user.id
    finally:
        db.close()


def test_health_event_ended_and_security_headers():
    res = client.get("/api/health", headers={"Accept-Encoding": "br"})
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["event_ended"] is True
    assert "next_event_name" in data
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert "Content-Security-Policy" in res.headers
    assert "X-Request-ID" in res.headers
    assert "X-Response-Time-Ms" in res.headers


def test_metrics_p95_endpoint():
    # Trigger a couple requests first
    client.get("/api/health")
    res = client.get("/api/metrics")
    assert res.status_code == 200
    data = res.json()
    assert "p95_ms" in data["latency"]
    assert "supabase_storage" in data["circuit_breakers"]
    assert "job_queue" in data


def test_event_ended_blocks_new_registrations():
    res = client.post(
        "/api/registrations",
        json={
            "event_id": "AKV-NT-01",
            "full_name": "Test User",
            "auid": "1AY23CS001",
            "usn": "1AY23CS001",
            "department": "CSE",
            "semester": 4,
            "section": "A",
            "email": "test@acharya.ac.in",
            "phone": "9876543210",
            "gender": "Male",
        },
    )
    assert res.status_code == 403


def test_community_gallery_upload_webp_pagination_like_and_moderation():
    student_id, dev_id = _ensure_test_users()
    student_token = create_access_token({"sub": str(student_id), "role": "PARTICIPANT"})
    dev_token = create_access_token({"sub": str(dev_id), "role": "DEVELOPER"})

    # 1. Unauthenticated upload is rejected
    png_bytes = _create_test_png_bytes()
    unauth = client.post(
        "/api/gallery/upload",
        files={"file": ("test.png", png_bytes, "image/png")},
        data={"title_en": "Unauthorized Photo"},
    )
    assert unauth.status_code == 401

    # 2. Authenticated student upload converts to WebP and is visible to all
    idem_key = f"test-upload-{student_id}"
    up = client.post(
        "/api/gallery/upload",
        headers={
            "Authorization": f"Bearer {student_token}",
            "Idempotency-Key": idem_key,
        },
        files={"file": ("test.png", png_bytes, "image/png")},
        data={"title_en": "Community Memory Test", "desc_en": "Uploaded in integration test"},
    )
    assert up.status_code == 200
    created = up.json()
    assert created["title_en"] == "Community Memory Test"
    assert created["image"].endswith(".webp") or "webp" in created["image"]
    item_id = created["id"]

    # 3. Idempotency replay returns same item without creating duplicate
    replay = client.post(
        "/api/gallery/upload",
        headers={
            "Authorization": f"Bearer {student_token}",
            "Idempotency-Key": idem_key,
        },
        files={"file": ("test.png", png_bytes, "image/png")},
        data={"title_en": "Community Memory Test", "desc_en": "Uploaded in integration test"},
    )
    assert replay.status_code == 200
    assert replay.headers.get("X-Idempotency-Replayed") == "true"
    assert replay.json()["id"] == item_id

    # 4. Paginated gallery returns uploaded item to all users
    pag = client.get("/api/gallery/paginated?limit=10&offset=0&search=Community%20Memory%20Test")
    assert pag.status_code == 200
    pag_data = pag.json()
    assert pag_data["total"] >= 1
    assert any(it["id"] == item_id for it in pag_data["items"])

    # 5. Optimistic like increments likes_count and /api/gallery/likes reflects it live
    like_res = client.post(f"/api/gallery/{item_id}/like")
    assert like_res.status_code == 200
    assert like_res.json()["likes_count"] >= 1
    live_likes = client.get("/api/gallery/likes")
    assert live_likes.status_code == 200
    assert live_likes.json()["likes"][str(item_id)] >= 1

    # 6. Regular student cannot edit or delete
    forbidden_edit = client.put(
        f"/api/gallery/{item_id}",
        headers={"Authorization": f"Bearer {student_token}"},
        json={"title_en": "Hacked Title"},
    )
    assert forbidden_edit.status_code == 403

    # 7. Developer / Superadmin can edit and delete
    dev_edit = client.put(
        f"/api/gallery/{item_id}",
        headers={"Authorization": f"Bearer {dev_token}"},
        json={"title_en": "Moderated Memory Title"},
    )
    assert dev_edit.status_code == 200
    assert dev_edit.json()["title_en"] == "Moderated Memory Title"

    dev_del = client.delete(
        f"/api/gallery/{item_id}",
        headers={"Authorization": f"Bearer {dev_token}"},
    )
    assert dev_del.status_code == 200


def test_circuit_breaker_and_job_queue():
    cb = CircuitBreaker("test_svc", failure_threshold=2, recovery_timeout=60)

    def fail():
        raise RuntimeError("boom")

    for _ in range(2):
        try:
            cb.call(fail)
        except RuntimeError:
            pass

    assert cb.state == "OPEN"
    try:
        cb.call(lambda: "ok")
        assert False, "Expected CircuitBreakerOpenError"
    except CircuitBreakerOpenError:
        pass

    results = []
    job_id = job_queue.enqueue("test_task", lambda: results.append("done"))
    assert isinstance(job_id, str) and len(job_id) > 0


def test_upcoming_events_seed_and_permissions():
    student_id, dev_id = _ensure_test_users()
    student_token = create_access_token({"sub": str(student_id), "role": "PARTICIPANT"})
    dev_token = create_access_token({"sub": str(dev_id), "role": "DEVELOPER"})

    res = client.get("/api/upcoming-events")
    assert res.status_code == 200
    events = res.json()
    titles = [e["title"] for e in events]
    assert "Navodaya-2027" in titles
    assert "Habba-2027" in titles
    assert "Labours day-2027" in titles
    habba = next(e for e in events if e["title"] == "Habba-2027")
    assert habba["external_link"] == "https://acharyahabba.com"
    assert habba["is_updated"] is False

    # Student cannot edit upcoming event
    forbidden = client.put(
        f"/api/upcoming-events/{habba['id']}",
        headers={"Authorization": f"Bearer {student_token}"},
        json={"description": "Hacked"},
    )
    assert forbidden.status_code == 403

    # Developer / Superadmin / Admin can edit upcoming event
    ok = client.put(
        f"/api/upcoming-events/{habba['id']}",
        headers={"Authorization": f"Bearer {dev_token}"},
        json={"description": "Annual Techno-Cultural Fest", "event_date": "April 2027"},
    )
    assert ok.status_code == 200
    assert ok.json()["is_updated"] is True
    assert ok.json()["description"] == "Annual Techno-Cultural Fest"

    # Reset back to un-updated state so initial seed remains clean
    client.put(
        f"/api/upcoming-events/{habba['id']}",
        headers={"Authorization": f"Bearer {dev_token}"},
        json={"description": "", "info": "", "event_date": ""},
    )

