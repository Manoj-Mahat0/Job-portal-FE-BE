from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional
from .. import models, schemas, database
from ..utils.otp import generate_otp, verify_otp_timeout
from ..utils.email_service import email_service
from ..utils.masking import generate_masked_data, mask_name, mask_email, mask_phone
# from ..utils.subtitle_generator import subtitle_generator  # Temporarily commented out
from datetime import datetime
import os
import shutil
import time

router = APIRouter(prefix="/candidate", tags=["candidate"])

@router.post("/signup")
def candidate_signup(payload: schemas.candidate.CandidateCreate, db: Session = Depends(database.get_db)):
    # Check if email already exists in recruiter table
    existing_recruiter = db.query(models.Recruiter).filter(models.Recruiter.email == payload.email).first()
    if existing_recruiter:
        raise HTTPException(
            status_code=400, 
            detail="Email already registered as a recruiter. Please use a different email or contact support if you need to change your account type."
        )
    
    # Check if email already exists in candidate table
    existing_candidate = db.query(models.Candidate).filter(models.Candidate.email == payload.email).first()
    if existing_candidate:
        raise HTTPException(
            status_code=400, 
            detail="Email already registered as a candidate. Please login instead of creating a new account."
        )
    
    # Generate masked data
    masked_data = generate_masked_data(payload.name, payload.email, payload.phone)
    
    candidate = models.Candidate(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        language=payload.language,
        masked_name=masked_data["masked_name"],
        masked_email=masked_data["masked_email"],
        masked_phone=masked_data["masked_phone"]
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    return candidate

@router.post("/send-otp")
def send_otp(payload: schemas.candidate.CandidateLogin, db: Session = Depends(database.get_db)):
    candidate = db.query(models.Candidate).filter(models.Candidate.email == payload.email).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    otp = generate_otp()
    candidate.otp = otp
    candidate.otp_created_at = datetime.utcnow()
    db.commit()
    
    # Send OTP via email
    email_sent = email_service.send_otp_email(
        to_email=candidate.email,
        otp=otp,
        user_name=candidate.name
    )
    
    if email_sent:
        print(f"✅ OTP sent to candidate {candidate.name} ({candidate.email}): {otp}")
        return {"message": "OTP sent successfully to your email"}
    else:
        print(f"❌ Failed to send OTP to {candidate.email}")
        raise HTTPException(status_code=500, detail="Failed to send OTP email")

@router.post("/verify-otp")
def verify_otp(payload: schemas.candidate.CandidateOTP, db: Session = Depends(database.get_db)):
    candidate = db.query(models.Candidate).filter(models.Candidate.email == payload.email).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    if not candidate.otp or candidate.otp != payload.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    if verify_otp_timeout(candidate.otp_created_at):
        raise HTTPException(status_code=400, detail="OTP expired")
    
    # Clear OTP after successful verification
    candidate.otp = None
    candidate.otp_created_at = None
    db.commit()
    
    # Debug: Print candidate data
    print(f"Debug: Candidate data being returned:")
    print(f"Debug: ID: {candidate.id}")
    print(f"Debug: Name: {candidate.name}")
    print(f"Debug: Email: {candidate.email}")
    print(f"Debug: All attributes: {[attr for attr in dir(candidate) if not attr.startswith('_')]}")
    
    # Use the proper schema for serialization (Pydantic v2 approach)
    try:
        candidate_response = schemas.candidate.CandidateResponse.model_validate(candidate)
        print(f"Debug: Successfully created CandidateResponse: {candidate_response}")
    except Exception as e:
        print(f"Debug: Error creating CandidateResponse: {e}")
        # Fallback: create a simple dict
        candidate_response = {
            "id": candidate.id,
            "name": candidate.name,
            "email": candidate.email,
            "phone": candidate.phone,
            "language": candidate.language,
            "address": candidate.address,
            "subtitle": candidate.subtitle,
            "skills": candidate.skills,
            "cv": candidate.cv,
            "video": candidate.video,
            "masked_name": candidate.masked_name,
            "masked_email": candidate.masked_email,
            "masked_phone": candidate.masked_phone,
            "created_at": candidate.created_at,
            "updated_at": candidate.updated_at
        }
        print(f"Debug: Fallback candidate data: {candidate_response}")
    
    response_data = {"message": "Login successful", "candidate": candidate_response}
    print(f"Debug: Response data: {response_data}")
    
    return response_data

@router.post("/profile/{candidate_id}")
def upload_profile(
    candidate_id: int,
    name: str = Form(None),
    email: str = Form(None),
    phone: str = Form(None),
    language: str = Form(None),
    address: str = Form(None),
    subtitle: str = Form(None),
    skills: str = Form(None),  # Add skills parameter
    cv: UploadFile = File(None),
    video: UploadFile = File(None),
    db: Session = Depends(database.get_db)
):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    # Update basic info if provided
    if name is not None:
        candidate.name = name
        candidate.masked_name = mask_name(name)
    if email is not None:
        candidate.email = email
        candidate.masked_email = mask_email(email)
    if phone is not None:
        candidate.phone = phone
        candidate.masked_phone = mask_phone(phone)
    if language is not None:
        candidate.language = language
    if address is not None:
        candidate.address = address
    if subtitle is not None:
        candidate.subtitle = subtitle
    if skills is not None:  # Handle skills
        candidate.skills = skills

    # Handle CV upload
    if cv:
        if not cv.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="CV must be a PDF file")
        
        # Create uploads directory if it doesn't exist
        os.makedirs("uploads/cvs", exist_ok=True)
        
        # Save CV file
        cv_filename = f"cv_{candidate_id}_{int(time.time())}.pdf"
        cv_path = f"uploads/cvs/{cv_filename}"
        
        with open(cv_path, "wb") as buffer:
            shutil.copyfileobj(cv.file, buffer)
        
        candidate.cv = cv_path

    # Handle video upload
    if video:
        if not video.filename.lower().endswith('.mp4'):
            raise HTTPException(status_code=400, detail="Video must be an MP4 file")
        
        # Create uploads directory if it doesn't exist
        os.makedirs("uploads/videos", exist_ok=True)
        
        # Save video file
        video_filename = f"video_{candidate_id}_{int(time.time())}.mp4"
        video_path = f"uploads/videos/{video_filename}"
        
        with open(video_path, "wb") as buffer:
            shutil.copyfileobj(video.file, buffer)
        
        candidate.video = video_path
        
        # Automatically generate English subtitles from video
        try:
            # Detect language from candidate profile or use default
            source_language = candidate.language.lower() if candidate.language else "en"
            
            # Generate English subtitle
            # success, subtitle_text = subtitle_generator.generate_subtitle(
            #     video_path=video_path,
            #     language=source_language
            # )
            
            # if success:
            #     candidate.subtitle = subtitle_text
            #     print(f"✅ English subtitle generated for candidate {candidate.name}: {subtitle_text[:100]}...")
            # else:
            #     print(f"⚠️ Subtitle generation failed for candidate {candidate.name}: {subtitle_text}")
            #     # Keep existing subtitle if generation fails
            #     if not candidate.subtitle:
            #         candidate.subtitle = "Video introduction available"
            
            # Temporarily set a default subtitle
            if not candidate.subtitle:
                candidate.subtitle = "Video introduction available (subtitle generation temporarily disabled)"
                
        except Exception as e:
            print(f"❌ Error generating subtitle for candidate {candidate.name}: {e}")
            # Keep existing subtitle if generation fails
            if not candidate.subtitle:
                candidate.subtitle = "Video introduction available"

    db.commit()
    db.refresh(candidate)

    return {
        "message": "Profile updated successfully",
        "candidate": {
            "id": candidate.id,
            "name": candidate.name,
            "email": candidate.email,
            "phone": candidate.phone,
            "language": candidate.language,
            "address": candidate.address,
            "subtitle": candidate.subtitle,
            "skills": candidate.skills,  # Include skills in response
            "cv": candidate.cv,
            "video": candidate.video,
            "masked_name": candidate.masked_name,
            "masked_email": candidate.masked_email,
            "masked_phone": candidate.masked_phone
        }
    }

