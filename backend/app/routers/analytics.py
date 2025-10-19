from fastapi import APIRouter, Depends,Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date, datetime, timedelta
from typing import List,Optional
from ..deps import get_db, get_current_user
from .. import models, schemas


router = APIRouter(prefix="/analytics", tags=["analytics"])

@router.get("/stats", response_model=schemas.UserStats)
def get_user_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive user statistics."""
    # Count completed tasks
    tasks_completed = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.completed == True
    ).count()
    
    # Count courses
    courses_count = db.query(models.Course).filter(
        models.Course.user_id == current_user.id
    ).count()
    
    # Count achievements
    achievements_count = db.query(models.UserAchievement).filter(
        models.UserAchievement.user_id == current_user.id
    ).count()
    
    return schemas.UserStats(
        total_study_hours=current_user.total_study_hours,
        current_streak=current_user.current_streak,
        longest_streak=current_user.longest_streak,
        total_points=current_user.total_points,
        level=current_user.level,
        tasks_completed=tasks_completed,
        courses_count=courses_count,
        achievements_count=achievements_count
    )


@router.get("/weekly", response_model=schemas.WeeklyStats)
def get_weekly_stats(
    week_start: Optional[date] = Query(None),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # ברירת מחדל: ראשון השבוע הנוכחי
    if week_start is None:
        today = date.today()
        # הפיכת ראשון ליום התחלה
        while today.weekday() != 6:  # Sunday=6
            today -= timedelta(days=1)
        week_start = today

    week_end = week_start + timedelta(days=7)

    # סשנים
    sessions = db.query(models.StudySession).filter(
    models.StudySession.user_id == current_user.id,
    models.StudySession.end_time.isnot(None),
    func.date(models.StudySession.start_time) >= week_start,
    func.date(models.StudySession.start_time) < week_end
    ).all()


    def session_minutes(s):
        if s.duration_minutes is not None:
            return s.duration_minutes or 0
        if s.start_time and s.end_time:
            return int((s.end_time - s.start_time).total_seconds() // 60)
        return 0

    session_total = sum(session_minutes(s) for s in sessions)

    # משימות שהושלמו בשבוע
    tasks = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.completed == True,
        func.date(models.Task.completed_at) >= week_start,
        func.date(models.Task.completed_at) < week_end
    ).all()

    task_total = sum((t.duration_minutes or 0) for t in tasks)
    
    total_study_minutes = session_total + task_total
    if total_study_minutes > 0:
        current_user.total_study_hours = (
            db.query(func.sum(models.StudySession.duration_minutes))
            .filter(models.StudySession.user_id == current_user.id)
            .scalar() or 0
        ) / 60.0
        db.commit()

    tasks_completed = len(tasks)

    # יומי
    daily_stats = []
    for i in range(7):
        day = week_start + timedelta(days=i)

        day_session_minutes = sum(
            session_minutes(s) for s in sessions if s.start_time.date() == day
        )
        day_task_minutes = sum(
            (t.duration_minutes or 0) for t in tasks if t.completed_at and t.completed_at.date() == day
        )
        day_tasks_done = sum(
            1 for t in tasks if t.completed_at and t.completed_at.date() == day
        )

        daily_stats.append(schemas.DailyStats(
            date=day,
            study_minutes=day_session_minutes + day_task_minutes,
            tasks_completed=day_tasks_done,
            focus_score=None  # הסרנו פוקוס
        ))

    return schemas.WeeklyStats(
        week_start=week_start,
        total_study_minutes=total_study_minutes,
        tasks_completed=tasks_completed,
        average_focus_score=None,
        daily_stats=daily_stats
    )



@router.get("/courses", response_model=List[schemas.CourseProgress])
def get_course_progress(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    courses = db.query(models.Course).filter(
        models.Course.user_id == current_user.id
    ).all()

    progress_list = []
    for course in courses:
        total_tasks = db.query(models.Task).filter(
            models.Task.course_id == course.id
        ).count()

        completed_tasks = db.query(models.Task).filter(
            models.Task.course_id == course.id,
            models.Task.completed == True
        ).count()

        
        total_hours = round((course.total_study_time or 0.0), 2)

        progress_percentage = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0

        progress_list.append(schemas.CourseProgress(
            course_id=course.id,
            course_name=course.name,
            total_study_time=total_hours,
            tasks_completed=completed_tasks,
            tasks_total=total_tasks,
            progress_percentage=progress_percentage
        ))
    return progress_list
