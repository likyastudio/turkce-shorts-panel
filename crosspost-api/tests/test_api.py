"""Automated tests for Likya Studios Cross-Posting API (DB, OAuth, YouTube, Instagram, status badges)."""
import os
import tempfile
from unittest.mock import patch
from fastapi.testclient import TestClient

os.environ["SQLITE_PATH"] = os.path.join(tempfile.gettempdir(), "test_likya_crosspost.db")
os.environ["DATABASE_URL"] = ""
os.environ["API_SECRET_KEY"] = "test-secret"
os.environ["GCS_BUCKET_NAME"] = "likya-temp-videos"

if os.path.exists(os.environ["SQLITE_PATH"]):
    os.remove(os.environ["SQLITE_PATH"])

from app import db  # noqa: E402
from app.main import app  # noqa: E402

db.init_db()
client = TestClient(app)
HDR = {"X-API-Key": "test-secret"}


def test_health_and_auth():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["ok"] is True
    # Missing API key should be rejected on protected routes
    assert client.get("/api/accounts").status_code == 401
    assert client.get("/api/accounts", headers=HDR).status_code == 200


def test_accounts_crud_and_cross_publish(tmp_path):
    mp4 = tmp_path / "demo.mp4"
    mp4.write_bytes(b"\x00\x00\x00\x18ftypmp42")

    # 1. Connect YT + IG accounts
    yt = client.post("/api/accounts", headers=HDR, json={
        "platform": "YT", "account_name": "Absürt Tarih YT", "external_id": "UC123",
        "access_token": "yt_tok", "refresh_token": "yt_ref"
    }).json()["account"]
    ig = client.post("/api/accounts", headers=HDR, json={
        "platform": "IG", "account_name": "@absurttarih", "external_id": "178414001",
        "access_token": "ig_tok"
    }).json()["account"]

    listed = client.get("/api/accounts", headers=HDR).json()["accounts"]
    assert len(listed) == 2
    assert "access_token" not in listed[0]  # tokens never leaked to frontend!

    # 2. Trigger cross-post with mocked GCS + YouTube + Instagram APIs
    with patch("app.main.upload_to_gcs_and_get_signed_url", return_value="https://storage.googleapis.com/signed/demo.mp4") as m_gcs, \
         patch("app.main.publish_to_youtube", return_value={"platform": "YT", "status": "Yayında", "url": "https://youtube.com/shorts/abc123"}) as m_yt, \
         patch("app.main.publish_to_instagram", return_value={"platform": "IG", "status": "Yayında", "url": "https://www.instagram.com/reel/xyz789/"}) as m_ig:

        res = client.post("/api/publish", headers=HDR, json={
            "video_id": "v1_limon_soyguncusu",
            "local_file_path": str(mp4),
            "title": "Limon Suyu Banka Soyguncusu",
            "description": "1995 gerçek hikâye",
            "account_ids": [yt["id"], ig["id"]],
        })
        assert res.status_code == 200
        assert res.json()["status"] == "Bekliyor"
        assert m_gcs.called and m_yt.called and m_ig.called

    # 3. Verify live per-platform status badges persisted to DB
    st = client.get("/api/publish/status?video_id=v1_limon_soyguncusu", headers=HDR).json()
    badges = {b["platform"]: b for b in st["by_video"]["v1_limon_soyguncusu"]}
    assert badges["YT"]["status"] == "Yayında"
    assert badges["YT"]["platform_post_url"] == "https://youtube.com/shorts/abc123"
    assert badges["IG"]["status"] == "Yayında"
    assert badges["IG"]["platform_post_url"] == "https://www.instagram.com/reel/xyz789/"

    # 4. Verify error badge persistence if one platform fails
    with patch("app.main.upload_to_gcs_and_get_signed_url", return_value="https://storage.googleapis.com/signed/demo.mp4"), \
         patch("app.main.publish_to_instagram", side_effect=RuntimeError("IG token expired")):
        res2 = client.post("/api/publish", headers=HDR, json={
            "video_id": "v2_ev_satan_nine",
            "local_file_path": str(mp4),
            "title": "Evini Satan Nine",
            "description": "Jeanne Calment",
            "account_ids": [ig["id"]],
        })
        assert res2.status_code == 200
    st2 = client.get("/api/publish/status?video_id=v2_ev_satan_nine", headers=HDR).json()
    ig_b = st2["by_video"]["v2_ev_satan_nine"][0]
    assert ig_b["status"] == "Hata"
    assert "IG token expired" in ig_b["error_message"]

    # 5. Delete account works
    assert client.delete(f"/api/accounts/{yt['id']}", headers=HDR).status_code == 200


