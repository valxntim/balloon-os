from datetime import datetime

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(title="BalloonOS Brain")

# --- CLEAN CODE: O Contrato de Dados (DTO) ---
# Isso garante que só aceitamos dados no formato certo.
# Se o Node mandar algo errado, o Python rejeita automaticamente.
class WhatsAppMessage(BaseModel):
    sender_id: str
    sender_name: str | None = "Desconhecido" # O pipe | significa "ou" (Optional)
    chat_id: str
    is_group: bool
    message: str
    has_media: bool

@app.get("/")
def health_check():
    return {"status": "Brain is operational 🧠"}

@app.post("/webhook")
def receive_whatsapp_event(data: WhatsAppMessage):
    """
    Recebe o evento do Node.js e decide o que fazer.
    """
    print("\n🐍 [PYTHON RECEBEU]:")
    print(f"   De: {data.sender_name} ({data.sender_id})")
    
    if data.is_group:
        print(f"   ⚠️ Ignorando mensagem de grupo por segurança.")
        return {"status": "ignored_group"}
    
    print(f"   Mensagem: {data.message}")
    
    # AQUI ENTRARÁ A IA NO FUTURO
    # resposta = ia.gerar_resposta(data.message)
    
    return {"status": "processed"}