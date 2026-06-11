from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app import models
from app.db import engine
from app.routers import auth, posts, profile, users

BASE_DIR = Path(__file__).resolve().parents[2]

app = FastAPI(title='Tutorinah Backend')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


def ensure_user_columns():
    if engine.url.drivername != 'sqlite':
        return
    with engine.connect() as conn:
        pragma = conn.execute(text("PRAGMA table_info('users')")).all()
        existing = {row[1] for row in pragma}
        for col, col_type in [
            ('username', 'TEXT'),
            ('status', 'TEXT'),
            ('company', 'TEXT'),
            ('bio', 'TEXT'),
            ('skills', 'TEXT'),
        ]:
            if col not in existing:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col} {col_type}"))
        conn.commit()

models.Base.metadata.create_all(bind=engine)
ensure_user_columns()

app.include_router(auth.router, prefix='/api')
app.include_router(posts.router, prefix='/api')
app.include_router(users.router, prefix='/api')
app.include_router(profile.router, prefix='/api')


@app.get('/')
def read_index():
    return FileResponse(BASE_DIR / 'index.html')


@app.get('/health')
def health_check():
    return {'status': 'ok'}

app.mount('/', StaticFiles(directory=BASE_DIR, html=True), name='frontend')