@router.get("/jobs")
def view_jobs(db: Session = Depends(database.get_db)):
    return db.query(models.Job).all()

@router.get("/all/masked")
def get_all_candidates_masked(db: Session = Depends(database.get_db)):
    """Get all candidates with masked sensitive data for public viewing"""
    candidates = db.query(models.Candidate).all()
    
    masked_candidates = []
    for candidate in candidates:
        masked_candidates.append({
            "id": candidate.id,
            "name": candidate.masked_name or mask_name(candidate.name),
            "email": candidate.masked_email or mask_email(candidate.email),
            "phone": candidate.masked_phone or mask_phone(candidate.phone),
            "language": candidate.language,
            "subtitle": candidate.subtitle,
            "location": candidate.address,
            "experience": "2+ years",  # Default experience
            "skills": candidate.skills.split(',') if candidate.skills else [],
            "cv": candidate.cv,
            "video": candidate.video
        })
    
    return masked_candidates

@router.get("/latest/masked")
def get_latest_candidates_masked(
    limit: int = 5,
    db: Session = Depends(database.get_db)
):
    """Get latest N candidates with masked sensitive data for showcase"""
    # Get latest candidates by ID (most recently added)
    candidates = db.query(models.Candidate).order_by(models.Candidate.id.desc()).limit(limit).all()
    
    masked_candidates = []
    for candidate in candidates:
        masked_candidates.append({
            "id": candidate.id,
            "name": candidate.masked_name or mask_name(candidate.name),
            "email": candidate.masked_email or mask_email(candidate.email),
            "phone": candidate.masked_phone or mask_phone(candidate.phone),
            "language": candidate.language,
            "subtitle": candidate.subtitle,
            "location": candidate.address,
            "experience": "2+ years",  # Default experience
            "skills": candidate.skills.split(',') if candidate.skills else [],
            "cv": candidate.cv,
            "video": candidate.video
        })
    
    return masked_candidates

