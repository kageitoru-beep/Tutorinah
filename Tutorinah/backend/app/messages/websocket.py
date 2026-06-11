from fastapi import WebSocket, status
from typing import Dict, Set
import json
from datetime import datetime

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, Set[WebSocket]] = {}
        self.typing_users: Dict[int, Set[int]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)
    
    def disconnect(self, websocket: WebSocket, user_id: int):
        self.active_connections[user_id].discard(websocket)
        if not self.active_connections[user_id]:
            del self.active_connections[user_id]
    
    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)
    
    async def broadcast_to_user(self, message: str, user_id: int):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_text(message)
                except:
                    pass
    
    async def send_chat_message(self, sender_id: int, recipient_id: int, content: str):
        message = {
            "type": "message",
            "sender_id": sender_id,
            "content": content,
            "timestamp": datetime.utcnow().isoformat()
        }
        await self.broadcast_to_user(json.dumps(message), recipient_id)
    
    async def send_typing_indicator(self, sender_id: int, recipient_id: int, is_typing: bool):
        message = {
            "type": "typing",
            "sender_id": sender_id,
            "is_typing": is_typing
        }
        await self.broadcast_to_user(json.dumps(message), recipient_id)

manager = ConnectionManager()