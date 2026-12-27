import datetime
from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, ForeignKey, UniqueConstraint, Float
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    auid = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String, nullable=False)
    institute = Column(String, default="Acharya Institute of Technology", nullable=False)
    department = Column(String, nullable=False)
    semester = Column(Integer, default=1, nullable=False)
    section = Column(String, default="A", nullable=False)
    gender = Column(String, default="Male", nullable=False)
    
    # Roles: VOLUNTEER, PARTICIPANT, ADMIN, SUPERADMIN
    role = Column(String, default="PARTICIPANT", index=True, nullable=False)
    registration_id = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    plain_password = Column(String, nullable=True)  # Stored for superadmin directory lookup and support
    account_status = Column(String, default="ACTIVE", nullable=False)  # ACTIVE, DISABLED
    
    # Candidate profile image (Base64 data URL or hosted URL)
    photo_url = Column(Text, nullable=True)

    # AKV Domain for volunteers (e.g. Promotions, Decorations, Culturals, etc.)
    volunteer_domain = Column(String, nullable=True)

    # Admin designation & faculty identification
    admin_type = Column(String, nullable=True)  # FACULTY_COORDINATOR, WORKING_COMMITTEE
    faculty_id = Column(String, nullable=True)
    
    # Working Committee designation
    is_working_committee = Column(Boolean, default=False, nullable=False, index=True)
    working_committee_role = Column(String, nullable=True)
    managed_by = Column(String, nullable=True)
    
    # One-time details edit window (valid until 2026-10-10 23:59:59 IST)
    profile_edited_once = Column(Boolean, default=False, nullable=False)
    profile_edited_at = Column(DateTime, nullable=True)

    # First-time login onboarding (for superadmins to set real email and faculty ID/AUID on first login)
    first_time_setup_required = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    admin_profile = relationship("Admin", back_populates="user", uselist=False, cascade="all, delete-orphan")
    attendances = relationship("VolunteerAttendance", back_populates="user", cascade="all, delete-orphan")
    attendance_records = relationship("AttendanceRecord", back_populates="user", cascade="all, delete-orphan")
    wc_attendances = relationship("WorkingCommitteeAttendance", back_populates="user", cascade="all, delete-orphan")
    event_registrations = relationship("Registration", back_populates="user")
    reset_tokens = relationship("PasswordResetToken", back_populates="user", cascade="all, delete-orphan")


class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    
    # Role type: FACULTY_COORDINATOR or WORKING_COMMITTEE
    admin_type = Column(String, default="WORKING_COMMITTEE", index=True, nullable=True)
    faculty_id = Column(String, nullable=True)

    # Status: PENDING_APPROVAL, APPROVED, REJECTED
    approval_status = Column(String, default="PENDING_APPROVAL", index=True, nullable=False)
    approved_by = Column(String, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="admin_profile")


class VolunteerAttendance(Base):
    __tablename__ = "volunteer_attendance"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    auid = Column(String, index=True, nullable=False)
    volunteer_name = Column(String, nullable=False)
    department = Column(String, nullable=False)
    date = Column(String, index=True, nullable=False)  # Format: YYYY-MM-DD
    status = Column(String, default="PRESENT", nullable=False)  # PRESENT, ABSENT, LATE, EXCUSED
    check_in_time = Column(DateTime, nullable=True)
    marked_by = Column(String, nullable=False)  # Admin or Super Admin username/name
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    user = relationship("User", back_populates="attendances")


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token_hash = Column(String, unique=True, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="reset_tokens")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=True, index=True)
    actor_name = Column(String, nullable=False)
    action = Column(String, nullable=False, index=True)  # e.g., ATTENDANCE_MARKED, ADMIN_APPROVED, ROLE_CHANGED
    target_type = Column(String, nullable=False)  # ATTENDANCE, ADMIN, STUDENT, EVENT
    target_id = Column(String, nullable=False)
    previous_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, index=True)