def test_covers_endpoints():
    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"

    # Missing API key check
    assert client.post("/api/covers/generate", json={"key": "test_k", "prompt": "test"}).status_code == 401

    with patch("app.services.covers.generate_cover_image", return_value=fake_png) as m_gen, \
         patch("app.services.covers.save_cover", return_value="v1_test_cover"):
        r = client.post("/api/covers/generate", headers=HDR, json={
            "key": "v1_test_cover",
            "prompt": "Test cover cartoon prompt",
            "aspect_ratio": "9:16",
        })
        assert r.status_code == 200
        data = r.json()
        assert data["ok"] is True
        assert data["key"] == "v1_test_cover"
        assert "/api/covers/v1_test_cover.png" in data["image_url"]

    # Public stream test
    with patch("app.services.covers.get_cover", return_value=fake_png):
        r_img = client.get("/api/covers/v1_test_cover.png")
        assert r_img.status_code == 200
        assert r_img.headers["content-type"] == "image/png"
        assert r_img.content == fake_png

    # List covers test
    with patch("app.services.covers.list_covers", return_value=["v1_test_cover", "brand_logo"]):
        r_list = client.get("/api/covers", headers=HDR)
        assert r_list.status_code == 200
        assert "v1_test_cover" in r_list.json()["covers"]
        assert "brand_logo" in r_list.json()["covers"]


def test_cover_upload_endpoint():
    import io
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (1080, 1920), (10, 20, 60)).save(buf, format="JPEG")
    jpg = buf.getvalue()

    # Missing API key
    assert client.post("/api/covers/upload", data={"key": "k"}, files={"file": ("kapak.jpg", jpg, "image/jpeg")}).status_code == 401

    # Not an image
    r_bad = client.post("/api/covers/upload", headers=HDR, data={"key": "k"},
                        files={"file": ("kapak.jpg", b"not an image", "image/jpeg")})
    assert r_bad.status_code == 400

    db.create_scheduled_post(
        brand="likyastudios", video_id="036-test-kapak", video_url="https://x/036.mp4",
        title="t", description="d", ig_caption="i", cover_url=None,
        scheduled_at_iso="2030-01-01T03:01:00+00:00",
    )
    saved = {}

    def fake_save(key, data):
        saved["data"] = data
        return "036-test-kapak"

    with patch("app.services.covers.save_cover", side_effect=fake_save), \
         patch("app.services.covers.list_covers", return_value=["036-test-kapak"]):
        r = client.post("/api/covers/upload", headers=HDR, data={"key": "036-test-kapak"},
                        files={"file": ("kapak.jpg", jpg, "image/jpeg")})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["key"] == "036-test-kapak"
    assert (data["width"], data["height"]) == (1080, 1920)
    assert "036-test-kapak" in data["linked_posts"]
    assert saved["data"].startswith(b"\x89PNG")
    post = [p for p in db.list_scheduled_posts() if p["video_id"] == "036-test-kapak"][0]
    assert post["cover_url"].endswith("/api/covers/036-test-kapak.png")


