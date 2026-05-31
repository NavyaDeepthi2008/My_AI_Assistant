# ✨ My AI Assistant

A production-style, full-stack AI chat platform built with **Flask + SQLite + HTML/CSS/JS**.  
Switch between **Gemini, ChatGPT, Claude, DeepSeek, and Ollama** — all from one beautiful interface.

---

## ✨ Features

- Multi-provider AI architecture
- Support for Gemini, ChatGPT, Claude, DeepSeek, and Ollama
- Modern and responsive user interface
- Dark and Light theme support
- Chat history management, rename and organize chat sessions
- Create, search and manage multiple conversations instantly
- Export conversations as text files
- SQLite database integration for local data storage
- REST API backend built with Flask
- Provider-based architecture for easy AI integration
- Settings panel for AI provider configuration
- Keyboard shortcuts for faster navigation
- Mobile-friendly design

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

## Live Demo

[Launch My AI Assistant](https://my-ai-assistant-0b5m.onrender.com/)

---

## Screenshots

### Main Interface1 (blacktheme)

![UI-blacktheme](Screenshots/UI-blacktheme.png.png)

### Main Interface2 (whitetheme)

![UI-whitetheme](Screenshots/UI-whitetheme.png.png)

### Provider Selection

![providerselection](Screenshots/providerselection.png.png)

### Settings Panel

![settingspanel](Screenshots/settingspanel.png.png)

---

## Live Demo Link
https://my-ai-assistant-0b5m.onrender.com/

## 🤖 Connect AI Providers

### Gemini (Google)
### ChatGPT (OpenAI)
### Claude (Anthropic)
### DeepSeek
### Ollama (Local Models – FREE, no API key)

---

## 🚀 Future Improvements

- Multi-model comparison mode (Gemini vs ChatGPT vs Claude)
- One-prompt-to-multiple-AIs feature
- Voice assistant support
- Chat export as PDF and Markdown
- User authentication and cloud sync
- File upload and document chat
- Local AI model support through Ollama
- Advanced search across conversation history
- Team workspaces and shared chats
- Public deployment with custom domain

---

## Tech Stack

| Layer | Technology |
|--------|------------|
| Backend | Python, Flask |
| Database | SQLite |
| Frontend | HTML, CSS, JavaScript |
| AI Integration | Gemini, OpenAI, Claude, DeepSeek, Ollama (Provider Architecture) |

---

## 👩‍💻 Author

Developed by Navya Deepthi as a learning project focused on full-stack development, AI integration architecture, and modern web application design.
