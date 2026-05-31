"""
providers/claude_provider.py - Anthropic Claude Provider
---------------------------------------------------------
Uses the anthropic SDK when an API key is configured.
"""

from providers.base_provider import BaseProvider
from config import Config


class ClaudeProvider(BaseProvider):
    name = "Claude"

    def __init__(self):
        self.api_key = Config.ANTHROPIC_API_KEY
        self._client = None
        if self.api_key:
            try:
                import anthropic
                self._client = anthropic.Anthropic(api_key=self.api_key)
            except ImportError:
                print("[Claude] anthropic package not installed. Run: pip install anthropic")

    def is_available(self) -> bool:
        return bool(self.api_key and self._client)

    def chat(self, messages: list[dict], **kwargs) -> str:
        if not self.is_available():
            return (
                "🤖 **Claude** provider selected.\n\n"
                "To enable live AI responses, set your **ANTHROPIC_API_KEY** environment variable:\n\n"
                "```\nexport ANTHROPIC_API_KEY=your_key_here\n```\n\n"
                "Get an API key at [Anthropic Console](https://console.anthropic.com/)."
            )

        try:
            response = self._client.messages.create(
                model="claude-3-haiku-20240307",  # fast and affordable default
                max_tokens=2048,
                messages=messages,
            )
            return response.content[0].text
        except Exception as e:
            return f"❌ Claude error: {str(e)}"