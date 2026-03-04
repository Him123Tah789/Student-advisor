# Student Workspace

A unified web platform for students combining **Study Planner**, **Group Project Manager**, and **Academic Integrity Writing Helper** into one dashboard.

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + Tailwind CSS
- **Backend**: FastAPI + SQLAlchemy
- **Database**: PostgreSQL
- **AI**: OpenAI (gpt-4o-mini for extraction/paraphrase, text-embedding-3-small for similarity)

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.10+
- PostgreSQL (or Docker)

### 1. Start PostgreSQL
```bash
docker compose up db -d
```

### 2. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
# Edit .env with your database URL and OpenAI key
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

Visit **http://localhost:3000** → Register → Dashboard
