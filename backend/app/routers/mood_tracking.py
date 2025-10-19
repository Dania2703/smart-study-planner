from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta
from typing import List
from ..deps import get_db, get_current_user
from .. import models, schemas

router = APIRouter(prefix="/mood", tags=["mood-tracking"])

@router.post("/entry", response_model=schemas.MoodEntryOut)
def create_mood_entry(
    mood_data: schemas.MoodEntry,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new mood entry for the current user."""
    
    # Check if user already has a mood entry for today
    today = datetime.utcnow().date()
    existing_entry = db.query(models.MoodEntry).filter(
        models.MoodEntry.user_id == current_user.id,
        func.date(models.MoodEntry.created_at) == today
    ).first()
    
    if existing_entry:
        # Update existing entry
        existing_entry.mood_level = mood_data.mood_level
        existing_entry.energy_level = mood_data.energy_level
        existing_entry.stress_level = mood_data.stress_level
        existing_entry.notes = mood_data.notes
        existing_entry.created_at = datetime.utcnow()
        db.commit()
        db.refresh(existing_entry)
        return existing_entry
    else:
        # Create new entry
        db_mood = models.MoodEntry(
            user_id=current_user.id,
            mood_level=mood_data.mood_level,
            energy_level=mood_data.energy_level,
            stress_level=mood_data.stress_level,
            notes=mood_data.notes,
            created_at=datetime.utcnow()
        )
        db.add(db_mood)
        db.commit()
        db.refresh(db_mood)
        return db_mood

@router.get("/entries", response_model=List[schemas.MoodEntryOut])
def get_mood_entries(
    days: int = 30,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get mood entries for the specified number of days."""
    
    start_date = datetime.utcnow() - timedelta(days=days)
    entries = db.query(models.MoodEntry).filter(
        models.MoodEntry.user_id == current_user.id,
        models.MoodEntry.created_at >= start_date
    ).order_by(desc(models.MoodEntry.created_at)).all()
    
    return entries

@router.get("/analytics", response_model=schemas.MoodAnalytics)
def get_mood_analytics(
    days: int = 30,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get mood analytics and insights for the user."""
    
    start_date = datetime.utcnow() - timedelta(days=days)
    entries = db.query(models.MoodEntry).filter(
        models.MoodEntry.user_id == current_user.id,
        models.MoodEntry.created_at >= start_date
    ).order_by(models.MoodEntry.created_at).all()
    
    if not entries:
        return schemas.MoodAnalytics(
            average_mood=0,
            average_energy=0,
            average_stress=0,
            mood_trend="stable",
            recommendations=["Start tracking your mood to get personalized insights!"]
        )
    
    # Calculate averages
    avg_mood = sum(entry.mood_level for entry in entries) / len(entries)
    avg_energy = sum(entry.energy_level for entry in entries) / len(entries)
    avg_stress = sum(entry.stress_level for entry in entries) / len(entries)
    
    # Determine trend (simplified)
    if len(entries) >= 7:
        recent_mood = sum(entry.mood_level for entry in entries[-7:]) / 7
        older_mood = sum(entry.mood_level for entry in entries[:-7]) / max(1, len(entries) - 7)
        
        if recent_mood > older_mood + 0.3:
            mood_trend = "improving"
        elif recent_mood < older_mood - 0.3:
            mood_trend = "declining"
        else:
            mood_trend = "stable"
    else:
        mood_trend = "stable"
    
    # Generate recommendations
    recommendations = []
    
    if avg_mood < 3:
        recommendations.append("Consider taking breaks and practicing self-care activities.")
    if avg_energy < 3:
        recommendations.append("Try to get more sleep and maintain a regular exercise routine.")
    if avg_stress > 3:
        recommendations.append("Practice stress-reduction techniques like meditation or deep breathing.")
    if mood_trend == "declining":
        recommendations.append("Your mood has been declining. Consider talking to someone or adjusting your study schedule.")
    elif mood_trend == "improving":
        recommendations.append("Great job! Your mood is improving. Keep up the positive habits!")
    
    # Correlate with study performance
    study_sessions = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id,
        models.StudySession.start_time >= start_date
    ).all()
    
    if study_sessions and avg_mood > 3.5:
        recommendations.append("Your positive mood correlates with good study performance. Keep it up!")
    elif study_sessions and avg_mood < 2.5:
        recommendations.append("Low mood might be affecting your studies. Consider shorter, more frequent study sessions.")
    
    if not recommendations:
        recommendations.append("You're doing well! Keep tracking your mood for better insights.")
    
    return schemas.MoodAnalytics(
        average_mood=round(avg_mood, 2),
        average_energy=round(avg_energy, 2),
        average_stress=round(avg_stress, 2),
        mood_trend=mood_trend,
        recommendations=recommendations
    )

@router.get("/today")
def get_today_mood(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get today's mood entry if it exists."""
    
    today = datetime.utcnow().date()
    entry = db.query(models.MoodEntry).filter(
        models.MoodEntry.user_id == current_user.id,
        func.date(models.MoodEntry.created_at) == today
    ).first()
    
    if entry:
        return entry
    else:
        return {"message": "No mood entry for today", "has_entry": False}

