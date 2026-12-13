import json
import threading
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

import httpx
import pytest

from app.ai import service
from app.ai.copy import fallback_deck
from app.ai.errors import AIError, AIInvalidResponse, AIModelMissing, AITimeout, AIUnavailable
from app.ai.providers import MockProvider, OllamaProvider, get_provider
from app.ai.providers.ollama import extract_json
from app.core.config import Settings
from tests.test_ai_spec_builder import make_req

MODEL = "qwen2.5:1.5b"

GOOD_COPY = {
    "tagline": "Bread with soul",
    "subtitle": "Baked fresh every morning.",
    "about": "We are a family bakery.",
    "cta_text": "Order now",
    "items": [{"title": "Fresh", "text": "Daily."}],
    "products": [{"name": "Loaf", "description": "Crusty."}],
    "faqs": [{"question": "Delivery?", "answer": "Ask us."}],
    "primary_color": "#7c3aed",
    "background_color": "#faf5ff",
}


def chat_reply(content: str, status: int = 200) -> httpx.Response:
    return httpx.Response(status, json={"message": {"role": "assistant", "content": content}})


def ollama(handler, **kw) -> OllamaProvider:
    return OllamaProvider("http://127.0.0.1:11434", MODEL, transport=httpx.MockTransport(handler), **kw)


# --- extract_json -------------------------------------------------------------------------


def test_extract_json_handles_fences_and_chatter():
    assert extract_json('{"a": 1}') == {"a": 1}
    assert extract_json('```json\n{"a": 1}\n```') == {"a": 1}
    assert extract_json('Sure! Here you go: {"a": {"b": 2}} Hope it helps.') == {"a": {"b": 2}}
    for bad in ["", "no json here", "[1, 2]", '{"a": ', "{'single': 'quotes'}"]:
        with pytest.raises(AIInvalidResponse):
            extract_json(bad)


# --- registry / config --------------------------------------------------------------------


def test_get_provider():
    assert isinstance(get_provider("mock"), MockProvider)
    p = get_provider("ollama", Settings(ollama_model="x:1b"))
    assert isinstance(p, OllamaProvider) and p.model == "x:1b"
    with pytest.raises(ValueError):
        get_provider("openai")
    assert get_provider(None, Settings(ai_provider="mock")).name == "mock"


def test_remote_ollama_is_refused_unless_explicitly_allowed():
    for url in ["http://127.0.0.1:11434", "http://localhost:11434", "http://[::1]:11434"]:
        Settings(ollama_base_url=url)
    with pytest.raises(ValueError, match="must point to this machine"):
        Settings(ollama_base_url="http://192.168.1.50:11434")
    with pytest.raises(ValueError):
        Settings(ollama_base_url="http://ollama.example.com")
    Settings(ollama_base_url="http://192.168.1.50:11434", allow_remote_ollama=True)


# --- mock ---------------------------------------------------------------------------------


def test_mock_is_labelled_not_ai():
    p = MockProvider()
    assert p.is_real_ai is False and "not AI" in p.label and p.model is None
    assert p.status().state == "ready"


def test_mock_generates_a_full_valid_site_offline():
    req = make_req()
    spec, warnings = service.generate_website(req, MockProvider())
    assert spec.pages[0].sections[1].content.heading == fallback_deck(req).tagline
    assert not any("AI did not provide" in w for w in warnings)


def test_mock_improve_only_shortens():
    section = {
        "id": "about-1",
        "type": "about",
        "variant": "b",
        "style": {"align": "center"},
        "content": {"heading": "About us", "body": "We bake bread every day. We use real butter and flour from local mills."},
    }
    out, warnings = service.improve_section(section, "make it shorter", MockProvider(), {})
    assert out["content"]["body"] == "We bake bread every day."
    assert out["variant"] == "b" and out["style"]["align"] == "center" and out["id"] == "about-1"
    assert warnings == []

    same, warnings = service.improve_section(section, "make it sound fancier", MockProvider(), {})
    assert same["content"]["body"] == section["content"]["body"]
    assert any("not AI" in w for w in warnings)


# --- ollama: status -----------------------------------------------------------------------


def test_status_ready_and_model_name_matching():
    tags = lambda names: (lambda r: httpx.Response(200, json={"models": [{"name": n} for n in names]}))  # noqa: E731
    assert ollama(tags([MODEL, "llama3:8b"])).status().state == "ready"
    bare = OllamaProvider("http://127.0.0.1:11434", "qwen2.5", transport=httpx.MockTransport(tags(["qwen2.5:latest"])))
    assert bare.status().state == "ready"


def test_status_model_missing_says_how_to_fix():
    st = ollama(lambda r: httpx.Response(200, json={"models": [{"name": "llama3:8b"}]})).status()
    assert st.state == "model_missing" and f"ollama pull {MODEL}" in st.message


def test_status_unreachable_on_real_closed_port():
    st = OllamaProvider("http://127.0.0.1:1", MODEL, timeout=2).status()
    assert st.state == "unavailable" and "ollama serve" in st.message


def test_status_unavailable_on_server_error_or_garbage():
    assert ollama(lambda r: httpx.Response(500)).status().state == "unavailable"
    assert ollama(lambda r: httpx.Response(200, text="<html>")).status().state == "unavailable"


