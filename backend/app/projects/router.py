import secrets
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    User, Project, ProjectMember, ProjectTask,
    SubmissionChecklist, VersionLink, MeetingNote,
)
from app.auth.utils import get_current_user
from app.projects.schemas import (
    ProjectCreate, ProjectResponse, TaskCreate, TaskUpdate, TaskResponse,
    MemberResponse, ChecklistCreate, ChecklistUpdate, ChecklistResponse,
    VersionLinkCreate, VersionLinkResponse, MeetingCreate, MeetingResponse,
    ContributionEntry,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])


# ─── Helpers ───────────────────────────────────────────────────
def _assert_project_member(project_id: str, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(404, "Project not found")
    member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user.id,
    ).first()
    if not member:
        raise HTTPException(403, "Not a member of this project")
    return project


# ─── Project CRUD ──────────────────────────────────────────────
@router.post("", response_model=ProjectResponse, status_code=201)
def create_project(req: ProjectCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = Project(
        name=req.name,
        description=req.description,
        owner_id=current_user.id,
        invite_code=secrets.token_urlsafe(8),
        due_date=req.due_date,
    )
    db.add(project)
    db.flush()
    # Add owner as member
    db.add(ProjectMember(project_id=project.id, user_id=current_user.id, role="owner"))
    # Create default submission checklist
    for item_type, label in [
        ("report", "Final Report"), ("code_repo", "Code Repository"),
        ("slides", "Presentation Slides"), ("demo_video", "Demo Video"),
        ("final_pdf", "Final PDF Submission"),
    ]:
        db.add(SubmissionChecklist(project_id=project.id, item_type=item_type, label=label))
    db.commit()
    db.refresh(project)
    return project


@router.get("", response_model=List[ProjectResponse])
def list_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member_project_ids = db.query(ProjectMember.project_id).filter(
        ProjectMember.user_id == current_user.id
    ).subquery()
    return db.query(Project).filter(Project.id.in_(member_project_ids)).all()


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _assert_project_member(project_id, current_user, db)


# ─── Join ──────────────────────────────────────────────────────
@router.post("/{project_id}/join")
def join_project(project_id: str, invite_code: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id, Project.invite_code == invite_code).first()
    if not project:
        raise HTTPException(404, "Invalid project or invite code")
    existing = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == current_user.id,
    ).first()
    if existing:
        return {"message": "Already a member"}
    db.add(ProjectMember(project_id=project_id, user_id=current_user.id))
    db.commit()
    return {"message": "Joined successfully"}


# ─── Members ──────────────────────────────────────────────────
@router.get("/{project_id}/members", response_model=List[MemberResponse])
def list_members(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    members = db.query(ProjectMember).filter(ProjectMember.project_id == project_id).all()
    result = []
    for m in members:
        user = db.query(User).filter(User.id == m.user_id).first()
        result.append(MemberResponse(
            id=m.id, user_id=m.user_id, role=m.role,
            full_name=user.full_name, email=user.email, joined_at=m.joined_at,
        ))
    return result


# ─── Tasks ─────────────────────────────────────────────────────
@router.get("/{project_id}/tasks", response_model=List[TaskResponse])
def list_tasks(project_id: str, status: Optional[str] = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    q = db.query(ProjectTask).filter(ProjectTask.project_id == project_id)
    if status:
        q = q.filter(ProjectTask.status == status)
    return q.order_by(ProjectTask.sort_order).all()


@router.post("/{project_id}/tasks", response_model=TaskResponse, status_code=201)
def create_task(project_id: str, req: TaskCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    task = ProjectTask(project_id=project_id, **req.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.patch("/{project_id}/tasks/{task_id}", response_model=TaskResponse)
def update_task(project_id: str, task_id: str, req: TaskUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    task = db.query(ProjectTask).filter(ProjectTask.id == task_id, ProjectTask.project_id == project_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    for field, val in req.model_dump(exclude_unset=True).items():
        setattr(task, field, val)
    task.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(task)
    return task


# ─── Checklist ─────────────────────────────────────────────────
@router.get("/{project_id}/checklist", response_model=List[ChecklistResponse])
def list_checklist(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    return db.query(SubmissionChecklist).filter(SubmissionChecklist.project_id == project_id).all()


@router.patch("/{project_id}/checklist/{item_id}", response_model=ChecklistResponse)
def update_checklist(project_id: str, item_id: str, req: ChecklistUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    item = db.query(SubmissionChecklist).filter(SubmissionChecklist.id == item_id).first()
    if not item:
        raise HTTPException(404, "Checklist item not found")
    if req.is_completed is not None:
        item.is_completed = req.is_completed
        item.completed_by = current_user.id if req.is_completed else None
        item.completed_at = datetime.utcnow() if req.is_completed else None
    db.commit()
    db.refresh(item)
    return item


# ─── Version Links ────────────────────────────────────────────
@router.post("/{project_id}/version-links", response_model=VersionLinkResponse, status_code=201)
def add_version_link(project_id: str, req: VersionLinkCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    link = VersionLink(project_id=project_id, added_by=current_user.id, **req.model_dump())
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


@router.get("/{project_id}/version-links", response_model=List[VersionLinkResponse])
def list_version_links(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    return db.query(VersionLink).filter(VersionLink.project_id == project_id).order_by(VersionLink.created_at.desc()).all()


# ─── Meetings ─────────────────────────────────────────────────
@router.post("/{project_id}/meetings", response_model=MeetingResponse, status_code=201)
async def create_meeting(project_id: str, req: MeetingCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)

    from app.planner.ai import generate_meeting_minutes
    minutes = await generate_meeting_minutes(req.raw_text)

    meeting = MeetingNote(
        project_id=project_id,
        raw_text=req.raw_text,
        minutes_json=minutes,
        action_items=minutes.get("action_items", []),
        created_by=current_user.id,
        meeting_date=req.meeting_date,
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("/{project_id}/meetings", response_model=List[MeetingResponse])
def list_meetings(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    return db.query(MeetingNote).filter(MeetingNote.project_id == project_id).order_by(MeetingNote.created_at.desc()).all()


# ─── Contributions ────────────────────────────────────────────
@router.get("/{project_id}/contributions", response_model=List[ContributionEntry])
def get_contributions(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_project_member(project_id, current_user, db)
    members = db.query(ProjectMember).filter(ProjectMember.project_id == project_id).all()
    result = []
    for m in members:
        user = db.query(User).filter(User.id == m.user_id).first()
        tasks_total = db.query(ProjectTask).filter(
            ProjectTask.project_id == project_id,
            ProjectTask.assigned_to == m.user_id,
        ).count()
        tasks_done = db.query(ProjectTask).filter(
            ProjectTask.project_id == project_id,
            ProjectTask.assigned_to == m.user_id,
            ProjectTask.status == "done",
        ).count()
        result.append(ContributionEntry(
            user_id=m.user_id,
            full_name=user.full_name,
            tasks_total=tasks_total,
            tasks_done=tasks_done,
            completion_pct=round(tasks_done / tasks_total * 100, 1) if tasks_total > 0 else 0,
        ))
    return result
