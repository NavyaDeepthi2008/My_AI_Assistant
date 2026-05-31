"""
database.py - SQLite Database Layer
--------------------------------------
Handles all database operations:
  • initialise tables
  • CRUD for chat sessions and messages
"""

import sqlite3
import os
from datetime import datetime
from config import Config


def get_connection():
    """Return a new SQLite connection with row_factory so rows behave like dicts."""
    os.makedirs(Config.DATABASE_DIR, exist_ok=True)
    conn = sqlite3.connect(Config.DATABASE_PATH)
    conn.row_factory = sqlite3.Row          # lets us do row["column_name"]
    conn.execute("PRAGMA journal_mode=WAL") # safer concurrent writes
    return conn


def init_db():
    """Create tables if they don't exist yet. Called once at startup."""
    conn = get_connection()
    cursor = conn.cursor()

    # ── chat_sessions ──────────────────────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS chat_sessions (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT    NOT NULL DEFAULT 'New Chat',
            provider    TEXT    NOT NULL DEFAULT 'gemini',
            created_at  TEXT    NOT NULL,
            updated_at  TEXT    NOT NULL
        )
    """)

    # ── messages ───────────────────────────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id  INTEGER NOT NULL,
            role        TEXT    NOT NULL,   -- 'user' or 'assistant'
            content     TEXT    NOT NULL,
            provider    TEXT    NOT NULL DEFAULT 'gemini',
            created_at  TEXT    NOT NULL,
            FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
        )
    """)

    conn.commit()
    conn.close()
    print("[DB] Tables ready.")


# ── Chat Sessions ──────────────────────────────────────────────────────────────

def create_session(title="New Chat", provider="gemini"):
    now = datetime.utcnow().isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO chat_sessions (title, provider, created_at, updated_at) VALUES (?,?,?,?)",
        (title, provider, now, now)
    )
    conn.commit()
    session_id = cursor.lastrowid
    conn.close()
    return get_session(session_id)


def get_all_sessions():
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM chat_sessions ORDER BY updated_at DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_session(session_id):
    conn = get_connection()
    row = conn.execute(
        "SELECT * FROM chat_sessions WHERE id = ?", (session_id,)
    ).fetchone()
    conn.close()
    return dict(row) if row else None


def update_session(session_id, title=None, provider=None):
    now = datetime.utcnow().isoformat()
    conn = get_connection()
    if title is not None and provider is not None:
        conn.execute(
            "UPDATE chat_sessions SET title=?, provider=?, updated_at=? WHERE id=?",
            (title, provider, now, session_id)
        )
    elif title is not None:
        conn.execute(
            "UPDATE chat_sessions SET title=?, updated_at=? WHERE id=?",
            (title, now, session_id)
        )
    elif provider is not None:
        conn.execute(
            "UPDATE chat_sessions SET provider=?, updated_at=? WHERE id=?",
            (provider, now, session_id)
        )
    conn.commit()
    conn.close()
    return get_session(session_id)


def delete_session(session_id):
    conn = get_connection()
    conn.execute("DELETE FROM chat_sessions WHERE id = ?", (session_id,))
    conn.commit()
    conn.close()


def touch_session(session_id):
    """Update updated_at timestamp (called after a new message)."""
    conn = get_connection()
    conn.execute(
        "UPDATE chat_sessions SET updated_at=? WHERE id=?",
        (datetime.utcnow().isoformat(), session_id)
    )
    conn.commit()
    conn.close()


# ── Messages ───────────────────────────────────────────────────────────────────

def add_message(session_id, role, content, provider="gemini"):
    now = datetime.utcnow().isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO messages (session_id, role, content, provider, created_at) VALUES (?,?,?,?,?)",
        (session_id, role, content, provider, now)
    )
    conn.commit()
    msg_id = cursor.lastrowid
    conn.close()
    touch_session(session_id)
    return get_message(msg_id)


def get_message(msg_id):
    conn = get_connection()
    row = conn.execute("SELECT * FROM messages WHERE id=?", (msg_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def get_messages_for_session(session_id):
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM messages WHERE session_id=? ORDER BY created_at ASC",
        (session_id,)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def delete_messages_for_session(session_id):
    conn = get_connection()
    conn.execute("DELETE FROM messages WHERE session_id=?", (session_id,))
    conn.commit()
    conn.close()


def search_sessions(query):
    """Simple full-text search across session titles and message content."""
    conn = get_connection()
    like = f"%{query}%"
    rows = conn.execute("""
        SELECT DISTINCT cs.*
        FROM chat_sessions cs
        LEFT JOIN messages m ON m.session_id = cs.id
        WHERE cs.title LIKE ? OR m.content LIKE ?
        ORDER BY cs.updated_at DESC
    """, (like, like)).fetchall()
    conn.close()
    return [dict(r) for r in rows]