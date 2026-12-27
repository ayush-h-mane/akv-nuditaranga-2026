from io import BytesIO
from pathlib import Path
from typing import List, Optional
from uuid import uuid4
from PIL import Image, UnidentifiedImageError
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..auth_deps import get_current_user, require_superadmin
from ..cache import fast_cache
from ..core.resilience import storage_breaker
from ..database import get_db
from ..models import GalleryItem, User
from ..schemas import GalleryItemCreate, GalleryItemOut, GalleryItemUpdate, GalleryPaginatedOut
from ..supabase_storage import (
    is_supabase_storage_configured,
    optimize_image_bytes,
    upload_bytes_to_storage,
)

router = APIRouter(prefix="/gallery", tags=["Gallery"])

MAX_GALLERY_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
LOCAL_GALLERY_DIR = Path(__file__).resolve().parent.parent / "assets" / "gallery_uploads"
_GALLERY_COLS_VERIFIED = False


def _ensure_gallery_columns(db: Session) -> None:
    """Non-destructive, additive column check so existing production DB data is preserved."""
    global _GALLERY_COLS_VERIFIED
    if _GALLERY_COLS_VERIFIED:
        return
    try:
        dialect = db.bind.dialect.name if db.bind else ""
        if dialect == "postgresql":
            for stmt in (
                "ALTER TABLE gallery_items ADD COLUMN IF NOT EXISTS uploaded_by_id INTEGER",
                "ALTER TABLE gallery_items ADD COLUMN IF NOT EXISTS uploaded_by_name VARCHAR DEFAULT 'AKV Member'",
                "ALTER TABLE gallery_items ADD COLUMN IF NOT EXISTS uploaded_by_role VARCHAR DEFAULT 'USER'",
                "ALTER TABLE gallery_items ADD COLUMN IF NOT EXISTS likes_count INTEGER DEFAULT 0",
            ):
                db.execute(text(stmt))
            db.commit()
        _GALLERY_COLS_VERIFIED = True
    except Exception:
        db.rollback()
        _GALLERY_COLS_VERIFIED = True


def _serialize_gallery_item(item: GalleryItem) -> dict:
    return {
        "id": item.id,
        "title_en": item.title_en,
        "title_kn": item.title_kn or "",
        "desc_en": item.desc_en or "",
        "desc_kn": item.desc_kn or "",
        "image": item.image,
        "image_url": item.image,
        "title": item.title_en,
        "description": item.desc_en or "",
        "event_date": item.event_date or "",
        "uploaded_by_id": item.uploaded_by_id,
        "uploaded_by_name": item.uploaded_by_name or "AKV Member",
        "uploaded_by_role": item.uploaded_by_role or "USER",
        "likes_count": item.likes_count or 0,
        "created_at": item.created_at,
    }


