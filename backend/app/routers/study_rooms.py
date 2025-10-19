from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_
from datetime import datetime, timedelta
from typing import List, Optional
from ..deps import get_db, get_current_user
from .. import models, schemas

router = APIRouter(prefix="/study-rooms", tags=["study-rooms"])

@router.post("", response_model=schemas.StudyRoomOut)
def create_study_room(
    room_data: schemas.StudyRoomCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new study room."""
    
    db_room = models.StudyRoom(
        name=room_data.name,
        description=room_data.description,
        subject=room_data.subject,
        max_participants=room_data.max_participants,
        is_private=room_data.is_private,
        password=room_data.password,
        creator_id=current_user.id,
        created_at=datetime.utcnow(),
        is_active=True,
        current_participants=1
    )
    
    db.add(db_room)
    db.commit()
    db.refresh(db_room)
    
    # Add creator as first participant
    participant = models.StudyRoomParticipant(
        room_id=db_room.id,
        user_id=current_user.id,
        joined_at=datetime.utcnow(),
        is_studying=False
    )
    db.add(participant)
    db.commit()
    
    return db_room

@router.get("", response_model=List[schemas.StudyRoomOut])
def get_study_rooms(
    subject: Optional[str] = None,
    active_only: bool = True,
    db: Session = Depends(get_db)
):
    """Get list of available study rooms."""
    
    query = db.query(models.StudyRoom).filter(
        models.StudyRoom.is_private == False
    )
    
    if active_only:
        query = query.filter(models.StudyRoom.is_active == True)
    
    if subject:
        query = query.filter(models.StudyRoom.subject.ilike(f"%{subject}%"))
    
    rooms = query.order_by(desc(models.StudyRoom.created_at)).limit(20).all()
    return rooms

@router.post("/{room_id}/join")
def join_study_room(
    room_id: int,
    password: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Join a study room."""
    
    room = db.query(models.StudyRoom).filter(models.StudyRoom.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Study room not found")
    
    if not room.is_active:
        raise HTTPException(status_code=400, detail="Study room is not active")
    
    if room.is_private and room.password != password:
        raise HTTPException(status_code=403, detail="Invalid password")
    
    if room.current_participants >= room.max_participants:
        raise HTTPException(status_code=400, detail="Study room is full")
    
    # Check if user is already in the room
    existing_participant = db.query(models.StudyRoomParticipant).filter(
        and_(
            models.StudyRoomParticipant.room_id == room_id,
            models.StudyRoomParticipant.user_id == current_user.id
        )
    ).first()
    
    if existing_participant:
        return {"message": "Already in the room", "room_id": room_id}
    
    # Add user to room
    participant = models.StudyRoomParticipant(
        room_id=room_id,
        user_id=current_user.id,
        joined_at=datetime.utcnow(),
        is_studying=False
    )
    db.add(participant)
    
    # Update participant count
    room.current_participants += 1
    db.commit()
    
    return {"message": "Successfully joined the room", "room_id": room_id}

@router.post("/{room_id}/leave")
def leave_study_room(
    room_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Leave a study room."""
    
    participant = db.query(models.StudyRoomParticipant).filter(
        and_(
            models.StudyRoomParticipant.room_id == room_id,
            models.StudyRoomParticipant.user_id == current_user.id
        )
    ).first()
    
    if not participant:
        raise HTTPException(status_code=404, detail="Not in this room")
    
    # Remove participant
    db.delete(participant)
    
    # Update participant count
    room = db.query(models.StudyRoom).filter(models.StudyRoom.id == room_id).first()
    if room:
        room.current_participants = max(0, room.current_participants - 1)
        
        # If room is empty and creator left, deactivate room
        if room.current_participants == 0 or room.creator_id == current_user.id:
            room.is_active = False
    
    db.commit()
    
    return {"message": "Successfully left the room"}

@router.get("/{room_id}/participants", response_model=List[schemas.StudyRoomParticipant])
def get_room_participants(
    room_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get participants in a study room."""
    
    # Check if user is in the room
    user_in_room = db.query(models.StudyRoomParticipant).filter(
        and_(
            models.StudyRoomParticipant.room_id == room_id,
            models.StudyRoomParticipant.user_id == current_user.id
        )
    ).first()
    
    if not user_in_room:
        raise HTTPException(status_code=403, detail="Not authorized to view participants")
    
    participants = db.query(models.StudyRoomParticipant, models.User).join(
        models.User, models.StudyRoomParticipant.user_id == models.User.id
    ).filter(models.StudyRoomParticipant.room_id == room_id).all()
    
    result = []
    for participant, user in participants:
        result.append(schemas.StudyRoomParticipant(
            user_id=user.id,
            username=user.username,
            joined_at=participant.joined_at,
            is_studying=participant.is_studying
        ))
    
    return result

@router.post("/{room_id}/start-studying")
def start_studying_in_room(
    room_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark user as currently studying in the room."""
    
    participant = db.query(models.StudyRoomParticipant).filter(
        and_(
            models.StudyRoomParticipant.room_id == room_id,
            models.StudyRoomParticipant.user_id == current_user.id
        )
    ).first()
    
    if not participant:
        raise HTTPException(status_code=404, detail="Not in this room")
    
    participant.is_studying = True
    db.commit()
    
    return {"message": "Started studying in room", "room_id": room_id}

@router.post("/{room_id}/stop-studying")
def stop_studying_in_room(
    room_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark user as no longer studying in the room."""
    
    participant = db.query(models.StudyRoomParticipant).filter(
        and_(
            models.StudyRoomParticipant.room_id == room_id,
            models.StudyRoomParticipant.user_id == current_user.id
        )
    ).first()
    
    if not participant:
        raise HTTPException(status_code=404, detail="Not in this room")
    
    participant.is_studying = False
    db.commit()
    
    return {"message": "Stopped studying in room", "room_id": room_id}

@router.get("/my-rooms", response_model=List[schemas.StudyRoomOut])
def get_my_study_rooms(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get study rooms the user is currently in."""
    
    room_ids = db.query(models.StudyRoomParticipant.room_id).filter(
        models.StudyRoomParticipant.user_id == current_user.id
    ).subquery()
    
    rooms = db.query(models.StudyRoom).filter(
        models.StudyRoom.id.in_(room_ids)
    ).all()
    
    return rooms

