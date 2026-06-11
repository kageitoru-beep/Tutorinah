import json
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship

from app.db import Base


class User(Base):
    __tablename__ = 'users'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    email = Column(String(256), unique=True, index=True, nullable=False)
    username = Column(String(64), unique=True, index=True, nullable=False)
    google_id = Column(String(256), unique=True, index=True, nullable=True)
    hashed_password = Column(String(256), nullable=True)
    avatar_url = Column(String(512), nullable=True)
    status = Column(String(64), nullable=True)
    company = Column(String(128), nullable=True)
    bio = Column(Text, nullable=True)
    _skills = Column('skills', String(512), nullable=True)
    _badges = Column('badges', String(512), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    posts = relationship('Post', back_populates='author')

    @property
    def badges(self) -> list[str]:
        if not self._badges:
            return []
        try:
            data = json.loads(self._badges)
            return [str(item) for item in data] if isinstance(data, list) else []
        except ValueError:
            return [item.strip() for item in self._badges.split(',') if item.strip()]

    @badges.setter
    def badges(self, value) -> None:
        if value is None:
            self._badges = None
        elif isinstance(value, list):
            self._badges = json.dumps(value)
        else:
            self._badges = str(value)

    @property
    def skills(self) -> list[str]:
        if not self._skills:
            return []
        try:
            data = json.loads(self._skills)
            return [str(item) for item in data] if isinstance(data, list) else []
        except ValueError:
            return [item.strip() for item in self._skills.split(',') if item.strip()]

    @skills.setter
    def skills(self, value) -> None:
        if value is None:
            self._skills = None
        elif isinstance(value, list):
            self._skills = json.dumps(value)
        else:
            self._skills = str(value)


class Post(Base):
    __tablename__ = 'posts'

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(256), nullable=True)
    content = Column(Text, nullable=False)
    type = Column(String(64), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    author_id = Column(Integer, ForeignKey('users.id'), nullable=False)

    author = relationship('User', back_populates='posts')