def test_weekly_slots_and_scheduler():
    from datetime import date
    from app.services.scheduler import weekly_slot_for_date

    # Monday -> 06:01, Tuesday -> 06:02 ... Sunday -> 06:07, next Monday -> 06:01
    mon = date(2026, 11, 23)  # Monday
    assert weekly_slot_for_date(mon).strftime("%H:%M") == "06:01"
    assert weekly_slot_for_date(date(2026, 11, 24)).strftime("%H:%M") == "06:02"
    assert weekly_slot_for_date(date(2026, 11, 29)).strftime("%H:%M") == "06:07"
    assert weekly_slot_for_date(date(2026, 11, 30)).strftime("%H:%M") == "06:01"

    # Bulk daily schedule 2 videos
    r_bulk = client.post("/api/schedule/bulk-daily", headers=HDR, json={
        "items": [
            {"video_id": "v1_demo", "video_url": "https://example.com/v1.mp4", "title": "Video 1"},
            {"video_id": "v2_demo", "video_url": "https://example.com/v2.mp4", "title": "Video 2"},
        ]
    })
    assert r_bulk.status_code == 200
    assert r_bulk.json()["created_count"] == 2
    p1, p2 = r_bulk.json()["created"]
    assert p1["scheduled_at"] != p2["scheduled_at"]

    # List schedule
    r_get = client.get("/api/schedule", headers=HDR)
    assert r_get.status_code == 200
    assert len(r_get.json()["posts"]) >= 2

    # Schedule past due item and trigger tick
    past = {"video_id": "v_due", "video_url": "https://example.com/due.mp4", "title": "Due Video",
            "scheduled_at": "2020-01-01T00:00:00+00:00"}
    assert client.post("/api/schedule", headers=HDR, json=past).status_code == 400
    due_id = db.create_scheduled_post("v_due", past["video_url"], "Due Video", "", past["scheduled_at"])["id"]

    with patch("app.main._execute_scheduled_post") as m_exec:
        r_tick = client.post("/api/scheduler/tick", headers=HDR)
        assert r_tick.status_code == 200
        assert due_id in r_tick.json()["triggered_ids"]
        assert m_exec.called

    # Delete scheduled item
    assert client.delete(f"/api/schedule/{p1['id']}", headers=HDR).status_code == 200


def _future(days=5):
    from datetime import datetime, timedelta, timezone
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _post(vid, brand="foodballstv", at=None, ids=None):
    return db.create_scheduled_post(vid, "https://example.com/x.mp4", "T", "D", at or _future(), brand=brand, account_ids=ids)


def test_publish_requires_channels():
    r = client.post("/api/publish", headers=HDR, json={"video_id": "x", "video_url": "https://example.com/x.mp4", "title": "t", "description": ""})
    assert r.status_code == 400


def test_missing_server_key_fails_closed():
    with patch.dict(os.environ, {"API_SECRET_KEY": ""}):
        assert client.get("/api/accounts").status_code == 503


def test_oauth_needs_key_and_signed_state():
    assert client.get("/api/oauth/youtube/start", follow_redirects=False).status_code == 405
    assert client.post("/api/oauth/youtube/start", json={}).status_code == 401
    with patch.dict(os.environ, {"YT_CLIENT_ID": "cid"}):
        bad = client.post("/api/oauth/youtube/start", headers=HDR, json={"redirect_to": "https://evil.example/"})
        assert bad.status_code == 400
        ok = client.post("/api/oauth/youtube/start", headers=HDR, json={"redirect_to": "https://studio.likyastudios.live/", "brand": "foodballstv"})
    from urllib.parse import parse_qs, urlparse
    from app.security import read_state
    state = parse_qs(urlparse(ok.json()["url"]).query)["state"][0]
    assert read_state(state, "YT")["b"] == "foodballstv"
    for s in ("", "https://evil.example/", state[:-1] + ("0" if state[-1] != "0" else "1")):
        assert client.get("/api/oauth/youtube/callback", params={"code": "c", "state": s}, follow_redirects=False).status_code == 400
    c = client.get("/api/oauth/youtube/callback", params={"error": "access_denied", "state": state}, follow_redirects=False)
    assert c.headers["location"].startswith("https://studio.likyastudios.live/#settings?cancelled")


