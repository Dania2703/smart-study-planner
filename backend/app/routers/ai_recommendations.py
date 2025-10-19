from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta
from typing import List, Dict, Any
import random
from ..deps import get_db, get_current_user
from .. import models, schemas

router = APIRouter(prefix="/ai-recommendations", tags=["ai-recommendations"])

@router.get("/study-suggestions", response_model=List[schemas.StudySuggestion])
def get_ai_study_suggestions(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get AI-powered personalized study suggestions based on user patterns."""
    
    # Analyze user's study patterns
    recent_sessions = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id,
        models.StudySession.start_time >= datetime.utcnow() - timedelta(days=30)
    ).all()
    
    # Get upcoming tasks
    upcoming_tasks = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.completed == False,
        models.Task.due_date >= datetime.utcnow()
    ).order_by(models.Task.due_date).limit(10).all()
    
    suggestions = []
    
    # Analyze study patterns and generate suggestions
    if recent_sessions:
        avg_focus_score = sum(s.focus_score or 0 for s in recent_sessions) / len(recent_sessions)
        avg_session_length = sum(s.duration_minutes or 0 for s in recent_sessions) / len(recent_sessions)
        
        # Best time to study suggestion
        hour_performance = {}
        for session in recent_sessions:
            hour = session.start_time.hour
            if hour not in hour_performance:
                hour_performance[hour] = []
            hour_performance[hour].append(session.focus_score or 0)
        
        best_hour = max(hour_performance.keys(), 
                       key=lambda h: sum(hour_performance[h]) / len(hour_performance[h])) if hour_performance else 9
        
        suggestions.append(schemas.StudySuggestion(
            type="optimal_time",
            title="Your Peak Performance Time",
            description=f"Based on your study history, you perform best at {best_hour}:00. Consider scheduling important tasks during this time.",
            priority="high",
            action_text="Schedule study session",
            estimated_impact="15-20% productivity boost"
        ))
        
        # Session length optimization
        if avg_session_length < 25:
            suggestions.append(schemas.StudySuggestion(
                type="session_length",
                title="Extend Your Study Sessions",
                description="Your average session is shorter than optimal. Try 25-30 minute focused sessions for better retention.",
                priority="medium",
                action_text="Try longer sessions",
                estimated_impact="Better knowledge retention"
            ))
        elif avg_session_length > 60:
            suggestions.append(schemas.StudySuggestion(
                type="session_length",
                title="Break Down Long Sessions",
                description="Consider breaking your long study sessions into smaller chunks with breaks for better focus.",
                priority="medium",
                action_text="Use Pomodoro technique",
                estimated_impact="Improved focus and less fatigue"
            ))
    
    # Task prioritization suggestions
    if upcoming_tasks:
        urgent_tasks = [t for t in upcoming_tasks if t.due_date <= datetime.utcnow() + timedelta(days=3)]
        if urgent_tasks:
            suggestions.append(schemas.StudySuggestion(
                type="urgent_tasks",
                title="Urgent Tasks Detected",
                description=f"You have {len(urgent_tasks)} tasks due within 3 days. Consider prioritizing these immediately.",
                priority="urgent",
                action_text="Review urgent tasks",
                estimated_impact="Avoid deadline stress"
            ))
    
    # Study streak suggestions
    if current_user.current_streak == 0:
        suggestions.append(schemas.StudySuggestion(
            type="streak_start",
            title="Start Your Study Streak",
            description="Begin a daily study habit! Even 15 minutes a day can make a significant difference.",
            priority="medium",
            action_text="Start studying now",
            estimated_impact="Build consistent habits"
        ))
    elif current_user.current_streak >= 7:
        suggestions.append(schemas.StudySuggestion(
            type="streak_maintain",
            title="Maintain Your Amazing Streak!",
            description=f"You're on a {current_user.current_streak}-day streak! Keep the momentum going.",
            priority="low",
            action_text="Continue streak",
            estimated_impact="Long-term academic success"
        ))
    
    return suggestions

@router.get("/study-buddy-match", response_model=List[schemas.StudyBuddyMatch])
def get_study_buddy_matches(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Find potential study buddies with similar courses and study patterns."""
    
    # Get user's courses
    user_courses = db.query(models.Course).filter(
        models.Course.user_id == current_user.id
    ).all()
    
    if not user_courses:
        return []
    
    course_names = [course.name.lower() for course in user_courses]
    
    # Find users with similar courses (simplified matching)
    potential_buddies = db.query(models.User).filter(
        models.User.id != current_user.id
    ).limit(20).all()
    
    matches = []
    for buddy in potential_buddies:
        buddy_courses = db.query(models.Course).filter(
            models.Course.user_id == buddy.id
        ).all()
        
        buddy_course_names = [course.name.lower() for course in buddy_courses]
        common_courses = set(course_names) & set(buddy_course_names)
        
        if common_courses:
            compatibility_score = len(common_courses) / max(len(course_names), len(buddy_course_names))
            
            matches.append(schemas.StudyBuddyMatch(
                user_id=buddy.id,
                username=buddy.username,
                common_courses=list(common_courses),
                compatibility_score=int(compatibility_score * 100),
                study_level=buddy.level,
                total_study_hours=buddy.total_study_hours
            ))
    
    # Sort by compatibility score
    matches.sort(key=lambda x: x.compatibility_score, reverse=True)
    return matches[:5]

@router.get("/motivation-boost", response_model=schemas.MotivationBoost)
def get_motivation_boost(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get personalized motivation and encouragement based on user progress."""
    
    # Calculate recent progress
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_sessions = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id,
        models.StudySession.start_time >= week_ago
    ).all()
    
    recent_completed_tasks = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.completed == True,
        models.Task.completed_at >= week_ago
    ).count()
    
    total_recent_hours = sum(s.duration_minutes or 0 for s in recent_sessions) / 60
    
    # Generate personalized motivation message
    motivational_quotes = [
        "Success is the sum of small efforts repeated day in and day out.",
        "The expert in anything was once a beginner.",
        "Education is the most powerful weapon which you can use to change the world.",
        "The beautiful thing about learning is that no one can take it away from you.",
        "Success is not final, failure is not fatal: it is the courage to continue that counts."
    ]
    
    achievements_this_week = []
    if total_recent_hours > 10:
        achievements_this_week.append(f"Studied for {total_recent_hours:.1f} hours this week!")
    if recent_completed_tasks > 5:
        achievements_this_week.append(f"Completed {recent_completed_tasks} tasks this week!")
    if current_user.current_streak >= 3:
        achievements_this_week.append(f"Maintained a {current_user.current_streak}-day study streak!")
    
    next_milestone = ""
    if current_user.total_study_hours < 50:
        next_milestone = f"Only {50 - current_user.total_study_hours:.1f} hours until your 50-hour milestone!"
    elif current_user.total_study_hours < 100:
        next_milestone = f"You're {100 - current_user.total_study_hours:.1f} hours away from the 100-hour club!"
    else:
        next_milestone = "You're a study champion! Keep pushing your limits!"
    
    return schemas.MotivationBoost(
        quote=random.choice(motivational_quotes),
        achievements_this_week=achievements_this_week,
        next_milestone=next_milestone,
        encouragement_message=f"You're doing great, {current_user.username}! Your dedication to learning is inspiring.",
        progress_percentage=min(100, int((current_user.total_study_hours / 100) * 100))
    )

