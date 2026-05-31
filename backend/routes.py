"""
routes.py - All Flask API Routes
---------------------------------
Every route follows REST conventions and returns JSON.
"""

from flask import Blueprint, request, jsonify, current_app
import database as db
from providers.provider_manager import provider_manager

api = Blueprint("api", __name__, url_prefix="/api")


# ─── Helper ────────────────────────────────────────────────────────────────────

def err(msg: str, code: int = 400):
    return jsonify({"error": msg}), code


# ─── Provider list ─────────────────────────────────────────────────────────────

@api.get("/providers")
def list_providers():
    """Return all available AI providers and their status."""
    return jsonify(provider_manager.list_providers())


# ─── Chat Sessions ─────────────────────────────────────────────────────────────

@api.get("/chats")
def get_chats():
    """Return all chat sessions, newest first."""
    query = request.args.get("q", "").strip()
    if query:
        sessions = db.search_sessions(query)
    else:
        sessions = db.get_all_sessions()
    return jsonify(sessions)


@api.post("/chats")
def create_chat():
    """Create a new empty chat session."""
    data     = request.get_json(silent=True) or {}
    title    = data.get("title",    "New Chat")
    provider = data.get("provider", "gemini")
    session  = db.create_session(title=title, provider=provider)
    return jsonify(session), 201


@api.get("/chats/<int:chat_id>")
def get_chat(chat_id):
    """Return a single chat session with all its messages."""
    session = db.get_session(chat_id)
    if not session:
        return err("Chat not found", 404)
    messages = db.get_messages_for_session(chat_id)
    return jsonify({**session, "messages": messages})


@api.put("/chats/<int:chat_id>")
def update_chat(chat_id):
    """Rename a chat or change its provider."""
    session = db.get_session(chat_id)
    if not session:
        return err("Chat not found", 404)
    data     = request.get_json(silent=True) or {}
    title    = data.get("title")
    provider = data.get("provider")
    updated  = db.update_session(chat_id, title=title, provider=provider)
    return jsonify(updated)


@api.delete("/chats/<int:chat_id>")
def delete_chat(chat_id):
    """Delete a chat session and all its messages."""
    if not db.get_session(chat_id):
        return err("Chat not found", 404)
    db.delete_session(chat_id)
    return jsonify({"message": "Deleted successfully"})


# ─── Send a Message ────────────────────────────────────────────────────────────

@api.post("/chat")
def send_message():
    """
    Core endpoint: receive user message, call AI provider, save both turns,
    return AI response.

    Body:
        session_id : int   (optional – creates new session if omitted)
        message    : str
        provider   : str   (optional – defaults to session's provider)
    """
    data = request.get_json(silent=True) or {}

    user_text  = (data.get("message") or "").strip()
    session_id = data.get("session_id")
    provider   = data.get("provider", "gemini").lower()

    if not user_text:
        return err("message is required")

    # ── Get or create session ──────────────────────────────
    if session_id:
        session = db.get_session(session_id)
        if not session:
            return err("Chat session not found", 404)
        # If provider changed, update the session
        if session["provider"] != provider:
            db.update_session(session_id, provider=provider)
    else:
        # Auto-title: first 50 chars of the message
        title   = user_text[:50] + ("…" if len(user_text) > 50 else "")
        session = db.create_session(title=title, provider=provider)
        session_id = session["id"]

    # ── Save user message ──────────────────────────────────
    db.add_message(session_id, "user", user_text, provider)

    # ── Build conversation history for the provider ────────
    history = db.get_messages_for_session(session_id)
    messages_payload = [
        {"role": m["role"], "content": m["content"]}
        for m in history
    ]

    # ── Call AI provider ───────────────────────────────────
    ai_response = provider_manager.chat(provider, messages_payload)

    # ── Save AI response ───────────────────────────────────
    db.add_message(session_id, "assistant", ai_response, provider)

    # ── Auto-update title after first exchange ─────────────
    fresh_session = db.get_session(session_id)
    if fresh_session["title"] == "New Chat":
        db.update_session(session_id, title=user_text[:50])

    return jsonify({
        "session_id": session_id,
        "response":   ai_response,
        "session":    db.get_session(session_id),
    })


# ─── Clear messages in a session ───────────────────────────────────────────────

@api.delete("/chats/<int:chat_id>/messages")
def clear_messages(chat_id):
    """Delete all messages in a session without deleting the session."""
    if not db.get_session(chat_id):
        return err("Chat not found", 404)
    db.delete_messages_for_session(chat_id)
    return jsonify({"message": "Messages cleared"})


# ─── Export chat as plain text ─────────────────────────────────────────────────

@api.get("/chats/<int:chat_id>/export")
def export_chat(chat_id):
    """Return the conversation as a plain-text string for download."""
    session = db.get_session(chat_id)
    if not session:
        return err("Chat not found", 404)
    messages = db.get_messages_for_session(chat_id)

    lines = [f"Chat: {session['title']}", f"Provider: {session['provider']}", ""]
    for m in messages:
        label = "You" if m["role"] == "user" else "AI"
        lines.append(f"[{m['created_at']}] {label}:")
        lines.append(m["content"])
        lines.append("")

    return jsonify({"text": "\n".join(lines), "title": session["title"]})