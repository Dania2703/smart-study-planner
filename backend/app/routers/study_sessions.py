from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import timezone, datetime
from typing import List, Optional
from ..deps import get_db, get_current_user
from .. import models, schemas

router = APIRouter(prefix="/study-sessions", tags=["study-sessions"])


@router.post("", response_model=schemas.StudySessionOut)
def start_study_session(
    payload: schemas.StudySessionCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # קבע זמן התחלה timezone-aware (UTC)
    start = payload.start_time
    if start is None:
        start = datetime.now(timezone.utc)
    elif start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    else:
        start = start.astimezone(timezone.utc)

    session = models.StudySession(
        user_id=current_user.id,
        course_id=payload.course_id,
        task_id=payload.task_id,
        start_time=start,
        session_type=payload.session_type
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


# app/routers/study_sessions.py
from datetime import datetime, timezone

def _to_utc(dt: datetime) -> datetime:
    if dt is None:
        return None
    if dt.tzinfo is None:
        # מתייחס ל-naive כאילו כבר ב-UTC
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.put("/{session_id}/end", response_model=schemas.StudySessionOut)
def end_session_by_id(
    session_id: int,
    payload: schemas.EndStudySession,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    session = db.query(models.StudySession).filter(
        models.StudySession.id == session_id,
        models.StudySession.user_id == current_user.id,
        models.StudySession.end_time.is_(None),
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found or already ended")

    # normalize ל־UTC כמו שכבר תיקנת
    end = payload.end_time or datetime.now(timezone.utc)
    end_utc = _to_utc(end)
    start_utc = _to_utc(session.start_time)

    session.end_time = end_utc
    delta_sec = max(0, int((end_utc - start_utc).total_seconds()))
    session.duration_minutes = max(1, delta_sec // 60)
    if payload.focus_score is not None:
        session.focus_score = payload.focus_score
    if payload.notes is not None:
        session.notes = payload.notes

    # עדכוני course/user כמו אצלך...
    db.commit()
    db.refresh(session)
    return session

@router.put("/end-active")
def end_active_session(
    payload: schemas.EndStudySession,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    session = (
        db.query(models.StudySession)
        .filter(
            models.StudySession.user_id == current_user.id,
            models.StudySession.end_time.is_(None)
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="No active study session found")

    # סוף סשן
    end = payload.end_time or datetime.now(timezone.utc)
    end_utc = _to_utc(end)

    # נרמל גם את זמן ההתחלה (ייתכן שנשמר בעבר כ-naive)
    start_utc = _to_utc(session.start_time)

    session.end_time = end_utc

    delta_sec = max(0, int((end_utc - start_utc).total_seconds()))
    duration_minutes = max(1, delta_sec // 60)
    session.duration_minutes = duration_minutes

    if payload.focus_score is not None:
        session.focus_score = payload.focus_score
    if payload.notes is not None:
        session.notes = payload.notes

    if session.course_id:
        course = db.query(models.Course).filter(models.Course.id == session.course_id).first()
        if course:
            course.total_study_time = (course.total_study_time or 0.0) + (duration_minutes / 60.0)

    current_user.total_study_hours = (current_user.total_study_hours or 0.0) + (duration_minutes / 60.0)

    db.commit()
    db.refresh(session)
    return {"message": "Study session ended", "duration_minutes": duration_minutes}



@router.get("", response_model=List[schemas.StudySessionOut])
def get_study_sessions(
    limit: int = 50,
    offset: int = 0,
    course_id: Optional[int] = None,
    task_id: Optional[int] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's study sessions with optional filtering."""
    query = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id
    )

    if course_id:
        query = query.filter(models.StudySession.course_id == course_id)
    if task_id:
        query = query.filter(models.StudySession.task_id == task_id)

    sessions = query.order_by(
        models.StudySession.start_time.desc()
    ).offset(offset).limit(limit).all()

    return sessions


@router.get("/active", response_model=Optional[schemas.StudySessionOut])
def get_active_session(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get the current active study session if any."""
    session = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id,
        models.StudySession.end_time.is_(None)
    ).first()
    return session


@router.delete("/{session_id}")
def delete_study_session(
    session_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a study session."""
    session = db.query(models.StudySession).filter(
        models.StudySession.id == session_id,
        models.StudySession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Study session not found")

    db.delete(session)
    db.commit()
    return {"message": "Study session deleted successfully"}
