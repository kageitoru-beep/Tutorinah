from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas


def get_user_by_email(db: Session, email: str) -> models.User | None:
    return db.query(models.User).filter(models.User.email == email).first()


def get_user_by_username(db: Session, username: str) -> models.User | None:
    normalized = username.lstrip('@').lower()
    return db.query(models.User).filter(func.lower(models.User.username) == normalized).first()


def get_user_by_google_id(db: Session, google_id: str) -> models.User | None:
    return db.query(models.User).filter(models.User.google_id == google_id).first()


def create_user(db: Session, user: schemas.UserCreate) -> models.User:
    username = user.username or user.email.split('@')[0]
    db_user = models.User(
        name=user.name,
        email=user.email,
        username=username,
        google_id=user.google_id,
        avatar_url=user.avatar_url,
        status=user.status,
        company=user.company,
        bio=user.bio,
        badges=user.badges,
        skills=user.skills,
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


def update_user_profile(db: Session, user_id: int, profile: schemas.UserUpdate) -> models.User:
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        return None
    if profile.name is not None:
        user.name = profile.name
    if profile.username is not None:
        user.username = profile.username
    if profile.status is not None:
        user.status = profile.status
    if profile.company is not None:
        user.company = profile.company
    if profile.bio is not None:
        user.bio = profile.bio
    if profile.skills is not None:
        user.skills = profile.skills
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def set_user_badges(db: Session, user_id: int, badges: list[str]) -> models.User:
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if user:
        user.badges = badges
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def get_users(db: Session, limit: int = 100, offset: int = 0) -> list[models.User]:
    return db.query(models.User).offset(offset).limit(limit).all()


def search_users(db: Session, query: str | None = None, limit: int = 100, offset: int = 0) -> list[models.User]:
    q = db.query(models.User)
    if query:
        like_term = f"%{query.lower()}%"
        q = q.filter(
            func.lower(models.User.name).like(like_term) |
            func.lower(models.User.email).like(like_term) |
            func.lower(models.User.username).like(like_term)
        )
    return q.offset(offset).limit(limit).all()


def count_users(db: Session) -> int:
    return db.query(func.count(models.User.id)).scalar() or 0


def get_post(db: Session, post_id: int) -> models.Post | None:
    return db.query(models.Post).filter(models.Post.id == post_id).first()


def get_posts(db: Session, limit: int = 50, offset: int = 0) -> list[models.Post]:
    return db.query(models.Post).order_by(models.Post.created_at.desc()).offset(offset).limit(limit).all()


def create_post(db: Session, post: schemas.PostCreate, user_id: int) -> models.Post:
    db_post = models.Post(
        title=post.title,
        content=post.content,
        type=post.type,
        author_id=user_id,
    )
    db.add(db_post)
    db.commit()
    db.refresh(db_post)
    return db_post
