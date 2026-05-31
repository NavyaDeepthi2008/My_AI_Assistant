"""
app.py - Flask Application Entry Point
----------------------------------------
Starts the server, registers blueprints, initialises the database,
and serves the frontend HTML.
"""

import os
import sys

# Make sure Python can find all our modules in the backend folder
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, send_from_directory
from config import Config
import database as db
from routes import api


# ── Create the Flask app ───────────────────────────────────────────────────────
app = Flask(
    __name__,
    static_folder=os.path.join(os.path.dirname(__file__), "..", "frontend", "static"),
    template_folder=os.path.join(os.path.dirname(__file__), "..", "frontend", "templates"),
)
app.config.from_object(Config)

# ── Register API blueprint ─────────────────────────────────────────────────────
app.register_blueprint(api)

# ── Serve the frontend ─────────────────────────────────────────────────────────
@app.route("/")
@app.route("/<path:path>")
def serve_frontend(path=""):
    """
    Serve index.html for the root URL.
    For any other path, try to serve it as a static file,
    then fall back to index.html (SPA behaviour).
    """
    frontend_dir = os.path.join(os.path.dirname(__file__), "..", "frontend")
    if path and os.path.exists(os.path.join(frontend_dir, "static", path)):
        return send_from_directory(os.path.join(frontend_dir, "static"), path)
    return send_from_directory(os.path.join(frontend_dir, "templates"), "index.html")


# ── Bootstrap ──────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    db.init_db()          # create SQLite tables if they don't exist
    print("\n🚀  My AI Assistant running at  http://127.0.0.1:5000\n")
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=Config.DEBUG,
    )