class Event(Base):
    __tablename__ = "events"

    id = Column(String, primary_key=True, index=True)
    title_en = Column(String, nullable=False)
    title_kn = Column(String, nullable=False)
    category = Column(String, index=True, nullable=False)  # literary, cultural, traditional
    category_kn = Column(String, nullable=False)
    description_en = Column(Text, nullable=False)
    description_kn = Column(Text, nullable=False)
    is_team = Column(Boolean, default=False)
    format = Column(String, default="solo")  # solo, team, both
    min_team_size = Column(Integer, default=1)
    max_team_size = Column(Integer, default=1)
    max_slots = Column(Integer, default=50)
    registered_count = Column(Integer, default=0)
    venue = Column(String, nullable=False)
    venue_kn = Column(String, nullable=False)
    event_date = Column(String, nullable=False)
    event_time = Column(String, nullable=False)
    reporting_time = Column(String, nullable=False)
    rules_en = Column(Text, nullable=False)
    rules_kn = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    registrations = relationship("Registration", back_populates="event")


class Registration(Base):
    __tablename__ = "registrations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    registration_id = Column(String, unique=True, index=True, nullable=False)
    event_id = Column(String, ForeignKey("events.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    full_name = Column(String, nullable=False)
    usn = Column(String, index=True, nullable=False)
    auid = Column(String, index=True, nullable=True)
    institute = Column(String, default="Acharya Institute of Technology", nullable=True)
    department = Column(String, nullable=False)
    semester = Column(Integer, nullable=False)
    section = Column(String, nullable=False)
    email = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    gender = Column(String, nullable=False)
    
    is_team = Column(Boolean, default=False)
    team_name = Column(String, nullable=True)
    team_members = Column(Text, nullable=True)  # JSON formatted string
    
    status = Column(String, default="Registered")  # Registered, Checked In, Cancelled
    checkin_time = Column(DateTime, nullable=True)
    checked_in_by = Column(String, nullable=True)
    photo_url = Column(Text, nullable=True)
    instagram_username = Column(String, nullable=True)
    instagram_profile_link = Column(String, nullable=True)
    instagram_reel_link = Column(String, nullable=True)
    reel_links = Column(Text, nullable=True)  # JSON formatted array of up to 4 reel URLs
    reel_reach_insights = Column(Text, nullable=True)  # Metrics & reach details for Nov 4 evaluation
    reel_submitted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    event = relationship("Event", back_populates="registrations")
    user = relationship("User", back_populates="event_registrations")


class ReelRating(Base):
    __tablename__ = "reel_ratings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    registration_id = Column(String, index=True, nullable=False)
    reel_index = Column(Integer, default=1, index=True)  # 1 to 4
    reel_url = Column(String, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    rater_auid = Column(String, nullable=True, index=True)
    rater_name = Column(String, nullable=True)
    rater_email = Column(String, nullable=True)
    rater_ip = Column(String, nullable=True)
    rating = Column(Float, nullable=False)  # 1.0 - 5.0
    criteria_creativity = Column(Float, nullable=True)
    criteria_heritage = Column(Float, nullable=True)
    criteria_overall = Column(Float, nullable=True)
    feedback = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, index=True)

    user = relationship("User", foreign_keys=[user_id])


class CheckInLog(Base):
    __tablename__ = "checkin_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    registration_id = Column(String, index=True, nullable=False)
    action = Column(String, nullable=False)
    agent = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)


class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, autoincrement=True)
    category = Column(String, index=True, default="nuditaranga")
    title_en = Column(String, nullable=False)
    title_kn = Column(String, nullable=False)
    desc_en = Column(Text, nullable=False)
    desc_kn = Column(Text, nullable=False)
    image = Column(Text, nullable=False)
    activity_date = Column(String, nullable=True, default="")  # Date of the activity (e.g. YYYY-MM-DD)
    tag_en = Column(String, nullable=True, default="")
    tag_kn = Column(String, nullable=True, default="")
    icon = Column(String, nullable=True, default="")
    external_link = Column(String, nullable=True, default="")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class GalleryItem(Base):
    __tablename__ = "gallery_items"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title_en = Column(String, nullable=False)
    title_kn = Column(String, nullable=True, default="")
    desc_en = Column(Text, nullable=True, default="")
    desc_kn = Column(Text, nullable=True, default="")
    image = Column(Text, nullable=False)
    event_date = Column(String, nullable=True, default="")  # Date of the event (e.g. YYYY-MM-DD)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    uploaded_by_name = Column(String, nullable=True, default="AKV Member")
    uploaded_by_role = Column(String, nullable=True, default="USER")
    likes_count = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class SocialPost(Base):
    __tablename__ = "social_posts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    type = Column(String, default="reel", index=True, nullable=False)  # "reel" or "post"
    url = Column(String, nullable=False)  # Instagram/social URL
    likes = Column(String, default="0", nullable=True)  # Original like count
    description = Column(Text, nullable=True)
    cover_image = Column(Text, nullable=True)  # Cover image (required for reels)
    views = Column(String, default="0", nullable=True)
    comments = Column(String, default="0", nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class UpcomingEvent(Base):
    __tablename__ = "upcoming_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slug = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    title_kn = Column(String, nullable=True, default="")
    description = Column(Text, nullable=True, default="")
    info = Column(Text, nullable=True, default="")
    event_date = Column(String, nullable=True, default="")
    external_link = Column(String, nullable=True, default="")
    is_updated = Column(Boolean, default=False, nullable=False)
    updated_by = Column(String, nullable=True, default="")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


# ==============================================================================
# OFFICIAL ATTENDANCE SYSTEM (PARTICIPANTS & VOLUNTEERS)
# ==============================================================================

class AttendanceRecord(Base):
    """
    Official daily attendance record for a participant or volunteer.
    Enforces exactly two markings per day (Check-In & Check-Out) with server-side IST timestamps.
    Unique constraint ensures no duplicate records for a participant on the same date.
    """
    __tablename__ = "attendance_records"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    attendance_date = Column(String, index=True, nullable=False)  # Format: YYYY-MM-DD
    
    # Timestamps stored in UTC, converted to Indian Standard Time (Asia/Kolkata) for display & export
    check_in_at = Column(DateTime, nullable=True)
    check_out_at = Column(DateTime, nullable=True)
    
    # Status: NOT_MARKED, CHECKED_IN, COMPLETED
    status = Column(String, default="NOT_MARKED", nullable=False, index=True)
    
    # Submission & Locking
    submitted = Column(Boolean, default=False, nullable=False, index=True)
    submitted_at = Column(DateTime, nullable=True)
    submitted_by = Column(String, nullable=True)
    
    # Modification Tracking
    last_modified_at = Column(DateTime, nullable=True)
    last_modified_by = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("user_id", "attendance_date", name="uq_user_attendance_date"),
    )

    user = relationship("User", back_populates="attendance_records")


