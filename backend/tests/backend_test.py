"""Backend API tests for Portuguese AI Fitness Coach"""
import os
import pytest
import requests
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://fitness-ai-41.preview.emergentagent.com').rstrip('/')

TEST_EMAIL = "teste@fitai.com"
TEST_PASSWORD = "teste123"


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def token(api):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Login failed: {r.status_code} {r.text}")
    return r.json()["token"]


@pytest.fixture(scope="session")
def auth(api, token):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json", "Authorization": f"Bearer {token}"})
    return s


# ---- Auth ----
class TestAuth:
    def test_register_new_user(self, api):
        email = f"TEST_{uuid.uuid4().hex[:8]}@fitai.com"
        payload = {
            "email": email, "password": "pass1234", "nome": "Test",
            "altura": 175.0, "peso": 80.0, "idade": 30,
            "tipo_corpo": "mesomorfo", "nivel_atividade": "moderado",
            "objetivo": "perda_peso", "restricoes": ""
        }
        r = api.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and "user_id" in data

    def test_register_duplicate_email(self, api):
        payload = {
            "email": TEST_EMAIL, "password": "x", "nome": "X",
            "altura": 170.0, "peso": 70.0, "idade": 25,
            "tipo_corpo": "mesomorfo", "nivel_atividade": "moderado",
            "objetivo": "manutencao", "restricoes": ""
        }
        r = api.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert r.status_code == 400

    def test_login_success(self, api):
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD})
        assert r.status_code == 200
        assert "token" in r.json()

    def test_login_wrong_password(self, api):
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": TEST_EMAIL, "password": "wrong"})
        assert r.status_code == 401


# ---- Profile ----
class TestProfile:
    def test_get_profile(self, auth):
        r = auth.get(f"{BASE_URL}/api/profile")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == TEST_EMAIL
        assert "nome" in data and "altura" in data and "peso" in data

    def test_get_profile_unauth(self, api):
        r = api.get(f"{BASE_URL}/api/profile")
        assert r.status_code in (401, 403)

    def test_update_profile_persists(self, auth):
        r = auth.put(f"{BASE_URL}/api/profile", json={"nome": "João Silva"})
        assert r.status_code == 200
        g = auth.get(f"{BASE_URL}/api/profile")
        assert g.json()["nome"] == "João Silva"

    def test_update_peso_creates_progress(self, auth):
        before = auth.get(f"{BASE_URL}/api/progress").json()
        r = auth.put(f"{BASE_URL}/api/profile", json={"peso": 79.5})
        assert r.status_code == 200
        after = auth.get(f"{BASE_URL}/api/progress").json()
        assert len(after) >= len(before) + 1
        # restore
        auth.put(f"{BASE_URL}/api/profile", json={"peso": 80.0})


# ---- Progress ----
class TestProgress:
    def test_get_progress(self, auth):
        r = auth.get(f"{BASE_URL}/api/progress")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ---- Chat ----
class TestChat:
    @pytest.mark.parametrize("modo", ["MODO_NUTRICIONISTA", "MODO_TREINADOR", "MODO_MOTIVADOR"])
    def test_chat_modes(self, auth, modo):
        r = auth.post(f"{BASE_URL}/api/chat", json={"modo": modo, "message": "Oi, me dê uma dica curta."}, timeout=90)
        assert r.status_code == 200, f"{modo}: {r.status_code} {r.text[:300]}"
        data = r.json()
        assert data["modo"] == modo
        assert isinstance(data["response"], str) and len(data["response"]) > 0

    def test_chat_history_persists(self, auth):
        r = auth.get(f"{BASE_URL}/api/chat/history", params={"modo": "MODO_NUTRICIONISTA"})
        assert r.status_code == 200
        msgs = r.json()
        assert isinstance(msgs, list)
        assert len(msgs) >= 2  # from previous chat test
        roles = {m["role"] for m in msgs}
        assert "user" in roles and "assistant" in roles

    def test_chat_unauth(self, api):
        r = api.post(f"{BASE_URL}/api/chat", json={"modo": "MODO_MOTIVADOR", "message": "oi"})
        assert r.status_code in (401, 403)