@router.get("/profile/{candidate_id}")
def get_profile(candidate_id: int, db: Session = Depends(database.get_db)):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate

@router.get("/profile/{candidate_id}/masked")
def get_masked_profile(candidate_id: int, db: Session = Depends(database.get_db)):
    """Get candidate profile with masked sensitive data for public viewing"""
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    return {
        "id": candidate.id,
        "name": candidate.masked_name,
        "email": candidate.masked_email,
        "phone": candidate.masked_phone,
        "language": candidate.language,
        "subtitle": candidate.subtitle,
        "address": candidate.address,
        "cv": candidate.cv,
        "video": candidate.video
    }

@router.get("/test-view/{candidate_id}")
def test_view_candidate(
    candidate_id: int,
    db: Session = Depends(database.get_db)
):
    """Test endpoint to view candidate data without subscription requirements"""
    print(f"Debug: test_view_candidate called with candidate_id={candidate_id}")
    
    # Get candidate profile
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        print(f"Debug: Candidate {candidate_id} not found")
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    print(f"Debug: Candidate found: {candidate.name} ({candidate.email})")
    
    # Return basic candidate data
    response_data = {
        "id": candidate.id,
        "name": candidate.name,
        "email": candidate.email,
        "phone": candidate.phone,
        "language": candidate.language,
        "subtitle": candidate.subtitle,
        "address": candidate.address,
        "cv": candidate.cv,
        "video": candidate.video,
        "test_mode": True
    }
    
    print(f"Debug: Test response data: {response_data}")
    return response_data

