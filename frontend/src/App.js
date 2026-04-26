import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import '@/App.css';
import AuthPage from '@/pages/AuthPage';
import MainApp from '@/pages/MainApp';
import { Toaster } from '@/components/ui/sonner';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Loader2 } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const STORAGE_TOKEN = 'fitgold_token';
const STORAGE_USER = 'fitgold_user_id';

export const AuthContext = React.createContext();

function App() {
  const [token, setToken] = useState(null);
  const [userId, setUserId] = useState(null);
  // bootstrapping = true enquanto restauramos a sessão (evita flash de logout)
  const [bootstrapping, setBootstrapping] = useState(true);

  const applyAuthHeader = (t) => {
    if (t) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${t}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  const logout = useCallback(() => {
    setToken(null);
    setUserId(null);
    try {
      localStorage.removeItem(STORAGE_TOKEN);
      localStorage.removeItem(STORAGE_USER);
    } catch (_) {
      /* storage indisponível */
    }
    applyAuthHeader(null);
  }, []);

  const login = useCallback((newToken, newUserId) => {
    setToken(newToken);
    setUserId(newUserId);
    try {
      localStorage.setItem(STORAGE_TOKEN, newToken);
      localStorage.setItem(STORAGE_USER, newUserId);
    } catch (_) {
      /* storage indisponível */
    }
    applyAuthHeader(newToken);
  }, []);

  // Restaurar sessão no mount: ler localStorage + validar token via /api/profile
  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      try {
        const stored = localStorage.getItem(STORAGE_TOKEN);
        const storedId = localStorage.getItem(STORAGE_USER);
        if (!stored) {
          if (!cancelled) setBootstrapping(false);
          return;
        }
        // Aplica header e valida com o backend
        applyAuthHeader(stored);
        try {
          await axios.get(`${API}/profile`);
          if (!cancelled) {
            setToken(stored);
            setUserId(storedId);
          }
        } catch (err) {
          // token inválido/expirado → limpar
          try {
            localStorage.removeItem(STORAGE_TOKEN);
            localStorage.removeItem(STORAGE_USER);
          } catch (_) {
            /* ignore */
          }
          applyAuthHeader(null);
        }
      } catch (_) {
        /* localStorage bloqueado em modo privado */
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    };
    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  // Listener global: se qualquer request retornar 401, deslogar imediatamente
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error?.response?.status === 401) {
          logout();
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, [logout]);

  // Sincronizar logout entre abas (storage event)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_TOKEN) {
        if (!e.newValue) {
          // outra aba deslogou
          setToken(null);
          setUserId(null);
          applyAuthHeader(null);
        } else if (e.newValue !== token) {
          // outra aba logou
          setToken(e.newValue);
          setUserId(localStorage.getItem(STORAGE_USER));
          applyAuthHeader(e.newValue);
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [token]);

  if (bootstrapping) {
    return (
      <div
        data-testid="auth-bootstrapping"
        className="min-h-[100dvh] w-full flex items-center justify-center bg-[#0B0F14]"
      >
        <Loader2 className="w-8 h-8 text-green-400 animate-spin" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <AuthContext.Provider value={{ token, userId, login, logout }}>
        <div className="App">
          <BrowserRouter>
            <Routes>
              <Route
                path="/auth"
                element={!token ? <AuthPage /> : <Navigate to="/" replace />}
              />
              <Route
                path="/*"
                element={token ? <MainApp /> : <Navigate to="/auth" replace />}
              />
            </Routes>
          </BrowserRouter>
          <Toaster position="top-right" richColors />
        </div>
      </AuthContext.Provider>
    </ErrorBoundary>
  );
}

export default App;