def test_claims_are_exclusive_and_stale_recovers():
    p = _post("claim1", at="2020-01-01T00:00:00+00:00")
    assert db.claim_scheduled_post(p["id"]) is True
    assert db.claim_scheduled_post(p["id"]) is False
    with db.get_conn() as (c, _p, _g):
        c.execute("UPDATE scheduled_posts SET updated_at='2020-01-01' WHERE id=?", (p["id"],))
    assert db.fail_stale_publishing() >= 1
    assert db.get_scheduled_post(p["id"])["status"] == "Hata"
    q = _post("claim2")
    assert db.claim_yt_sync(q["id"]) is True
    assert db.claim_yt_sync(q["id"]) is False
    assert db.claim_scheduled_post(q["id"]) is False  # yükleme sürerken yayınlanmaz


def test_partial_presync_not_uploaded_twice():
    import asyncio
    from app import main
    a = db.upsert_account("YT", "A", "UCA", "t", brand="pmarka")
    b = db.upsert_account("YT", "B", "UCB", "t", brand="pmarka")
    p = _post("partial", brand="pmarka")
    calls = []

    def fake(**kw):
        calls.append(kw)
        if len(calls) == 2:
            raise RuntimeError("kota")
        return {"status": "YT Planlandı", "url": f"https://youtube.com/shorts/{len(calls)}"}

    with patch("app.main.download_video_to_tmp", return_value="/tmp/none.mp4"), patch("app.main.covers_svc.list_covers", return_value=[]), \
         patch("app.main.YT_DAILY_PRESYNC_LIMIT", 999), patch("app.main.publish_to_youtube", side_effect=fake):
        asyncio.run(main._sync_scheduled_post_to_youtube(db.get_scheduled_post(p["id"])))
        row = db.get_scheduled_post(p["id"])
        assert not row["yt_uploaded"] and "kota" in row["error_message"]
        asyncio.run(main._sync_scheduled_post_to_youtube(row))
    assert len(calls) == 3  # 2 + yalnızca başarısız hesap
    assert db.get_scheduled_post(p["id"])["yt_uploaded"]
    assert {a["id"], b["id"]} == db.get_published_account_ids(p)


def test_edit_schedule_and_guards():
    body = {"brand": "foodballstv", "video_id": "edit1", "video_url": "https://example.com/e.mp4", "title": "Eski", "scheduled_at": _future(), "sync_youtube_now": False}
    pid = client.post("/api/schedule", headers=HDR, json=body).json()["post"]["id"]
    assert client.post("/api/schedule", headers=HDR, json=body).status_code == 409
    r = client.patch(f"/api/schedule/{pid}", headers=HDR, json={"title": "Yeni", "ig_caption": "ig", "scheduled_at": "2099-01-02T06:01:00"})
    assert r.status_code == 200 and r.json()["post"]["title"] == "Yeni"
    assert r.json()["post"]["scheduled_at"].startswith("2099-01-02T03:01")  # TR saati -> UTC
    assert client.patch(f"/api/schedule/{pid}", headers=HDR, json={"scheduled_at": "2020-01-01T00:00:00"}).status_code == 400
    db.mark_scheduled_yt_uploaded(pid, "https://youtube.com/shorts/z")
    assert client.patch(f"/api/schedule/{pid}", headers=HDR, json={"title": "Başka"}).status_code == 409
    assert client.patch(f"/api/schedule/{pid}", headers=HDR, json={"title": "Yeni", "ig_caption": "ig2"}).status_code == 200
    assert client.post(f"/api/schedule/{pid}/reschedule", headers=HDR).status_code in (400, 409)
    assert client.delete(f"/api/schedule/{pid}", headers=HDR).json()["yt_video_url"]
    done = _post("done1")
    db.update_scheduled_post(done["id"], "Yayında")
    assert client.post(f"/api/schedule/{done['id']}/run-now", headers=HDR).status_code == 409


