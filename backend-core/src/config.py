from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application configuration from environment variables"""
    
    # Database
    database_url: str = "postgresql://user:password@localhost:5432/balloon_os"
    
    # LLM
    groq_api_key: str
    
    # API
    api_title: str = "Balloon OS Backend"
    api_version: str = "1.0.0"
    debug: bool = False
    
    # WhatsApp Engine
    whatsapp_engine_url: str = "http://localhost:3000"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
