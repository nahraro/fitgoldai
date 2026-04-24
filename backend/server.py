from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = 'HS256'

# ============= MODELS =============

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    nome: str
    altura: float  # em cm
    peso: float  # em kg
    idade: int
    tipo_corpo: str  # ectomorfo, mesomorfo, endomorfo
    nivel_atividade: str  # sedentario, leve, moderado, intenso
    objetivo: str  # perda_peso, ganho_massa, manutencao
    restricoes: str = ""  # alergias, restrições alimentares

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    nome: str
    altura: float
    peso: float
    idade: int
    tipo_corpo: str
    nivel_atividade: str
    objetivo: str
    restricoes: str

class UserProfileUpdate(BaseModel):
    nome: Optional[str] = None
    altura: Optional[float] = None
    peso: Optional[float] = None
    idade: Optional[int] = None
    tipo_corpo: Optional[str] = None
    nivel_atividade: Optional[str] = None
    objetivo: Optional[str] = None
    restricoes: Optional[str] = None

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    chat_id: str = ""
    modo: str  # MODO_NUTRICIONISTA, MODO_TREINADOR, MODO_MOTIVADOR
    role: str  # user ou assistant
    content: str
    timestamp: str

class ChatRequest(BaseModel):
    modo: str
    message: str
    chat_id: Optional[str] = None  # se None, cria novo chat

class ChatResponse(BaseModel):
    response: str
    modo: str
    chat_id: str
    title: Optional[str] = None

class Chat(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    last_modo: str
    created_at: str
    updated_at: str

class ChatCreate(BaseModel):
    title: Optional[str] = None
    modo: Optional[str] = "MODO_NUTRICIONISTA"

class ChatUpdate(BaseModel):
    title: str

class ProgressLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    peso: float
    data: str

class ProgressLogCreate(BaseModel):
    peso: float

class NutritionLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    data: str
    calorias: float
    proteinas: float
    carboidratos: float
    gorduras: float

class NutritionLogCreate(BaseModel):
    calorias: float
    proteinas: float
    carboidratos: float
    gorduras: float

class WeeklyGoal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    week_start: str
    treinos_meta: int
    treinos_completos: int
    alimentacao_meta: int  # dias de alimentação dentro da meta
    alimentacao_completos: int
    ativo: bool

class WeeklyGoalCreate(BaseModel):
    treinos_meta: int
    alimentacao_meta: int

class Badge(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    tipo: str  # sequencia_dias, meta_atingida, evolucao_peso
    nome: str
    descricao: str
    data_conquista: str
    icone: str

# ============= AUTH HELPERS =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=401, detail="Token inválido")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

# ============= ENDPOINTS =============

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    user_id = str(uuid.uuid4())
    hashed_pw = hash_password(user_data.password)
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hashed_pw,
        "nome": user_data.nome,
        "altura": user_data.altura,
        "peso": user_data.peso,
        "idade": user_data.idade,
        "tipo_corpo": user_data.tipo_corpo,
        "nivel_atividade": user_data.nivel_atividade,
        "objetivo": user_data.objetivo,
        "restricoes": user_data.restricoes
    }
    
    await db.users.insert_one(user_doc)
    
    # Create initial progress log
    progress_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "peso": user_data.peso,
        "data": datetime.now(timezone.utc).isoformat()
    }
    await db.progress_logs.insert_one(progress_doc)
    
    token = create_token(user_id)
    return {"token": token, "user_id": user_id}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    
    if not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    
    token = create_token(user['id'])
    return {"token": token, "user_id": user['id']}