class AttendanceDaySession(Base):
    """
    Controls the overall submission and lock state for each event attendance date.
    When marked submitted, regular admins are locked from modifying attendance records for that day.
    SuperAdmin can unlock, edit, or reset.
    """
    __tablename__ = "attendance_day_sessions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    attendance_date = Column(String, unique=True, index=True, nullable=False)  # Format: YYYY-MM-DD
    is_submitted = Column(Boolean, default=False, nullable=False)
    submitted_at = Column(DateTime, nullable=True)
    submitted_by = Column(String, nullable=True)
    unlocked_at = Column(DateTime, nullable=True)
    unlocked_by = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


class AttendanceAuditLog(Base):
    """
    Audit log capturing all administrative attendance modifications, especially SuperAdmin overrides.
    """
    __tablename__ = "attendance_audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    attendance_id = Column(Integer, nullable=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    participant_name = Column(String, nullable=True)
    attendance_date = Column(String, nullable=False, index=True)
    old_check_in = Column(String, nullable=True)
    new_check_in = Column(String, nullable=True)
    old_check_out = Column(String, nullable=True)
    new_check_out = Column(String, nullable=True)
    action = Column(String, nullable=False)  # CHECK_IN, CHECK_OUT, SUBMIT_ATTENDANCE, SUPERADMIN_EDIT, SUPERADMIN_RESET, SUPERADMIN_UNLOCK
    modified_by = Column(String, nullable=False)
    modified_at = Column(DateTime, default=datetime.datetime.utcnow)
    reason = Column(Text, nullable=True)


