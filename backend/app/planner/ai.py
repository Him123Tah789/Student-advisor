import json
from openai import AsyncOpenAI
from app.config import get_settings

settings = get_settings()
client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

EXTRACTION_PROMPT = """You are an academic syllabus parser. Given the raw text of a course syllabus, extract structured data.

Return a JSON object with these keys:
- "course_name": string
- "course_code": string or null
- "semester": string or null
- "topics": array of {week: int, title: string, description: string}
- "deadlines": array of {title: string, type: "exam"|"assignment"|"quiz"|"project", due_date: "YYYY-MM-DD", weight_pct: number or null}
- "grading": array of {component: string, weight_pct: number}

Rules:
- If dates are relative (e.g., "Week 5"), estimate from a typical semester starting January or August.
- If no specific dates, use reasonable estimates.
- Always return valid JSON, nothing else.
"""

MEETING_MINUTES_PROMPT = """You are a meeting notes assistant. Given raw meeting notes (possibly messy), produce:

Return a JSON object with:
- "summary": string (2-3 sentence overview)
- "attendees": array of strings
- "key_decisions": array of strings
- "action_items": array of {assignee: string, task: string, deadline: string or null}
- "next_meeting": string or null

Rules:
- If attendees aren't mentioned, return empty array.
- Always return valid JSON, nothing else.
"""

PARAPHRASE_PROMPT = """You are an academic writing assistant focused on academic integrity. Given:
1. An original paragraph
2. A source reference

Your task:
1. Rewrite the paragraph ethically — maintaining the meaning but using different structure and vocabulary.
2. Mark where citations should be inserted with [CITE] markers.
3. Assess similarity risk (0.0 to 1.0 scale).

Return a JSON object:
- "paraphrased": string (the rewritten text with [CITE] markers)  
- "citation_points": array of {position: int (char index), reason: string}
- "similarity_score": number (0.0-1.0)
- "risk_level": "low"|"medium"|"high"
- "suggestions": array of strings (tips to reduce similarity)

Rules:
- A score above 0.7 = high risk, 0.4-0.7 = medium, below 0.4 = low
- Always return valid JSON, nothing else.
"""


async def extract_syllabus_data(raw_text: str) -> dict:
    """Use LLM to extract structured syllabus data from raw text."""
    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": EXTRACTION_PROMPT},
            {"role": "user", "content": f"Syllabus text:\n\n{raw_text[:8000]}"},
        ],
        response_format={"type": "json_object"},
        temperature=0.1,
    )
    return json.loads(response.choices[0].message.content)


async def generate_meeting_minutes(raw_notes: str) -> dict:
    """Use LLM to generate structured meeting minutes from raw notes."""
    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": MEETING_MINUTES_PROMPT},
            {"role": "user", "content": f"Meeting notes:\n\n{raw_notes[:4000]}"},
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
    )
    return json.loads(response.choices[0].message.content)


async def paraphrase_with_citations(original: str, source_info: str) -> dict:
    """Use LLM to ethically paraphrase text and mark citation points."""
    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": PARAPHRASE_PROMPT},
            {"role": "user", "content": f"Original paragraph:\n{original}\n\nSource:\n{source_info}"},
        ],
        response_format={"type": "json_object"},
        temperature=0.3,
    )
    return json.loads(response.choices[0].message.content)
