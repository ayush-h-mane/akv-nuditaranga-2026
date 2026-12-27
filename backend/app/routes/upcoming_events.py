from typing import List, Optional
import re
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..auth_deps import require_admin
from ..cache import fast_cache
from ..database import get_db
from ..models import UpcomingEvent, User

router = APIRouter(prefix="/upcoming-events", tags=["Upcoming Events"])

_UPCOMING_READY = False

INITIAL_UPCOMING_EVENTS = [
    {
        "slug": "navodaya-2027",
        "title": "Navodaya-2027",
        "title_kn": "ನವೋದಯ-೨೦೨೭",
        "description": "",
        "info": "",
        "event_date": "",
        "external_link": "",
        "is_updated": False,
        "updated_by": "",
    },
    {
        "slug": "habba-2027",
        "title": "Habba-2027",
        "title_kn": "ಹಬ್ಬ-೨೦೨೭",
        "description": "",
        "info": "",
        "event_date": "",
        "external_link": "https://acharyahabba.com",
        "is_updated": False,
        "updated_by": "",
    },
    {
        "slug": "labours-day-2027",
        "title": "Labours day-2027",
        "title_kn": "ಕಾರ್ಮಿಕರ ದಿನಾಚರಣೆ-೨೦೨೭",
        "description": "",
        "info": "",
        "event_date": "",
        "external_link": "",
        "is_updated": False,
        "updated_by": "",
    },
    {
        "slug": "nuditaranga-2027",
        "title": "Nuditaranga - 2027",
        "title_kn": "ನುಡಿತರಂಗ - ೨೦೨೭",
        "description": "Brewing a grand wave of Kannada pride, culture & celebration — loading soon!",
        "info": "",
        "event_date": "",
        "external_link": "",
        "is_updated": True,
        "updated_by": "System",
    },
]


class UpcomingEventCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    title_kn: Optional[str] = ""
    description: Optional[str] = ""
    info: Optional[str] = ""
    event_date: Optional[str] = ""
    external_link: Optional[str] = ""


class UpcomingEventUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=150)
    title_kn: Optional[str] = None
    description: Optional[str] = None
    info: Optional[str] = None
    event_date: Optional[str] = None
    external_link: Optional[str] = None


