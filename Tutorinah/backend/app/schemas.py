from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class Token(BaseModel):
    access_token: str
    token_type: str = 'bearer'


class TokenPayload(BaseModel):
    sub: str | None = None
    exp: int | None = None


class UserBase(BaseModel):
    name: str
    email: EmailStr
    username: str | None = None
    avatar_url: str | None = None
    status: str | None = None
    company: str | None = None
    bio: str | None = None
    badges: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)


class UserCreate(UserBase):
    username: str | None = None
    google_id: str | None = None


class UserUpdate(BaseModel):
    name: str | None = None
    username: str | None = None
    status: str | None = None
    company: str | None = None
    bio: str | None = None
    skills: list[str] | None = None


class UserRead(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class PostBase(BaseModel):
    title: str | None = None
    content: str
    type: str | None = None


class PostCreate(PostBase):
    pass


class PostRead(PostBase):
    id: int
    created_at: datetime
    author: UserRead

    class Config:
        from_attributes = True
