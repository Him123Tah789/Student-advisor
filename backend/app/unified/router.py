from datetime import date
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    User, Course, CourseDeadline, StudyTask,
    Project, ProjectMember, ProjectTask,
    WritingSession, Notification,
)
from app.auth.utils import get_current_user

router = APIRouter(prefix="/api", tags=["unified"])


# ─── Dashboard ─────────────────────────────────────────────────
@router.get("/dashboard")
def get_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Planner stats
    courses = db.query(Course).filter(Course.user_id == current_user.id).all()
    total_study_tasks = db.query(StudyTask).filter(
        StudyTask.course_id.in_([c.id for c in courses])
    ).count() if courses else 0
    completed_study_tasks = db.query(StudyTask).filter(
        StudyTask.course_id.in_([c.id for c in courses]),
        StudyTask.is_completed == True,
    ).count() if courses else 0

    # Project stats
    member_project_ids = [m.project_id for m in db.query(ProjectMember).filter(ProjectMember.user_id == current_user.id).all()]
    project_count = len(member_project_ids)
    project_tasks_pending = db.query(ProjectTask).filter(
        ProjectTask.project_id.in_(member_project_ids),
        ProjectTask.status != "done",
    ).count() if member_project_ids else 0

    # Writing stats
    writing_sessions = db.query(WritingSession).filter(WritingSession.user_id == current_user.id).count()

    # Upcoming deadlines (next 7 days)
    today = date.today()
    from datetime import timedelta
    upcoming_deadlines = db.query(CourseDeadline).filter(
        CourseDeadline.course_id.in_([c.id for c in courses]),
        CourseDeadline.due_date >= today,
        CourseDeadline.due_date <= today + timedelta(days=7),
    ).all() if courses else []

    # Unread notifications
    unread = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    ).count()

    return {
        "planner": {
            "courses": len(courses),
            "study_tasks_total": total_study_tasks,
            "study_tasks_completed": completed_study_tasks,
        },
        "projects": {
            "count": project_count,
            "tasks_pending": project_tasks_pending,
        },
        "writing": {
            "sessions": writing_sessions,
        },
        "upcoming_deadlines": [
            {"title": d.title, "type": d.type, "due_date": str(d.due_date), "course_id": str(d.course_id)}
            for d in upcoming_deadlines
        ],
        "unread_notifications": unread,
    }


# ─── Calendar ──────────────────────────────────────────────────
@router.get("/calendar")
def get_calendar(
    start: str = None, end: str = None,
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    events = []
    courses = db.query(Course).filter(Course.user_id == current_user.id).all()
    course_ids = [c.id for c in courses]

    # Course deadlines
    q = db.query(CourseDeadline).filter(CourseDeadline.course_id.in_(course_ids))
    if start:
        q = q.filter(CourseDeadline.due_date >= date.fromisoformat(start))
    if end:
        q = q.filter(CourseDeadline.due_date <= date.fromisoformat(end))
    for d in q.all():
        course = next((c for c in courses if c.id == d.course_id), None)
        events.append({
            "id": str(d.id), "title": d.title, "date": str(d.due_date),
            "type": d.type, "module": "planner",
            "course_name": course.name if course else "",
            "is_completed": d.is_completed,
        })

    # Study tasks
    sq = db.query(StudyTask).filter(StudyTask.course_id.in_(course_ids))
    if start:
        sq = sq.filter(StudyTask.scheduled_date >= date.fromisoformat(start))
    if end:
        sq = sq.filter(StudyTask.scheduled_date <= date.fromisoformat(end))
    for t in sq.all():
        events.append({
            "id": str(t.id), "title": t.title, "date": str(t.scheduled_date),
            "type": t.task_type, "module": "planner",
            "is_completed": t.is_completed,
        })

    # Project tasks
    member_pids = [m.project_id for m in db.query(ProjectMember).filter(ProjectMember.user_id == current_user.id).all()]
    if member_pids:
        pq = db.query(ProjectTask).filter(ProjectTask.project_id.in_(member_pids), ProjectTask.due_date.isnot(None))
        if start:
            pq = pq.filter(ProjectTask.due_date >= date.fromisoformat(start))
        if end:
            pq = pq.filter(ProjectTask.due_date <= date.fromisoformat(end))
        for pt in pq.all():
            events.append({
                "id": str(pt.id), "title": pt.title, "date": str(pt.due_date),
                "type": "project_task", "module": "project",
                "status": pt.status,
            })

    return {"events": sorted(events, key=lambda e: e["date"])}


# ─── Merged Task List ─────────────────────────────────────────
@router.get("/tasks")
def get_all_tasks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tasks = []
    courses = db.query(Course).filter(Course.user_id == current_user.id).all()
    course_ids = [c.id for c in courses]

    # Study tasks
    for t in db.query(StudyTask).filter(StudyTask.course_id.in_(course_ids), StudyTask.is_completed == False).order_by(StudyTask.scheduled_date).limit(50).all():
        tasks.append({
            "id": str(t.id), "title": t.title, "date": str(t.scheduled_date),
            "module": "planner", "type": t.task_type, "is_completed": False,
        })

    # Project tasks
    member_pids = [m.project_id for m in db.query(ProjectMember).filter(ProjectMember.user_id == current_user.id).all()]
    if member_pids:
        for pt in db.query(ProjectTask).filter(ProjectTask.project_id.in_(member_pids), ProjectTask.status != "done").order_by(ProjectTask.due_date).limit(50).all():
            tasks.append({
                "id": str(pt.id), "title": pt.title, "date": str(pt.due_date) if pt.due_date else None,
                "module": "project", "type": "project_task", "status": pt.status,
            })

    return {"tasks": sorted(tasks, key=lambda t: t.get("date") or "9999-12-31")}


# ─── Notifications ────────────────────────────────────────────
@router.get("/notifications")
def get_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notifs = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(Notification.created_at.desc()).limit(50).all()
    return [{
        "id": str(n.id), "title": n.title, "body": n.body,
        "link": n.link, "is_read": n.is_read,
        "source_module": n.source_module, "created_at": str(n.created_at),
    } for n in notifs]


@router.patch("/notifications/{notification_id}/read")
def mark_read(notification_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id,
    ).first()
    if not notif:
        raise HTTPException(404, "Notification not found")
    notif.is_read = True
    db.commit()
    return {"message": "Marked as read"}