def test_media_range(tmp_path):
    os.makedirs("/tmp/uploads/akilalmaz", exist_ok=True)
    with open("/tmp/uploads/akilalmaz/rng.mp4", "wb") as f:
        f.write(b"0123456789")
    u = "/api/media/akilalmaz/rng.mp4"
    assert client.get(u).content == b"0123456789"
    r = client.get(u, headers={"Range": "bytes=2-4"})
    assert r.status_code == 206 and r.content == b"234" and r.headers["content-range"] == "bytes 2-4/10"
    assert client.get(u, headers={"Range": "bytes=-3"}).content == b"789"
    assert client.get(u, headers={"Range": "bytes=50-"}).status_code == 416
    bad = client.post("/api/media/upload", headers=HDR, files={"file": ("a.mp4", b"not a video", "video/mp4")})
    assert bad.status_code == 400


def test_scheduler_oidc():
    env = {"SCHEDULER_SA_EMAIL": "s@x.iam", "PUBLIC_API_BASE": "https://api.example"}
    h = {"Authorization": "Bearer t"}
    v = "google.oauth2.id_token.verify_oauth2_token"
    run = lambda: client.post("/api/scheduler/tick", headers=h).status_code
    with patch("app.main.db.get_due_scheduled_posts", return_value=[]), patch("app.main.db.get_pending_yt_presync_posts", return_value=[]):
        assert run() == 401  # ayar yoksa kapalı
        with patch.dict(os.environ, env):
            assert run() == 401  # sahte token
            with patch(v, return_value={"email": "other@x", "email_verified": True}):
                assert run() == 401
            with patch(v, return_value={"email": "s@x.iam", "email_verified": True}) as m:
                assert run() == 200
                assert m.call_args.kwargs["audience"] == "https://api.example"
            assert client.get("/api/accounts", headers=h).status_code == 401  # yalnız tick


def test_google_login():
    import hashlib
    from urllib.parse import parse_qs, urlparse
    from app import security
    ver = "v" * 43
    ch = hashlib.sha256(ver.encode()).hexdigest()
    body = {"redirect_to": "https://studio.likyastudios.live/", "challenge": ch}
    assert client.post("/api/auth/google/start", json=body).status_code == 503
    with patch.dict(os.environ, {"YT_CLIENT_ID": "cid", "ALLOWED_LOGIN_EMAILS": "Ben@Example.com/iki@example.com"}):
        assert client.post("/api/auth/google/start", json={**body, "redirect_to": "https://evil.example/"}).status_code == 400
        url = client.post("/api/auth/google/start", json=body).json()["url"]
        q = parse_qs(urlparse(url).query)
        assert q["scope"] == ["openid email"]
        state = q["state"][0]

        def back(info, code="c"):
            with patch("app.oauth.requests.post") as rp, patch("google.oauth2.id_token.verify_oauth2_token", return_value=info) as vt:
                rp.return_value.json.return_value = {"id_token": "t"}
                r = client.get("/api/oauth/youtube/callback", params={"code": code, "state": state}, follow_redirects=False)
                assert vt.call_args.kwargs["audience"] == "cid"
            return r.headers["location"].split("#")[1]

        assert back({"email": "yabanci@example.com", "email_verified": True}) == "login_error=denied"
        assert back({"email": "ben@example.com", "email_verified": False}) == "login_error=denied"
        code = back({"email": "BEN@example.com", "email_verified": True}).split("login_code=")[1]
        ex = lambda c, v: client.post("/api/auth/google/exchange", json={"code": c, "verifier": v})
        assert ex(code, "x" * 43).status_code == 401  # başka tarayıcı kullanamaz
        res = ex(code, ver)
        assert res.status_code == 200 and res.json()["email"] == "ben@example.com"
        tok = res.json()["session"]
        get = lambda t: client.get("/api/accounts", headers={"X-Session": t}).status_code
        assert get(tok) == 200
        assert client.post("/api/scheduler/tick", headers={"X-Session": tok}).status_code == 200
        for bad in (code, state, tok[:-1] + ("0" if tok[-1] != "0" else "1"), "x", security.make_token("session", {"m": "yabanci@example.com"}, 60), security.make_token("session", {"m": "ben@example.com"}, -1)):
            assert get(bad) == 401
        assert ex(tok, ver).status_code == 401
        assert ex(security.make_token("login-code", {"m": "ben@example.com", "c": ch}, -1), ver).status_code == 401
        assert client.get("/api/oauth/youtube/callback", params={"error": "access_denied", "state": state}, follow_redirects=False).headers["location"].endswith("#login_error=cancelled")
        assert client.get("/api/oauth/instagram/callback", params={"code": "c", "state": state}, follow_redirects=False).status_code == 400
        assert client.get("/api/accounts", headers=HDR).status_code == 200  # otomasyon anahtarı çalışır
    with patch.dict(os.environ, {"ALLOWED_LOGIN_EMAILS": "iki@example.com"}):
        assert get(tok) == 401  # listeden çıkan hesap hemen kapanır


