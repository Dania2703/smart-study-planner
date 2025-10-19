from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..deps import get_db, get_current_user
from .. import models, schemas
from ..auth import get_password_hash

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/status", response_model=schemas.UserStatusOut)
def get_user_status(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    active_session = (
        db.query(models.StudySession)
        .filter(
            models.StudySession.user_id == current_user.id,
            models.StudySession.end_time.is_(None),
        )
        .first()
    )

    tasks_completed = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.completed == True
    ).count()

    courses_count = db.query(models.Course).filter(
        models.Course.user_id == current_user.id
    ).count()

    return {
        "user": current_user,
        "has_active_session": active_session is not None,
        "active_session": active_session,
        "total_study_hours": current_user.total_study_hours or 0.0,
        "tasks_completed": tasks_completed,
        "courses_count": courses_count,
        "current_streak": current_user.current_streak or 0,
    }


@router.post("", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    hashed_password = get_password_hash(user.password)
    db_user = models.User(email=user.email, password_hash=hashed_password, name=user.name)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@router.get("/me", response_model=schemas.UserOut)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@router.get("/{user_id}", response_model=schemas.UserOut)
def get_user(user_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this user")
    return user