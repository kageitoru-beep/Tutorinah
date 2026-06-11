from sqlalchemy.orm import Session
from sqlalchemy import desc, and_
from app.database import Message

def create_message(db: Session, sender_id: int, recipient_id: int, content: str):
    message = Message(
        sender_id=sender_id,
        recipient_id=recipient_id,
        content=content
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message

def get_conversation(db: Session, user_id_1: int, user_id_2: int, skip: int = 0, limit: int = 50):
    return db.query(Message).filter(
        (and_(Message.sender_id == user_id_1, Message.recipient_id == user_id_2)) |
        (and_(Message.sender_id == user_id_2, Message.recipient_id == user_id_1))
    ).order_by(desc(Message.created_at)).offset(skip).limit(limit).all()

def mark_as_read(db: Session, message_id: int):
    message = db.query(Message).filter(Message.id == message_id).first()
    if message:
        message.is_read = True
        db.add(message)
        db.commit()
    return message

def get_user_conversations(db: Session, user_id: int):
    messages = db.query(Message).filter(
        (Message.sender_id == user_id) | (Message.recipient_id == user_id)
    ).order_by(desc(Message.created_at)).all()
    
    conversations = {}
    for msg in messages:
        other_user_id = msg.recipient_id if msg.sender_id == user_id else msg.sender_id
        if other_user_id not in conversations:
            conversations[other_user_id] = msg
    
    return list(conversations.values())