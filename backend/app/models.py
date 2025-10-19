from sqlalchemy import Column, Integer, String, Date, Boolean, ForeignKey, Time, DateTime, Float, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from .db import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    total_study_hours = Column(Float, default=0.0)
    current_streak = Column(Integer, default=0)
    longest_streak = Column(Integer, default=0)
    total_points = Column(Integer, default=0)
    level = Column(Integer, default=1)

    courses = relationship("Course", back_populates="user", cascade="all, delete")
    tasks = relationship("Task", back_populates="user", cascade="all, delete")
    schedule_entries = relationship("ScheduleEntry", back_populates="user", cascade="all, delete")
    study_sessions = relationship("StudySession", back_populates="user", cascade="all, delete")
    achievements = relationship("UserAchievement", back_populates="user", cascade="all, delete")
    goals = relationship("Goal", back_populates="user", cascade="all, delete")
    mood_entries = relationship("MoodEntry", back_populates="user", cascade="all, delete")
    created_study_rooms = relationship("StudyRoom", back_populates="creator", cascade="all, delete")
    study_room_participations = relationship("StudyRoomParticipant", back_populates="user", cascade="all, delete")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete")
    sent_buddy_requests = relationship("StudyBuddyConnection", foreign_keys="StudyBuddyConnection.requester_id", back_populates="requester", cascade="all, delete")
    received_buddy_requests = relationship("StudyBuddyConnection", foreign_keys="StudyBuddyConnection.receiver_id", back_populates="receiver", cascade="all, delete")
    learning_patterns = relationship("LearningPattern", back_populates="user", cascade="all, delete")

class Course(Base):
    __tablename__ = "courses"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(200), nullable=False)
    weekly_hours = Column(Integer, nullable=False, default=0)
    exam_date = Column(Date, nullable=True)
    color = Column(String(7), default="#3B82F6")  # Hex color for UI
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    total_study_time = Column(Float, default=0.0)

    user = relationship("User", back_populates="courses")
    tasks = relationship("Task", back_populates="course", cascade="all, delete")
    study_sessions = relationship("StudySession", back_populates="course")


class Task(Base):
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)

    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    deadline = Column(Date, nullable=False)

    estimated_hours = Column(Float, nullable=False, default=1.0)
    actual_hours = Column(Float, nullable=False, default=0.0, server_default="0")
    completed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    priority = Column(String, nullable=False, default="medium")  # low, medium, high, urgent
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    duration_minutes = Column(Integer, nullable=True, default=None)

    user = relationship("User", back_populates="tasks")
    course = relationship("Course", back_populates="tasks")
    study_sessions = relationship("StudySession", back_populates="task")

class ScheduleEntry(Base):
    __tablename__ = "schedule"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    day = Column(Date, nullable=False)
    time_slot = Column(Time, nullable=False)
    duration = Column(Integer, default=60)  # minutes
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True)
    label = Column(String(255), nullable=True)
    completed = Column(Boolean, default=False)

    user = relationship("User", back_populates="schedule_entries")

class StudySession(Base):
    __tablename__ = "study_sessions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True)

    # Keep only one definition (timezone-aware)
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=True)

    duration_minutes = Column(Integer, nullable=True)
    focus_score = Column(Integer, nullable=True)  # 1-10 rating
    notes = Column(Text, nullable=True)
    session_type = Column(String(20), default="study")  # study, break, review

    user = relationship("User", back_populates="study_sessions")
    course = relationship("Course", back_populates="study_sessions")
    task = relationship("Task", back_populates="study_sessions")
    focus_sessions = relationship("FocusSession", back_populates="study_session", cascade="all, delete")

class Achievement(Base):
    __tablename__ = "achievements"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    icon = Column(String(50), nullable=False)
    points = Column(Integer, default=0)
    category = Column(String(50), nullable=False)  # streak, hours, tasks, etc.
    requirement = Column(String(255), nullable=False)  # JSON string with requirements

    user_achievements = relationship("UserAchievement", back_populates="achievement")

class UserAchievement(Base):
    __tablename__ = "user_achievements"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    achievement_id = Column(Integer, ForeignKey("achievements.id", ondelete="CASCADE"), nullable=False)
    earned_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="achievements")
    achievement = relationship("Achievement", back_populates="user_achievements")

class Goal(Base):
    __tablename__ = "goals"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    target_value = Column(Float, nullable=False)
    current_value = Column(Float, default=0.0)
    unit = Column(String(20), nullable=False)  # hours, tasks, days, etc.
    target_date = Column(Date, nullable=True)
    completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="goals")


# Mood Tracking Models
class MoodEntry(Base):
    __tablename__ = "mood_entries"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    mood_level = Column(Integer, nullable=False)  # 1-5 scale
    energy_level = Column(Integer, nullable=False)  # 1-5 scale
    stress_level = Column(Integer, nullable=False)  # 1-5 scale
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="mood_entries")

# Study Rooms Models
class StudyRoom(Base):
    __tablename__ = "study_rooms"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    subject = Column(String(100), nullable=True)
    max_participants = Column(Integer, default=10)
    current_participants = Column(Integer, default=0)
    is_private = Column(Boolean, default=False)
    password = Column(String(255), nullable=True)
    creator_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)

    creator = relationship("User", back_populates="created_study_rooms")
    participants = relationship("StudyRoomParticipant", back_populates="room")

class StudyRoomParticipant(Base):
    __tablename__ = "study_room_participants"
    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("study_rooms.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)
    is_studying = Column(Boolean, default=False)

    room = relationship("StudyRoom", back_populates="participants")
    user = relationship("User", back_populates="study_room_participations")

# Enhanced Notifications Model
class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), nullable=False)  # reminder, achievement, social, system
    priority = Column(String(20), default="medium")  # low, medium, high, urgent
    action_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    read_at = Column(DateTime, nullable=True)
    is_read = Column(Boolean, default=False)

    user = relationship("User", back_populates="notifications")

# Study Buddy Connections Model
class StudyBuddyConnection(Base):
    __tablename__ = "study_buddy_connections"
    id = Column(Integer, primary_key=True, index=True)
    requester_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    receiver_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(20), default="pending")  # pending, accepted, declined, blocked
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

    requester = relationship("User", foreign_keys=[requester_id], back_populates="sent_buddy_requests")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="received_buddy_requests")

# Enhanced Study Session Model (add focus tracking)
class FocusSession(Base):
    __tablename__ = "focus_sessions"
    id = Column(Integer, primary_key=True, index=True)
    study_session_id = Column(Integer, ForeignKey("study_sessions.id", ondelete="CASCADE"), nullable=False)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=True)
    focus_level = Column(Integer, nullable=True)  # 1-10 scale
    interruptions = Column(Integer, default=0)
    notes = Column(Text, nullable=True)

    study_session = relationship("StudySession", back_populates="focus_sessions")

# AI Learning Patterns Model
class LearningPattern(Base):
    __tablename__ = "learning_patterns"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    pattern_type = Column(String(50), nullable=False)  # time_preference, subject_affinity, session_length, etc.
    pattern_data = Column(Text, nullable=False)  # JSON data
    confidence_score = Column(Float, default=0.0)  # 0-1 scale
    last_updated = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="learning_patterns")

