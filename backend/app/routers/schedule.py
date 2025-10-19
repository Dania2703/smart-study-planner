# app/routers/schedule.py
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..deps import get_db, get_current_user
from .. import models, schemas
from ..services.scheduler import greedy_generate_schedule

router = APIRouter(prefix="/schedule", tags=["schedule"])

def _validate_hours(start_hour: int, end_hour: int):
    if not (0 <= start_hour <= 23) or not (1 <= end_hour <= 24):
        raise HTTPException(status_code=422, detail="Hours must be within 0–23 (start) and 1–24 (end).")
    if start_hour >= end_hour:
        raise HTTPException(status_code=422, detail="start_hour must be strictly less than end_hour.")

@router.post("/generate", response_model=list[schemas.ScheduleEntryOut])
def generate(
    payload: schemas.GenerateScheduleIn,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    _validate_hours(payload.start_hour, payload.end_hour)

    user = db.get(models.User, current_user.id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    entries = greedy_generate_schedule(
        db=db,
        user_id=current_user.id,
        week_start=payload.week_start,
        start_hour=payload.start_hour,
        end_hour=payload.end_hour,
    )
    return entries

@router.get("/week", response_model=list[schemas.ScheduleEntryOut])
def get_week(
    week_start: date = Query(..., description="Week start date (YYYY-MM-DD)"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    week_end = week_start + timedelta(days=7)
    entries = (
        db.query(models.ScheduleEntry)
        .filter(
            models.ScheduleEntry.user_id == current_user.id,
            models.ScheduleEntry.day >= week_start,
            models.ScheduleEntry.day <  week_end,
        )
        .order_by(models.ScheduleEntry.day.asc(), models.ScheduleEntry.time_slot.asc())
        .all()
    )
    return entries
