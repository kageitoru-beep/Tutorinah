from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import CommentCreate, CommentResponse
from app.auth.jwt import verify_token
from app.comments.crud import (
    create_comment,
    get_post_comments,
    get_comment_replies,
    get_comment,
    update_comment,
    delete_comment
)

router = APIRouter(prefix="/posts", tags=["comments"])

def get_current_user_id(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    try:
        user_id = verify_token(token)
        return user_id
    except:
        return None

@router.get("/{post_id}/comments", response_model=list[CommentResponse])
def list_comments(post_id: int, skip: int = 0, limit: int = 20, db: Session = Depends(get_db)):
    return get_post_comments(db, post_id, skip, limit)

@router.post("/{post_id}/comments", response_model=CommentResponse)
def create_post_comment(post_id: int, comment_create: CommentCreate, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    comment = create_comment(db, post_id, comment_create, current_user_id)
    return comment

@router.get("/comments/{comment_id}/replies", response_model=list[CommentResponse])
def list_comment_replies(comment_id: int, db: Session = Depends(get_db)):
    return get_comment_replies(db, comment_id)

@router.patch("/comments/{comment_id}", response_model=CommentResponse)
def update_comment_endpoint(comment_id: int, content: str, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    comment = update_comment(db, comment_id, content, current_user_id)
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")
    return comment

@router.delete("/comments/{comment_id}")
def delete_comment_endpoint(comment_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if delete_comment(db, comment_id, current_user_id):
        return {"message": "Comment deleted successfully"}
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")