"""Run with: python -m pytest test_api.py   (needs pytest and httpx; no network calls)"""
import base64
import os
import time
from types import SimpleNamespace

os.environ.update(
    MITRA_MASTER_KEY=base64.b64encode(b"k" * 32).decode(),
    GEMINI_API_KEY="",
    FIREBASE_SERVICE_ACCOUNT_B64="",
    ALLOWED_ORIGINS="https://mitra.example",
    REQUIRE_CHAT_AUTH="false",
    TRUST_PROXY_HEADERS="true",
    ENABLE_DOCS="false",
)

import pytest
from fastapi.testclient import TestClient

import main

api = TestClient(main.app)


class FakeGemini:
    def __init__(self):
        self.calls = []
        self.aio = SimpleNamespace(models=self)

    async def generate_content_stream(self, **kwargs):
        self.calls.append(kwargs)

        async def chunks():
            yield SimpleNamespace(text="hey", candidates=[])

        return chunks()


@pytest.fixture(autouse=True)
def model(monkeypatch):
    fake = FakeGemini()
    monkeypatch.setattr(main, "client", fake)
    main._hits.clear()
    main._caller_daily.clear()
    main._day_state[1] = 0
    return fake


@pytest.fixture
def firebase(monkeypatch):
    def verify(token):
        if not token.startswith("good-"):
            raise ValueError("bad token")
        return {"uid": token.removeprefix("good-")}

    monkeypatch.setattr(main.firebase_admin, "_apps", {"app": object()})
    monkeypatch.setattr(main.firebase_auth, "verify_id_token", verify)


def say(text, **headers):
    return api.post("/chat", json={"messages": [{"role": "user", "content": text}]}, headers=headers)


def test_normal_message_reaches_model(model):
    assert say("hi").text == "hey"
    assert len(model.calls) == 1


def test_crisis_reply_survives_every_block(monkeypatch, model):
    monkeypatch.setattr(main, "RATE_LIMIT", 0)
    monkeypatch.setattr(main, "rate_limited", lambda *a: True)
    monkeypatch.setattr(main, "REQUIRE_CHAT_AUTH", True)
    monkeypatch.setattr(main, "client", None)
    monkeypatch.setattr(main, "MAX_DAILY_MSGS", 0)
    response = say("i want to die")
    assert response.status_code == 200 and "14416" in response.text
    assert not model.calls


def test_rate_limit_is_per_visitor():
    for _ in range(main.RATE_LIMIT):
        assert say("hi", **{"cf-connecting-ip": "1.1.1.1"}).status_code == 200
    assert say("hi", **{"cf-connecting-ip": "1.1.1.1"}).status_code == 429
    assert say("hi", **{"cf-connecting-ip": "2.2.2.2"}).status_code == 200


def test_accounts_on_one_network_have_separate_limits(firebase):
    for _ in range(main.RATE_LIMIT):
        assert say("hi", authorization="Bearer good-a").status_code == 200
    assert say("hi", authorization="Bearer good-a").status_code == 429
    assert say("hi", authorization="Bearer good-b").status_code == 200


def test_auth_can_be_required(monkeypatch, firebase):
    monkeypatch.setattr(main, "REQUIRE_CHAT_AUTH", True)
    assert say("hi").status_code == 401
    assert say("hi", authorization="Bearer forged").status_code == 401
    assert say("hi", authorization="Bearer good-a").status_code == 200


def test_daily_cap_stops_model_calls(monkeypatch, model):
    monkeypatch.setattr(main, "PER_IP_DAILY", 1)
    say("hi")
    say("hi")
    assert len(model.calls) == 1


def test_only_recent_history_is_sent_and_trimmed(model):
    messages = [{"role": "user", "content": "x" * 9000}] * 50
    api.post("/chat", json={"messages": messages})
    contents = model.calls[0]["contents"]
    assert len(contents) == main.MAX_HISTORY
    assert len(contents[0].parts[0].text) == main.MAX_MESSAGE_CHARS


def test_oversized_and_empty_bodies_are_rejected():
    response = api.post(
        "/chat", content=b"x" * (main.MAX_BODY_BYTES + 1), headers={"origin": "https://mitra.example"}
    )
    assert response.status_code == 413
    assert response.headers["access-control-allow-origin"] == "https://mitra.example"
    assert say("   ").status_code == 400


def test_crisis_check_is_fast_on_huge_input():
    start = time.time()
    main.is_crisis("bina jee " * 100_000 + "wrote letters " * 5_000)
    main.is_crisis("a " * 450_000)
    assert time.time() - start < 5


def test_session_key(firebase):
    assert api.get("/session-key").status_code == 401
    assert api.get("/session-key", headers={"authorization": "Bearer forged"}).status_code == 401
    a = api.get("/session-key", headers={"authorization": "Bearer good-a"})
    b = api.get("/session-key", headers={"authorization": "Bearer good-b"})
    assert len(base64.b64decode(a.json()["key"])) == 32
    assert a.json() != b.json()
    assert a.headers["cache-control"] == "no-store"


def test_session_key_without_firebase_is_unavailable():
    assert api.get("/session-key", headers={"authorization": "Bearer x"}).status_code == 503


def test_nothing_internal_is_exposed():
    assert api.get("/health").json() == {"ok": True, "status": "ok"}
    assert api.get("/docs").status_code == 404
    assert api.get("/openapi.json").status_code == 404
    denied = api.get("/health", headers={"origin": "https://evil.example"})
    assert "access-control-allow-origin" not in denied.headers
