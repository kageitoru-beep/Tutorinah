from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import MessageCreate, MessageResponse
from app.auth.jwt import verify_token
from app.messages.crud import (
    create_message,
    get_conversation,
    mark_as_read,
    get_user_conversations
)

router = APIRouter(prefix="/messages", tags=["messages"])

def get_current_user_id(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    try:
        user_id = verify_token(token)
        return user_id
    except:
        return None

@router.post("/", response_model=MessageResponse)
def send_message(message_create: MessageCreate, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    message = create_message(db, current_user_id, message_create.recipient_id, message_create.content)
    return message

@router.get("/conversations", response_model=list[MessageResponse])
def list_conversations(current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    return get_user_conversations(db, current_user_id)

@router.get("/conversation/{other_user_id}", response_model=list[MessageResponse])
def get_user_conversation(other_user_id: int, skip: int = 0, limit: int = 50, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    return get_conversation(db, current_user_id, other_user_id, skip, limit)

@router.patch("/{message_id}/read")
def mark_message_read(message_id: int, current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not current_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    message = mark_as_read(db, message_id)
    if message:
        return {"message": "Marked as read"}
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")