"""Backend tests for persistent chats + messages (iteration 3).

Covers:
- POST /api/chat with/without chat_id (create + append)
- chat_messages persistence with correct chat_id
- GET /api/chats list ordering
- GET /api/chats/{chat_id}/messages chronological
- PATCH /api/chats/{chat_id} rename
- DELETE /api/chats/{chat_id} cascades messages
- Ownership: 404 for foreign chats
- Natural tone & no full name in AI response
"""
import os
import re
import time
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://fitness-ai-41.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

PRIMARY_EMAIL = "teste@fitai.com"
PRIMARY_PASS = "teste123"


@pytest.fixture(scope="module")
def primary_token():
    r = requests.post(f"{API}/auth/login", json={"email": PRIMARY_EMAIL, "password": PRIMARY_PASS}, timeout=20)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def secondary_token():
    # create a secondary user to test ownership
    email = f"TEST_owner_{int(time.time())}@fitai.com"
    payload = {
        "email": email, "password": "abc12345", "nome": "Maria Teste",
        "altura": 165.0, "peso": 60.0, "idade": 28, "tipo_corpo": "ectomorfo",
        "nivel_atividade": "leve", "objetivo": "manutencao", "restricoes": ""
    }
    r = requests.post(f"{API}/auth/register", json=payload, timeout=20)
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    return r.json()["token"]


