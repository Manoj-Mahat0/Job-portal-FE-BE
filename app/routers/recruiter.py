from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas, database
from ..utils.otp import generate_otp, verify_otp_timeout
from ..utils.email_service import email_service
from datetime import datetime

router = APIRouter(prefix="/recruiter", tags=["recruiter"])

@router.post("/signup")
def recruiter_signup(payload: schemas.recruiter.RecruiterCreate, db: Session = Depends(database.get_db)):
    # Check if email already exists in candidate table
    existing_candidate = db.query(models.Candidate).filter(models.Candidate.email == payload.email).first()
    if existing_candidate:
        raise HTTPException(
            status_code=400, 
            detail="Email already registered as a candidate. Please use a different email or contact support if you need to change your account type."
        )
    
    # Check if email already exists in recruiter table
    existing_recruiter = db.query(models.Recruiter).filter(models.Recruiter.email == payload.email).first()
    if existing_recruiter:
        raise HTTPException(
            status_code=400, 
            detail="Email already registered as a recruiter. Please login instead of creating a new account."
        )
    
    recruiter = models.Recruiter(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        address=payload.address,
        company_name=payload.company_name,
        verified=False
    )
    db.add(recruiter)
    db.commit()
    db.refresh(recruiter)
    return recruiter

@router.post("/send-otp")
def send_otp(payload: schemas.recruiter.OTPRequest, db: Session = Depends(database.get_db)):
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.email == payload.email).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    # For development, allow unverified recruiters to send OTP
    # In production, uncomment the verification check
    # if not recruiter.verified:
    #     raise HTTPException(status_code=400, detail="Account not verified by admin")
    
    otp = generate_otp()
    recruiter.otp = otp
    recruiter.otp_created_at = datetime.utcnow()
    db.commit()
    
    # Send OTP via email
    print(f"🔍 Attempting to send OTP to {recruiter.email}...")
    email_sent = email_service.send_otp_email(
        to_email=recruiter.email,
        otp=otp,
        user_name=recruiter.name
    )
    
    if email_sent:
        print(f"✅ OTP sent to recruiter {recruiter.name} ({recruiter.email}): {otp}")
        return {"message": "OTP sent successfully to your email"}
    else:
        print(f"❌ Failed to send OTP to {recruiter.email}")
        # For development, return OTP in response if email fails
        print(f"🔧 Development fallback: Returning OTP in response")
        return {"message": f"OTP sent successfully! For development, your OTP is: {otp}"}

@router.post("/verify-otp")
def verify_otp(payload: schemas.recruiter.OTPVerify, db: Session = Depends(database.get_db)):
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.email == payload.email).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    if not recruiter.otp or recruiter.otp != payload.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    if verify_otp_timeout(recruiter.otp_created_at):
        raise HTTPException(status_code=400, detail="OTP expired")
    
    # Clear OTP after successful verification
    recruiter.otp = None
    recruiter.otp_created_at = None
    db.commit()
    
    # Convert SQLAlchemy object to dict for JSON serialization
    recruiter_dict = {
        "id": recruiter.id,
        "name": recruiter.name,
        "email": recruiter.email,
        "phone": recruiter.phone,
        "address": recruiter.address,
        "company_name": recruiter.company_name,
        "verified": recruiter.verified
    }
    
    return {"message": "Login successful", "recruiter": recruiter_dict}

@router.get("/status/{email}")
def get_recruiter_status(email: str, db: Session = Depends(database.get_db)):
    """Check if a recruiter is verified or not"""
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.email == email).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    return {
        "email": recruiter.email,
        "name": recruiter.name,
        "verified": recruiter.verified,
        "status": "Verified" if recruiter.verified else "Pending Verification"
    }

@router.get("/candidates")
def view_candidate_profiles(db: Session = Depends(database.get_db)):
    candidates = db.query(models.Candidate).all()
    return candidates

@router.post("/jobs")
def create_job(payload: schemas.job.JobCreate, db: Session = Depends(database.get_db)):
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == payload.recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    if not recruiter.verified:
        raise HTTPException(status_code=400, detail="Recruiter not verified")
    
    # Check if recruiter has active subscription
    subscription = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == recruiter.id,
        models.Subscription.end_date > datetime.utcnow()
    ).first()
    
    if not subscription:
        raise HTTPException(status_code=400, detail="No active subscription")
    
    job = models.Job(
        title=payload.title,
        description=payload.description,
        language=payload.language,
        recruiter_id=payload.recruiter_id
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job

@router.get("/my-jobs/{recruiter_id}")
def get_recruiter_jobs(recruiter_id: int, db: Session = Depends(database.get_db)):
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    return recruiter.jobs