class FestivalEventDate(Base):
    """
    Configurable festival event dates for multi-day attendance support.
    """
    __tablename__ = "festival_event_dates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    date = Column(String, unique=True, index=True, nullable=False)  # Format: YYYY-MM-DD
    label = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class KarunadaScheduleDay(Base):
    """Editable public Karunada Vaibhava programme schedule."""
    __tablename__ = "karunada_schedule_days"

    id = Column(Integer, primary_key=True, autoincrement=True)
    sort_order = Column(Integer, nullable=False, default=0)
    day = Column(String, nullable=False)
    day_kn = Column(String, nullable=False)
    date = Column(String, nullable=False)
    date_kn = Column(String, nullable=True)
    title = Column(String, nullable=False)
    title_kn = Column(String, nullable=False)
    tag = Column(String, nullable=True)
    tag_kn = Column(String, nullable=True)
    desc_en = Column(Text, nullable=True)
    desc_kn = Column(Text, nullable=True)
    venue = Column(String, nullable=True)
    venue_en = Column(String, nullable=True)
    venue_kn = Column(String, nullable=True)
    time_en = Column(String, nullable=True)
    time_kn = Column(String, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


# ==============================================================================
# SEPARATE STORAGE: WORKING COMMITTEE ATTENDANCE SYSTEM
# ==============================================================================

class WorkingCommitteeAttendance(Base):
    """
    Dedicated Working Committee attendance storage.
    Strictly separated from normal department attendance records in the database.
    Enforces two markings per day (Check-In & Check-Out) with server-side IST timestamps.
    Unique constraint ensures no duplicate records for a member on the same date.
    """
    __tablename__ = "working_committee_attendance"

    id = Column(Integer, primary_key=True, autoincrement=True)
    working_committee_member_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    attendance_date = Column(String, index=True, nullable=False)  # Format: YYYY-MM-DD
    
    # Server-generated timestamps stored in UTC, converted to Asia/Kolkata for display & export
    check_in_at = Column(DateTime, nullable=True)
    check_out_at = Column(DateTime, nullable=True)
    
    # Status: NOT_MARKED, CHECKED_IN, COMPLETED
    status = Column(String, default="NOT_MARKED", nullable=False, index=True)
    
    # Submission & Locking
    submitted = Column(Boolean, default=False, nullable=False, index=True)
    submitted_at = Column(DateTime, nullable=True)
    submitted_by = Column(String, nullable=True)
    
    # Modification Tracking
    last_modified_at = Column(DateTime, nullable=True)
    last_modified_by = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("working_committee_member_id", "attendance_date", name="uq_wc_member_attendance_date"),
    )

    user = relationship("User", back_populates="wc_attendances")

    @property
    def user_id(self):
        return self.working_committee_member_id

    @user_id.setter
    def user_id(self, val):
        self.working_committee_member_id = val


class WorkingCommitteeDaySession(Base):
    """
    Controls independent submission and lock state for Working Committee attendance per event date.
    Independent of normal department submission sessions.
    """
    __tablename__ = "working_committee_day_sessions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    attendance_date = Column(String, unique=True, index=True, nullable=False)  # Format: YYYY-MM-DD
    is_submitted = Column(Boolean, default=False, nullable=False)
    submitted_at = Column(DateTime, nullable=True)
    submitted_by = Column(String, nullable=True)
    unlocked_at = Column(DateTime, nullable=True)
    unlocked_by = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


class WorkingCommitteeAuditLog(Base):
    """
    Dedicated audit log for Working Committee attendance modifications.
    Captures SuperAdmin overrides, edits, resets, unlocks, and markings.
    """
    __tablename__ = "working_committee_audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    attendance_id = Column(Integer, nullable=True, index=True)
    working_committee_member_id = Column(Integer, nullable=False, index=True)
    member_name = Column(String, nullable=True)
    attendance_date = Column(String, nullable=False, index=True)
    old_check_in = Column(String, nullable=True)
    new_check_in = Column(String, nullable=True)
    old_check_out = Column(String, nullable=True)
    new_check_out = Column(String, nullable=True)
    action = Column(String, nullable=False)  # CHECK_IN, CHECK_OUT, SUBMIT_ATTENDANCE, SUPERADMIN_EDIT, SUPERADMIN_RESET, SUPERADMIN_UNLOCK
    modified_by = Column(String, nullable=False)
    modified_at = Column(DateTime, default=datetime.datetime.utcnow)
    reason = Column(Text, nullable=True)


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False, index=True)
    subject = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    recipient_email = Column(String, nullable=False, default="akv@acharya.ac.in")
    email_delivered = Column(Boolean, default=False, nullable=False)
    delivery_error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, index=True)