def _h(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# -------------- /api/chat create + append ----------------
class TestChatEndpoint:
    def test_post_chat_without_chat_id_creates_new(self, primary_token):
        r = requests.post(f"{API}/chat", json={
            "modo": "MODO_NUTRICIONISTA",
            "message": "TEST_iter3 ola bora comer bem hoje"
        }, headers=_h(primary_token), timeout=90)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "response" in data and isinstance(data["response"], str) and len(data["response"]) > 0
        assert data.get("chat_id")
        assert data.get("title"), "novo chat deve retornar title auto-gerado"
        pytest.chat_id_new = data["chat_id"]
        pytest.first_response = data["response"]

    def test_post_chat_with_chat_id_appends(self, primary_token):
        chat_id = pytest.chat_id_new
        r = requests.post(f"{API}/chat", json={
            "modo": "MODO_TREINADOR",
            "message": "TEST_iter3 segunda mensagem bora treinar",
            "chat_id": chat_id
        }, headers=_h(primary_token), timeout=90)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["chat_id"] == chat_id, "deve manter mesmo chat_id"
        # title None em appends subsequentes
        assert data.get("title") in (None, ""), f"title inesperado em append: {data.get('title')}"

    def test_messages_persisted_in_chat(self, primary_token):
        chat_id = pytest.chat_id_new
        r = requests.get(f"{API}/chats/{chat_id}/messages", headers=_h(primary_token), timeout=20)
        assert r.status_code == 200
        msgs = r.json()
        # Devem existir pelo menos 4 mensagens (2 user + 2 assistant)
        assert len(msgs) >= 4, f"esperava >=4 msgs, veio {len(msgs)}"
        roles = [m["role"] for m in msgs]
        assert roles.count("user") >= 2 and roles.count("assistant") >= 2
        # chronological order
        timestamps = [m["timestamp"] for m in msgs]
        assert timestamps == sorted(timestamps), "msgs devem estar em ordem cronológica"
        # all have correct chat_id
        for m in msgs:
            assert m["chat_id"] == chat_id


# -------------- Natural tone & name sanitisation --------------
class TestNaturalTone:
    def test_response_does_not_use_full_name(self, primary_token):
        # Force a message likely to use greeting
        r = requests.post(f"{API}/chat", json={
            "modo": "MODO_MOTIVADOR",
            "message": "TEST_iter3 me da um gas rapido"
        }, headers=_h(primary_token), timeout=90)
        assert r.status_code == 200
        text = r.json()["response"]
        # Full name "João Silva" must NOT appear
        assert "João Silva" not in text, f"Resposta contem nome completo: {text}"
        # First name "João" at most 1 vez (ideal: nenhuma)
        count_joao = len(re.findall(r"\bJoão\b", text))
        assert count_joao <= 1, f"Primeiro nome usado mais de 1 vez ({count_joao}): {text}"
        pytest.motivador_text = text

    def test_response_has_natural_tone_signals(self, primary_token):
        # aggregate a few recent responses to check for natural expressions
        candidates = [
            pytest.first_response if hasattr(pytest, "first_response") else "",
            pytest.motivador_text if hasattr(pytest, "motivador_text") else ""
        ]
        joined = " ".join(candidates).lower()
        natural_markers = ["bora", "seguinte", "faz o seguinte", "pega", "olha só", "olha so", "vai lá", "vai la", "partiu"]
        hits = [w for w in natural_markers if w in joined]
        # be lenient: at least one marker em duas respostas combinadas
        assert len(hits) >= 1, f"Tom natural não detectado em: {joined[:400]}"


# -------------- /api/chats CRUD --------------
class TestChatsCRUD:
    def test_list_chats_ordered_desc(self, primary_token):
        r = requests.get(f"{API}/chats", headers=_h(primary_token), timeout=20)
        assert r.status_code == 200
        chats = r.json()
        assert isinstance(chats, list)
        assert any(c["id"] == pytest.chat_id_new for c in chats), "chat criado nao apareceu na lista"
        updated = [c["updated_at"] for c in chats]
        assert updated == sorted(updated, reverse=True), "lista deve estar em desc por updated_at"

    def test_patch_chat_rename(self, primary_token):
        chat_id = pytest.chat_id_new
        new_title = "TEST_iter3 renomeado"
        r = requests.patch(f"{API}/chats/{chat_id}", json={"title": new_title},
                           headers=_h(primary_token), timeout=20)
        assert r.status_code == 200, r.text
        assert r.json()["title"] == new_title
        # verify via list
        r2 = requests.get(f"{API}/chats", headers=_h(primary_token), timeout=20)
        found = next((c for c in r2.json() if c["id"] == chat_id), None)
        assert found and found["title"] == new_title

    def test_delete_chat_cascades_messages(self, primary_token):
        # create fresh chat to delete (avoid breaking other tests)
        r = requests.post(f"{API}/chat", json={
            "modo": "MODO_NUTRICIONISTA",
            "message": "TEST_iter3 chat para apagar"
        }, headers=_h(primary_token), timeout=90)
        assert r.status_code == 200
        del_chat_id = r.json()["chat_id"]

        r2 = requests.delete(f"{API}/chats/{del_chat_id}", headers=_h(primary_token), timeout=20)
        assert r2.status_code == 200

        # getting messages should 404
        r3 = requests.get(f"{API}/chats/{del_chat_id}/messages", headers=_h(primary_token), timeout=20)
        assert r3.status_code == 404


# -------------- Ownership --------------
class TestOwnership:
    def test_foreign_user_cannot_access_chat(self, primary_token, secondary_token):
        chat_id = pytest.chat_id_new
        r = requests.get(f"{API}/chats/{chat_id}/messages", headers=_h(secondary_token), timeout=20)
        assert r.status_code == 404

    def test_foreign_user_cannot_post_on_chat(self, primary_token, secondary_token):
        chat_id = pytest.chat_id_new
        r = requests.post(f"{API}/chat", json={
            "modo": "MODO_NUTRICIONISTA",
            "message": "tentativa invasao",
            "chat_id": chat_id
        }, headers=_h(secondary_token), timeout=60)
        assert r.status_code == 404

    def test_foreign_user_cannot_delete(self, primary_token, secondary_token):
        chat_id = pytest.chat_id_new
        r = requests.delete(f"{API}/chats/{chat_id}", headers=_h(secondary_token), timeout=20)
        assert r.status_code == 404


# -------------- Cleanup --------------
def test_zz_cleanup(primary_token):
    # best-effort clean any TEST_iter3 chats
    r = requests.get(f"{API}/chats", headers=_h(primary_token), timeout=20)
    if r.status_code == 200:
        for c in r.json():
            if "TEST_iter3" in (c.get("title") or ""):
                requests.delete(f"{API}/chats/{c['id']}", headers=_h(primary_token), timeout=20)
    # also clean main chat
    if hasattr(pytest, "chat_id_new"):
        requests.delete(f"{API}/chats/{pytest.chat_id_new}", headers=_h(primary_token), timeout=20)
