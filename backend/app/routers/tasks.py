# app/routers/tasks.py
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..deps import get_db, get_current_user
from .. import models, schemas

router = APIRouter(prefix="/tasks", tags=["tasks"])

def _sanitize_task_row(t: models.Task) -> models.Task:
    # ensure required fields are set for serialization
    if t.actual_hours is None:
        t.actual_hours = 0.0
    if t.completed is None:
        t.completed = False
    if t.created_at is None:
        t.created_at = datetime.utcnow()
    return t

@router.post("", response_model=schemas.TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(payload: schemas.TaskCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if payload.course_id is not None:
        course = (
            db.query(models.Course)
            .filter(models.Course.id == payload.course_id, models.Course.user_id == current_user.id)
            .first()
        )
        if not course:
            raise HTTPException(status_code=404, detail="Course not found or not yours")

    task = models.Task(**payload.model_dump(), user_id=current_user.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return _sanitize_task_row(task)

@router.get("", response_model=list[schemas.TaskOut])
def list_user_tasks(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    rows = (
        db.query(models.Task)
        .filter(models.Task.user_id == current_user.id)
        .order_by(desc(models.Task.created_at))
        .all()
    )
    # coalesce to avoid ResponseValidationError on legacy NULLs
    return [_sanitize_task_row(t) for t in rows]

@router.get("/{task_id}", response_model=schemas.TaskOut)
def get_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    task = (
        db.query(models.Task)
        .filter(models.Task.id == task_id, models.Task.user_id == current_user.id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return _sanitize_task_row(task)

@router.put("/{task_id}", response_model=schemas.TaskOut)
def update_task(task_id: int, payload: schemas.TaskUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    task = (
        db.query(models.Task)
        .filter(models.Task.id == task_id, models.Task.user_id == current_user.id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    data = payload.model_dump(exclude_unset=True)

    if "course_id" in data and data["course_id"] is not None:
        course = (
            db.query(models.Course)
            .filter(models.Course.id == data["course_id"], models.Course.user_id == current_user.id)
            .first()
        )
        if not course:
            raise HTTPException(status_code=404, detail="Course not found or not yours")

    prev_completed = task.completed
    for field, value in data.items():
        setattr(task, field, value)

    if "completed" in data and data["completed"] != prev_completed:
        task.completed_at = datetime.utcnow() if data["completed"] else None

    db.commit()
    db.refresh(task)
    return _sanitize_task_row(task)

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    task = (
        db.query(models.Task)
        .filter(models.Task.id == task_id, models.Task.user_id == current_user.id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    db.delete(task)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
