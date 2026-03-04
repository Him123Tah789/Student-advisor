from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import datetime


# ─── Session ───────────────────────
class SessionCreate(BaseModel):
    title: Optional[str] = None


class SessionResponse(BaseModel):
    id: UUID
    user_id: UUID
    title: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Source ────────────────────────
class SourceCreate(BaseModel):
    source_type: Optional[str] = None  # url, doi, manual
    url: Optional[str] = None
    doi: Optional[str] = None
    title: Optional[str] = None
    authors: Optional[str] = None
    year: Optional[str] = None
    publication: Optional[str] = None


class SourceResponse(BaseModel):
    id: UUID
    session_id: UUID
    source_type: Optional[str] = None
    url: Optional[str] = None
    doi: Optional[str] = None
    title: Optional[str] = None
    authors: Optional[str] = None
    year: Optional[str] = None
    publication: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Paragraph ─────────────────────
class ParaphraseRequest(BaseModel):
    original_text: str
    source_id: Optional[UUID] = None


class ParagraphResponse(BaseModel):
    id: UUID
    session_id: UUID
    original_text: str
    paraphrased: Optional[str] = None
    citation_points: Optional[list] = None
    similarity_score: Optional[float] = None
    risk_level: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Citation ──────────────────────
class CitationRequest(BaseModel):
    source_id: UUID
    style: str = "apa"  # apa, ieee, mla


class CitationResponse(BaseModel):
    formatted_citation: str
    style: str


# ─── Evidence Map ──────────────────
class EvidenceCreate(BaseModel):
    paragraph_id: UUID
    claim_text: str
    source_id: Optional[UUID] = None
    notes: Optional[str] = None


class EvidenceResponse(BaseModel):
    id: UUID
    paragraph_id: UUID
    claim_text: str
    source_id: Optional[UUID] = None
    is_supported: bool
    notes: Optional[str] = None

    model_config = {"from_attributes": True}