@router.get("", response_model=List[GalleryItemOut])
def get_gallery_items(
    response: Response,
    limit: Optional[int] = Query(None, ge=1, le=200),
    offset: Optional[int] = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    _ensure_gallery_columns(db)
    response.headers["Cache-Control"] = (
        "public, max-age=15, s-maxage=60, stale-while-revalidate=120"
    )
    cache_key = f"gallery_items_{limit}_{offset}"
    cached = fast_cache.get(cache_key)
    if cached is not None:
        return cached

    query = db.query(GalleryItem).order_by(GalleryItem.id.desc())
    if offset:
        query = query.offset(offset)
    if limit is not None:
        query = query.limit(limit)

    results = [_serialize_gallery_item(item) for item in query.all()]
    fast_cache.set(cache_key, results, ttl_seconds=120)
    return results


@router.get("/paginated", response_model=GalleryPaginatedOut)
def get_gallery_items_paginated(
    response: Response,
    limit: int = Query(12, ge=1, le=100),
    offset: int = Query(0, ge=0),
    search: Optional[str] = Query(None, max_length=100),
    db: Session = Depends(get_db),
):
    _ensure_gallery_columns(db)
    response.headers["Cache-Control"] = (
        "public, max-age=10, s-maxage=30, stale-while-revalidate=60"
    )
    clean_search = (search or "").strip()
    cache_key = f"gallery_paginated_{limit}_{offset}_{clean_search.lower()}"
    cached = fast_cache.get(cache_key)
    if cached is not None:
        return cached

    query = db.query(GalleryItem)
    if clean_search:
        like_pattern = f"%{clean_search}%"
        query = query.filter(
            (GalleryItem.title_en.ilike(like_pattern))
            | (GalleryItem.title_kn.ilike(like_pattern))
            | (GalleryItem.desc_en.ilike(like_pattern))
            | (GalleryItem.uploaded_by_name.ilike(like_pattern))
        )

    total = query.count()
    rows = query.order_by(GalleryItem.id.desc()).offset(offset).limit(limit).all()
    payload = {
        "items": [_serialize_gallery_item(item) for item in rows],
        "total": total,
        "limit": limit,
        "offset": offset,
        "has_more": (offset + len(rows)) < total,
    }
    fast_cache.set(cache_key, payload, ttl_seconds=60)
    return payload


@router.get("/media/{filename}")
def get_local_gallery_media(filename: str):
    """Serves locally persisted WebP gallery images when Supabase Storage is not configured."""
    safe_name = Path(filename).name
    if safe_name != filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    file_path = LOCAL_GALLERY_DIR / safe_name
    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(
        path=str(file_path),
        media_type="image/webp",
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@router.get("/likes")
def get_live_gallery_likes(response: Response, db: Session = Depends(get_db)):
    """Lightweight uncached endpoint returning live like counts for all gallery images."""
    _ensure_gallery_columns(db)
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    rows = db.query(GalleryItem.id, GalleryItem.likes_count).all()
    return {"likes": {str(row[0]): int(row[1] or 0) for row in rows}}


@router.get("/{item_id}", response_model=GalleryItemOut)
def get_gallery_item(item_id: int, response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
    item = db.query(GalleryItem).filter(GalleryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")
    return _serialize_gallery_item(item)


@router.post("/upload", response_model=GalleryItemOut)
async def upload_community_gallery_image(
    file: UploadFile = File(...),
    title_en: str = Form("Community Memory"),
    title_kn: str = Form(""),
    desc_en: str = Form(""),
    desc_kn: str = Form(""),
    event_date: str = Form(""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Allows any authenticated user to upload an image to the shared Community Gallery.
    Validates image integrity, converts to WebP, uploads via circuit breaker, and saves metadata.
    """
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported image format. Please upload a JPEG, PNG, or WebP image.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw_bytes) > MAX_GALLERY_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image file exceeds 10MB limit.")

    try:
        img = Image.open(BytesIO(raw_bytes))
        img.verify()
        img = Image.open(BytesIO(raw_bytes))
        w, h = img.size
        if w * h > MAX_IMAGE_PIXELS:
            raise HTTPException(status_code=400, detail="Image dimensions exceed 20 megapixels.")
    except HTTPException:
        raise
    except (UnidentifiedImageError, Exception) as exc:
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file.") from exc

    # Convert to optimized WebP (1280px, quality 75 for fast gallery loading)
    webp_bytes, mime_type, _ = optimize_image_bytes(raw_bytes, max_dimension=1280, quality=75)
    filename = f"gallery_{uuid4().hex[:16]}.webp"

    if is_supabase_storage_configured():
        try:
            image_url = storage_breaker.call(
                upload_bytes_to_storage,
                webp_bytes,
                f"gallery/{filename}",
                mime_type,
            )
        except Exception as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Image storage temporarily unavailable: {str(exc)}",
            ) from exc
    else:
        LOCAL_GALLERY_DIR.mkdir(parents=True, exist_ok=True)
        (LOCAL_GALLERY_DIR / filename).write_bytes(webp_bytes)
        image_url = f"/api/gallery/media/{filename}"

    new_item = GalleryItem(
        title_en=(title_en or "Community Memory").strip()[:150],
        title_kn=(title_kn or "").strip()[:150],
        desc_en=(desc_en or "").strip()[:1000],
        desc_kn=(desc_kn or "").strip()[:1000],
        image=image_url,
        event_date=(event_date or "").strip()[:40],
        uploaded_by_id=current_user.id,
        uploaded_by_name=current_user.name or "AKV Member",
        uploaded_by_role=current_user.role or "USER",
        likes_count=0,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    fast_cache.delete_prefix("gallery_")
    return _serialize_gallery_item(new_item)


@router.post("", response_model=GalleryItemOut)
def create_gallery_item(
    item_in: GalleryItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = {
        "title_en": item_in.title_en or item_in.title or "Cultural Event",
        "title_kn": item_in.title_kn or "",
        "desc_en": item_in.desc_en or item_in.description or "",
        "desc_kn": item_in.desc_kn or "",
        "image": item_in.image or item_in.image_url or "",
        "event_date": item_in.event_date or "",
        "uploaded_by_id": current_user.id,
        "uploaded_by_name": current_user.name or "AKV Member",
        "uploaded_by_role": current_user.role or "USER",
        "likes_count": 0,
    }
    new_item = GalleryItem(**data)
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    fast_cache.delete_prefix("gallery_")
    return _serialize_gallery_item(new_item)


@router.post("/{item_id}/like")
def like_gallery_item(item_id: int, db: Session = Depends(get_db)):
    """Increments like count for optimistic UI feedback."""
    item = db.query(GalleryItem).filter(GalleryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")
    item.likes_count = (item.likes_count or 0) + 1
    db.commit()
    db.refresh(item)
    fast_cache.delete_prefix("gallery_")
    return {"id": item.id, "likes_count": item.likes_count}


@router.put("/{item_id}", response_model=GalleryItemOut)
def update_gallery_item(
    item_id: int,
    item_update: GalleryItemUpdate,
    current_user: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
):
    """Only Superadmins and Developers can modify any uploaded gallery item."""
    item = db.query(GalleryItem).filter(GalleryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")

    if item_update.title_en is not None or item_update.title is not None:
        item.title_en = item_update.title_en or item_update.title
    if item_update.title_kn is not None:
        item.title_kn = item_update.title_kn
    if item_update.desc_en is not None or item_update.description is not None:
        item.desc_en = item_update.desc_en or item_update.description
    if item_update.desc_kn is not None:
        item.desc_kn = item_update.desc_kn
    if item_update.image is not None or item_update.image_url is not None:
        item.image = item_update.image or item_update.image_url
    if item_update.event_date is not None:
        item.event_date = item_update.event_date

    db.commit()
    db.refresh(item)
    fast_cache.delete_prefix("gallery_")
    return _serialize_gallery_item(item)


@router.delete("/{item_id}")
def delete_gallery_item(
    item_id: int,
    current_user: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
):
    """Only Superadmins and Developers can delete any uploaded gallery item."""
    item = db.query(GalleryItem).filter(GalleryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")

    title = item.title_en
    db.delete(item)
    db.commit()
    fast_cache.delete_prefix("gallery_")
    return {"success": True, "message": f"Gallery item '{title}' deleted successfully"}
