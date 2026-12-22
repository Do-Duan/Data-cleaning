from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "DATA-12 API"
    app_env: str = "development"
    database_url: str = "postgresql+psycopg://data12:data12@localhost:5432/data12"
    frontend_origin: str = "http://localhost:3000"
    local_storage_root: str = "./storage"
    max_upload_bytes: int = 25 * 1024 * 1024
    max_rows: int = 100_000

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
