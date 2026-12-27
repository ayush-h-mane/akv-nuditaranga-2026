import os
from html import escape

from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..auth_deps import require_superadmin
from ..config import settings
from ..database import get_db
from ..models import ContactMessage, User
from ..services.email_service import get_last_email_error, send_email, wrap_email_html

router = APIRouter(prefix="/contact", tags=["Contact"])
CONTACT_INBOX = (os.getenv("CONTACT_EMAIL") or settings.EMAIL_FROM or "akv@acharya.ac.in").strip()


class ContactMessageRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    subject: str = Field(..., min_length=3, max_length=160)
    message: str = Field(..., min_length=5, max_length=5000)

    @field_validator("name", "subject", "message")
    @classmethod
    def strip_and_reject_empty(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty.")
        return value

    @field_validator("subject")
    @classmethod
    def subject_is_single_line(cls, value: str) -> str:
        if "\n" in value or "\r" in value:
            raise ValueError("Subject must be a single line.")
        return value


@router.post("/message")
def send_contact_message(payload: ContactMessageRequest, db: Session = Depends(get_db)):
    name = escape(payload.name)
    sender_email = str(payload.email)
    subject = escape(payload.subject)
    message = escape(payload.message).replace("\n", "<br>")
    html_body = wrap_email_html(
        "Website contact message",
        f"""
        <h2 style="margin-top:0">Website contact message</h2>
        <p><strong>Name:</strong> {name}</p>
        <p><strong>Email:</strong> {escape(sender_email)}</p>
        <p><strong>Subject:</strong> {subject}</p>
        <div><strong>Message:</strong><p>{message}</p></div>
        """,
    )
    text_body = (
        f"Website contact message\n\nName: {payload.name}\n"
        f"Email: {sender_email}\nSubject: {payload.subject}\n\n{payload.message}"
    )

    bind = db.get_bind()
    ContactMessage.__table__.create(bind=bind, checkfirst=True)
    if bind.dialect.name == "postgresql":
        try:
            db.execute(text("ALTER TABLE IF EXISTS public.contact_messages ENABLE ROW LEVEL SECURITY"))
        except Exception:
            pass

    record = ContactMessage(
        name=payload.name,
        email=sender_email,
        subject=payload.subject,
        message=payload.message,
        recipient_email=CONTACT_INBOX,
        email_delivered=False,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    delivered = send_email(
        to_email=CONTACT_INBOX,
        subject=f"Website contact: {payload.subject}",
        html_content=html_body,
        text_content=text_body,
        reply_to=sender_email,
    )

    if delivered:
        record.email_delivered = True
        record.delivery_error = None
    else:
        record.email_delivered = False
        record.delivery_error = get_last_email_error() or "SMTP/Resend relay unavailable"

    db.commit()

    return {
        "success": True,
        "id": record.id,
        "recipient": CONTACT_INBOX,
        "delivered_via_email": delivered,
        "message": (
            f"Your message has been sent to {CONTACT_INBOX}."
            if delivered
            else f"Your message has been saved for the Acharya Kannada Vedike team ({CONTACT_INBOX})."
        ),
    }


@router.get("/messages")
def list_contact_messages(
    current_user: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
):
    rows = db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).limit(200).all()
    return {
        "recipient": CONTACT_INBOX,
        "messages": [
            {
                "id": r.id,
                "name": r.name,
                "email": r.email,
                "subject": r.subject,
                "message": r.message,
                "recipient_email": r.recipient_email,
                "email_delivered": r.email_delivered,
                "delivery_error": r.delivery_error,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ],
    }