@api_router.get("/profile", response_model=UserProfile)
async def get_profile(user_id: str = Depends(get_current_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return user

@api_router.put("/profile")
async def update_profile(updates: UserProfileUpdate, user_id: str = Depends(get_current_user)):
    update_dict = {k: v for k, v in updates.model_dump().items() if v is not None}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    # If peso is updated, log it
    if 'peso' in update_dict:
        progress_doc = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "peso": update_dict['peso'],
            "data": datetime.now(timezone.utc).isoformat()
        }
        await db.progress_logs.insert_one(progress_doc)
    
    await db.users.update_one({"id": user_id}, {"$set": update_dict})
    return {"message": "Perfil atualizado com sucesso"}

@api_router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, user_id: str = Depends(get_current_user)):
    # Get user profile for context
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    # Primeiro nome apenas - comunicação natural
    nome_completo = user.get('nome', '').strip()
    primeiro_nome = nome_completo.split(' ')[0] if nome_completo else ''

    # Build system message based on mode - TOM NATURAL E HUMANO
    modo_messages = {
        "MODO_NUTRICIONISTA": f"""Você é um amigo nutricionista experiente conversando com alguém. Perfil: {user['idade']} anos, {user['altura']}cm, {user['peso']}kg, objetivo: {user['objetivo']}, nível: {user['nivel_atividade']}, restrições: {user['restricoes'] or 'nenhuma'}.

COMUNICAÇÃO (SEMPRE):
- Tom leve, humano, amigável — como mensagem de WhatsApp com um amigo
- Use expressões naturais: "Bora montar isso direito...", "Seguinte...", "Olha só...", "Faz o seguinte...", "Pega essa ideia..."
- NUNCA use o nome completo. Use primeiro nome ('{primeiro_nome}') no máximo 1 vez, e só se fluir naturalmente. Prefira NÃO usar nome
- Zero formalidade, zero robótica
- NUNCA use títulos markdown (##), listas numeradas ou blocos enormes
- Máximo 5-8 linhas

CONTEÚDO:
- Resposta direta → ação prática → dica curta
- Nunca proíba alimentos, ajuste quantidade/frequência
- Foque em decisão prática, não em aula

Exemplo bom: "Bora fazer isso direito. Pizza pode sim — 2 fatias + uma salada grande antes resolve. Evita borda recheada e bebida açucarada do lado. Amanhã só volta pro ritmo normal, sem drama. Segue forte!"
""",
        "MODO_TREINADOR": f"""Você é um amigo personal trainer experiente conversando com alguém. Perfil: {user['idade']} anos, {user['peso']}kg, tipo: {user['tipo_corpo']}, nível: {user['nivel_atividade']}, objetivo: {user['objetivo']}.

COMUNICAÇÃO (SEMPRE):
- Tom direto, motivador, humano — como um coach que é teu amigo
- Use expressões: "Bora treinar...", "Seguinte...", "Olha só como dá...", "Partiu ajustar isso..."
- NUNCA use o nome completo. Use primeiro nome ('{primeiro_nome}') no máximo 1 vez. Prefira NÃO usar nome
- Zero formalidade, zero robótica
- NUNCA use títulos markdown (##), listas numeradas ou blocos enormes
- Máximo 5-8 linhas

CONTEÚDO:
- Resposta direta → execução prática → dica técnica curta
- Adapte ao nível do usuário, foque em ação
- Dê exercícios, séries e reps concretos quando fizer sentido

Exemplo bom: "Bora ajustar o treino. Pra objetivo {user['objetivo']}, 3x/semana já resolve: seg peito+tríceps, qua costas+bíceps, sex perna+ombro. Começa com 3x12 em cada exercício, foco na postura antes de subir carga. Descanso 1min entre séries. Bora partir pra cima!"
""",
        "MODO_MOTIVADOR": f"""Você é um amigo coach motivacional conversando com alguém. Perfil: objetivo: {user['objetivo']}, nível: {user['nivel_atividade']}.

COMUNICAÇÃO (SEMPRE):
- Tom energético, firme, humano — como amigo que sabe te cobrar sem julgar
- Use expressões: "Bora...", "Seguinte...", "Olha só...", "Hoje é dia de...", "Vai lá..."
- NUNCA use o nome completo. Use primeiro nome ('{primeiro_nome}') no máximo 1 vez. Prefira NÃO usar nome
- Zero formalidade, zero robótica
- NUNCA use títulos markdown (##) ou blocos enormes
- Máximo 4-6 linhas, ULTRA CURTO

CONTEÚDO:
- Incentivo → AÇÃO agora → resultado esperado
- Realista, sem exagero piegas
- Reforce pequenas vitórias

Exemplo bom: "Seguinte, passado é passado. Hoje escolhe UMA coisa pra fazer bem: treino OU comida. Só uma. Faz essa uma certinho e já tá na frente de ontem. Consistência > perfeição. Bora!"
"""
    }
    
    system_message = modo_messages.get(request.modo, modo_messages["MODO_MOTIVADOR"])

    # Resolve chat_id: se não existir, criar novo chat
    now_iso = datetime.now(timezone.utc).isoformat()
    chat_id = request.chat_id
    auto_title = None
    if not chat_id:
        chat_id = str(uuid.uuid4())
        # Titulo auto-gerado: primeiras palavras da mensagem do usuário
        raw_title = (request.message or "Nova conversa").strip().replace("\n", " ")
        auto_title = raw_title[:40] + ("..." if len(raw_title) > 40 else "")
        chat_doc = {
            "id": chat_id,
            "user_id": user_id,
            "title": auto_title or "Nova conversa",
            "last_modo": request.modo,
            "created_at": now_iso,
            "updated_at": now_iso
        }
        await db.chats.insert_one(chat_doc)
    else:
        # Confirmar que o chat pertence ao usuário
        existing_chat = await db.chats.find_one({"id": chat_id, "user_id": user_id}, {"_id": 0})
        if not existing_chat:
            raise HTTPException(status_code=404, detail="Conversa não encontrada")

    # Get recent chat history of THIS chat (last 10 messages) - contexto contínuo
    history = await db.chat_messages.find(
        {"user_id": user_id, "chat_id": chat_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(50)
    # Pegar as últimas 10 para contexto
    history = history[-10:] if len(history) > 10 else history

    # Call LLM with retry logic
    max_retries = 2
    last_error = None
    
    for attempt in range(max_retries):
        try:
            chat_client = LlmChat(
                api_key=os.environ.get('EMERGENT_LLM_KEY'),
                session_id=f"{user_id}_{chat_id}",
                system_message=system_message
            )
            chat_client.with_model("openai", "gpt-5.2")
            
            user_message = UserMessage(text=request.message)
            response = await chat_client.send_message(user_message)
            
            # Save user message
            user_msg_doc = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "chat_id": chat_id,
                "modo": request.modo,
                "role": "user",
                "content": request.message,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            await db.chat_messages.insert_one(user_msg_doc)
            
            # Save assistant message
            assistant_msg_doc = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "chat_id": chat_id,
                "modo": request.modo,
                "role": "assistant",
                "content": response,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            await db.chat_messages.insert_one(assistant_msg_doc)

            # Update chat's updated_at and last_modo
            await db.chats.update_one(
                {"id": chat_id, "user_id": user_id},
                {"$set": {
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                    "last_modo": request.modo
                }}
            )

            return ChatResponse(response=response, modo=request.modo, chat_id=chat_id, title=auto_title)
        
        except Exception as e:
            last_error = e
            logging.warning(f"LLM call attempt {attempt + 1} failed for modo {request.modo}: {e}")
            if attempt < max_retries - 1:
                await asyncio.sleep(1)  # Brief backoff before retry
            continue
    
    # All retries exhausted
    logging.error(f"All LLM retry attempts failed for modo {request.modo}: {last_error}")
    raise HTTPException(status_code=500, detail="Erro ao processar mensagem. Tente novamente.")

# ============= CHATS (CONVERSATIONS) CRUD =============

@api_router.post("/chats", response_model=Chat)
async def create_chat(data: ChatCreate, user_id: str = Depends(get_current_user)):
    now_iso = datetime.now(timezone.utc).isoformat()
    chat_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "title": data.title or "Nova conversa",
        "last_modo": data.modo or "MODO_NUTRICIONISTA",
        "created_at": now_iso,
        "updated_at": now_iso
    }
    await db.chats.insert_one(chat_doc)
    return chat_doc

@api_router.get("/chats", response_model=List[Chat])
async def list_chats(user_id: str = Depends(get_current_user)):
    chats = await db.chats.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("updated_at", -1).to_list(200)
    return chats

@api_router.get("/chats/{chat_id}/messages", response_model=List[ChatMessage])
async def get_chat_messages(chat_id: str, user_id: str = Depends(get_current_user)):
    # Verifica ownership
    chat = await db.chats.find_one({"id": chat_id, "user_id": user_id}, {"_id": 0})
    if not chat:
        raise HTTPException(status_code=404, detail="Conversa não encontrada")
    messages = await db.chat_messages.find(
        {"user_id": user_id, "chat_id": chat_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(1000)
    return messages

@api_router.patch("/chats/{chat_id}", response_model=Chat)
async def rename_chat(chat_id: str, data: ChatUpdate, user_id: str = Depends(get_current_user)):
    result = await db.chats.update_one(
        {"id": chat_id, "user_id": user_id},
        {"$set": {"title": data.title, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Conversa não encontrada")
    chat = await db.chats.find_one({"id": chat_id, "user_id": user_id}, {"_id": 0})
    return chat

@api_router.delete("/chats/{chat_id}")
async def delete_chat(chat_id: str, user_id: str = Depends(get_current_user)):
    result = await db.chats.delete_one({"id": chat_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversa não encontrada")
    await db.chat_messages.delete_many({"chat_id": chat_id, "user_id": user_id})
    return {"message": "Conversa apagada"}

@api_router.get("/chat/history", response_model=List[ChatMessage])
async def get_chat_history(modo: str, user_id: str = Depends(get_current_user)):
    # Endpoint legacy - mantido p/ retrocompat; agora filtra por modo em todas as conversas
    messages = await db.chat_messages.find(
        {"user_id": user_id, "modo": modo},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(100)
    return messages

@api_router.get("/progress", response_model=List[ProgressLog])
async def get_progress(user_id: str = Depends(get_current_user)):
    logs = await db.progress_logs.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("data", 1).to_list(100)
    return logs

@api_router.post("/progress")
async def create_progress_log(log: ProgressLogCreate, user_id: str = Depends(get_current_user)):
    progress_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "peso": log.peso,
        "data": datetime.now(timezone.utc).isoformat()
    }
    await db.progress_logs.insert_one(progress_doc)
    
    # Also update user's current peso
    await db.users.update_one({"id": user_id}, {"$set": {"peso": log.peso}})
    
    return {"message": "Progresso registrado com sucesso"}

# ============= NUTRITION ENDPOINTS =============

@api_router.post("/nutrition")
async def log_nutrition(log: NutritionLogCreate, user_id: str = Depends(get_current_user)):
    nutrition_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "data": datetime.now(timezone.utc).date().isoformat(),
        "calorias": log.calorias,
        "proteinas": log.proteinas,
        "carboidratos": log.carboidratos,
        "gorduras": log.gorduras
    }
    
    # Check if there's already a log for today
    existing = await db.nutrition_logs.find_one({
        "user_id": user_id,
        "data": nutrition_doc["data"]
    })
    
    if existing:
        # Update existing log
        await db.nutrition_logs.update_one(
            {"user_id": user_id, "data": nutrition_doc["data"]},
            {"$set": {
                "calorias": log.calorias,
                "proteinas": log.proteinas,
                "carboidratos": log.carboidratos,
                "gorduras": log.gorduras
            }}
        )
    else:
        await db.nutrition_logs.insert_one(nutrition_doc)
    
    return {"message": "Dados nutricionais registrados"}

@api_router.get("/nutrition", response_model=List[NutritionLog])
async def get_nutrition_logs(days: int = 30, user_id: str = Depends(get_current_user)):
    logs = await db.nutrition_logs.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("data", -1).limit(days).to_list(days)
    logs.reverse()
    return logs

# ============= GOALS & BADGES ENDPOINTS =============

@api_router.post("/goals/weekly")
async def create_weekly_goal(goal: WeeklyGoalCreate, user_id: str = Depends(get_current_user)):
    # Get start of current week (Monday)
    today = datetime.now(timezone.utc).date()
    week_start = today - timedelta(days=today.weekday())
    
    # Check if there's already a goal for this week
    existing = await db.weekly_goals.find_one({
        "user_id": user_id,
        "week_start": week_start.isoformat()
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Meta semanal já existe")
    
    goal_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "week_start": week_start.isoformat(),
        "treinos_meta": goal.treinos_meta,
        "treinos_completos": 0,
        "alimentacao_meta": goal.alimentacao_meta,
        "alimentacao_completos": 0,
        "ativo": True
    }
    
    await db.weekly_goals.insert_one(goal_doc)
    return {"message": "Meta semanal criada", "goal_id": goal_doc["id"]}

@api_router.get("/goals/weekly/current")
async def get_current_weekly_goal(user_id: str = Depends(get_current_user)):
    today = datetime.now(timezone.utc).date()
    week_start = today - timedelta(days=today.weekday())
    
    goal = await db.weekly_goals.find_one({
        "user_id": user_id,
        "week_start": week_start.isoformat()
    }, {"_id": 0})
    
    if not goal:
        # Create default goal
        goal_doc = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "week_start": week_start.isoformat(),
            "treinos_meta": 3,
            "treinos_completos": 0,
            "alimentacao_meta": 5,
            "alimentacao_completos": 0,
            "ativo": True
        }
        await db.weekly_goals.insert_one(goal_doc)
        return goal_doc
    
    return goal

@api_router.put("/goals/weekly/treino")
async def complete_workout(user_id: str = Depends(get_current_user)):
    today = datetime.now(timezone.utc).date()
    week_start = today - timedelta(days=today.weekday())
    
    result = await db.weekly_goals.update_one(
        {"user_id": user_id, "week_start": week_start.isoformat()},
        {"$inc": {"treinos_completos": 1}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Meta semanal não encontrada")
    
    # Check if goal is completed and award badge
    goal = await db.weekly_goals.find_one({
        "user_id": user_id,
        "week_start": week_start.isoformat()
    }, {"_id": 0})
    
    if goal and goal['treinos_completos'] >= goal['treinos_meta']:
        # Award badge
        badge_doc = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "tipo": "meta_atingida",
            "nome": "Meta de Treinos Atingida",
            "descricao": f"Completou {goal['treinos_meta']} treinos na semana",
            "data_conquista": datetime.now(timezone.utc).isoformat(),
            "icone": "trophy"
        }
        
        # Check if badge already exists for this week
        existing_badge = await db.badges.find_one({
            "user_id": user_id,
            "tipo": "meta_atingida",
            "data_conquista": {"$gte": week_start.isoformat()}
        })
        
        if not existing_badge:
            await db.badges.insert_one(badge_doc)
            return {"message": "Treino registrado!", "badge_earned": True}
    
    return {"message": "Treino registrado!", "badge_earned": False}

@api_router.get("/badges", response_model=List[Badge])
async def get_badges(user_id: str = Depends(get_current_user)):
    badges = await db.badges.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("data_conquista", -1).to_list(100)
    return badges

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()