"""
providers/provider_manager.py - Central Provider Router
---------------------------------------------------------
• Maintains one singleton instance of every provider.
• Routes chat requests to the currently selected provider.
• The frontend never knows which AI backend is in use.
"""

from providers.gemini_provider   import GeminiProvider
from providers.openai_provider   import OpenAIProvider
from providers.claude_provider   import ClaudeProvider
from providers.deepseek_provider import DeepSeekProvider
from providers.ollama_provider   import OllamaProvider


class ProviderManager:
    """Singleton-style manager that holds all provider instances."""

    # Map of provider key (stored in DB) → provider class
    PROVIDER_REGISTRY = {
        "gemini":   GeminiProvider,
        "chatgpt":  OpenAIProvider,
        "claude":   ClaudeProvider,
        "deepseek": DeepSeekProvider,
        "ollama":   OllamaProvider,
    }

    def __init__(self):
        # Instantiate every provider once at startup
        self._providers = {
            key: cls() for key, cls in self.PROVIDER_REGISTRY.items()
        }

    def get_provider(self, key: str):
        """Return the provider object for the given key (case-insensitive)."""
        return self._providers.get(key.lower())

    def chat(self, provider_key: str, messages: list[dict]) -> str:
        """
        Route a conversation to the selected provider and return its response.

        Parameters
        ----------
        provider_key : str  e.g. "gemini", "chatgpt", "claude"
        messages     : list of {"role": "user"|"assistant", "content": "..."}
        """
        provider = self.get_provider(provider_key)
        if provider is None:
            return (
                f"❌ Unknown provider '{provider_key}'. "
                "Available: gemini, chatgpt, claude, deepseek, ollama."
            )
        return provider.chat(messages)

    def list_providers(self) -> list[dict]:
        """Return metadata about all providers (for the UI model selector)."""
        result = []
        for key, provider in self._providers.items():
            result.append({
                "key":       key,
                "name":      provider.name,
                "available": provider.is_available(),
            })
        return result


# ── Module-level singleton ─────────────────────────────────────────────────────
provider_manager = ProviderManager()