# --- ollama: generation -------------------------------------------------------------------


def test_generate_success_sends_expected_request():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"], seen["body"] = str(request.url), json.loads(request.content)
        return chat_reply(json.dumps(GOOD_COPY))

    spec, warnings = service.generate_website(make_req(colors=""), ollama(handler))
    body = seen["body"]
    assert seen["url"].endswith("/api/chat")
    assert body["model"] == MODEL and body["stream"] is False and body["format"] == "json"
    assert "Sweet Crumb" in body["messages"][1]["content"]
    assert spec.pages[0].sections[1].content.heading == "Bread with soul"
    assert spec.theme.primary == "#7c3aed"  # AI colour used because the user gave none
    assert not any("AI did not provide" in w for w in warnings)


def test_generate_accepts_json_wrapped_in_chatter():
    p = ollama(lambda r: chat_reply("Here you go:\n```json\n" + json.dumps(GOOD_COPY) + "\n```"))
    spec, _ = service.generate_website(make_req(), p)
    assert spec.pages[0].sections[1].content.heading == "Bread with soul"


def test_generate_partial_answer_falls_back_with_warnings():
    p = ollama(lambda r: chat_reply(json.dumps({"tagline": "Only a headline"})))
    spec, warnings = service.generate_website(make_req(), p)
    assert spec.pages[0].sections[1].content.heading == "Only a headline"
    assert any("'about'" in w for w in warnings)


def test_invalid_json_is_retried_once_then_succeeds():
    calls = []

    def handler(request):
        calls.append(1)
        return chat_reply("not json at all" if len(calls) == 1 else json.dumps(GOOD_COPY))

    spec, _ = service.generate_website(make_req(), ollama(handler))
    assert len(calls) == 2 and spec.pages[0].sections[1].content.heading == "Bread with soul"


def test_invalid_json_twice_is_a_clear_error():
    calls = []
    p = ollama(lambda r: (calls.append(1), chat_reply("still not json"))[1])
    with pytest.raises(AIInvalidResponse, match="valid JSON"):
        service.generate_website(make_req(), p)
    assert len(calls) == 2


def test_json_that_is_not_an_object_is_rejected():
    with pytest.raises(AIInvalidResponse):
        service.generate_website(make_req(), ollama(lambda r: chat_reply("[1, 2, 3]")))


def test_model_not_found_404():
    p = ollama(lambda r: httpx.Response(404, json={"error": "model 'qwen2.5:1.5b' not found"}))
    with pytest.raises(AIModelMissing, match="ollama pull"):
        service.generate_website(make_req(), p)


def test_other_http_errors_include_status():
    p = ollama(lambda r: httpx.Response(500, json={"error": "out of memory"}))
    with pytest.raises(AIError, match="500.*out of memory"):
        service.generate_website(make_req(), p)


def test_unexpected_reply_shape():
    for response in [httpx.Response(200, json={"unexpected": True}), httpx.Response(200, text="oops")]:
        with pytest.raises(AIInvalidResponse):
            service.generate_website(make_req(), ollama(lambda r, resp=response: resp))


def test_connection_refused_on_real_closed_port():
    with pytest.raises(AIUnavailable, match="ollama serve"):
        service.generate_website(make_req(), OllamaProvider("http://127.0.0.1:1", MODEL, timeout=2))


class _SlowHandler(BaseHTTPRequestHandler):
    def do_POST(self):  # noqa: N802
        time.sleep(1.5)
        try:
            self.send_response(200)
            self.end_headers()
        except OSError:
            pass

    def log_message(self, *args):  # silence test output
        pass


def test_timeout_against_real_slow_server():
    server = HTTPServer(("127.0.0.1", 0), _SlowHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        p = OllamaProvider(f"http://127.0.0.1:{server.server_port}", MODEL, timeout=0.4)
        started = time.monotonic()
        with pytest.raises(AITimeout, match="too long"):
            service.generate_website(make_req(), p)
        assert time.monotonic() - started < 1.4  # gave up at the timeout, did not wait for the reply
    finally:
        server.shutdown()


# --- ollama: improve section --------------------------------------------------------------

ABOUT = {
    "id": "about-1",
    "type": "about",
    "variant": "c",
    "style": {"padding_y": "lg"},
    "content": {"heading": "About Sweet Crumb", "body": "Old text."},
}


def test_improve_keeps_identity_and_style_even_if_model_tries_to_change_them():
    reply = {"heading": "About us", "body": "New friendlier text.", "id": "evil", "type": "hero", "variant": "a"}
    out, _ = service.improve_section(ABOUT, "friendlier", ollama(lambda r: chat_reply(json.dumps(reply))), {"name": "x"})
    assert out["content"]["body"] == "New friendlier text."
    assert (out["id"], out["type"], out["variant"], out["style"]["padding_y"]) == ("about-1", "about", "c", "lg")


def test_improve_rejects_structure_that_does_not_validate():
    bad_replies = [{"body": "no heading"}, {"heading": "x", "image_url": "javascript:alert(1)"}, {"heading": "h" * 500}]
    for reply in bad_replies:
        with pytest.raises(AIInvalidResponse, match="discarded"):
            service.improve_section(ABOUT, "x", ollama(lambda r, rep=reply: chat_reply(json.dumps(rep))), {})
