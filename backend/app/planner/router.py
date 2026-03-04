import json
from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    User, Course, CourseTopic, CourseDeadline, StudyTask, RevisionPlan
)
from app.auth.utils import get_current_user
from app.planner.schemas import (
    CourseCreate, CourseResponse, TopicResponse, TopicUpdate,
    DeadlineResponse, StudyTaskResponse, StudyTaskUpdate,
    ReadinessResponse, RevisionPlanResponse,
)

router = APIRouter(prefix="/api/courses", tags=["planner"])


# ─── Course CRUD ───────────────────────────────────────────────
@router.post("", response_model=CourseResponse, status_code=201)
async def create_course(
    name: str = Form(...),
    code: Optional[str] = Form(None),
    semester: Optional[str] = Form(None),
    syllabus_text: Optional[str] = Form(None),
    syllabus_file: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw_text = syllabus_text or ""

    # Extract text from PDF if uploaded
    if syllabus_file and syllabus_file.content_type == "application/pdf":
        import pdfplumber
        import io
        content = await syllabus_file.read()
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            raw_text = "\n".join(page.extract_text() or "" for page in pdf.pages)

    course = Course(
        user_id=current_user.id,
        name=name,
        code=code,
        semester=semester,
        syllabus_raw=raw_text,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return course


@router.get("", response_model=List[CourseResponse])
def list_courses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Course).filter(Course.user_id == current_user.id).all()


@router.get("/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    course = db.query(Course).filter(Course.id == course_id, Course.user_id == current_user.id).first()
    if not course:
        raise HTTPException(404, "Course not found")
    return course


# ─── LLM Extraction ───────────────────────────────────────────
@router.post("/{course_id}/extract")
async def extract_syllabus(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id, Course.user_id == current_user.id).first()
    if not course:
        raise HTTPException(404, "Course not found")
    if not course.syllabus_raw:
        raise HTTPException(400, "No syllabus text available. Upload a PDF or paste text first.")

    from app.planner.ai import extract_syllabus_data
    extracted = await extract_syllabus_data(course.syllabus_raw)

    course.syllabus_json = extracted

    # Create topics
    db.query(CourseTopic).filter(CourseTopic.course_id == course.id).delete()
    for i, topic in enumerate(extracted.get("topics", [])):
        db.add(CourseTopic(
            course_id=course.id,
            week_number=topic.get("week", i + 1),
            title=topic.get("title", f"Week {i+1}"),
            description=topic.get("description", ""),
            sort_order=i,
        ))

    # Create deadlines
    db.query(CourseDeadline).filter(CourseDeadline.course_id == course.id).delete()
    for dl in extracted.get("deadlines", []):
        try:
            due = date.fromisoformat(dl.get("due_date", ""))
        except (ValueError, TypeError):
            continue
        db.add(CourseDeadline(
            course_id=course.id,
            title=dl.get("title", "Untitled"),
            type=dl.get("type", "assignment"),
            due_date=due,
            weight_pct=dl.get("weight_pct"),
        ))

    db.commit()

    # Auto-generate study tasks
    _generate_study_tasks(course, db)
    # Auto-generate revision plans for exams
    _generate_revision_plans(course, db)

    return {"message": "Extraction complete", "data": extracted}


# ─── Topics ────────────────────────────────────────────────────
@router.get("/{course_id}/topics", response_model=List[TopicResponse])
def list_topics(course_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_course_owner(course_id, current_user, db)
    return db.query(CourseTopic).filter(CourseTopic.course_id == course_id).order_by(CourseTopic.sort_order).all()


@router.patch("/{course_id}/topics/{topic_id}", response_model=TopicResponse)
def update_topic(
    course_id: str, topic_id: str, req: TopicUpdate,
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    _assert_course_owner(course_id, current_user, db)
    topic = db.query(CourseTopic).filter(CourseTopic.id == topic_id, CourseTopic.course_id == course_id).first()
    if not topic:
        raise HTTPException(404, "Topic not found")
    if req.is_completed is not None:
        topic.is_completed = req.is_completed
        topic.completed_at = datetime.utcnow() if req.is_completed else None
    if req.title is not None:
        topic.title = req.title
    if req.description is not None:
        topic.description = req.description
    db.commit()
    db.refresh(topic)
    return topic


# ─── Deadlines ─────────────────────────────────────────────────
@router.get("/{course_id}/deadlines", response_model=List[DeadlineResponse])
def list_deadlines(course_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_course_owner(course_id, current_user, db)
    return db.query(CourseDeadline).filter(CourseDeadline.course_id == course_id).order_by(CourseDeadline.due_date).all()


# ─── Study Tasks ───────────────────────────────────────────────
@router.get("/{course_id}/study-tasks", response_model=List[StudyTaskResponse])
def list_study_tasks(
    course_id: str,
    date_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _assert_course_owner(course_id, current_user, db)
    q = db.query(StudyTask).filter(StudyTask.course_id == course_id)
    if date_filter:
        q = q.filter(StudyTask.scheduled_date == date.fromisoformat(date_filter))
    return q.order_by(StudyTask.scheduled_date).all()


@router.patch("/study-tasks/{task_id}", response_model=StudyTaskResponse)
def update_study_task(
    task_id: str, req: StudyTaskUpdate,
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    task = db.query(StudyTask).filter(StudyTask.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    _assert_course_owner(str(task.course_id), current_user, db)
    if req.is_completed is not None:
        task.is_completed = req.is_completed
        task.completed_at = datetime.utcnow() if req.is_completed else None
    db.commit()
    db.refresh(task)
    return task


# ─── Readiness Score ───────────────────────────────────────────
@router.get("/{course_id}/readiness", response_model=ReadinessResponse)
def get_readiness(course_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    course = _assert_course_owner(course_id, current_user, db)
    topics = db.query(CourseTopic).filter(CourseTopic.course_id == course_id).all()
    deadlines = db.query(CourseDeadline).filter(
        CourseDeadline.course_id == course_id,
        CourseDeadline.type == "exam",
    ).order_by(CourseDeadline.due_date).all()

    total = len(topics)
    completed = sum(1 for t in topics if t.is_completed)
    progress = (completed / total * 100) if total > 0 else 0

    # Calculate readiness score
    today = date.today()
    warnings = []
    upcoming = []
    readiness_score = progress  # base

    for exam in deadlines:
        days_left = (exam.due_date - today).days
        upcoming.append({"title": exam.title, "due_date": str(exam.due_date), "days_left": days_left})
        if days_left > 0:
            # Expected progress: how far through the semester are we?
            expected = min(100, max(0, (1 - days_left / 120) * 100))
            if progress < expected - 10:
                warnings.append(f"Behind schedule for '{exam.title}' — {expected - progress:.0f}% behind expected pace")
            # Weighted readiness
            time_factor = max(0.1, days_left / 120)
            readiness_score = progress * 0.7 + (progress / max(expected, 1)) * 30

    behind = len(warnings) > 0

    return ReadinessResponse(
        course_name=course.name,
        total_topics=total,
        completed_topics=completed,
        progress_pct=round(progress, 1),
        upcoming_exams=upcoming,
        readiness_score=round(min(readiness_score, 100), 1),
        behind_schedule=behind,
        warnings=warnings,
    )


# ─── Warnings ──────────────────────────────────────────────────
@router.get("/{course_id}/warnings")
def get_warnings(course_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    readiness = get_readiness(course_id, current_user, db)
    return {"warnings": readiness.warnings, "behind_schedule": readiness.behind_schedule}


# ─── Revision Plan ─────────────────────────────────────────────
@router.post("/{course_id}/revision-plan", response_model=List[RevisionPlanResponse])
def create_revision_plan(course_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    course = _assert_course_owner(course_id, current_user, db)
    _generate_revision_plans(course, db)
    plans = db.query(RevisionPlan).filter(RevisionPlan.course_id == course_id).all()
    return plans


# ─── Helpers ───────────────────────────────────────────────────
def _assert_course_owner(course_id: str, user: User, db: Session) -> Course:
    course = db.query(Course).filter(Course.id == course_id, Course.user_id == user.id).first()
    if not course:
        raise HTTPException(404, "Course not found")
    return course


def _generate_study_tasks(course: Course, db: Session):
    """Auto-generate daily study tasks from topics."""
    db.query(StudyTask).filter(StudyTask.course_id == course.id, StudyTask.source == "auto").delete()
    topics = db.query(CourseTopic).filter(CourseTopic.course_id == course.id).order_by(CourseTopic.sort_order).all()
    
    today = date.today()
    for i, topic in enumerate(topics):
        # Spread topics across weeks
        scheduled = today + timedelta(days=i * 7)
        for day_offset in range(5):  # 5 study days per week
            db.add(StudyTask(
                course_id=course.id,
                topic_id=topic.id,
                title=f"Study: {topic.title}" if day_offset == 0 else f"Review: {topic.title}",
                scheduled_date=scheduled + timedelta(days=day_offset),
                task_type="study" if day_offset < 3 else "revision",
                source="auto",
            ))
    db.commit()


def _generate_revision_plans(course: Course, db: Session):
    """Auto-create revision plans 7/14/30 days before exams."""
    db.query(RevisionPlan).filter(RevisionPlan.course_id == course.id).delete()
    exams = db.query(CourseDeadline).filter(
        CourseDeadline.course_id == course.id,
        CourseDeadline.type == "exam",
    ).all()
    topics = db.query(CourseTopic).filter(CourseTopic.course_id == course.id).order_by(CourseTopic.sort_order).all()

    for exam in exams:
        for days_before in [30, 14, 7]:
            start = exam.due_date - timedelta(days=days_before)
            if start < date.today():
                start = date.today()
            # Build a simple daily revision plan
            plan_days = []
            topic_names = [t.title for t in topics]
            chunks = max(1, len(topic_names) // days_before) if days_before > 0 else len(topic_names)
            for d in range(min(days_before, len(topic_names))):
                plan_days.append({
                    "day": d + 1,
                    "date": str(start + timedelta(days=d)),
                    "topics": topic_names[d * chunks: (d + 1) * chunks] if chunks > 0 else topic_names,
                })
            db.add(RevisionPlan(
                course_id=course.id,
                deadline_id=exam.id,
                days_before=days_before,
                start_date=start,
                end_date=exam.due_date,
                plan_json={"days": plan_days},
            ))
    db.commit()
