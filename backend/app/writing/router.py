from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, WritingSession, WritingSource, WritingParagraph, EvidenceMap
from app.auth.utils import get_current_user
from app.writing.schemas import (
    SessionCreate, SessionResponse, SourceCreate, SourceResponse,
    ParaphraseRequest, ParagraphResponse, CitationRequest, CitationResponse,
    EvidenceCreate, EvidenceResponse,
)

router = APIRouter(prefix="/api/writing", tags=["writing"])


# ─── Sessions ──────────────────────────────────────────────────
@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(req: SessionCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = WritingSession(user_id=current_user.id, title=req.title)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("/sessions", response_model=List[SessionResponse])
def list_sessions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(WritingSession).filter(WritingSession.user_id == current_user.id).order_by(WritingSession.created_at.desc()).all()


# ─── Sources ───────────────────────────────────────────────────
def _assert_session_owner(session_id: str, user: User, db: Session) -> WritingSession:
    session = db.query(WritingSession).filter(
        WritingSession.id == session_id, WritingSession.user_id == user.id
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")
    return session


@router.post("/sessions/{session_id}/sources", response_model=SourceResponse, status_code=201)
def add_source(session_id: str, req: SourceCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)
    source = WritingSource(session_id=session_id, **req.model_dump())
    db.add(source)
    db.commit()
    db.refresh(source)
    return source


@router.get("/sessions/{session_id}/sources", response_model=List[SourceResponse])
def list_sources(session_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)
    return db.query(WritingSource).filter(WritingSource.session_id == session_id).all()


# ─── Paraphrase ───────────────────────────────────────────────
@router.post("/sessions/{session_id}/paraphrase", response_model=ParagraphResponse, status_code=201)
async def paraphrase(session_id: str, req: ParaphraseRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)

    # Build source info string
    source_info = "No specific source provided"
    if req.source_id:
        source = db.query(WritingSource).filter(WritingSource.id == req.source_id).first()
        if source:
            parts = []
            if source.authors:
                parts.append(f"Authors: {source.authors}")
            if source.title:
                parts.append(f"Title: {source.title}")
            if source.year:
                parts.append(f"Year: {source.year}")
            if source.url:
                parts.append(f"URL: {source.url}")
            source_info = "; ".join(parts) if parts else "Source reference available"

    from app.planner.ai import paraphrase_with_citations
    result = await paraphrase_with_citations(req.original_text, source_info)

    paragraph = WritingParagraph(
        session_id=session_id,
        original_text=req.original_text,
        paraphrased=result.get("paraphrased"),
        citation_points=result.get("citation_points"),
        similarity_score=result.get("similarity_score"),
        risk_level=result.get("risk_level"),
    )
    db.add(paragraph)
    db.commit()
    db.refresh(paragraph)
    return paragraph


@router.get("/sessions/{session_id}/paragraphs", response_model=List[ParagraphResponse])
def list_paragraphs(session_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)
    return db.query(WritingParagraph).filter(WritingParagraph.session_id == session_id).all()


# ─── Citation Generator ───────────────────────────────────────
@router.post("/sessions/{session_id}/cite", response_model=CitationResponse)
def generate_citation(session_id: str, req: CitationRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)
    source = db.query(WritingSource).filter(WritingSource.id == req.source_id).first()
    if not source:
        raise HTTPException(404, "Source not found")

    citation = _format_citation(source, req.style)
    return CitationResponse(formatted_citation=citation, style=req.style)


def _format_citation(source: WritingSource, style: str) -> str:
    """Format citation in APA, IEEE, or MLA style."""
    authors = source.authors or "Unknown Author"
    title = source.title or "Untitled"
    year = source.year or "n.d."
    pub = source.publication or ""
    url = source.url or ""

    if style == "apa":
        cite = f"{authors} ({year}). {title}."
        if pub:
            cite += f" *{pub}*."
        if url:
            cite += f" {url}"
        return cite

    elif style == "ieee":
        cite = f"{authors}, \"{title}\","
        if pub:
            cite += f" *{pub}*,"
        cite += f" {year}."
        if url:
            cite += f" [Online]. Available: {url}"
        return cite

    elif style == "mla":
        cite = f"{authors}. \"{title}.\""
        if pub:
            cite += f" *{pub}*,"
        cite += f" {year}."
        if url:
            cite += f" {url}."
        return cite

    return f"{authors}. {title}. {year}."


# ─── Similarity Check ─────────────────────────────────────────
@router.post("/sessions/{session_id}/similarity")
async def check_similarity(session_id: str, req: ParaphraseRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)

    # Simple heuristic-based similarity (MVP — no embeddings required)
    from difflib import SequenceMatcher
    
    # Compare against all paragraphs in this session
    paragraphs = db.query(WritingParagraph).filter(WritingParagraph.session_id == session_id).all()
    max_similarity = 0.0
    for p in paragraphs:
        sim = SequenceMatcher(None, req.original_text.lower(), (p.original_text or "").lower()).ratio()
        max_similarity = max(max_similarity, sim)

    risk = "low" if max_similarity < 0.4 else ("medium" if max_similarity < 0.7 else "high")
    return {
        "similarity_score": round(max_similarity, 4),
        "risk_level": risk,
        "warning": "High similarity detected — consider rewriting" if risk == "high" else None,
    }


# ─── Evidence Map ──────────────────────────────────────────────
@router.get("/sessions/{session_id}/evidence-map", response_model=List[EvidenceResponse])
def get_evidence_map(session_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)
    paragraph_ids = [p.id for p in db.query(WritingParagraph).filter(WritingParagraph.session_id == session_id).all()]
    if not paragraph_ids:
        return []
    return db.query(EvidenceMap).filter(EvidenceMap.paragraph_id.in_(paragraph_ids)).all()


@router.post("/sessions/{session_id}/evidence-map", response_model=EvidenceResponse, status_code=201)
def add_evidence(session_id: str, req: EvidenceCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _assert_session_owner(session_id, current_user, db)
    evidence = EvidenceMap(
        paragraph_id=req.paragraph_id,
        claim_text=req.claim_text,
        source_id=req.source_id,
        is_supported=req.source_id is not None,
        notes=req.notes,
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)
    return evidence
