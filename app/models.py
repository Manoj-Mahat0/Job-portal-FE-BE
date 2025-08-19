from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Text, DateTime
from sqlalchemy.orm import relationship
from .database import Base
import datetime

class MasterAdmin(Base):
    __tablename__ = "master_admin"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    email = Column(String(255), unique=True)
    phone = Column(String(20))
    address = Column(Text)
    otp = Column(String(6), nullable=True)
    otp_created_at = Column(DateTime, nullable=True)

class Admin(Base):
    __tablename__ = "admins"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    email = Column(String(255), unique=True)
    phone = Column(String(20))
    address = Column(Text)
    otp = Column(String(6), nullable=True)
    otp_created_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime, nullable=True)

class Recruiter(Base):
    __tablename__ = "recruiters"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    email = Column(String(255), unique=True)
    phone = Column(String(20))
    address = Column(Text)
    company_name = Column(String(255))
    verified = Column(Boolean, default=False)
    otp = Column(String(6), nullable=True)
    otp_created_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime, nullable=True)
    jobs = relationship("Job", back_populates="recruiter")
    subscriptions = relationship("Subscription", back_populates="recruiter")

class CandidateArchive(Base):
    __tablename__ = "candidate_archives"
    id = Column(Integer, primary_key=True, index=True)
    original_id = Column(Integer, nullable=False)  # Original candidate ID
    name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=False)
    language = Column(String(50), nullable=True)
    address = Column(Text, nullable=True)
    cv = Column(String(255), nullable=True)
    video = Column(String(255), nullable=True)
    subtitle = Column(String(255), nullable=True)
    masked_name = Column(String(255), nullable=True)
    masked_email = Column(String(255), nullable=True)
    masked_phone = Column(String(20), nullable=True)
    skills = Column(Text, nullable=True)
    archived_at = Column(DateTime, default=datetime.datetime.utcnow)
    archived_by = Column(String(50), nullable=True)  # admin, system, etc.
    archive_reason = Column(String(255), nullable=True)  # terminated, requested deletion, etc.

class Candidate(Base):
    __tablename__ = "candidates"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=False)
    language = Column(String(50), nullable=True)
    address = Column(Text, nullable=True)
    cv = Column(String(255), nullable=True)
    video = Column(String(255), nullable=True)
    subtitle = Column(String(255), nullable=True)
    masked_name = Column(String(255), nullable=True)
    masked_email = Column(String(255), nullable=True)
    masked_phone = Column(String(20), nullable=True)
    skills = Column(Text, nullable=True)  # New skills field
    otp = Column(String(6), nullable=True)
    otp_created_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)  # Soft delete field
    is_deleted = Column(Boolean, default=False)  # Soft delete flag
    deleted_at = Column(DateTime, nullable=True)  # Soft delete timestamp
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class Job(Base):
    __tablename__ = "jobs"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255))
    description = Column(Text)
    language = Column(String(100))
    location = Column(String(255))
    salary_min = Column(Integer, nullable=True)
    salary_max = Column(Integer, nullable=True)
    job_type = Column(String(50), default="full-time")
    experience_level = Column(String(50), default="entry")
    requirements = Column(Text, nullable=True)
    benefits = Column(Text, nullable=True)
    recruiter_id = Column(Integer, ForeignKey("recruiters.id"))
    recruiter = relationship("Recruiter", back_populates="jobs")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class SubscriptionPlan(Base):
    __tablename__ = "subscription_plans"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)  # e.g., "Basic Plan", "Premium Plan"
    description = Column(Text)
    price = Column(Integer, nullable=False)  # Price in INR
    candidate_limit = Column(Integer, nullable=False)  # Number of candidates recruiter can view
    duration_days = Column(Integer, nullable=False)  # Duration in days
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    created_by = Column(Integer, ForeignKey("admins.id"))  # Admin who created this plan

class Subscription(Base):
    __tablename__ = "subscriptions"
    id = Column(Integer, primary_key=True, index=True)
    recruiter_id = Column(Integer, ForeignKey("recruiters.id"))
    plan_id = Column(Integer, ForeignKey("subscription_plans.id"))
    payment_status = Column(String(50), default="pending")  # pending, completed, failed
    payment_method = Column(String(50), default="upi")
    transaction_id = Column(String(255), nullable=True)
    upi_id = Column(String(100), default="8709790175@ibl")  # Your UPI ID
    start_date = Column(DateTime, default=datetime.datetime.utcnow)
    end_date = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    candidates_viewed = Column(Integer, default=0)  # Track how many candidates viewed
    recruiter = relationship("Recruiter", back_populates="subscriptions")
    plan = relationship("SubscriptionPlan")

class JobApplication(Base):
    __tablename__ = "job_applications"
    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id"))
    job_id = Column(Integer, ForeignKey("jobs.id"))
    status = Column(String(50), default="applied")  # applied, reviewed, shortlisted, rejected, hired
    applied_at = Column(DateTime, default=datetime.datetime.utcnow)
    notes = Column(Text, nullable=True)
    
    # Relationships
    candidate = relationship("Candidate")
    job = relationship("Job")

class CandidateView(Base):
    __tablename__ = "candidate_views"
    id = Column(Integer, primary_key=True, index=True)
    recruiter_id = Column(Integer, ForeignKey("recruiters.id"))
    candidate_id = Column(Integer, ForeignKey("candidates.id"))
    subscription_id = Column(Integer, ForeignKey("subscriptions.id"))
    viewed_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Relationships
    recruiter = relationship("Recruiter")
    candidate = relationship("Candidate")
    subscription = relationship("Subscription")

class Shortlist(Base):
    __tablename__ = "shortlists"
    id = Column(Integer, primary_key=True, index=True)
    recruiter_id = Column(Integer, ForeignKey("recruiters.id"))
    candidate_id = Column(Integer, ForeignKey("candidates.id"))
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=True)  # Optional: can shortlist without specific job
    notes = Column(Text, nullable=True)
    shortlisted_at = Column(DateTime, default=datetime.datetime.utcnow)
    status = Column(String(50), default="active")  # active, contacted, interviewed, hired, removed
    
    # Relationships
    recruiter = relationship("Recruiter")
    candidate = relationship("Candidate")
    job = relationship("Job")

class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)  # ID of the user (candidate, recruiter, admin)
    user_type = Column(String(50), nullable=False)  # candidate, recruiter, admin, master_admin
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), nullable=False)  # job_match, application, subscription, payment
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    related_id = Column(Integer, nullable=True)  # ID of related entity (job_id, application_id, etc.)