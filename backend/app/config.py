from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):

    APP_NAME: str = "Minha API"
    APP_VERSION: str = "0.1.0"

    DB_HOST: str
    DB_PORT: int
    DB_NAME: str
    DB_USER: str
    DB_PASSWORD: str

    JWT_SECRET: SecretStr
    JWT_MINUTES: int = Field(default=30, ge=1, le=1440)
    JWT_ROLE: Literal["web_authenticated"] = "web_authenticated"

    CADASTRO_OPERACAO_ID: int = Field(default=1, gt=0)

    CORS_ORIGINS: str = (
        "http://localhost:5173,http://127.0.0.1:5173"
    )

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8-sig",
        extra="ignore",
        case_sensitive=False
    )

    @field_validator("JWT_SECRET")
    @classmethod
    def validar_segredo(cls, value):
        if len(value.get_secret_value().encode()) < 32:
            raise ValueError(
                "JWT_SECRET deve ter pelo menos 32 bytes"
            )
        return value


settings = Settings()