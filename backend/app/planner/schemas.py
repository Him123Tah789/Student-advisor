from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import date, datetime


# ─── Course ────────────────────────
class CourseCreate(BaseModel):
    name: str
    code: Optional[str] = None
    semester: Optional[str] = None
    syllabus_text: Optional[str] = None


class CourseResponse(BaseModel):
    id: UUID
    name: str
    code: Optional[str] = None
    semester: Optional[str] = None
    syllabus_json: Optional[dict] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Topic ─────────────────────────
class TopicResponse(BaseModel):
    id: UUID
    course_id: UUID
    week_number: int
    title: str
    description: Optional[str] = None
    is_completed: bool
    completed_at: Optional[datetime] = None
    sort_order: int

    model_config = {"from_attributes": True}


class TopicUpdate(BaseModel):
    is_completed: Optional[bool] = None
    title: Optional[str] = None
    description: Optional[str] = None


# ─── Deadline ──────────────────────
class DeadlineResponse(BaseModel):
    id: UUID
    course_id: UUID
    title: str
    type: str
    due_date: date
    weight_pct: Optional[float] = None
    is_completed: bool

    model_config = {"from_attributes": True}


# ─── Study Task ────────────────────
class StudyTaskResponse(BaseModel):
    id: UUID
    course_id: UUID
    topic_id: Optional[UUID] = None
    title: str
    description: Optional[str] = None
    scheduled_date: Optional[date] = None
    is_completed: bool
    completed_at: Optional[datetime] = None
    task_type: str
    source: str

    model_config = {"from_attributes": True}


class StudyTaskUpdate(BaseModel):
    is_completed: Optional[bool] = None


# ─── Readiness ─────────────────────
class ReadinessResponse(BaseModel):
    course_name: str
    total_topics: int
    completed_topics: int
    progress_pct: float
    upcoming_exams: List[dict]
    readiness_score: float
    behind_schedule: bool
    warnings: List[str]


# ─── Revision Plan ─────────────────
class RevisionPlanResponse(BaseModel):
    id: UUID
    deadline_id: UUID
    days_before: int
    start_date: date
    end_date: date
    plan_json: Optional[dict] = None

    model_config = {"from_attributes": True}
