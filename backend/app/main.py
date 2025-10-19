from fastapi import FastAPI
from .db import Base, engine
from . import models
from .routers import users, courses, tasks, schedule, auth, analytics, study_sessions, goals, ai_recommendations, mood_tracking, study_rooms
from fastapi.middleware.cors import CORSMiddleware
from .config import settings

# Create tables for MVP (Alembic can be added later)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Smart Study Planner API", 
    version="2.0.0",
    description="Enhanced Smart Study Planner with authentication, analytics, and gamification"
)

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(courses.router)
app.include_router(tasks.router)
app.include_router(schedule.router)
app.include_router(study_sessions.router)
app.include_router(analytics.router)
app.include_router(goals.router)
app.include_router(ai_recommendations.router)
app.include_router(mood_tracking.router)
app.include_router(study_rooms.router)


@app.get("/")
def root():
    return {
        "ok": True, 
        "service": "Smart Study Planner API - Enhanced Edition",
        "version": "3.0.0",
        "features": [
            "🔐 Advanced Authentication & Authorization",
            "📚 Intelligent Course Management",
            "✅ Smart Task Prioritization & Tracking",
            "📅 AI-Powered Schedule Generation",
            "⏱️ Advanced Study Session Tracking",
            "📊 Comprehensive Analytics & Insights",
            "🎮 Gamification & Achievement System",
            "🎯 SMART Goal Setting & Tracking",
            "🤖 AI-Powered Study Recommendations",
            "😊 Mood Tracking & Emotional Intelligence",
            "👥 Collaborative Study Rooms",
            "🧠 Learning Pattern Analysis",
            "🔔 Smart Notifications System",
            "🤝 Study Buddy Matching",
            "🎯 Focus Session Tracking",
            "📈 Personalized Progress Analytics"
        ],
        "new_in_v3": [
            "AI-powered personalized study suggestions",
            "Mood tracking with emotional intelligence",
            "Collaborative study rooms for social learning",
            "Advanced focus session tracking",
            "Study buddy matching system",
            "Enhanced gamification with achievements",
            "Smart notification system",
            "Learning pattern analysis"
        ]
    }
app.include_router(courses.router)