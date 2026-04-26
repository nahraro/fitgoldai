# fitgoldAI - Product Requirements Document

## 1. Original Problem Statement
Aplicativo premium de saúde, nutrição e treino físico com assistente de IA adaptativo ao perfil do usuário (altura, peso, idade, objetivo).

## 2. Core Requirements
- **Chat IA com 3 Modos Ativos**: Nutricionista, Treinador, Motivador — tom/aconselhamento rigorosamente dependente do modo.
- **Respostas Curtas e Diretas**: 5–8 linhas, sem preâmbulo genérico, sem títulos markdown (##).
- **UI Dark Mode Premium**: #0B0F14 background, verde neon (#22C55E/#10B981), estilo Notion/Nike Training Club.
- **Dashboard**: Peso Atual, IMC, Peso Ideal (IMC 21.7), Variação, gráfico de evolução, info pessoal, metas semanais.
- **Mobile 100% Responsivo**: URL única, drawer menu hamburger no mobile, sidebar no desktop.
- **Fresh Start**: Sem auto-load de histórico; cada sessão começa limpa; botão "Resetar Aplicação".
- **Idioma**: Português (PT-BR).

## 3. Tech Stack
- **Frontend**: React SPA (CRA) + TailwindCSS + Shadcn UI + framer-motion (uso restrito) + recharts.
- **Backend**: FastAPI + Motor (MongoDB async).
- **LLM**: Emergent LLM Key (Claude/GPT via emergentintegrations).

## 4. Architecture
```
/app/
├── backend/
│   ├── server.py          # FastAPI + MongoDB + prompts por modo
│   ├── requirements.txt
│   └── .env               # MONGO_URL, DB_NAME, EMERGENT_LLM_KEY
├── frontend/
│   └── src/
│       ├── App.js         # BrowserRouter + AuthContext + ErrorBoundary global
│       ├── components/
│       │   ├── ErrorBoundary.js
│       │   ├── SafeAnimation.js     # wrapper framer-motion SOMENTE p/ cards estáticos
│       │   ├── LoadingState.js
│       │   └── ui/                  # Shadcn components
│       ├── pages/
│       │   ├── AuthPage.js
│       │   ├── MainApp.js           # Layout + sidebar/drawer
│       │   ├── DashboardPage.js
│       │   ├── ChatPage.js          # SEM framer-motion
│       │   └── ProfilePage.js       # SEM framer-motion
│       └── utils/safeFetch.js
```

## 5. Key APIs
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/profile`, `PUT /api/profile`
- `POST /api/chat` (body: `{ modo, message }`)
- `GET /api/progress`, `GET /api/dashboard/data`
- `GET /api/goals/weekly/current`

## 6. Data Models (MongoDB)
- `users`: email, senha_hash, nome, objetivo, peso, altura, idade, imc, peso_ideal, tipo_corpo, nivel_atividade, restricoes
- `chat_messages`: user_id, role, content, modo, timestamp
- `progress_logs`: user_id, peso, date
- `metrics_logs`: user_id, calorias, proteinas, carboidratos, gorduras, date
- `weekly_goals`: user_id, treinos_meta, treinos_completos, week_start

## 7. Implementation Timeline (Changelog)
### Feb 24, 2026 — Stability Hardening (Current Session)
- ✅ Removido completamente framer-motion de ChatPage.js e ProfilePage.js
- ✅ Criado ErrorBoundary global (`/app/frontend/src/components/ErrorBoundary.js`) envolvendo toda App
- ✅ Adicionados fallbacks `|| ''` em todos os renders de texto que podem receber undefined (MainApp, ChatPage, ProfilePage)
- ✅ Chat keys agora usam `crypto.randomUUID()` (zero colisão possível)
- ✅ Chat: render condicional `{msg?.content ? <p>...</p> : null}` em vez de raw text
- ✅ Dashboard: **isAnimationActive={false}** no Recharts `<Line>` (elimina origem real do erro `<Text>` durante unmount)
- ✅ Dashboard: filtro rigoroso no progressData — valida `Number.isFinite`, `new Date().getTime()`, `typeof === 'object'`
- ✅ Testing agent validou: **25+30 trocas rápidas Dashboard↔Chat↔Perfil = 0 erros removeChild, 0 erros `<Text>`, 0 erros no console**
- ✅ Todos os 3 modos de chat funcionando, perfil salva, fresh-start OK

### Feb 24, 2026 — Sistema de Conversas Persistentes (SaaS ChatGPT-style)
- ✅ **Backend**: novas collections `chats` + `chat_messages` com `chat_id`
- ✅ **Endpoints**: POST /api/chats, GET /api/chats, GET /api/chats/{id}/messages, PATCH /api/chats/{id}, DELETE /api/chats/{id} (cascade)
- ✅ **POST /api/chat** atualizado: aceita `chat_id` opcional, cria chat com título auto-gerado se ausente
- ✅ **Ownership**: usuário só acessa próprios chats (404 em cross-user)
- ✅ **Frontend**: ChatPage reescrito com layout 2 colunas (sidebar + main)
- ✅ **ChatSidebar**: lista de conversas, "Novo chat", apagar, highlight ativa, mobile drawer
- ✅ **ModeSelectorPill**: dropdown estilo Gemini integrado ao input — troca de modo NÃO apaga mensagens
- ✅ **Input**: textarea auto-expansível, Enter envia, Shift+Enter nova linha, indicador de digitação
- ✅ **Prompts humanizados**: tom natural ("Bora", "Seguinte", "Faz o seguinte", "Olha só"); usa só primeiro nome no máximo 1x; sem nome completo; sem títulos markdown
- ✅ **Testing agent**: Backend 12/12 pytest green, Frontend 95% (nav entre abas, envio de msg, troca de modo preservando mensagens, recarga ao selecionar chat, mobile drawer)

### Histórico anterior
- ✅ Dashboard: cálculos corretos de IMC, Peso Ideal (IMC 21.7), Variação
- ✅ Fresh Start implementado (localStorage.clear em mount, sessionStorage para token)
- ✅ Mobile drawer + sidebar desktop
- ✅ UI premium dark mode verde neon
- ✅ Chat IA com 3 prompts especializados (Nutricionista/Treinador/Motivador)
- ✅ Respostas curtas e diretas (5-8 linhas)

### Feb 26, 2026 — Persistência de Sessão (Auth Refresh Fix)
- ✅ Removido `localStorage.clear()` no mount (era o "Fresh Start" anterior — agora descontinuado)
- ✅ Token + userId persistidos em `localStorage` (`fitgold_token`, `fitgold_user_id`)
- ✅ Bootstrap de sessão: valida token via `GET /api/profile` antes de renderizar (sem flash de logout)
- ✅ Loading inicial com spinner enquanto restaura (`data-testid="auth-bootstrapping"`)
- ✅ Interceptor axios global para 401 → logout automático se token expirar
- ✅ Sincronização entre abas via `storage` event
- ✅ `Navigate replace` evita voltar pra /auth no botão back
- ✅ **Smoke test 7/7 verde**: F5 mantém logado, refresh dentro do Chat mantém, logout limpa, refresh pós-logout fica em /auth, 0 erros no console

## 8. Backlog (Prioritizado)

### P1 (Próximas)
- **Reset de senha por email** (Resend/SendGrid/dev)
- **Suporte WhatsApp + chat interno**
- **Áudio voz → texto** (OpenAI Whisper via Emergent LLM Key)
- **Streaming de respostas + emojis** nas respostas da IA
- **Gamificação/Badges UI**: streak, metas, evolução
- **Notificações/Lembretes** (toasts)

### P2 (Futuro)
- Refatorar `server.py` em módulos `/app/backend/routes/` e `/app/backend/models/`
- Testes pytest em `/app/backend/tests/` para regressão contínua
- Otimização do Chat: histórico opcional via toggle de configuração
- Export de dados do usuário (PDF/CSV)

## 9. Critical Constraints
- **ANIMATION BAN**: NUNCA adicionar framer-motion em ChatPage.js ou ProfilePage.js. Apenas `SafeAnimation` em cards estáticos do Dashboard.
- **FRESH START**: NÃO auto-carregar histórico de chat; é intencional.
- **KEYS**: .map() deve usar `item.id` sempre, nunca `index`.
- **Todo texto visível**: fallback `|| ''` ou guard `if (!data) return null`.

## 10. Integrations
- **Emergent LLM Key**: para todos os 3 modos de chat IA (emergentintegrations library).
