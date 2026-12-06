"""API do REII (FastAPI). As rotas pedem a sessão do Clerk, menos `/api/zonas*` e `/health`."""

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.erros import erro_de_validacao
from app.routers import analises, contributos, imoveis, perfil, zonas

ORIGEM_POR_OMISSAO = "http://localhost:3000"

app = FastAPI(title="REII API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[get_settings().frontend_origin or ORIGEM_POR_OMISSAO],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_exception_handler(RequestValidationError, erro_de_validacao)

for modulo in (zonas, contributos, imoveis, analises, perfil):
    app.include_router(modulo.router, prefix="/api")


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
