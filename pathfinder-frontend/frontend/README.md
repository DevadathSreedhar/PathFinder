# 🧭 Pathfinder — AI Career Counsellor

Pathfinder is a production-grade AI College & Branch Counsellor for Indian engineering students. It combines a **Groq-powered LLM** (Llama 3.3 70B) with a **deterministic rule engine** to guide students to the right engineering branch and colleges based on psychometric signals, JEE rank, budget, and location preferences.

---

## 🏗️ Architecture

```
[ Frontend: React + Vite ]
       | (Chat UI, Confidence Meter, What-If Simulator, Compare Mode)
       ▼
[ Backend: FastAPI (Async) ]
  ├── 🤖 AI Engine      — Groq (Llama 3.3 70B) for signal extraction & responses
  ├── ⚙️  Rule Engine   — Deterministic weighted scoring + tie-breaking
  ├── 🎓 Recommender   — Rank-aware college tier classifier (Dream / Moderate / Safe)
  └── 🔴 Reddit Layer  — Real-world college insights via PRAW + Groq summarization
```

---

## 🔑 Required API Keys & Services

You need the following before running the project. Create a `.env` file by copying `.env.example`:

```bash
cp .env.example .env   # Linux / Mac
copy .env.example .env # Windows
```

### ✅ Mandatory

| Variable | Where to get it | Purpose |
|---|---|---|
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com) → API Keys | Powers all LLM calls (signal extraction, counsellor responses, summaries) |

> **Free tier** on Groq is generous — no credit card needed to start.

### ⚙️ Optional (but recommended for full features)

