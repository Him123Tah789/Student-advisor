import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Text, Boolean, Integer, ForeignKey, Date,
    Numeric, DateTime, UniqueConstraint, JSON, TypeDecorator
)
from sqlalchemy.orm import relationship
from app.database import Base


# ─── PORTABLE UUID TYPE ─────────────────────────────────────────
class GUID(TypeDecorator):
    """Platform-independent UUID type. Uses String(36) storage."""
    impl = String(36)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return str(value)
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            return uuid.UUID(value) if not isinstance(value, uuid.UUID) else value
        return value


# ─── AUTH & USERS ───────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    avatar_url = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    courses = relationship("Course", back_populates="user", cascade="all, delete-orphan")
    projects_owned = relationship("Project", back_populates="owner", cascade="all, delete-orphan")
    writing_sessions = relationship("WritingSession", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


# ─── MODULE A: STUDY PLANNER ───────────────────────────────────
class Course(Base):
    __tablename__ = "courses"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    code = Column(String(50), nullable=True)
    semester = Column(String(50), nullable=True)
    syllabus_raw = Column(Text, nullable=True)
    syllabus_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    user = relationship("User", back_populates="courses")
    topics = relationship("CourseTopic", back_populates="course", cascade="all, delete-orphan")
    deadlines = relationship("CourseDeadline", back_populates="course", cascade="all, delete-orphan")
    study_tasks = relationship("StudyTask", back_populates="course", cascade="all, delete-orphan")
    revision_plans = relationship("RevisionPlan", back_populates="course", cascade="all, delete-orphan")


class CourseTopic(Base):
    __tablename__ = "course_topics"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    course_id = Column(GUID(), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    week_number = Column(Integer, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    sort_order = Column(Integer, default=0)

    course = relationship("Course", back_populates="topics")
    study_tasks = relationship("StudyTask", back_populates="topic")


class CourseDeadline(Base):
    __tablename__ = "course_deadlines"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    course_id = Column(GUID(), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    type = Column(String(50), nullable=False)
    due_date = Column(Date, nullable=False)
    weight_pct = Column(Numeric(5, 2), nullable=True)
    is_completed = Column(Boolean, default=False)

    course = relationship("Course", back_populates="deadlines")
    revision_plans = relationship("RevisionPlan", back_populates="deadline")


class StudyTask(Base):
    __tablename__ = "study_tasks"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    course_id = Column(GUID(), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    topic_id = Column(GUID(), ForeignKey("course_topics.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    scheduled_date = Column(Date, nullable=True)
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    task_type = Column(String(50), default="study")
    source = Column(String(50), default="auto")

    course = relationship("Course", back_populates="study_tasks")
    topic = relationship("CourseTopic", back_populates="study_tasks")


class RevisionPlan(Base):
    __tablename__ = "revision_plans"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    course_id = Column(GUID(), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    deadline_id = Column(GUID(), ForeignKey("course_deadlines.id", ondelete="CASCADE"), nullable=False)
    days_before = Column(Integer, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    plan_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    course = relationship("Course", back_populates="revision_plans")
    deadline = relationship("CourseDeadline", back_populates="revision_plans")


# ─── MODULE B: GROUP PROJECT ───────────────────────────────────
class Project(Base):
    __tablename__ = "projects"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    invite_code = Column(String(20), unique=True, nullable=False)
    due_date = Column(Date, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    owner = relationship("User", back_populates="projects_owned")
    members = relationship("ProjectMember", back_populates="project", cascade="all, delete-orphan")
    tasks = relationship("ProjectTask", back_populates="project", cascade="all, delete-orphan")
    checklist = relationship("SubmissionChecklist", back_populates="project", cascade="all, delete-orphan")
    version_links = relationship("VersionLink", back_populates="project", cascade="all, delete-orphan")
    meetings = relationship("MeetingNote", back_populates="project", cascade="all, delete-orphan")


class ProjectMember(Base):
    __tablename__ = "project_members"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    project_id = Column(GUID(), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), default="member")
    joined_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    __table_args__ = (UniqueConstraint("project_id", "user_id"),)

    project = relationship("Project", back_populates="members")
    user = relationship("User")


class ProjectTask(Base):
    __tablename__ = "project_tasks"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    project_id = Column(GUID(), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(20), default="todo")
    assigned_to = Column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    due_date = Column(Date, nullable=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    project = relationship("Project", back_populates="tasks")
    assignee = relationship("User")


class SubmissionChecklist(Base):
    __tablename__ = "submission_checklist"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    project_id = Column(GUID(), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    item_type = Column(String(50), nullable=False)
    label = Column(String(255), nullable=False)
    is_completed = Column(Boolean, default=False)
    completed_by = Column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    project = relationship("Project", back_populates="checklist")
    completer = relationship("User")


class VersionLink(Base):
    __tablename__ = "version_links"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    project_id = Column(GUID(), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    checklist_id = Column(GUID(), ForeignKey("submission_checklist.id", ondelete="SET NULL"), nullable=True)
    url = Column(Text, nullable=False)
    version_label = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    added_by = Column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    project = relationship("Project", back_populates="version_links")
    checklist_item = relationship("SubmissionChecklist")
    adder = relationship("User")


class MeetingNote(Base):
    __tablename__ = "meeting_notes"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    project_id = Column(GUID(), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    raw_text = Column(Text, nullable=False)
    minutes_json = Column(JSON, nullable=True)
    action_items = Column(JSON, nullable=True)
    created_by = Column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    meeting_date = Column(Date, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    project = relationship("Project", back_populates="meetings")
    creator = relationship("User")


# ─── MODULE C: WRITING HELPER ──────────────────────────────────
class WritingSession(Base):
    __tablename__ = "writing_sessions"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    user = relationship("User", back_populates="writing_sessions")
    sources = relationship("WritingSource", back_populates="session", cascade="all, delete-orphan")
    paragraphs = relationship("WritingParagraph", back_populates="session", cascade="all, delete-orphan")


class WritingSource(Base):
    __tablename__ = "writing_sources"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    session_id = Column(GUID(), ForeignKey("writing_sessions.id", ondelete="CASCADE"), nullable=False)
    source_type = Column(String(50), nullable=True)
    url = Column(Text, nullable=True)
    doi = Column(String(100), nullable=True)
    title = Column(String(500), nullable=True)
    authors = Column(Text, nullable=True)
    year = Column(String(10), nullable=True)
    publication = Column(String(500), nullable=True)
    raw_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    session = relationship("WritingSession", back_populates="sources")
    evidence_items = relationship("EvidenceMap", back_populates="source")


class WritingParagraph(Base):
    __tablename__ = "writing_paragraphs"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    session_id = Column(GUID(), ForeignKey("writing_sessions.id", ondelete="CASCADE"), nullable=False)
    original_text = Column(Text, nullable=False)
    paraphrased = Column(Text, nullable=True)
    citation_points = Column(JSON, nullable=True)
    similarity_score = Column(Numeric(5, 4), nullable=True)
    risk_level = Column(String(20), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    session = relationship("WritingSession", back_populates="paragraphs")
    evidence_items = relationship("EvidenceMap", back_populates="paragraph", cascade="all, delete-orphan")


class EvidenceMap(Base):
    __tablename__ = "evidence_map"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    paragraph_id = Column(GUID(), ForeignKey("writing_paragraphs.id", ondelete="CASCADE"), nullable=False)
    claim_text = Column(Text, nullable=False)
    source_id = Column(GUID(), ForeignKey("writing_sources.id", ondelete="SET NULL"), nullable=True)
    is_supported = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)

    paragraph = relationship("WritingParagraph", back_populates="evidence_items")
    source = relationship("WritingSource", back_populates="evidence_items")


# ─── UNIFIED: NOTIFICATIONS ────────────────────────────────────
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=True)
    link = Column(Text, nullable=True)
    is_read = Column(Boolean, default=False)
    source_module = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")
