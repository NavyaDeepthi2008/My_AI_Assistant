"""
providers/openai_provider.py - OpenAI (ChatGPT) Provider
---------------------------------------------------------
Uses the openai SDK when an API key is configured.
"""

from providers.base_provider import BaseProvider
from config import Config


class OpenAIProvider(BaseProvider):
    name = "ChatGPT"

    def __init__(self):
        self.api_key = Config.OPENAI_API_KEY
        self._client = None
        if self.api_key:
            try:
                from openai import OpenAI
                self._client = OpenAI(api_key=self.api_key)
            except ImportError:
                print("[OpenAI] openai package not installed. Run: pip install openai")

    def is_available(self) -> bool:
        return bool(self.api_key and self._client)

    def chat(self, messages: list[dict], **kwargs) -> str:
        if not self.is_available():
            return (
                "🤖 **ChatGPT** provider selected.\n\n"
                "To enable live AI responses, set your **OPENAI_API_KEY** environment variable:\n\n"
                "```\nexport OPENAI_API_KEY=your_key_here\n```\n\n"
                "Get an API key at [OpenAI Platform](https://platform.openai.com/api-keys)."
            )

        try:
            response = self._client.chat.completions.create(
                model="gpt-4o-mini",      # cost-effective default
                messages=messages,
                max_tokens=2048,
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"❌ OpenAI error: {str(e)}"