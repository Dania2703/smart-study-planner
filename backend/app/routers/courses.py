# app/routers/courses.py
from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from ..deps import get_db, get_current_user
from .. import models, schemas

router = APIRouter(prefix="/courses", tags=["courses"])

@router.post("", response_model=schemas.CourseOut, status_code=status.HTTP_201_CREATED)
def create_course(payload: schemas.CourseCreate,
                  db: Session = Depends(get_db),
                  current_user: models.User = Depends(get_current_user)):
    course = models.Course(**payload.model_dump(), user_id=current_user.id)
    db.add(course)
    db.commit()
    db.refresh(course)
    return course

@router.get("", response_model=list[schemas.CourseOut])
def list_user_courses(db: Session = Depends(get_db),
                      current_user: models.User = Depends(get_current_user)):
    return db.query(models.Course).filter(models.Course.user_id == current_user.id).all()

@router.get("/{course_id}", response_model=schemas.CourseOut)
def get_course(course_id: int,
               db: Session = Depends(get_db),
               current_user: models.User = Depends(get_current_user)):
    course = db.query(models.Course).filter(
        models.Course.id == course_id,
        models.Course.user_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return course

@router.put("/{course_id}", response_model=schemas.CourseOut)
def update_course(course_id: int,
                  payload: schemas.CourseUpdate,
                  db: Session = Depends(get_db),
                  current_user: models.User = Depends(get_current_user)):
    course = db.query(models.Course).filter(
        models.Course.id == course_id,
        models.Course.user_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(course, field, value)

    db.commit()
    db.refresh(course)
    return course

@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(course_id: int,
                  db: Session = Depends(get_db),
                  current_user: models.User = Depends(get_current_user)):
    course = db.query(models.Course).filter(
        models.Course.id == course_id,
        models.Course.user_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    db.delete(course)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
