from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database import Comment, Post
from app.schemas import CommentCreate
from datetime import datetime

def create_comment(db: Session, post_id: int, comment_create: CommentCreate, author_id: int):
    db_comment = Comment(
        post_id=post_id,
        author_id=author_id,
        content=comment_create.content,
        parent_comment_id=comment_create.parent_comment_id
    )
    db.add(db_comment)
    
    post = db.query(Post).filter(Post.id == post_id).first()
    if post:
        post.comments_count += 1
        db.add(post)
    
    db.commit()
    db.refresh(db_comment)
    return db_comment

def get_post_comments(db: Session, post_id: int, skip: int = 0, limit: int = 20):
    return db.query(Comment).filter(
        Comment.post_id == post_id,
        Comment.is_deleted == False,
        Comment.parent_comment_id == None
    ).order_by(desc(Comment.created_at)).offset(skip).limit(limit).all()

def get_comment_replies(db: Session, parent_comment_id: int):
    return db.query(Comment).filter(
        Comment.parent_comment_id == parent_comment_id,
        Comment.is_deleted == False
    ).order_by(desc(Comment.created_at)).all()

def get_comment(db: Session, comment_id: int):
    return db.query(Comment).filter(Comment.id == comment_id, Comment.is_deleted == False).first()

def update_comment(db: Session, comment_id: int, content: str, user_id: int):
    comment = get_comment(db, comment_id)
    if not comment or comment.author_id != user_id:
        return None
    comment.content = content
    comment.updated_at = datetime.utcnow()
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment

def delete_comment(db: Session, comment_id: int, user_id: int):
    comment = get_comment(db, comment_id)
    if not comment or comment.author_id != user_id:
        return False
    comment.is_deleted = True
    db.add(comment)
    
    post = db.query(Post).filter(Post.id == comment.post_id).first()
    if post:
        post.comments_count = max(0, post.comments_count - 1)
        db.add(post)
    
    db.commit()
    return True