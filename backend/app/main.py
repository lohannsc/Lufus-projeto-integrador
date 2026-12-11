import logging
from contextlib import asynccontextmanager
from threading import Event, Thread

from app.email_ingestao import executar_worker

import psycopg

from fastapi import FastAPI, status
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import check_database_health


logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app):
    parar = Event()
    worker = None
    if settings.MAILPIT_IMPORTAR:
        worker = Thread(target=executar_worker, args=(parar,), daemon=True, name='mailpit-importador')
        worker.start()
    try:
        yield
    finally:
        parar.set()
        if worker:
            worker.join(timeout=2)


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan
)


@app.get("/saude", tags=["Saude"])
def health():
    return {
        "status": "Saudável",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION
    }


@app.get("/saude/db", tags=["Saude"])
def database_health():
    try:
        if check_database_health():
            return {
                "status": "Saudável",
                "service": "PostgreSQL",
                "connection": True
            }

    except psycopg.Error:
        logger.exception("Falha na comunicação com o PostgreSQL")

    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "status": "Não saudavel",
            "service": "PostgreSQL",
            "connection": False
        }
    )



from fastapi.middleware.cors import CORSMiddleware
from app.auth import router as auth_router

app.add_middleware(CORSMiddleware,
    allow_origins=[x.strip() for x in settings.CORS_ORIGINS.split(',') if x.strip()],
    allow_methods=['*'], allow_headers=['*'])
app.include_router(auth_router)

from app.tickets import router as tickets_router
app.include_router(tickets_router)
