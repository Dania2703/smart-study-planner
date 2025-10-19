# app/services/scheduler.py
from datetime import datetime, timedelta, time,date
from sqlalchemy.orm import Session
from .. import models

PRIORITY_ORDER = {"urgent": 0, "high": 1, "medium": 2, "low": 3}

def overlaps(a_start, a_minutes, b_start, b_minutes):
    a_end = a_start + timedelta(minutes=a_minutes)
    b_end = b_start + timedelta(minutes=b_minutes)
    return not (a_end <= b_start or b_end <= a_start)

def greedy_generate_schedule(
    db: Session,
    user_id: int,
    week_start,       # date
    start_hour: int,
    end_hour: int,
):
    # 1) משימות פתוחות
    tasks = (
        db.query(models.Task)
          .filter(models.Task.user_id == user_id, models.Task.completed == False)
          .all()
    )
    # 2) סדר עדיפויות + דדליין
    tasks.sort(key=lambda t: (
        PRIORITY_ORDER.get(t.priority or "medium", 2),
        t.deadline or datetime.max.date()
    ))

    # 3) מחיקת שיבוצים קיימים לשבוע
    week_end = week_start + timedelta(days=7)
    db.query(models.ScheduleEntry).filter(
        models.ScheduleEntry.user_id == user_id,
        models.ScheduleEntry.day >= week_start,
        models.ScheduleEntry.day <  week_end,
    ).delete(synchronize_session=False)

    # 4) בנייה בזיכרון
    day_cursor = { (week_start + timedelta(days=i)): [] for i in range(7) }
    BLOCK = 60  # דקות

    for t in tasks:
        remaining = int(round((t.estimated_hours or 1) * 60))
        deadline = t.deadline or week_end.date()
        deadline_date = deadline if isinstance(deadline, date) else deadline.date()
        week_end_date = (week_end - timedelta(days=1)).date() if isinstance(week_end, datetime) else (week_end - timedelta(days=1))

        last_day = min(week_end_date, deadline_date)

        cur_day = week_start
        while remaining > 0 and cur_day <= last_day:
            day_start = datetime.combine(cur_day, time(hour=start_hour))
            day_end   = datetime.combine(cur_day, time(hour=end_hour))
            slots = day_cursor[cur_day]
            t_start = day_start
            while t_start + timedelta(minutes=BLOCK) <= day_end and remaining > 0:
                if not any(overlaps(t_start, BLOCK, s["start"], s["duration"]) for s in slots):
                    slots.append({
                        "start": t_start,
                        "duration": BLOCK,
                        "task_id": t.id,
                        "course_id": t.course_id,
                        "label": t.title,
                    })
                    remaining -= BLOCK
                    t_start = t_start + timedelta(minutes=BLOCK + 15)  # הפסקה קצרה
                else:
                    t_start = t_start + timedelta(minutes=15)
            cur_day = cur_day + timedelta(days=1)

    # 5) כתיבה למסד והחזרה
    created = []
    for d, slots in day_cursor.items():
        for s in slots:
            ss = models.ScheduleEntry(
                user_id = user_id,
                day = d,
                time_slot = s["start"].time(),  # טיפוס time
                duration = s["duration"],
                course_id = s["course_id"],
                task_id = s["task_id"],
                label = s["label"],
                completed = False,
            )
            created.append(ss)

    db.add_all(created)
    db.commit()
    for ss in created:
        db.refresh(ss)
    return created