@router.get("/recruiter/view/{candidate_id}")
def recruiter_view_candidate(
    candidate_id: int, 
    recruiter_id: int,
    db: Session = Depends(database.get_db)
):
    """Allow recruiters to view candidate profiles (requires active subscription)"""
    print(f"Debug: recruiter_view_candidate called with candidate_id={candidate_id}, recruiter_id={recruiter_id}")
    
    # Check if recruiter exists
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
    if not recruiter:
        print(f"Debug: Recruiter {recruiter_id} not found")
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    print(f"Debug: Recruiter found: {recruiter.name} ({recruiter.email})")
    
    # Check if recruiter has active subscription
    active_subscription = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == recruiter_id,
        models.Subscription.is_active == True,
        models.Subscription.payment_status == "completed"
    ).first()
    
    if not active_subscription:
        print(f"Debug: No active subscription found for recruiter {recruiter_id}")
        raise HTTPException(status_code=403, detail="Active subscription required to view candidate profiles")
    
    print(f"Debug: Active subscription found: ID={active_subscription.id}, Plan ID={active_subscription.plan_id}")
    
    # Check if subscription plan exists and has required fields
    if not active_subscription.plan:
        print(f"Debug: Subscription plan relationship failed for plan_id={active_subscription.plan_id}")
        raise HTTPException(status_code=500, detail="Subscription plan data error")
    
    print(f"Debug: Plan details: {active_subscription.plan.name}, Candidate limit: {active_subscription.plan.candidate_limit}")
    
    # Check if recruiter has remaining candidate views
    if active_subscription.candidates_viewed >= active_subscription.plan.candidate_limit:
        print(f"Debug: View limit reached. Viewed: {active_subscription.candidates_viewed}, Limit: {active_subscription.plan.candidate_limit}")
        raise HTTPException(status_code=403, detail="Candidate view limit reached. Please upgrade your subscription.")
    
    # Get candidate profile
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        print(f"Debug: Candidate {candidate_id} not found")
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    print(f"Debug: Candidate found: {candidate.name} ({candidate.email})")
    
    # Check if this recruiter has already viewed this candidate
    existing_view = db.query(models.CandidateView).filter(
        models.CandidateView.recruiter_id == recruiter_id,
        models.CandidateView.candidate_id == candidate_id,
        models.CandidateView.subscription_id == active_subscription.id
    ).first()
    
    print(f"Debug: Existing view check: {existing_view is not None}")
    
    # Only increment view count if this is a new view
    if not existing_view:
        # Create new view record
        new_view = models.CandidateView(
            recruiter_id=recruiter_id,
            candidate_id=candidate_id,
            subscription_id=active_subscription.id
        )
        db.add(new_view)
        
        # Increment candidate view count
        active_subscription.candidates_viewed += 1
        db.commit()
        print(f"Debug: New view created, count incremented to {active_subscription.candidates_viewed}")
    
    # Check if candidate is already shortlisted by this recruiter
    existing_shortlist = db.query(models.Shortlist).filter(
        models.Shortlist.recruiter_id == recruiter_id,
        models.Shortlist.candidate_id == candidate_id,
        models.Shortlist.status.in_(["active", "contacted", "interviewed", "hired"])
    ).first()
    
    print(f"Debug: Shortlist check: {existing_shortlist is not None}")
    
    # Prepare response data
    response_data = {
        "id": candidate.id,
        "name": candidate.masked_name or candidate.name,  # Use masked name if available
        "email": candidate.masked_email or candidate.email,  # Use masked email if available
        "phone": candidate.masked_phone or candidate.phone,  # Use masked phone if available
        "language": candidate.language,
        "subtitle": candidate.subtitle,
        "address": candidate.address,
        "cv": candidate.cv,
        "video": candidate.video,
        "subscription_info": {
            "candidates_viewed": active_subscription.candidates_viewed,
            "remaining_candidates": active_subscription.plan.candidate_limit - active_subscription.candidates_viewed,
            "plan_name": active_subscription.plan.name,
            "is_new_view": existing_view is None
        },
        "shortlist_info": {
            "is_shortlisted": existing_shortlist is not None,
            "shortlist_id": existing_shortlist.id if existing_shortlist else None,
            "shortlist_status": existing_shortlist.status if existing_shortlist else None
        }
    }
    
    print(f"Debug: Returning response with {len(response_data)} fields")
    print(f"Debug: Response keys: {list(response_data.keys())}")
    
    return response_data

