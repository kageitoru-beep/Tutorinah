from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from app.database import User, Post
from app.schemas import UserUpdate
from app.auth.password import get_password_hash

def get_user_by_id(db: Session, user_id: int):
    return db.query(User).filter(User.id == user_id).first()

def get_user_by_email(db: Session, email: str):
    return db.query(User).filter(User.email == email).first()

def get_user_by_username(db: Session, username: str):
    return db.query(User).filter(User.username == username).first()

def search_users(db: Session, query: str, limit: int = 20):
    return db.query(User).filter(
        or_(
            User.name.ilike(f"%{query}%"),
            User.username.ilike(f"%{query}%"),
            User.bio.ilike(f"%{query}%")
        )
    ).limit(limit).all()

def get_all_users(db: Session, skip: int = 0, limit: int = 20):
    return db.query(User).offset(skip).limit(limit).all()

def update_user(db: Session, user_id: int, user_update: UserUpdate):
    user = get_user_by_id(db, user_id)
    if not user:
        return None
    
    update_data = user_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(user, field, value)
    
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def follow_user(db: Session, follower_id: int, following_id: int):
    follower = get_user_by_id(db, follower_id)
    following = get_user_by_id(db, following_id)
    
    if not follower or not following:
        return False
    
    if following not in follower.following:
        follower.following.append(following)
        db.commit()
    return True

def unfollow_user(db: Session, follower_id: int, following_id: int):
    follower = get_user_by_id(db, follower_id)
    following = get_user_by_id(db, following_id)
    
    if not follower or not following:
        return False
    
    if following in follower.following:
        follower.following.remove(following)
        db.commit()
    return True

def get_followers(db: Session, user_id: int):
    user = get_user_by_id(db, user_id)
    return user.followers if user else []

def get_following(db: Session, user_id: int):
    user = get_user_by_id(db, user_id)
    return user.following if user else []

def is_following(db: Session, follower_id: int, following_id: int):
    follower = get_user_by_id(db, follower_id)
    following = get_user_by_id(db, following_id)
    return following in follower.following if follower and following else False