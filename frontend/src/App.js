import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import '@/App.css';
import AuthPage from '@/pages/AuthPage';
import MainApp from '@/pages/MainApp';
import { Toaster } from '@/components/ui/sonner';
import ErrorBoundary from '@/components/ErrorBoundary';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const AuthContext = React.createContext();

function App() {
  // FRESH START: Não persistir token - sempre pedir login
  const [token, setToken] = useState(null);
  const [userId, setUserId] = useState(null);

  // Limpar qualquer dado antigo ao iniciar
  useEffect(() => {
    localStorage.clear();
    sessionStorage.clear();
  }, []);

  const login = (newToken, newUserId) => {
    setToken(newToken);
    setUserId(newUserId);
    // Opcional: usar sessionStorage em vez de localStorage (limpa ao fechar aba)
    sessionStorage.setItem('token', newToken);
    sessionStorage.setItem('userId', newUserId);
  };

  const logout = () => {
    setToken(null);
    setUserId(null);
    sessionStorage.clear();
    localStorage.clear();
  };

  // Configure axios defaults
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  return (
    <ErrorBoundary>
      <AuthContext.Provider value={{ token, userId, login, logout }}>
        <div className="App">
          <BrowserRouter>
            <Routes>
              <Route
                path="/auth"
                element={!token ? <AuthPage /> : <Navigate to="/" />}
              />
              <Route
                path="/*"
                element={token ? <MainApp /> : <Navigate to="/auth" />}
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