def test_stale_account_ids_fall_back_to_brand_accounts():
    """Instagram yeniden bağlanınca hesap yeni id alır; eski id'yi taşıyan planlı gönderi
    markanın güncel hesabına düşmeli, 'kanal bulunamadı' hatası vermemeli."""
    from app.main import _resolve_post_accounts
    ig = db.upsert_account("IG", "@stalebrand", "ig-stale-1", "tok", None, None, brand="stalebrand")
    ig_id = ig["id"] if isinstance(ig, dict) else ig
    post = {"brand": "stalebrand", "account_ids": [999999]}
    accs = _resolve_post_accounts(post)
    assert [a["id"] for a in accs] == [ig_id]
    # Geçerli id'ler olduğu gibi kullanılır
    assert [a["id"] for a in _resolve_post_accounts({"brand": "stalebrand", "account_ids": [ig_id]})] == [ig_id]


def test_instagram_is_ai_generated_flag():
    import asyncio
    from unittest.mock import MagicMock
    from app import main
    from app.services.instagram import publish_to_instagram

    # 1. publish_to_instagram sends is_ai_generated="true" only when enabled
    def _mock_ig_calls(is_ai):
        posted = {}
        def fake_post(url, data=None, timeout=30):
            m = MagicMock()
            if url.endswith("/media"):
                posted.update(data or {})
                m.json.return_value = {"id": "cont_1"}
            else:
                m.json.return_value = {"id": "media_1"}
            return m
        fake_get = MagicMock()
        fake_get.return_value.json.side_effect = [
            {"status_code": "FINISHED"},
            {"permalink": "https://www.instagram.com/reel/test/"},
        ]
        with patch("app.services.instagram.requests.post", side_effect=fake_post), \
             patch("app.services.instagram.requests.get", side_effect=fake_get):
            publish_to_instagram(
                video_url="https://example.com/v.mp4",
                caption="cap",
                ig_user_id="123",
                ig_access_token="tok",
                is_ai_generated=is_ai,
                poll_interval_sec=0,
            )
        return posted

    assert _mock_ig_calls(True).get("is_ai_generated") == "true"
    assert "is_ai_generated" not in _mock_ig_calls(False)

    # 2. Schedule defaults: ALL brands default to True, explicit False -> False
    r1 = client.post("/api/schedule", headers=HDR, json={
        "brand": "kadimanadolu", "video_id": "ka_ai_def", "video_url": "https://example.com/a.mp4",
        "title": "KA Default", "scheduled_at": _future(6), "sync_youtube_now": False,
    })
    assert r1.status_code == 200 and r1.json()["post"]["is_ai_generated"] is True
    ka_id = r1.json()["post"]["id"]

    r2 = client.post("/api/schedule", headers=HDR, json={
        "brand": "kadimanadolu", "video_id": "ka_ai_off", "video_url": "https://example.com/b.mp4",
        "title": "KA Off", "scheduled_at": _future(7), "sync_youtube_now": False, "is_ai_generated": False,
    })
    assert r2.status_code == 200 and r2.json()["post"]["is_ai_generated"] is False

    # 3. Other brands (akilalmaz, foodballstv, likyastudios) also default to True, explicit False -> False
    for idx, b in enumerate(("akilalmaz", "foodballstv", "likyastudios"), start=8):
        rb = client.post("/api/schedule", headers=HDR, json={
            "brand": b, "video_id": f"{b}_ai_def", "video_url": f"https://example.com/{b}.mp4",
            "title": f"{b} Default", "scheduled_at": _future(idx), "sync_youtube_now": False,
        })
        assert rb.status_code == 200 and rb.json()["post"]["is_ai_generated"] is True

    r4 = client.post("/api/schedule", headers=HDR, json={
        "brand": "akilalmaz", "video_id": "ak_ai_off", "video_url": "https://example.com/d.mp4",
        "title": "AK Off", "scheduled_at": _future(12), "sync_youtube_now": False, "is_ai_generated": False,
    })
    assert r4.status_code == 200 and r4.json()["post"]["is_ai_generated"] is False

    # Env override IG_AI_LABEL_BRANDS can still restrict defaults when explicitly set
    with patch.dict(os.environ, {"IG_AI_LABEL_BRANDS": "kadimanadolu"}):
        assert db.resolve_is_ai_generated("kadimanadolu", None) is True
        assert db.resolve_is_ai_generated("akilalmaz", None) is False

    # 4. PATCH is_ai_generated allowed even after yt_uploaded=True
    db.mark_scheduled_yt_uploaded(ka_id, "https://youtube.com/shorts/ka1")
    r_patch = client.patch(f"/api/schedule/{ka_id}", headers=HDR, json={"is_ai_generated": False})
    assert r_patch.status_code == 200 and r_patch.json()["post"]["is_ai_generated"] is False
    r_patch2 = client.patch(f"/api/schedule/{ka_id}", headers=HDR, json={"is_ai_generated": True})
    assert r_patch2.status_code == 200 and r_patch2.json()["post"]["is_ai_generated"] is True

    # 5. Legacy NULL row for ANY brand (e.g. akilalmaz) resolves to True and propagates to publish_to_instagram
    ig_acc = db.upsert_account("IG", "@akilalmaz", "ig-ak-ai-test", "tok", None, None, brand="akilalmaz")
    legacy = db.create_scheduled_post(
        brand="akilalmaz", video_id="ak_legacy_null", video_url="https://example.com/leg.mp4",
        title="Legacy AK", description="d", scheduled_at_iso=_future(13), account_ids=[ig_acc["id"]],
    )
    with db.get_conn() as (conn, _p, _g):
        conn.execute("UPDATE scheduled_posts SET is_ai_generated=NULL WHERE id=?", (legacy["id"],))
    loaded = db.get_scheduled_post(legacy["id"])
    assert loaded["is_ai_generated"] is True

    with patch("app.main.download_video_to_tmp", return_value="/tmp/fake_leg.mp4"), \
         patch("app.main.upload_to_gcs_and_get_signed_url", return_value="https://storage.googleapis.com/leg.mp4"), \
         patch("app.main.publish_to_instagram", return_value={"platform": "IG", "status": "Yayında", "url": "https://www.instagram.com/reel/leg/"}) as m_ig:
        asyncio.run(main._execute_scheduled_post(loaded, manual=True))
    assert m_ig.called
    assert m_ig.call_args.kwargs["is_ai_generated"] is True


