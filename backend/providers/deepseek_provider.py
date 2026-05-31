"""
providers/deepseek_provider.py - DeepSeek Provider
----------------------------------------------------
DeepSeek uses an OpenAI-compatible API, so we reuse the openai SDK.
"""

from providers.base_provider import BaseProvider
from config import Config


class DeepSeekProvider(BaseProvider):
    name = "DeepSeek"

    def __init__(self):
        self.api_key = Config.DEEPSEEK_API_KEY
        self._client = None
        if self.api_key:
            try:
                from openai import OpenAI
                self._client = OpenAI(
                    api_key=self.api_key,
                    base_url="https://api.deepseek.com/v1"
                )
            except ImportError:
                print("[DeepSeek] openai package not installed. Run: pip install openai")

    def is_available(self) -> bool:
        return bool(self.api_key and self._client)

    def chat(self, messages: list[dict], **kwargs) -> str:
        if not self.is_available():
            return (
                "🤖 **DeepSeek** provider selected.\n\n"
                "To enable live AI responses, set your **DEEPSEEK_API_KEY** environment variable:\n\n"
                "```\nexport DEEPSEEK_API_KEY=your_key_here\n```\n\n"
                "Get an API key at [DeepSeek Platform](https://platform.deepseek.com/)."
            )

        try:
            response = self._client.chat.completions.create(
                model="deepseek-chat",
                messages=messages,
                max_tokens=2048,
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"❌ DeepSeek error: {str(e)}"