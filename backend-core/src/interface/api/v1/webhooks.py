from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

router = APIRouter()


class MessageWebhook(BaseModel):
    """Incoming message from WhatsApp Engine"""
    from_: str = None  # Phone number
    body: str
    timestamp: int
    isGroup: bool = False

    class Config:
        populate_by_name = True


@router.post("/webhooks/message")
async def receive_message(message: MessageWebhook):
    """
    Receive messages from WhatsApp Engine
    Dispatches to appropriate agent handlers
    """
    try:
        print(f"📨 Received message from {message.from_}: {message.body}")
        
        # TODO: Implement agent routing logic
        # - Parse message intent
        # - Route to Sales/Inventory/Support agents
        # - Call Groq LLM for response
        # - Send response back via WhatsApp Engine
        
        return {
            "success": True,
            "message": "Webhook received",
            "phone": message.from_,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/webhooks/status")
async def webhook_status():
    """Check webhook service status"""
    return {
        "status": "active",
        "webhooks": ["message"],
    }
