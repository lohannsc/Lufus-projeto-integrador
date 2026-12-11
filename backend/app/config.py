from pathlib import Path
from typing import Literal
from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str
    APP_VERSION: str
    DB_HOST: str
    DB_PORT: int
    DB_NAME: str
    DB_USER: str
    DB_PASSWORD: str
    JWT_SECRET: SecretStr
    JWT_MINUTES: int = Field(default=30, ge=1, le=1440)
    JWT_ROLE: Literal['web_authenticated'] = 'web_authenticated'
    CADASTRO_OPERACAO_ID: int = Field(default=1, gt=0)
    CORS_ORIGINS: str = 'http://localhost:5173,http://127.0.0.1:5173'
    MAILPIT_URL: str = 'http://127.0.0.1:8025'
    MAILPIT_SMTP_HOST: str = '127.0.0.1'
    MAILPIT_SMTP_PORT: int = 1025
    MAILPIT_IMPORTAR: bool = True
    # Alias exclusivo do ambiente de demonstração; vazio desabilita.
    MAILPIT_EMAIL_DEMO: str = 'suporte@demo.local'
    MAILPIT_INTERVALO: int = Field(default=5, ge=2, le=300)
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parent.parent / '.env', env_file_encoding='utf-8-sig', extra='ignore')

    @field_validator('JWT_SECRET')
    @classmethod
    def validar_segredo(cls, value):
        if len(value.get_secret_value().encode()) < 32:
            raise ValueError('JWT_SECRET deve ter pelo menos 32 bytes')
        return value


settings = Settings()
