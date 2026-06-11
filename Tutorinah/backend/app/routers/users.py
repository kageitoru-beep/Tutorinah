from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import crud, schemas
from app.db import get_db

router = APIRouter(prefix='/users', tags=['users'])


@router.get('', response_model=list[schemas.UserRead])
def list_users(search: str | None = None, limit: int = 20, offset: int = 0, db: Session = Depends(get_db)):
    return crud.search_users(db, query=search, limit=limit, offset=offset)


@router.get('/stats', response_model=dict)
def users_stats(db: Session = Depends(get_db)):
    return {'user_count': crud.count_users(db)}
