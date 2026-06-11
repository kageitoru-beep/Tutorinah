from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import crud, schemas
from app.db import get_db

router = APIRouter(prefix='/profiles', tags=['profiles'])


@router.get('/{username}', response_model=schemas.UserRead)
def get_profile(username: str, db: Session = Depends(get_db)) -> schemas.UserRead:
    normalized = username.lstrip('@')
    user = crud.get_user_by_username(db, normalized)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    return user
