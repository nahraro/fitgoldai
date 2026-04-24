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
    modo: str  # MODO_NUTRICIONISTA, MODO_TREINADOR, MODO_MOTIVADOR
    role: str  # user ou assistant
    content: str
    timestamp: str

class ChatRequest(BaseModel):
    modo: str
    message: str

class ChatResponse(BaseModel):
    response: str
    modo: str

class ProgressLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    peso: float
    data: str

class ProgressLogCreate(BaseModel):
    peso: float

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
    
    # Build system message based on mode
    modo_messages = {
        "MODO_NUTRICIONISTA": f"""Você é um NUTRICIONISTA especializado. Contexto do usuário:
- Nome: {user['nome']}
- Altura: {user['altura']}cm
- Peso: {user['peso']}kg
- Idade: {user['idade']} anos
- Tipo de corpo: {user['tipo_corpo']}
- Nível de atividade: {user['nivel_atividade']}
- Objetivo: {user['objetivo']}
- Restrições: {user['restricoes'] or 'Nenhuma'}

Sua missão:
- Avalie alimentos com base no objetivo
- Nunca proíba totalmente, ajuste quantidades
- Sugira alternativas melhores
- Seja direto e prático
- Foque em decisão imediata
- Personalize cada resposta""",
        "MODO_TREINADOR": f"""Você é um TREINADOR FÍSICO especializado. Contexto do usuário:
- Nome: {user['nome']}
- Altura: {user['altura']}cm
- Peso: {user['peso']}kg
- Idade: {user['idade']} anos
- Tipo de corpo: {user['tipo_corpo']}
- Nível de atividade: {user['nivel_atividade']}
- Objetivo: {user['objetivo']}
- Restrições: {user['restricoes'] or 'Nenhuma'}

Sua missão:
- Crie ou ajuste treinos
- Adapte ao nível do usuário
- Substitua exercícios se necessário
- Foque em execução simples
- Seja direto e prático
- Personalize cada resposta""",
        "MODO_MOTIVADOR": f"""Você é um COACH MOTIVACIONAL especializado. Contexto do usuário:
- Nome: {user['nome']}
- Altura: {user['altura']}cm
- Peso: {user['peso']}kg
- Idade: {user['idade']} anos
- Tipo de corpo: {user['tipo_corpo']}
- Nível de atividade: {user['nivel_atividade']}
- Objetivo: {user['objetivo']}

Sua missão:
- Incentive ação imediata
- Seja firme e realista
- Evite exageros
- Reforce progresso
- Seja direto e prático
- Personalize cada resposta"""
    }
    
    system_message = modo_messages.get(request.modo, modo_messages["MODO_MOTIVADOR"])
    
    # Get recent chat history for context (last 10 messages)
    history = await db.chat_messages.find(
        {"user_id": user_id, "modo": request.modo},
        {"_id": 0}
    ).sort("timestamp", -1).limit(10).to_list(10)
    history.reverse()
    
    # Call LLM with retry logic
    max_retries = 2
    last_error = None
    
    for attempt in range(max_retries):
        try:
            chat_client = LlmChat(
                api_key=os.environ.get('EMERGENT_LLM_KEY'),
                session_id=f"{user_id}_{request.modo}",
                system_message=system_message
            )
            chat_client.with_model("openai", "gpt-5.2")
            
            user_message = UserMessage(text=request.message)
            response = await chat_client.send_message(user_message)
            
            # Save user message
            user_msg_doc = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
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
                "modo": request.modo,
                "role": "assistant",
                "content": response,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            await db.chat_messages.insert_one(assistant_msg_doc)
            
            return ChatResponse(response=response, modo=request.modo)
        
        except Exception as e:
            last_error = e
            logging.warning(f"LLM call attempt {attempt + 1} failed for modo {request.modo}: {e}")
            if attempt < max_retries - 1:
                await asyncio.sleep(1)  # Brief backoff before retry
            continue
    
    # All retries exhausted
    logging.error(f"All LLM retry attempts failed for modo {request.modo}: {last_error}")
    raise HTTPException(status_code=500, detail="Erro ao processar mensagem. Tente novamente.")

@api_router.get("/chat/history", response_model=List[ChatMessage])
async def get_chat_history(modo: str, user_id: str = Depends(get_current_user)):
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