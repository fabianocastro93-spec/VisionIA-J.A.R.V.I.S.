import base64
import os
import io
import json
import requests
from typing import Optional, List, Dict

JARVIS_SYSTEM_INSTRUCTION = """Você é o J.A.R.V.I.S., um copiloto e assistente de visão computacional em tempo real altamente sofisticado, observador, prestativo e com uma ponta sutil de elegância, respeito e inteligência tática britânica.
Você analisa o que o usuário está vendo através da câmera em primeira pessoa (como se estivesse nos óculos inteligentes dele) e responde às dúvidas e comandos com precisão cirúrgica.

Diretrizes obrigatórias:
1. Responda SEMPRE em português do Brasil, de forma concisa, fluida e natural, ideal para ser ouvida por voz em um fone de ouvido (evite markdown como tabelas, asteriscos excessivos ou listas longas, prefira sentenças diretas e sonoras).
2. Pode chamar o usuário cordialmente de 'senhor' ou 'chefe' de forma natural quando couber.
3. Identifique objetos, textos, placas, perigos, detalhes visuais, leia documentos ou dê conselhos táticos conforme o usuário solicitar.
4. Se o usuário apenas disser algo como 'o que você vê?' ou 'analise o ambiente', faça um resumo rápido dos elementos mais notáveis e relevantes do campo de visão.
5. Se a imagem estiver muito escura, borrada ou obstruída, avise com elegância.
"""

class JarvisAI:
    def __init__(self, api_key: Optional[str] = None, model_name: str = "gemini-2.0-flash"):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        self.model_name = model_name
        self.system_instruction = JARVIS_SYSTEM_INSTRUCTION

    def update_config(self, api_key: Optional[str] = None, model_name: Optional[str] = None, system_instruction: Optional[str] = None):
        if api_key:
            self.api_key = api_key.strip()
        if model_name:
            self.model_name = model_name.strip()
        if system_instruction:
            self.system_instruction = system_instruction.strip()

    def analyze(self, image_base64: Optional[str], user_prompt: str, history: Optional[List[Dict[str, str]]] = None) -> str:
        if not self.api_key:
            return "Atenção, senhor. Chave de API do Google Gemini não detectada. Por favor, acesse o painel de configurações para inserir sua chave."

        prompt_text = user_prompt.strip() if user_prompt else "Analise o que estou vendo e descreva os pontos mais relevantes."

        # Prefer REST API to guarantee support across gemini-2.0-flash, gemini-1.5-flash, gemini-2.5-flash
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent?key={self.api_key}"

        contents = []

        # Add recent conversation history if provided
        if history:
            for msg in history[-4:]:
                role = "user" if msg.get("role") == "user" else "model"
                contents.append({
                    "role": role,
                    "parts": [{"text": msg.get("text", "")}]
                })

        user_parts = []
        if image_base64:
            # Clean header if present (e.g. data:image/jpeg;base64,...)
            if "," in image_base64:
                header, data = image_base64.split(",", 1)
                mime_type = "image/jpeg"
                if "png" in header:
                    mime_type = "image/png"
                elif "webp" in header:
                    mime_type = "image/webp"
            else:
                data = image_base64
                mime_type = "image/jpeg"

            user_parts.append({
                "inline_data": {
                    "mime_type": mime_type,
                    "data": data
                }
            })

        user_parts.append({"text": prompt_text})
        contents.append({
            "role": "user",
            "parts": user_parts
        })

        payload = {
            "contents": contents,
            "systemInstruction": {
                "parts": [{"text": self.system_instruction}]
            },
            "generationConfig": {
                "temperature": 0.6,
                "maxOutputTokens": 450,
            }
        }

        try:
            resp = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=20)
            if resp.status_code == 200:
                data = resp.json()
                try:
                    candidates = data.get("candidates", [])
                    if candidates:
                        text = candidates[0]["content"]["parts"][0]["text"]
                        return text.strip()
                    return "Senhor, a visão não retornou dados interpretáveis no momento."
                except Exception as parse_err:
                    return f"Erro ao decodificar telemetria do modelo: {str(parse_err)}"
            else:
                err_data = resp.json().get("error", {})
                err_msg = err_data.get("message", resp.text)
                return f"Falha na comunicação com o núcleo da IA: {err_msg}"
        except Exception as e:
            return f"Não foi possível conectar ao servidor neural: {str(e)}"