| Variable | Where to get it | Purpose |
|---|---|---|
| `REDDIT_CLIENT_ID` | [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps) | Fetch real student reviews about colleges |
| `REDDIT_CLIENT_SECRET` | Same as above | Required alongside Client ID |
| `REDDIT_USER_AGENT` | Any string e.g. `Pathfinder/1.0 by u/yourusername` | Reddit API identifier |
| `SERPER_API_KEY` | [serper.dev](https://serper.dev) | Google search fallback for college insights |

> If Reddit keys are **not set**, the app still works fully — college Reddit insights will just be empty.

### Full `.env` file template

```env
# ── Groq (REQUIRED) ─────────────────────────────────────────────────────────
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx
GROQ_MODEL=llama-3.3-70b-versatile

# ── Reddit API (optional — for college insights) ─────────────────────────────
REDDIT_CLIENT_ID=your_reddit_client_id
REDDIT_CLIENT_SECRET=your_reddit_client_secret
REDDIT_USER_AGENT=Pathfinder/1.0 by u/yourredditusername

# ── Serper (optional — Google fallback) ──────────────────────────────────────
SERPER_API_KEY=your_serper_api_key

# ── Redis (optional — for caching; falls back to in-memory if not set) ───────
REDIS_URL=redis://localhost:6379/0

# ── Database ──────────────────────────────────────────────────────────────────
DATABASE_URL=sqlite+aiosqlite:///./pathfinder.db

# ── App ───────────────────────────────────────────────────────────────────────
APP_ENV=development
SECRET_KEY=change-this-to-a-random-secure-string-in-production
FRONTEND_URL=http://localhost:5173
BACKEND_PORT=8000
LOG_LEVEL=INFO

# ── Rate Limiting ─────────────────────────────────────────────────────────────
RATE_LIMIT_PER_MINUTE=20
```

---

## 🚀 Running Locally (Without Docker)

### Prerequisites

- Python **3.10+**
- Node.js **18+** and npm
- Git

---

### Step 1 — Clone & set up environment variables

```bash
git clone <your-repo-url>
cd pathfinder

# Copy env file and fill in your keys
copy .env.example .env    # Windows
# cp .env.example .env   # Mac/Linux
```

Open `.env` and at minimum set `GROQ_API_KEY`.

---

### Step 2 — Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# Mac / Linux
# source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy the .env file into the backend directory (the app reads it from here)
copy ..\\.env .env    # Windows
# cp ../.env .env     # Mac/Linux

# Start the backend server
uvicorn main:app --reload --port 8000
```

Backend will be live at: **http://localhost:8000**  
Interactive API docs: **http://localhost:8000/docs**

---

### Step 3 — Frontend

Open a **new terminal**:

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Frontend will be live at: **http://localhost:5173**

---

## 🐳 Running via Docker (Recommended for production-like setup)

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
# From the project root (pathfinder/)
docker-compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Redis | localhost:6379 |

To stop:
```bash
docker-compose down
```

---

## ✅ Running Tests

```bash
cd backend

# Activate your venv first (if not already)
venv\Scripts\activate    # Windows

# Run all tests
python -m pytest tests/ -v

# Run a specific test file
python -m pytest tests/test_rule_engine.py -v
python -m pytest tests/test_question_engine.py -v
```

---

## ✨ Features

| Feature | Description |
|---|---|
| 🤖 Psychometric Signals | Groq LLM extracts 8 aptitude signals from conversational answers |
| ⚙️ Rule Engine | Deterministic branch scoring — CS, Electronics, Mechanical, Civil, Medical |
| 🔀 Dynamic Questions | Skips questions if user already provided the info; injects tie-breakers when scores are close |
| 🎓 College Classifier | Ranks colleges into Dream / Moderate / Safe tiers against JEE/State rank |
| 📊 Live Score Sidebar | Real-time branch confidence meter as the chat progresses |
| 🎛️ What-If Simulator | Drag a rank slider to see how college options change |
| ⚖️ Compare Mode | Side-by-side comparison of any two recommended colleges |
| 🔴 Reddit Insights | Real student reviews fetched and summarized per college |

---

## 📁 Project Structure

```
pathfinder/
├── backend/
│   ├── main.py                  # FastAPI app & all routes
│   ├── config.py                # Centralized settings (reads .env)
│   ├── requirements.txt
│   ├── engines/
│   │   ├── rule_engine.py       # Weighted signal → branch scoring
│   │   ├── recommendation.py   # College tier classifier
│   │   └── question_engine.py  # Dynamic question selection
│   ├── services/
│   │   ├── ai_service.py        # Groq API integration
│   │   ├── reddit_service.py   # PRAW Reddit fetcher
│   │   └── explanation.py      # Report builder
│   ├── models/
│   │   ├── signals.py
│   │   ├── user_profile.py
│   │   └── college.py
│   ├── data/
│   │   ├── questions.json
│   │   └── colleges.json
│   └── tests/
│       ├── test_rule_engine.py
│       └── test_question_engine.py
├── frontend/
│   └── src/
├── docker-compose.yml
└── .env.example
```

---

## 🤖 Supported Groq Models

You can change `GROQ_MODEL` in your `.env` to any of these:

| Model | Speed | Best for |
|---|---|---|
| `llama-3.3-70b-versatile` *(default)* | Fast | Best quality, all tasks |
| `llama-3.1-8b-instant` | Ultra-fast | Lower latency, lighter usage |
| `mixtral-8x7b-32768` | Fast | Long context scenarios |
| `gemma2-9b-it` | Fast | Lightweight alternative |

Get the full list at [console.groq.com/docs/models](https://console.groq.com/docs/models).

---

## 🛠️ Common Issues

**`GROQ_API_KEY not set` error**
→ Make sure your `.env` file is inside the `backend/` directory (or that you copied it there as described in Step 2).

**`ModuleNotFoundError: groq`**
→ Run `pip install -r requirements.txt` inside your activated virtual environment.

**Frontend can't reach backend (CORS error)**
→ Ensure `FRONTEND_URL=http://localhost:5173` is set in your `.env` and the backend is running on port 8000.

**Reddit insights missing**
→ This is expected if `REDDIT_CLIENT_ID` is not set. The rest of the app works normally.
