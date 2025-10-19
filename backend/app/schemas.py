from pydantic import BaseModel, EmailStr
from datetime import date, time, datetime
from typing import Optional, List
from pydantic import BaseModel, Field, EmailStr, field_serializer, ValidationInfo
from pydantic.functional_validators import field_validator

# Authentication
class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: Optional[int] = None

# Users
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime
    last_login: Optional[datetime]
    total_study_hours: float
    current_streak: int
    longest_streak: int
    total_points: int
    level: int
    class Config:
        from_attributes = True

class UserStats(BaseModel):
    total_study_hours: float
    current_streak: int
    longest_streak: int
    total_points: int
    level: int
    tasks_completed: int
    courses_count: int
    achievements_count: int

# Courses
class CourseCreate(BaseModel):
    name: str
    weekly_hours: int
    exam_date: Optional[date] = None
    color: str = "#3B82F6"
    description: Optional[str] = None

class CourseUpdate(BaseModel):
    name: Optional[str] = None
    weekly_hours: Optional[int] = None
    exam_date: Optional[date] = None
    color: Optional[str] = None
    description: Optional[str] = None

class CourseOut(BaseModel):
    id: int
    user_id: int
    name: str
    weekly_hours: int
    exam_date: Optional[date]
    color: str
    description: Optional[str]
    created_at: datetime
    total_study_time: float
    class Config:
        from_attributes = True

# Tasks
class TaskCreate(BaseModel):
    course_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    deadline: date
    estimated_hours: float
    priority: str = "medium"

class TaskUpdate(BaseModel):
    course_id: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    deadline: Optional[date] = None
    estimated_hours: Optional[float] = None
    priority: Optional[str] = None
    completed: Optional[bool] = None

class TaskOut(BaseModel):
    id: int
    user_id: int
    course_id: Optional[int]
    title: str
    description: Optional[str]
    deadline: date
    estimated_hours: float
    actual_hours: float
    completed: bool
    completed_at: Optional[datetime]
    priority: str
    created_at: datetime
    class Config:
        from_attributes = True

# Study Sessions
class StudySessionCreate(BaseModel):
    course_id: Optional[int] = None
    task_id: Optional[int] = None
    start_time: datetime
    session_type: str = "study"

class StudySessionEnd(BaseModel):
    end_time: datetime
    focus_score: Optional[int] = None
    notes: Optional[str] = None

class StudySessionOut(BaseModel):
    id: int
    user_id: int
    course_id: Optional[int]
    task_id: Optional[int]
    start_time: datetime
    end_time: Optional[datetime]
    duration_minutes: Optional[int]
    focus_score: Optional[int]
    notes: Optional[str]
    session_type: str
    class Config:
        from_attributes = True

# Schedule
class GenerateScheduleIn(BaseModel):
    week_start: date
    start_hour: int = 9
    end_hour: int = 20

    @field_validator("start_hour")
    @classmethod
    def _start_in_range(cls, v: int) -> int:
        if not (0 <= v <= 23):
            raise ValueError("start_hour must be within 0–23")
        return v

    @field_validator("end_hour")
    @classmethod
    def _end_in_range(cls, v: int, info: ValidationInfo) -> int:
        if not (1 <= v <= 24):
            raise ValueError("end_hour must be within 1–24")
        start = info.data.get("start_hour")  # ← כך ניגשים לשדות אחרים ב-v2
        if start is not None and v <= start:
            raise ValueError("end_hour must be greater than start_hour")
        return v

class ScheduleEntryOut(BaseModel):
    id: int
    user_id: int
    day: date
    time_slot: time
    duration: int
    course_id: Optional[int]
    task_id: Optional[int]
    label: Optional[str]
    completed: bool = False

    class Config:
        orm_mode = True

    @field_serializer("time_slot")
    def _time_hhmm(self, v: time) -> str:
        return v.strftime("%H:%M")
# Goals
class GoalCreate(BaseModel):
    title: str
    description: Optional[str] = None
    target_value: float
    unit: str
    target_date: Optional[date] = None

class GoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    target_value: Optional[float] = None
    unit: Optional[str] = None
    target_date: Optional[date] = None
    completed: Optional[bool] = None

class GoalOut(BaseModel):
    id: int
    user_id: int
    title: str
    description: Optional[str]
    target_value: float
    current_value: float
    unit: str
    target_date: Optional[date]
    completed: bool
    completed_at: Optional[datetime]
    created_at: datetime
    class Config:
        from_attributes = True

# Achievements
class AchievementOut(BaseModel):
    id: int
    name: str
    description: str
    icon: str
    points: int
    category: str
    class Config:
        from_attributes = True

class UserAchievementOut(BaseModel):
    id: int
    achievement: AchievementOut
    earned_at: datetime
    class Config:
        from_attributes = True

# Analytics
class DailyStats(BaseModel):
    date: date
    study_minutes: int
    tasks_completed: int
    focus_score: Optional[float]

class WeeklyStats(BaseModel):
    week_start: date
    total_study_minutes: int
    tasks_completed: int
    average_focus_score: Optional[float]
    daily_stats: List[DailyStats]

class CourseProgress(BaseModel):
    course_id: int
    course_name: str
    total_study_time: float
    tasks_completed: int
    tasks_total: int
    progress_percentage: float


# AI Recommendations Schemas
class StudySuggestion(BaseModel):
    type: str
    title: str
    description: str
    priority: str  # "low", "medium", "high", "urgent"
    action_text: str
    estimated_impact: str

class StudyBuddyMatch(BaseModel):
    user_id: int
    username: str
    common_courses: List[str]
    compatibility_score: int  # 0-100
    study_level: int
    total_study_hours: float

class MotivationBoost(BaseModel):
    quote: str
    achievements_this_week: List[str]
    next_milestone: str
    encouragement_message: str
    progress_percentage: int

# Mood Tracking Schemas
class MoodEntry(BaseModel):
    mood_level: int  # 1-5 scale
    energy_level: int  # 1-5 scale
    stress_level: int  # 1-5 scale
    notes: Optional[str] = None

class MoodEntryOut(MoodEntry):
    id: int
    user_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class MoodAnalytics(BaseModel):
    average_mood: float
    average_energy: float
    average_stress: float
    mood_trend: str  # "improving", "declining", "stable"
    recommendations: List[str]

# Study Room Schemas
class StudyRoomCreate(BaseModel):
    name: str
    description: Optional[str] = None
    subject: Optional[str] = None
    max_participants: int = 10
    is_private: bool = False
    password: Optional[str] = None

class StudyRoomOut(StudyRoomCreate):
    id: int
    creator_id: int
    created_at: datetime
    current_participants: int
    is_active: bool
    
    class Config:
        from_attributes = True

class StudyRoomParticipant(BaseModel):
    user_id: int
    username: str
    joined_at: datetime
    is_studying: bool

# Enhanced Gamification Schemas
class Achievement(BaseModel):
    id: int
    name: str
    description: str
    icon: str
    category: str
    points_reward: int
    rarity: str  

class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    username: str
    total_points: int
    level: int
    total_study_hours: float
    current_streak: int

# Smart Notifications Schemas
class NotificationCreate(BaseModel):
    title: str
    message: str
    type: str  # "reminder", "achievement", "social", "system"
    priority: str = "medium"
    action_url: Optional[str] = None

class NotificationOut(NotificationCreate):
    id: int
    user_id: int
    created_at: datetime
    read_at: Optional[datetime] = None
    is_read: bool = False
    
    class Config:
        from_attributes = True

class EndStudySession(BaseModel):
    end_time: Optional[datetime] = None 
    focus_score: Optional[int] = None
    notes: Optional[str] = None

class UserStatusOut(BaseModel):
    user: UserOut
    has_active_session: bool
    active_session: Optional[StudySessionOut] = None
    total_study_hours: float = 0.0
    tasks_completed: int = 0
    courses_count: int = 0
    current_streak: int = 0