# @router.post("/{candidate_id}/generate-subtitle")
# def generate_subtitle_for_video(
#     candidate_id: int,
#     force_regenerate: bool = Form(False),
#     db: Session = Depends(database.get_db)
# ):
#     """
#     Generate or regenerate English subtitle for candidate's video
#     
#     Args:
#         candidate_id: ID of the candidate
#         force_regenerate: If True, regenerate subtitle even if one exists
#         db: Database session
#     """
#     candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
#     if not candidate:
#         raise HTTPException(status_code=404, detail="Candidate not found")
#     
#     if not candidate.video:
#         raise HTTPException(status_code=400, detail="No video found for this candidate")
#     
#     # Check if subtitle already exists and force_regenerate is False
#     if candidate.subtitle and not force_regenerate:
#         return {
#             "message": "Subtitle already exists",
#             "subtitle": candidate.subtitle,
#             "regenerated": False
#         }
#     
#     try:
#         # Detect language from candidate profile or use default
#         source_language = candidate.language.lower() if candidate.language else "en"
#         
#         # Generate English subtitle
#         success, subtitle_text = subtitle_generator.generate_subtitle(
#             video_path=candidate.video,
#             language=source_language
#         )
#         
#         if success:
#             candidate.subtitle = subtitle_text
#             db.commit()
#             db.refresh(candidate)
#             
#             print(f"✅ English subtitle generated for candidate {candidate.name}: {subtitle_text[:100]}...")
#             
#             return {
#                 "message": "English subtitle generated successfully",
#                 "subtitle": subtitle_text,
#                 "regenerated": True
#             }
#         else:
#             raise HTTPException(
#                 status_code=500, 
#                 detail=f"Failed to generate subtitle: {subtitle_text}"
#             )
#             
#     except Exception as e:
#         print(f"❌ Error generating subtitle for candidate {candidate.name}: {e}")
#         raise HTTPException(
#             status_code=500, 
#             detail=f"Subtitle generation failed: {str(e)}"
#         )

