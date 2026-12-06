"""API do REII (FastAPI). As rotas pedem a sessão do Clerk, menos `/api/zonas*` e `/health`."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.erros import erro_de_validacao
from app.routers import analises, contributos, creditos, imoveis, perfil, zonas



def origem_permitida(settings) -> str:
    """R46: a origem do frontend (CORS) é `FRONTEND_ORIGIN`, ou `APP_URL` (que já tem a de desenvolvimento)."""
    return settings.frontend_origin or settings.app_url


@asynccontextmanager
async def lifespan(_app: FastAPI):
    creditos.verificar_stripe(get_settings())  # R24: só chaves de teste
    yield


app = FastAPI(title="REII API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origem_permitida(get_settings())],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_exception_handler(RequestValidationError, erro_de_validacao)

for modulo in (zonas, contributos, imoveis, analises, perfil, creditos):
    app.include_router(modulo.router, prefix="/api")


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
