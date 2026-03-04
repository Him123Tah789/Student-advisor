from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.database import engine, Base

# Import all models so SQLAlchemy knows about them
from app.models import *  # noqa

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create tables (dev only — use Alembic in production)
@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)

# Include routers
from app.auth.router import router as auth_router
from app.planner.router import router as planner_router
from app.projects.router import router as projects_router
from app.writing.router import router as writing_router
from app.unified.router import router as unified_router

app.include_router(auth_router)
app.include_router(planner_router)
app.include_router(projects_router)
app.include_router(writing_router)
app.include_router(unified_router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}
