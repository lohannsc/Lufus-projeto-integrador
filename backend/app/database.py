import psycopg

from app.config import settings


def get_connection():
    return psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        dbname=settings.DB_NAME,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        connect_timeout=5
    )


def check_database_health() -> bool:
    with get_connection() as conn, conn.cursor() as cursor:
        cursor.execute("SELECT 1")
        resultado = cursor.fetchone()

        return resultado == (1,)


