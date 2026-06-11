from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import PostCreate, PostUpdate, PostResponse, PostDetailResponse
from app.auth.jwt import verify_token
from app.posts.crud import (
    create_post,
    get_post,
    get_posts,
    get_user_posts,
    update_post,
    delete_post,
    like_post,
    unlike_post,
    is_post_liked
)

router = APIRouter(prefix="/posts", tags=["posts"])

def get_current_user_id(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    try:
        user_id = verify_token(token)
        return user_id
    except:
        return None

@router.get("/", response_model=list[PostDetailResponse])
def list_posts(skip: int = 0, limit: int = 20, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    posts = get_posts(db, skip, limit)
    for post in posts:
        post.is_liked = is_post_liked(db, post.id, current_user_id) if current_user_id else False
    return posts

@router.get("/{post_id}", response_model=PostDetailResponse)
def get_post_detail(post_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    post = get_post(db, post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    post.is_liked = is_post_liked(db, post.id, current_user_id) if current_user_id else False
    return post

@router.post("/", response_model=PostDetailResponse)
def create_new_post(post_create: PostCreate, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    post = create_post(db, post_create, current_user_id)
    post.is_liked = False
    return post

@router.patch("/{post_id}", response_model=PostDetailResponse)
def update_post_endpoint(post_id: int, post_update: PostUpdate, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    post = update_post(db, post_id, post_update, current_user_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    post.is_liked = is_post_liked(db, post.id, current_user_id)
    return post

@router.delete("/{post_id}")
def delete_post_endpoint(post_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if delete_post(db, post_id, current_user_id):
        return {"message": "Post deleted successfully"}
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")

@router.post("/{post_id}/like")
def like_post_endpoint(post_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if like_post(db, post_id, current_user_id):
        post = get_post(db, post_id)
        return {"message": "Post liked", "likes_count": post.likes_count}
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot like post")

@router.delete("/{post_id}/like")
def unlike_post_endpoint(post_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if unlike_post(db, post_id, current_user_id):
        post = get_post(db, post_id)
        return {"message": "Post unliked", "likes_count": post.likes_count}
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot unlike post")

@router.get("/user/{user_id}", response_model=list[PostDetailResponse])
def get_user_posts_endpoint(user_id: int, skip: int = 0, limit: int = 20, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    posts = get_user_posts(db, user_id, skip, limit)
    for post in posts:
        post.is_liked = is_post_liked(db, post.id, current_user_id) if current_user_id else False
    return posts