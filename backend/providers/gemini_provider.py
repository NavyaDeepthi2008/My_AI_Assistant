"""
providers/gemini_provider.py - Google Gemini Provider
------------------------------------------------------
Uses the google-generativeai SDK when an API key is configured.
Falls back to an informative placeholder when no key is set.
"""

from providers.base_provider import BaseProvider
from config import Config


class GeminiProvider(BaseProvider):
    name = "Gemini"

    def __init__(self):
        self.api_key = Config.GEMINI_API_KEY
        self._client = None
        if self.api_key:
            try:
                import google.generativeai as genai
                genai.configure(api_key=self.api_key)
                self._client = genai.GenerativeModel("gemini-1.5-flash")
            except ImportError:
                print("[Gemini] google-generativeai not installed. Run: pip install google-generativeai")

    def is_available(self) -> bool:
        return bool(self.api_key and self._client)

    def chat(self, messages: list[dict], **kwargs) -> str:
        if not self.is_available():
            return (
                "🤖 **Gemini** provider selected.\n\n"
                "To enable live AI responses, set your **GEMINI_API_KEY** environment variable:\n\n"
                "```\nexport GEMINI_API_KEY=your_key_here\n```\n\n"
                "Get a free key at [Google AI Studio](https://aistudio.google.com/app/apikey)."
            )

        # Convert message history to Gemini's format
        history = []
        for msg in messages[:-1]:    # all but the last (that's the new user turn)
            history.append({
                "role": "user" if msg["role"] == "user" else "model",
                "parts": [msg["content"]]
            })

        user_message = messages[-1]["content"]

        try:
            chat_session = self._client.start_chat(history=history)
            response = chat_session.send_message(user_message)
            return response.text
        except Exception as e:
            return f"❌ Gemini error: {str(e)}"