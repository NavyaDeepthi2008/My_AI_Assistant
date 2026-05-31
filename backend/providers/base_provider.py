"""
providers/base_provider.py - Abstract Base Class for AI Providers
------------------------------------------------------------------
Every provider (Gemini, OpenAI, Claude, …) must inherit from this
class and implement the `chat` method.
"""

from abc import ABC, abstractmethod


class BaseProvider(ABC):
    """All AI providers must implement this interface."""

    # Human-readable name shown in the UI
    name: str = "Base Provider"

    @abstractmethod
    def chat(self, messages: list[dict], **kwargs) -> str:
        """
        Send a conversation to the AI and return the response text.

        Parameters
        ----------
        messages : list of dict
            Conversation history in OpenAI-style format:
            [{"role": "user"|"assistant", "content": "..."}]

        Returns
        -------
        str  – The AI's response text.
        """

    def is_available(self) -> bool:
        """
        Return True if this provider is properly configured (API key set, etc.).
        Override in subclasses.
        """
        return False