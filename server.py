import os
import json
from pathlib import Path
from typing import Optional, List, Dict
import socket
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from jarvis import JarvisAI, JARVIS_SYSTEM_INSTRUCTION
from cert_gen import generate_self_signed_cert

CONFIG_FILE = Path(__file__).parent / "config.json"

def load_config() -> dict:
    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {
        "api_key": os.getenv("GEMINI_API_KEY", ""),
        "model_name": "gemini-2.0-flash",
        "system_instruction": JARVIS_SYSTEM_INSTRUCTION,
        "voice_rate": 1.05,
        "voice_pitch": 0.95
    }

def save_config(cfg: dict):
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2, ensure_ascii=False)

config = load_config()
jarvis_core = JarvisAI(api_key=config.get("api_key"), model_name=config.get("model_name"))
if config.get("system_instruction"):
    jarvis_core.system_instruction = config["system_instruction"]

app = FastAPI(title="VisionIA - JARVIS Copilot")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    image: Optional[str] = None
    prompt: Optional[str] = ""
    history: Optional[List[Dict[str, str]]] = []
    api_key_override: Optional[str] = None

class ConfigUpdateRequest(BaseModel):
    api_key: Optional[str] = None
    model_name: Optional[str] = None
    system_instruction: Optional[str] = None
    voice_rate: Optional[float] = None
    voice_pitch: Optional[float] = None

def get_local_ips():
    ips = []
    try:
        # Connect to a dummy external address to find primary routing interface
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        primary = s.getsockname()[0]
        s.close()
        ips.append(primary)
    except Exception:
        pass
    
    try:
        hostname = socket.gethostname()
        for ip in socket.gethostbyname_ex(hostname)[2]:
            if not ip.startswith("127.") and ip not in ips:
                ips.append(ip)
    except Exception:
        pass
    if not ips:
        ips.append("127.0.0.1")
    return ips

@app.get("/api/info")
def get_info():
    ips = get_local_ips()
    return {
        "status": "online",
        "local_ips": ips,
        "port": 8443,
        "has_api_key": bool(jarvis_core.api_key),
        "model": jarvis_core.model_name
    }

@app.get("/api/config")
def get_current_config():
    return {
        "api_key_set": bool(jarvis_core.api_key),
        "model_name": jarvis_core.model_name,
        "system_instruction": jarvis_core.system_instruction,
        "voice_rate": config.get("voice_rate", 1.05),
        "voice_pitch": config.get("voice_pitch", 0.95),
    }

@app.post("/api/config")
def update_config_endpoint(req: ConfigUpdateRequest):
    if req.api_key is not None:
        config["api_key"] = req.api_key.strip()
    if req.model_name is not None:
        config["model_name"] = req.model_name.strip()
    if req.system_instruction is not None:
        config["system_instruction"] = req.system_instruction.strip()
    if req.voice_rate is not None:
        config["voice_rate"] = req.voice_rate
    if req.voice_pitch is not None:
        config["voice_pitch"] = req.voice_pitch

    save_config(config)
    jarvis_core.update_config(
        api_key=config.get("api_key"),
        model_name=config.get("model_name"),
        system_instruction=config.get("system_instruction")
    )
    return {"status": "updated", "has_api_key": bool(jarvis_core.api_key)}

@app.post("/api/chat")
def chat_endpoint(req: ChatRequest):
    if req.api_key_override:
        jarvis_core.api_key = req.api_key_override.strip()

    response_text = jarvis_core.analyze(
        image_base64=req.image,
        user_prompt=req.prompt or "",
        history=req.history
    )
    return {"reply": response_text}

# Mount static files (serves from root or static)
web_dir = Path(__file__).parent
if not (web_dir / "index.html").exists():
    web_dir = web_dir / "static"
app.mount("/", StaticFiles(directory=str(web_dir), html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    ips = get_local_ips()
    cert_file, key_file = generate_self_signed_cert(
        cert_path=str(Path(__file__).parent / "cert.pem"),
        key_path=str(Path(__file__).parent / "key.pem"),
        ip_addresses=ips
    )

    print("=" * 60)
    print(" 🚀 VISION IA - J.A.R.V.I.S. COPILOT ONLINE")
    print("=" * 60)
    print("No computador (navegador):")
    print("  https://localhost:8443")
    print("\nNo smartphone (conectado no mesmo Wi-Fi):")
    for ip in ips:
        print(f"  https://{ip}:8443")
    print("=" * 60)
    print("Nota: Ao abrir no celular pela primeira vez, aceite o aviso de segurança")
    print("do certificado autoassinado para liberar câmera e microfone.")
    print("=" * 60)

    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=8443,
        ssl_certfile=cert_file,
        ssl_keyfile=key_file,
        reload=False
    )
