from typing import Generator
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session


from .db import SessionLocal
from . import models
from .config import settings
from .auth import oauth2_scheme, verify_token

def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_user(user_id: int = Depends(verify_token), db: Session = Depends(get_db)):
    """Get current authenticated user."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    return user