def _ensure_upcoming_events_ready(db: Session) -> None:
    """Safely creates upcoming_events table if missing and seeds initial 2027 events once."""
    global _UPCOMING_READY
    if _UPCOMING_READY:
        return
    try:
        dialect = db.bind.dialect.name if db.bind else ""
        if dialect == "postgresql":
            db.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS upcoming_events (
                        id SERIAL PRIMARY KEY,
                        slug VARCHAR UNIQUE NOT NULL,
                        title VARCHAR NOT NULL,
                        title_kn VARCHAR DEFAULT '',
                        description TEXT DEFAULT '',
                        info TEXT DEFAULT '',
                        event_date VARCHAR DEFAULT '',
                        external_link VARCHAR DEFAULT '',
                        is_updated BOOLEAN NOT NULL DEFAULT FALSE,
                        updated_by VARCHAR DEFAULT '',
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                    """
                )
            )
            db.commit()
        else:
            UpcomingEvent.__table__.create(bind=db.bind, checkfirst=True)

        existing_slugs = {r[0] for r in db.query(UpcomingEvent.slug).all()}
        changed = False
        for item in INITIAL_UPCOMING_EVENTS:
            if item["slug"] not in existing_slugs:
                db.add(UpcomingEvent(**item))
                changed = True
        nt27 = db.query(UpcomingEvent).filter(UpcomingEvent.slug == "nuditaranga-2027").first()
        if nt27 and nt27.description == "Loading very fast with a huge heritage.....":
            nt27.description = "Brewing a grand wave of Kannada pride, culture & celebration — loading soon!"
            changed = True
        if changed:
            db.commit()
            fast_cache.delete("upcoming_events_all")
        _UPCOMING_READY = True
    except Exception:
        db.rollback()
        _UPCOMING_READY = True


def _serialize(ev: UpcomingEvent) -> dict:
    has_details = bool((ev.description or "").strip() or (ev.info or "").strip() or (ev.event_date or "").strip())
    return {
        "id": ev.id,
        "slug": ev.slug,
        "title": ev.title,
        "title_kn": ev.title_kn or "",
        "description": ev.description or "",
        "info": ev.info or "",
        "event_date": ev.event_date or "",
        "external_link": ev.external_link or "",
        "is_updated": bool(ev.is_updated or has_details),
        "updated_by": ev.updated_by or "",
        "updated_at": ev.updated_at.isoformat() if ev.updated_at else None,
    }


@router.get("")
def list_upcoming_events(response: Response, db: Session = Depends(get_db)):
    _ensure_upcoming_events_ready(db)
    response.headers["Cache-Control"] = "public, max-age=15, s-maxage=60, stale-while-revalidate=120"
    cached = fast_cache.get("upcoming_events_all")
    if cached is not None:
        return cached

    rows = db.query(UpcomingEvent).order_by(UpcomingEvent.id.asc()).all()
    data = [_serialize(r) for r in rows]
    fast_cache.set("upcoming_events_all", data, ttl_seconds=60)
    return data


@router.post("")
def create_upcoming_event(
    payload: UpcomingEventCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin, Superadmin, and Developer can add new upcoming events."""
    _ensure_upcoming_events_ready(db)
    base_slug = re.sub(r"[^a-z0-9]+", "-", payload.title.lower()).strip("-") or "upcoming-event"
    slug = base_slug
    idx = 1
    while db.query(UpcomingEvent).filter(UpcomingEvent.slug == slug).first():
        idx += 1
        slug = f"{base_slug}-{idx}"

    has_details = bool((payload.description or "").strip() or (payload.info or "").strip() or (payload.event_date or "").strip())
    ev = UpcomingEvent(
        slug=slug,
        title=payload.title.strip(),
        title_kn=(payload.title_kn or "").strip(),
        description=(payload.description or "").strip(),
        info=(payload.info or "").strip(),
        event_date=(payload.event_date or "").strip(),
        external_link=(payload.external_link or "").strip(),
        is_updated=has_details,
        updated_by=current_user.name or current_user.role,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    fast_cache.delete("upcoming_events_all")
    return _serialize(ev)


@router.put("/{event_id}")
def update_upcoming_event(
    event_id: int,
    payload: UpcomingEventUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin, Superadmin, and Developer can edit description, info, date, and link."""
    _ensure_upcoming_events_ready(db)
    ev = db.query(UpcomingEvent).filter(UpcomingEvent.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Upcoming event not found")

    if payload.title is not None:
        ev.title = payload.title.strip()
    if payload.title_kn is not None:
        ev.title_kn = payload.title_kn.strip()
    if payload.description is not None:
        ev.description = payload.description.strip()
    if payload.info is not None:
        ev.info = payload.info.strip()
    if payload.event_date is not None:
        ev.event_date = payload.event_date.strip()
    if payload.external_link is not None:
        ev.external_link = payload.external_link.strip()

    ev.is_updated = bool((ev.description or "").strip() or (ev.info or "").strip() or (ev.event_date or "").strip())
    ev.updated_by = current_user.name or current_user.role

    db.commit()
    db.refresh(ev)
    fast_cache.delete("upcoming_events_all")
    return _serialize(ev)


@router.delete("/{event_id}")
def delete_upcoming_event(
    event_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin, Superadmin, and Developer can delete upcoming events."""
    _ensure_upcoming_events_ready(db)
    ev = db.query(UpcomingEvent).filter(UpcomingEvent.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Upcoming event not found")
    db.delete(ev)
    db.commit()
    fast_cache.delete("upcoming_events_all")
    return {"success": True, "message": "Upcoming event deleted"}