def test_facebook_oauth_and_reel_publish(tmp_path):
    from unittest.mock import MagicMock
    from urllib.parse import parse_qs, urlparse
    from app.services.facebook import publish_to_facebook_reel

    # 1. Facebook OAuth start uses pages_manage_posts and existing Meta callback URL
    with patch.dict(os.environ, {"META_APP_ID": "mid", "META_APP_SECRET": "msec", "PUBLIC_API_BASE": "https://api.example"}):
        r = client.post("/api/oauth/facebook/start", headers=HDR, json={"redirect_to": "https://studio.likyastudios.live/", "brand": "kadimanadolu"})
        assert r.status_code == 200
        q = parse_qs(urlparse(r.json()["url"]).query)
        assert "pages_manage_posts" in q["scope"][0]
        assert q["redirect_uri"] == ["https://api.example/api/oauth/instagram/callback"]
        state = q["state"][0]

        # 2. Callback imports Pages with never-expiring Page Access Tokens
        def fake_get(url, params=None, timeout=20):
            m = MagicMock()
            if url.endswith("/oauth/access_token"):
                m.json.return_value = {"access_token": "long_user_tok", "expires_in": 5184000}
            elif url.endswith("/me/accounts"):
                m.json.return_value = {"data": [
                    {"id": "pg_ka", "name": "Kadim Anadolu", "access_token": "page_tok_ka"},
                    {"id": "pg_ak", "name": "Akıl Almaz Klipler", "access_token": "page_tok_ak"},
                ]}
            elif url.endswith("/me/businesses"):
                m.json.return_value = {"data": []}
            return m

        with patch("app.oauth.requests.get", side_effect=fake_get):
            cb = client.get("/api/oauth/instagram/callback", params={"code": "fbcode", "state": state}, follow_redirects=False)
        assert cb.status_code == 307
        assert cb.headers["location"].endswith("#settings?connected=FB")

    fb_accs = [a for a in db.list_accounts(include_tokens=True) if a["platform"] == "FB"]
    assert {a["external_id"] for a in fb_accs} >= {"pg_ka", "pg_ak"}
    ka_page = [a for a in fb_accs if a["external_id"] == "pg_ka"][0]
    assert ka_page["access_token"] == "page_tok_ka"
    assert ka_page["expires_at"] is None  # Page token never expires

    # 3. publish_to_facebook_reel executes start -> rupload(file_url) -> finish(is_ai_generated="true")
    calls = []
    def fake_post(url, data=None, headers=None, timeout=30):
        calls.append((url, dict(data or {}), dict(headers or {})))
        m = MagicMock()
        if data and data.get("upload_phase") == "start":
            m.json.return_value = {"video_id": "fbvid_1", "upload_url": "https://rupload.facebook.com/video-upload/fbvid_1"}
        elif "rupload.facebook.com" in url:
            m.json.return_value = {"success": True}
        elif data and data.get("upload_phase") == "finish":
            m.json.return_value = {"success": True, "post_id": "pg_ka_999"}
        return m

    fake_meta = MagicMock()
    fake_meta.return_value.json.return_value = {"permalink_url": "/reel/fbvid_1/"}
    with patch("app.services.facebook.requests.post", side_effect=fake_post), \
         patch("app.services.facebook.requests.get", side_effect=fake_meta):
        out = publish_to_facebook_reel(
            page_id="pg_ka",
            page_access_token="page_tok_ka",
            description="Test FB Reel",
            title="FB Title",
            video_url="https://storage.googleapis.com/demo.mp4",
            is_ai_generated=True,
        )
    assert out["platform"] == "FB" and out["url"] == "https://www.facebook.com/reel/fbvid_1/"
    assert calls[1][2]["file_url"] == "https://storage.googleapis.com/demo.mp4"
    assert calls[2][1]["is_ai_generated"] == "true"

    # 4. End-to-end /api/publish with FB account logs "Yayında"
    mp4 = tmp_path / "fb_demo.mp4"
    mp4.write_bytes(b"\x00\x00\x00\x18ftypmp42")
    with patch("app.main.upload_to_gcs_and_get_signed_url", return_value="https://storage.googleapis.com/signed/fb.mp4"), \
         patch("app.main.publish_to_facebook_reel", return_value={"platform": "FB", "status": "Yayında", "url": "https://www.facebook.com/reel/fbvid_2/"}) as m_fb:
        r_pub = client.post("/api/publish", headers=HDR, json={
            "video_id": "v_fb_test",
            "local_file_path": str(mp4),
            "title": "FB Test",
            "description": "FB Desc",
            "account_ids": [ka_page["id"]],
        })
        assert r_pub.status_code == 200 and m_fb.called
        assert m_fb.call_args.kwargs["is_ai_generated"] is True
    st = client.get("/api/publish/status?video_id=v_fb_test", headers=HDR).json()
    assert st["by_video"]["v_fb_test"][0]["platform"] == "FB"
    assert st["by_video"]["v_fb_test"][0]["status"] == "Yayında"
