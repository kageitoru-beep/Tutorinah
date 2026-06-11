from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import UserResponse, UserUpdate, UserProfile
from app.auth.jwt import verify_token
from app.users.crud import (
    get_user_by_id,
    get_user_by_username,
    search_users,
    get_all_users,
    update_user,
    follow_user,
    unfollow_user,
    get_followers,
    get_following,
    is_following
)
from fastapi import Header

router = APIRouter(prefix="/users", tags=["users"])

def get_current_user_id(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    try:
        user_id = verify_token(token)
        return user_id
    except:
        return None

@router.get("/", response_model=list[UserResponse])
def list_users(skip: int = 0, limit: int = 20, search: str = None, db: Session = Depends(get_db)):
    if search:
        return search_users(db, search, limit)
    return get_all_users(db, skip, limit)

@router.get("/me", response_model=UserResponse)
def get_me(current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    user = get_user_by_id(db, current_user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user

@router.get("/{user_id}", response_model=UserProfile)
def get_user(user_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    response = UserProfile(
        **user.__dict__,
        followers_count=len(user.followers),
        following_count=len(user.following),
        posts_count=len(user.posts),
        is_following=is_following(db, current_user_id, user_id) if current_user_id else False
    )
    return response

@router.patch("/me", response_model=UserResponse)
def update_me(user_update: UserUpdate, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    user = update_user(db, current_user_id, user_update)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user

@router.post("/{user_id}/follow")
def follow(user_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if follow_user(db, current_user_id, user_id):
        return {"message": "Followed successfully"}
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot follow user")

@router.delete("/{user_id}/follow")
def unfollow(user_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if unfollow_user(db, current_user_id, user_id):
        return {"message": "Unfollowed successfully"}
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot unfollow user")

@router.get("/{user_id}/followers", response_model=list[UserResponse])
def list_followers(user_id: int, db: Session = Depends(get_db)):
    return get_followers(db, user_id)

@router.get("/{user_id}/following", response_model=list[UserResponse])
def list_following(user_id: int, db: Session = Depends(get_db)):
    return get_following(db, user_id)