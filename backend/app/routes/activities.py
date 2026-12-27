from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Activity
from ..schemas import ActivityOut, ActivityCreate, ActivityUpdate
from ..cache import fast_cache

router = APIRouter(prefix="/activities", tags=["Activities"])
_ACTIVITY_COLS_VERIFIED = False


def _ensure_activity_columns(db: Session) -> None:
    """Non-destructive, additive column check so existing production DB data is preserved."""
    global _ACTIVITY_COLS_VERIFIED
    if _ACTIVITY_COLS_VERIFIED:
        return
    try:
        dialect = db.bind.dialect.name if db.bind else ""
        if dialect == "postgresql":
            db.execute(text("ALTER TABLE activities ADD COLUMN IF NOT EXISTS external_link VARCHAR DEFAULT ''"))
            db.commit()
        _ACTIVITY_COLS_VERIFIED = True
    except Exception:
        db.rollback()
        _ACTIVITY_COLS_VERIFIED = True


@router.get("", response_model=List[ActivityOut])
def get_activities(
    response: Response,
    category: Optional[str] = None,
    active_only: bool = True,
    limit: Optional[int] = Query(None, ge=1, le=200),
    offset: Optional[int] = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    _ensure_activity_columns(db)
    response.headers["Cache-Control"] = (
        "public, max-age=15, s-maxage=60, stale-while-revalidate=120"
        if active_only
        else "no-store"
    )
    
    cache_key = f"activities_{category}_{active_only}_{limit}_{offset}"
    cached = fast_cache.get(cache_key)
    if cached is not None:
        return cached

    query = db.query(Activity)
    if active_only:
        query = query.filter(Activity.is_active == True)
    if category and category != "all":
        query = query.filter(Activity.category == category)
    query = query.order_by(Activity.id.asc())
    if offset:
        query = query.offset(offset)
    if limit is not None:
        query = query.limit(limit)

    results = query.all()
    fast_cache.set(cache_key, results, ttl_seconds=120)
    return results

@router.get("/{activity_id}", response_model=ActivityOut)
def get_activity(activity_id: int, response: Response, db: Session = Depends(get_db)):
    _ensure_activity_columns(db)
    response.headers["Cache-Control"] = "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
    act = db.query(Activity).filter(Activity.id == activity_id).first()
    if not act:
        raise HTTPException(status_code=404, detail="Activity not found")
    return act

@router.post("", response_model=ActivityOut)
def create_activity(activity_in: ActivityCreate, db: Session = Depends(get_db)):
    _ensure_activity_columns(db)
    data = {
        "category": activity_in.category or "Major Activity",
        "title_en": activity_in.title_en or activity_in.title or "Major Activity",
        "title_kn": activity_in.title_kn or "",
        "desc_en": activity_in.desc_en or activity_in.description or "",
        "desc_kn": activity_in.desc_kn or "",
        "image": activity_in.image or activity_in.image_url or "",
        "activity_date": activity_in.activity_date or "",
        "tag_en": activity_in.tag_en or "",
        "tag_kn": activity_in.tag_kn or "",
        "icon": activity_in.icon or "",
        "external_link": (activity_in.external_link or activity_in.link or "").strip(),
        "is_active": activity_in.is_active if activity_in.is_active is not None else True
    }
    new_act = Activity(**data)
    db.add(new_act)
    db.commit()
    db.refresh(new_act)
    fast_cache.delete_prefix("activities_")
    return new_act

@router.put("/{activity_id}", response_model=ActivityOut)
def update_activity(activity_id: int, act_update: ActivityUpdate, db: Session = Depends(get_db)):
    _ensure_activity_columns(db)
    act = db.query(Activity).filter(Activity.id == activity_id).first()
    if not act:
        raise HTTPException(status_code=404, detail="Activity not found")
    
    if act_update.category is not None:
        act.category = act_update.category
    if act_update.title_en is not None or act_update.title is not None:
        act.title_en = act_update.title_en or act_update.title
    if act_update.title_kn is not None:
        act.title_kn = act_update.title_kn
    if act_update.desc_en is not None or act_update.description is not None:
        act.desc_en = act_update.desc_en or act_update.description
    if act_update.desc_kn is not None:
        act.desc_kn = act_update.desc_kn
    if act_update.image is not None or act_update.image_url is not None:
        act.image = act_update.image or act_update.image_url
    if act_update.activity_date is not None:
        act.activity_date = act_update.activity_date
    if act_update.tag_en is not None:
        act.tag_en = act_update.tag_en
    if act_update.tag_kn is not None:
        act.tag_kn = act_update.tag_kn
    if act_update.icon is not None:
        act.icon = act_update.icon
    if act_update.external_link is not None or act_update.link is not None:
        act.external_link = (act_update.external_link if act_update.external_link is not None else act_update.link or "").strip()
    if act_update.is_active is not None:
        act.is_active = act_update.is_active
    
    db.commit()
    db.refresh(act)
    fast_cache.delete_prefix("activities_")
    return act

@router.delete("/{activity_id}")
def delete_activity(activity_id: int, db: Session = Depends(get_db)):
    act = db.query(Activity).filter(Activity.id == activity_id).first()
    if not act:
        raise HTTPException(status_code=404, detail="Activity not found")
    
    title = act.title_en
    db.delete(act)
    db.commit()
    fast_cache.delete_prefix("activities_")
    return {"success": True, "message": f"Activity '{title}' deleted successfully"}
