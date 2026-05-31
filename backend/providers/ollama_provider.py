"""
providers/ollama_provider.py - Ollama (Local Models) Provider
--------------------------------------------------------------
Communicates with a locally-running Ollama server via its REST API.
No API key required — just run `ollama serve` locally.
"""

import json
import urllib.request
import urllib.error

from providers.base_provider import BaseProvider
from config import Config


class OllamaProvider(BaseProvider):
    name = "Ollama"

    def __init__(self):
        self.base_url = Config.OLLAMA_BASE_URL.rstrip("/")
        self.model    = "llama3"    # default model; change as needed

    def is_available(self) -> bool:
        """Check whether the Ollama server is reachable."""
        try:
            urllib.request.urlopen(f"{self.base_url}/api/tags", timeout=2)
            return True
        except Exception:
            return False

    def chat(self, messages: list[dict], **kwargs) -> str:
        if not self.is_available():
            return (
                "🤖 **Ollama** provider selected.\n\n"
                "To enable local AI responses:\n\n"
                "1. Install Ollama from [ollama.com](https://ollama.com)\n"
                "2. Run `ollama serve` in a terminal\n"
                "3. Pull a model: `ollama pull llama3`\n\n"
                f"Expected server URL: `{self.base_url}`"
            )

        payload = json.dumps({
            "model": self.model,
            "messages": messages,
            "stream": False
        }).encode("utf-8")

        req = urllib.request.Request(
            f"{self.base_url}/api/chat",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["message"]["content"]
        except Exception as e:
            return f"❌ Ollama error: {str(e)}"