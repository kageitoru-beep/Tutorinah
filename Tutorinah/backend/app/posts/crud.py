from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database import Post, User
from app.schemas import PostCreate, PostUpdate
from datetime import datetime

def create_post(db: Session, post_create: PostCreate, author_id: int):
    db_post = Post(
        author_id=author_id,
        title=post_create.title,
        content=post_create.content,
        post_type=post_create.post_type,
        hashtags=','.join(post_create.hashtags) if post_create.hashtags else None
    )
    db.add(db_post)
    db.commit()
    db.refresh(db_post)
    return db_post

def get_post(db: Session, post_id: int):
    return db.query(Post).filter(Post.id == post_id, Post.is_deleted == False).first()

def get_posts(db: Session, skip: int = 0, limit: int = 20):
    return db.query(Post).filter(Post.is_deleted == False).order_by(desc(Post.created_at)).offset(skip).limit(limit).all()

def get_user_posts(db: Session, user_id: int, skip: int = 0, limit: int = 20):
    return db.query(Post).filter(
        Post.author_id == user_id,
        Post.is_deleted == False
    ).order_by(desc(Post.created_at)).offset(skip).limit(limit).all()

def update_post(db: Session, post_id: int, post_update: PostUpdate, user_id: int):
    post = get_post(db, post_id)
    if not post or post.author_id != user_id:
        return None
    
    update_data = post_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(post, field, value)
    post.updated_at = datetime.utcnow()
    
    db.add(post)
    db.commit()
    db.refresh(post)
    return post

def delete_post(db: Session, post_id: int, user_id: int):
    post = get_post(db, post_id)
    if not post or post.author_id != user_id:
        return False
    post.is_deleted = True
    db.add(post)
    db.commit()
    return True

def like_post(db: Session, post_id: int, user_id: int):
    post = get_post(db, post_id)
    user = db.query(User).filter(User.id == user_id).first()
    
    if not post or not user:
        return False
    
    if user not in post.liked_by:
        post.liked_by.append(user)
        post.likes_count += 1
        db.add(post)
        db.commit()
    return True

def unlike_post(db: Session, post_id: int, user_id: int):
    post = get_post(db, post_id)
    user = db.query(User).filter(User.id == user_id).first()
    
    if not post or not user:
        return False
    
    if user in post.liked_by:
        post.liked_by.remove(user)
        post.likes_count = max(0, post.likes_count - 1)
        db.add(post)
        db.commit()
    return True

def is_post_liked(db: Session, post_id: int, user_id: int):
    post = get_post(db, post_id)
    if not post:
        return False
    user = db.query(User).filter(User.id == user_id).first()
    return user in post.liked_by if user else False