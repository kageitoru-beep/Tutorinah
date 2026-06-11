from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app import crud, schemas
from app.core.security import decode_access_token
from app.db import get_db

router = APIRouter(tags=['posts'])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/api/auth/google')


def get_current_user(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)):
    payload = decode_access_token(token)
    if not payload or 'sub' not in payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid authentication credentials')

    user = crud.get_user_by_email(db, payload['sub'])
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='User not found')
    return user


@router.get('/posts', response_model=list[schemas.PostRead])
def list_posts(limit: int = 50, offset: int = 0, db: Session = Depends(get_db)):
    return crud.get_posts(db, limit=limit, offset=offset)


@router.get('/posts/{post_id}', response_model=schemas.PostRead)
def read_post(post_id: int, db: Session = Depends(get_db)):
    post = crud.get_post(db, post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Post not found')
    return post


@router.post('/posts', response_model=schemas.PostRead, status_code=status.HTTP_201_CREATED)
def create_post(post_in: schemas.PostCreate, current_user: schemas.UserRead = Depends(get_current_user), db: Session = Depends(get_db)):
    return crud.create_post(db, post_in, current_user.id)