@router.post("/{candidate_id}/quick-shortlist")
def quick_shortlist_candidate(
    candidate_id: int,
    recruiter_id: int = Form(...),
    job_id: Optional[int] = Form(None),
    notes: Optional[str] = Form(None),
    db: Session = Depends(database.get_db)
):
    """
    Quick shortlist a candidate (convenience endpoint)
    
    Args:
        candidate_id: ID of the candidate
        recruiter_id: ID of the recruiter
        job_id: Optional job ID
        notes: Optional notes
        db: Database session
    """
    try:
        print(f"🔍 Attempting to shortlist candidate {candidate_id} for recruiter {recruiter_id}")
        
        # Check if candidate exists
        candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
        if not candidate:
            print(f"❌ Candidate {candidate_id} not found")
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        # Check if recruiter exists
        recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
        if not recruiter:
            print(f"❌ Recruiter {recruiter_id} not found")
            raise HTTPException(status_code=404, detail="Recruiter not found")
        
        print(f"✅ Found candidate: {candidate.name}, recruiter: {recruiter.name}")
        
        # Check if already shortlisted
        existing_shortlist = db.query(models.Shortlist).filter(
            models.Shortlist.recruiter_id == recruiter_id,
            models.Shortlist.candidate_id == candidate_id,
            models.Shortlist.status == "active"
        ).first()
        
        if existing_shortlist:
            print(f"ℹ️ Candidate {candidate.name} already shortlisted (ID: {existing_shortlist.id})")
            return {
                "message": "Candidate is already in shortlist",
                "shortlist_id": existing_shortlist.id,
                "status": existing_shortlist.status
            }
        
        # Create new shortlist entry
        shortlist = models.Shortlist(
            recruiter_id=recruiter_id,
            candidate_id=candidate_id,
            job_id=job_id,
            notes=notes,
            status="active"
        )
        
        db.add(shortlist)
        db.commit()
        db.refresh(shortlist)
        
        # Send email notification to candidate
        try:
            # Get job details if job_id is provided
            job = None
            if job_id:
                job = db.query(models.Job).filter(models.Job.id == job_id).first()
            
            email_sent = email_service.send_shortlist_notification(
                candidate_email=candidate.email,
                candidate_name=candidate.name,
                recruiter_name=recruiter.name,
                company_name=recruiter.company_name or "Company",
                job_title=job.title if job else None
            )
            
            if email_sent:
                print(f"✅ Shortlist notification email sent to candidate {candidate.name} ({candidate.email})")
            else:
                print(f"❌ Failed to send shortlist notification email to candidate {candidate.email}")
        except Exception as e:
            print(f"❌ Error sending shortlist notification email: {e}")
        
        print(f"✅ Successfully shortlisted candidate {candidate.name} (Shortlist ID: {shortlist.id})")
        
        return {
            "message": "Candidate shortlisted successfully",
            "shortlist": {
                "id": shortlist.id,
                "candidate_id": shortlist.candidate_id,
                "candidate_name": candidate.name,
                "job_id": shortlist.job_id,
                "notes": shortlist.notes,
                "shortlisted_at": shortlist.shortlisted_at,
                "status": shortlist.status
            }
        }
        
    except Exception as e:
        print(f"❌ Error in quick_shortlist_candidate: {str(e)}")
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to shortlist candidate: {str(e)}"
        )

@router.get("/by-email/{email}")
def get_candidate_by_email(email: str, db: Session = Depends(database.get_db)):
    """Get candidate data by email (for profile loading)"""
    print(f"Debug: get_candidate_by_email called with email={email}")
    
    candidate = db.query(models.Candidate).filter(models.Candidate.email == email).first()
    if not candidate:
        print(f"Debug: Candidate with email {email} not found")
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    print(f"Debug: Candidate found: {candidate.name} (ID: {candidate.id})")
    
    # Return candidate data
    return {
        "id": candidate.id,
        "name": candidate.name,
        "email": candidate.email,
        "phone": candidate.phone,
        "language": candidate.language,
        "address": candidate.address,
        "subtitle": candidate.subtitle,
        "skills": candidate.skills,
        "cv": candidate.cv,
        "video": candidate.video,
        "masked_name": candidate.masked_name,
        "masked_email": candidate.masked_email,
        "masked_phone": candidate.masked_phone,
        "created_at": candidate.created_at,
        "updated_at": candidate.updated_at
    }

@router.get("/test/{candidate_id}")
def test_get_candidate(candidate_id: int, db: Session = Depends(database.get_db)):
    """Test endpoint to get candidate data directly"""
    print(f"Debug: test_get_candidate called with candidate_id={candidate_id}")
    
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        print(f"Debug: Candidate {candidate_id} not found")
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    print(f"Debug: Candidate found: {candidate.name} ({candidate.email})")
    print(f"Debug: Candidate ID: {candidate.id}")
    print(f"Debug: Candidate type: {type(candidate)}")
    print(f"Debug: Candidate attributes: {[attr for attr in dir(candidate) if not attr.startswith('_')]}")
    
    # Try to access ID directly
    try:
        candidate_id_value = getattr(candidate, 'id', None)
        print(f"Debug: Direct ID access: {candidate_id_value}")
    except Exception as e:
        print(f"Debug: Error accessing ID: {e}")
    
    # Return basic data
    return {
        "id": candidate.id,
        "name": candidate.name,
        "email": candidate.email,
        "phone": candidate.phone,
        "test_mode": True
    }