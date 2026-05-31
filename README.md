# ✨ My AI Assistant

A production-style, full-stack AI chat platform built with **Flask + SQLite + HTML/CSS/JS**.  
Switch between **Gemini, ChatGPT, Claude, DeepSeek, and Ollama** — all from one beautiful interface.

---

## 📁 Project Structure

```
my-ai-assistant/
├── backend/
│   ├── app.py                   ← Flask entry point (run this)
│   ├── config.py                ← All configuration & API keys
│   ├── routes.py                ← REST API endpoints
│   ├── database.py              ← SQLite helper functions
│   ├── database/
│   │   └── assistant.db         ← Auto-created SQLite database
│   └── providers/
│       ├── __init__.py
│       ├── base_provider.py     ← Abstract base class
│       ├── provider_manager.py  ← Routes requests to correct AI
│       ├── gemini_provider.py   ← Google Gemini
│       ├── openai_provider.py   ← OpenAI / ChatGPT
│       ├── claude_provider.py   ← Anthropic Claude
│       ├── deepseek_provider.py ← DeepSeek
│       └── ollama_provider.py   ← Local Ollama models
├── frontend/
│   ├── static/
│   │   ├── css/style.css        ← All styles (dark + light mode)
│   │   └── js/app.js            ← All frontend logic
│   └── templates/
│       └── index.html           ← Main HTML page
├── requirements.txt
└── README.md
```

---

## 🚀 Quick Start

### 1. Install Python (if not installed)
Download Python 3.10+ from https://python.org

### 2. Navigate to the project
```bash
cd my-ai-assistant
```

### 3. Create a virtual environment (recommended)
```bash
python -m venv venv

# On Mac/Linux:
source venv/bin/activate

# On Windows:
venv\Scripts\activate
```

### 4. Install dependencies
```bash
pip install -r requirements.txt
```

### 5. Run the application
```bash
cd backend
python app.py
```

### 6. Open in browser
```
http://127.0.0.1:5000
```

---

## 🤖 Connect AI Providers

### Gemini (Google)
1. Get a free API key: https://aistudio.google.com/app/apikey
2. Set the environment variable:
   ```bash
   # Mac/Linux
   export GEMINI_API_KEY=your_key_here

   # Windows
   set GEMINI_API_KEY=your_key_here
   ```
3. Restart the server

### ChatGPT (OpenAI)
1. Get an API key: https://platform.openai.com/api-keys
2. Set the environment variable:
   ```bash
   export OPENAI_API_KEY=your_key_here
   ```

### Claude (Anthropic)
1. Get an API key: https://console.anthropic.com
2. Set the environment variable:
   ```bash
   export ANTHROPIC_API_KEY=your_key_here
   ```

### DeepSeek
1. Get an API key: https://platform.deepseek.com
2. Set the environment variable:
   ```bash
   export DEEPSEEK_API_KEY=your_key_here
   ```

### Ollama (Local Models – FREE, no API key)
1. Install Ollama: https://ollama.com
2. Start Ollama server:
   ```bash
   ollama serve
   ```
3. Pull a model (e.g. Llama 3):
   ```bash
   ollama pull llama3
   ```
4. Ollama works automatically – no API key needed!

---

## 🌐 API Reference

| Method | Endpoint                      | Description                        |
|--------|-------------------------------|------------------------------------|
| GET    | `/api/providers`              | List all AI providers + status     |
| GET    | `/api/chats`                  | Get all chat sessions              |
| GET    | `/api/chats?q=term`           | Search chat sessions               |
| POST   | `/api/chats`                  | Create new chat session            |
| GET    | `/api/chats/<id>`             | Get session + messages             |
| PUT    | `/api/chats/<id>`             | Rename / change provider           |
| DELETE | `/api/chats/<id>`             | Delete session                     |
| POST   | `/api/chat`                   | Send message, get AI response      |
| DELETE | `/api/chats/<id>/messages`    | Clear messages in session          |
| GET    | `/api/chats/<id>/export`      | Export chat as text                |

---

## ⌨️ Keyboard Shortcuts

| Shortcut         | Action           |
|------------------|------------------|
| `Enter`          | Send message     |
| `Shift + Enter`  | New line         |
| `Ctrl + N`       | New chat         |
| `Ctrl + K`       | Search chats     |
| `Escape`         | Close modals     |

---

## 🚢 Deployment (Production)

### Option 1: Heroku
```bash
pip install gunicorn
echo "web: gunicorn -w 4 -b 0.0.0.0:\$PORT backend.app:app" > Procfile
```

### Option 2: Railway / Render
- Connect your GitHub repo
- Set start command: `cd backend && python app.py`
- Add environment variables for API keys

### Option 3: VPS (Ubuntu)
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

---

## 🛠️ Customisation

- **Change default model**: Edit `DEFAULT_PROVIDER` in `backend/config.py`
- **Add a new AI provider**: Create a new file in `backend/providers/`, inherit from `BaseProvider`, register it in `ProviderManager`
- **Change theme colours**: Edit CSS variables in `frontend/static/css/style.css`

---

## 📦 Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Backend    | Python 3.10+, Flask 3.x                 |
| Database   | SQLite (via Python's built-in sqlite3)  |
| Frontend   | HTML5, CSS3, Vanilla JavaScript         |
| AI Layer   | Abstracted provider architecture        |

---

Built with ❤️ as a GitHub & resume-worthy project.