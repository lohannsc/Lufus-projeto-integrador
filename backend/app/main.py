import logging

import psycopg

from fastapi import FastAPI, status
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import check_database_health


logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION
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

