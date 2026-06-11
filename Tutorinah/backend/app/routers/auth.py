from datetime import timedelta

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.core.config import ACCESS_TOKEN_EXPIRE_MINUTES, GOOGLE_CLIENT_ID, ADMIN_EMAIL
from app.core.security import create_access_token, decode_access_token
from app.db import get_db

router = APIRouter(prefix='/auth', tags=['auth'])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/api/auth/google')


class GoogleLogin(BaseModel):
    id_token: str


class BadgeAssign(BaseModel):
    target_email: EmailStr
    badges: list[str] = []


def get_current_user(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)) -> models.User:
    payload = decode_access_token(token)
    if not payload or 'sub' not in payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid authentication credentials')

    user = crud.get_user_by_email(db, payload['sub'])
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='User not found')
    return user


def require_admin(current_user: models.User = Depends(get_current_user)) -> models.User:
    if not ADMIN_EMAIL or current_user.email.lower() != ADMIN_EMAIL.lower():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Admin privileges required')
    return current_user


@router.post('/google', response_model=schemas.Token)
async def google_login(payload: GoogleLogin, db: Session = Depends(get_db)):
    async with httpx.AsyncClient() as client:
        response = await client.get(
            'https://oauth2.googleapis.com/tokeninfo',
            params={'id_token': payload.id_token},
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid Google token',
        )

    token_info = response.json()
    if GOOGLE_CLIENT_ID and token_info.get('aud') != GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Google token audience mismatch',
        )

    email = token_info.get('email')
    name = token_info.get('name') or email.split('@')[0]
    google_id = token_info.get('sub')
    avatar_url = token_info.get('picture')

    if not email or not google_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Google token missing required profile data',
        )

    user = crud.get_user_by_google_id(db, google_id)
    if not user:
        existing_user = crud.get_user_by_email(db, email)
        if existing_user:
            user = existing_user
        else:
            user_in = schemas.UserCreate(name=name, email=email, google_id=google_id, avatar_url=avatar_url)
            user = crud.create_user(db, user_in)

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={'sub': user.email},
        expires_delta=access_token_expires,
    )
    return schemas.Token(access_token=access_token)


@router.get('/users', response_model=list[schemas.UserRead])
def list_users(current_user: models.User = Depends(require_admin), db: Session = Depends(get_db)):
    return crud.get_users(db)


@router.patch('/profile', response_model=schemas.UserRead)
def update_profile(payload: schemas.UserUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    updated = crud.update_user_profile(db, current_user.id, payload)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='User not found')
    return updated


@router.post('/badge', response_model=schemas.UserRead)
def assign_badge(payload: BadgeAssign, current_user: models.User = Depends(require_admin), db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, payload.target_email)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Target user not found')

    new_badges = list(dict.fromkeys([*user.badges, *[badge.strip() for badge in payload.badges if badge.strip()]]))
    crud.set_user_badges(db, user.id, new_badges)
    return user
