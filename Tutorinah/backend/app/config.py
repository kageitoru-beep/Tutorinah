from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql://tutorinah:password@localhost:5432/tutorinah_db"
    
    # JWT
    secret_key: str = "your-super-secret-key-change-this-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    
    # Google OAuth
    google_client_id: str = ""
    google_client_secret: str = ""
    
    # Server
    server_host: str = "0.0.0.0"
    server_port: int = 8000
    environment: str = "development"
    
    # File Upload
    max_upload_size: int = 10485760
    upload_dir: str = "./uploads"
    allowed_extensions: List[str] = ["jpg", "jpeg", "png", "gif", "mp4", "mov"]
    
    # CORS
    cors_origins: List[str] = ["http://localhost:3000", "http://localhost:8080"]
    
    # Redis
    redis_url: str = "redis://localhost:6379"
    
    class Config:
        env_file = ".env"
        case_sensitive = False

settings = Settings()