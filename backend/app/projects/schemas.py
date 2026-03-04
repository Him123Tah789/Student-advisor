from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import date, datetime


# ─── Project ───────────────────────
class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    due_date: Optional[date] = None


class ProjectResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    owner_id: UUID
    invite_code: str
    due_date: Optional[date] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Task ──────────────────────────
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    status: str = "todo"
    assigned_to: Optional[UUID] = None
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    assigned_to: Optional[UUID] = None
    due_date: Optional[date] = None
    sort_order: Optional[int] = None


class TaskResponse(BaseModel):
    id: UUID
    project_id: UUID
    title: str
    description: Optional[str] = None
    status: str
    assigned_to: Optional[UUID] = None
    due_date: Optional[date] = None
    sort_order: int
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Member ────────────────────────
class MemberResponse(BaseModel):
    id: UUID
    user_id: UUID
    role: str
    full_name: str
    email: str
    joined_at: datetime


# ─── Checklist ─────────────────────
class ChecklistCreate(BaseModel):
    item_type: str
    label: str


class ChecklistUpdate(BaseModel):
    is_completed: Optional[bool] = None


class ChecklistResponse(BaseModel):
    id: UUID
    project_id: UUID
    item_type: str
    label: str
    is_completed: bool
    completed_by: Optional[UUID] = None
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ─── Version Link ──────────────────
class VersionLinkCreate(BaseModel):
    url: str
    checklist_id: Optional[UUID] = None
    version_label: Optional[str] = None
    notes: Optional[str] = None


class VersionLinkResponse(BaseModel):
    id: UUID
    project_id: UUID
    checklist_id: Optional[UUID] = None
    url: str
    version_label: Optional[str] = None
    notes: Optional[str] = None
    added_by: Optional[UUID] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Meeting ───────────────────────
class MeetingCreate(BaseModel):
    raw_text: str
    meeting_date: Optional[date] = None


class MeetingResponse(BaseModel):
    id: UUID
    project_id: UUID
    raw_text: str
    minutes_json: Optional[dict] = None
    action_items: Optional[list] = None
    meeting_date: Optional[date] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Contribution ──────────────────
class ContributionEntry(BaseModel):
    user_id: UUID
    full_name: str
    tasks_total: int
    tasks_done: int
    completion_pct: float
