"""
config.py - Application Configuration
--------------------------------------
Central configuration for the entire app.
API keys are read from environment variables for security.
"""

import os

class Config:
    # ── Flask ──────────────────────────────────────────────
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-key-change-in-production")
    DEBUG      = os.environ.get("DEBUG", "True") == "True"

    # ── Database ───────────────────────────────────────────
    BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
    DATABASE_DIR = os.path.join(BASE_DIR, "database")
    DATABASE_PATH = os.path.join(DATABASE_DIR, "assistant.db")

    # ── AI Provider API Keys (set via environment variables) ─
    GEMINI_API_KEY   = os.environ.get("GEMINI_API_KEY",   "")
    OPENAI_API_KEY   = os.environ.get("OPENAI_API_KEY",   "")
    ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")
    DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "")
    OLLAMA_BASE_URL  = os.environ.get("OLLAMA_BASE_URL",  "http://localhost:11434")

    # ── Default model ──────────────────────────────────────
    DEFAULT_PROVIDER = "gemini"

    # ── CORS (for development) ─────────────────────────────
    CORS_ORIGINS = ["http://localhost:5000", "http://127.0.0.1:5000"]