from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import List, Optional

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str
    name: str

class UserRegister(UserBase):
    password: str

class UserCreate(UserRegister):
    pass

class UserUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    status: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    skills: Optional[List[str]] = None

class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    name: str
    avatar_url: Optional[str] = None
    banner_url: Optional[str] = None
    bio: Optional[str] = None
    status: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    skills: Optional[str] = None
    is_verified: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class UserProfile(UserResponse):
    followers_count: int = 0
    following_count: int = 0
    posts_count: int = 0
    is_following: bool = False

# Post Schemas
class PostCreate(BaseModel):
    title: Optional[str] = None
    content: str
    post_type: str = "Discussion"
    hashtags: Optional[List[str]] = None

class PostUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    post_type: Optional[str] = None

class PostResponse(BaseModel):
    id: int
    author_id: int
    title: Optional[str] = None
    content: str
    post_type: str
    likes_count: int
    comments_count: int
    created_at: datetime
    updated_at: datetime
    is_liked: bool = False
    media_urls: Optional[str] = None
    
    class Config:
        from_attributes = True

class PostDetailResponse(PostResponse):
    author: Optional[UserResponse] = None

# Comment Schemas
class CommentCreate(BaseModel):
    content: str
    parent_comment_id: Optional[int] = None

class CommentResponse(BaseModel):
    id: int
    content: str
    post_id: int
    created_at: datetime
    author_id: int
    parent_comment_id: Optional[int] = None
    
    class Config:
        from_attributes = True

# Message Schemas
class MessageCreate(BaseModel):
    recipient_id: int
    content: str

class MessageResponse(BaseModel):
    id: int
    sender_id: int
    recipient_id: int
    content: str
    is_read: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Notification Schemas
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    actor_id: Optional[int] = None
    notification_type: str
    content: str
    is_read: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Auth Schemas
class TokenResponse(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str = "bearer"

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenData(BaseModel):
    user_id: int
    email: str