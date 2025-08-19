from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from .. import models, database
from datetime import datetime
from .notifications import create_notification
from ..utils.email_service import email_service

router = APIRouter(prefix="/applications", tags=["applications"])

@router.post("/apply/{job_id}")
def apply_for_job(job_id: int, candidate_id: int, db: Session = Depends(database.get_db)):
    # Check if job exists
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Check if candidate exists
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Check if already applied
    existing_application = db.query(models.JobApplication).filter(
        models.JobApplication.candidate_id == candidate_id,
        models.JobApplication.job_id == job_id
    ).first()
    
    if existing_application:
        raise HTTPException(status_code=400, detail="Already applied for this job")
    
    # Create new application
    application = models.JobApplication(
        candidate_id=candidate_id,
        job_id=job_id,
        status="applied"
    )
    
    db.add(application)
    db.commit()
    db.refresh(application)
    
    # Get recruiter details for email notification
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == job.recruiter_id).first()
    
    # Send email notification to recruiter
    if recruiter:
        try:
            email_sent = email_service.send_job_application_notification(
                recruiter_email=recruiter.email,
                recruiter_name=recruiter.name,
                job_title=job.title,
                candidate_name=candidate.name,
                company_name=recruiter.company_name or "Your Company"
            )
            
            if email_sent:
                print(f"✅ Job application notification email sent to recruiter {recruiter.name} ({recruiter.email})")
            else:
                print(f"❌ Failed to send job application notification email to recruiter {recruiter.email}")
        except Exception as e:
            print(f"❌ Error sending job application notification email: {e}")
    
    # Send email notification to candidate
    try:
        email_sent = email_service.send_job_application_confirmation(
            candidate_email=candidate.email,
            candidate_name=candidate.name,
            job_title=job.title,
            company_name=recruiter.company_name if recruiter else "Company"
        )
        if email_sent:
            print(f"✅ Job application confirmation email sent to candidate {candidate.name} ({candidate.email})")
        else:
            print(f"❌ Failed to send job application confirmation email to candidate {candidate.email}")
    except Exception as e:
        print(f"❌ Error sending job application confirmation email: {e}")
    
    # Create notification for recruiter
    try:
        create_notification(
            db=db,
            user_id=job.recruiter_id,
            user_type="recruiter",
            title="New Job Application",
            message=f"A candidate has applied for your job: {job.title}",
            notification_type="application",
            related_id=application.id
        )
    except Exception as e:
        print(f"Failed to create notification: {e}")
    
    return {
        "message": "Application submitted successfully",
        "application_id": application.id,
        "status": application.status
    }

@router.post("/sync-shortlisted")
def sync_shortlisted_applications(db: Session = Depends(database.get_db)):
    """Sync existing shortlisted applications with the shortlist table"""
    try:
        # First, clean up any duplicate shortlist entries
        print("🧹 Cleaning up duplicate shortlist entries...")
        
        # Find duplicates (same recruiter, candidate, and job combination)
        duplicates = db.query(models.Shortlist).from_statement(
            db.text("""
                SELECT s1.* FROM shortlists s1
                INNER JOIN (
                    SELECT recruiter_id, candidate_id, job_id, COUNT(*) as cnt
                    FROM shortlists 
                    GROUP BY recruiter_id, candidate_id, job_id 
                    HAVING COUNT(*) > 1
                ) s2 ON s1.recruiter_id = s2.recruiter_id 
                    AND s1.candidate_id = s2.candidate_id 
                    AND s1.job_id = s2.job_id
                ORDER BY s1.shortlisted_at DESC
            """)
        ).all()
        
        # Keep only the most recent entry for each combination
        seen_combinations = set()
        removed_duplicates = 0
        
        for duplicate in duplicates:
            combination = (duplicate.recruiter_id, duplicate.candidate_id, duplicate.job_id)
            if combination in seen_combinations:
                db.delete(duplicate)
                removed_duplicates += 1
            else:
                seen_combinations.add(combination)
        
        if removed_duplicates > 0:
            print(f"🧹 Removed {removed_duplicates} duplicate shortlist entries")
            db.commit()
        
        # Get all applications with 'shortlisted' status and load job relationships
        shortlisted_applications = db.query(models.JobApplication).options(
            joinedload(models.JobApplication.job)
        ).filter(
            models.JobApplication.status == "shortlisted"
        ).all()
        
        synced_count = 0
        for application in shortlisted_applications:
            # Check if job exists and has recruiter_id
            if not application.job:
                print(f"⚠️ Application {application.id} has no associated job, skipping...")
                continue
                
            # Check if already in shortlist
            existing_shortlist = db.query(models.Shortlist).filter(
                models.Shortlist.recruiter_id == application.job.recruiter_id,
                models.Shortlist.candidate_id == application.candidate_id,
                models.Shortlist.job_id == application.job_id
            ).first()
            
            if not existing_shortlist:
                # Create new shortlist entry
                shortlist = models.Shortlist(
                    recruiter_id=application.job.recruiter_id,
                    candidate_id=application.candidate_id,
                    job_id=application.job_id,
                    status="active",
                    notes="Synced from existing shortlisted application"
                )
                db.add(shortlist)
                synced_count += 1
        
        db.commit()
        
        print(f"✅ Successfully synced {synced_count} shortlisted applications and removed {removed_duplicates} duplicates")
        
        return {
            "message": f"Successfully synced {synced_count} shortlisted applications and removed {removed_duplicates} duplicates",
            "synced_count": synced_count,
            "removed_duplicates": removed_duplicates
        }
    except Exception as e:
        db.rollback()
        print(f"❌ Error syncing shortlisted applications: {str(e)}")
        print(f"❌ Error type: {type(e).__name__}")
        import traceback
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Error syncing shortlisted applications: {str(e)}")

@router.get("/candidate/{candidate_id}")
def get_candidate_applications(candidate_id: int, db: Session = Depends(database.get_db)):
    # Check if candidate exists
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Get all applications for the candidate with job details
    applications = db.query(models.JobApplication).filter(
        models.JobApplication.candidate_id == candidate_id
    ).all()
    
    # Include job details for each application
    result = []
    for app in applications:
        job = db.query(models.Job).filter(models.Job.id == app.job_id).first()
        recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == job.recruiter_id).first() if job else None
        
        result.append({
            "id": app.id,
            "job_id": app.job_id,
            "status": app.status,
            "applied_at": app.applied_at,
            "notes": app.notes,
            "job": {
                "id": job.id,
                "title": job.title,
                "description": job.description,
                "language": job.language,
                "location": job.location,
                "salary_min": job.salary_min,
                "salary_max": job.salary_max,
                "job_type": job.job_type,
                "experience_level": job.experience_level,
                "requirements": job.requirements,
                "benefits": job.benefits,
                "created_at": job.created_at,
                "recruiter": {
                    "id": recruiter.id,
                    "name": recruiter.name,
                    "company_name": recruiter.company_name,
                    "email": recruiter.email
                } if recruiter else None
            } if job else None
        })
    
    return result

@router.get("/check/{job_id}/{candidate_id}")
def check_application_status(job_id: int, candidate_id: int, db: Session = Depends(database.get_db)):
    # Check if already applied
    application = db.query(models.JobApplication).filter(
        models.JobApplication.candidate_id == candidate_id,
        models.JobApplication.job_id == job_id
    ).first()
    
    return {
        "has_applied": application is not None,
        "application": {
            "id": application.id,
            "status": application.status,
            "applied_at": application.applied_at
        } if application else None
    }

@router.get("/job/{job_id}/applicants")
def get_job_applicants(job_id: int, db: Session = Depends(database.get_db)):
    """Get all applicants for a specific job with masked candidate data"""
    # Check if job exists
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Get all applications for this job with candidate details
    applications = db.query(models.JobApplication).filter(
        models.JobApplication.job_id == job_id
    ).all()
    
    # Include masked candidate details for each application
    result = []
    for app in applications:
        candidate = db.query(models.Candidate).filter(models.Candidate.id == app.candidate_id).first()
        
        if candidate:
            result.append({
                "application_id": app.id,
                "status": app.status,
                "applied_at": app.applied_at,
                "notes": app.notes,
                "candidate": {
                    "id": candidate.id,
                    "name": candidate.masked_name or candidate.name,  # Use masked name if available
                    "email": candidate.masked_email or candidate.email,  # Use masked email if available
                    "phone": candidate.masked_phone or candidate.phone,  # Use masked phone if available
                    "language": candidate.language,
                    "subtitle": candidate.subtitle,
                    "address": candidate.address,
                    "cv": candidate.cv,
                    "video": candidate.video
                }
            })
    
    return result 

@router.get("/job/{job_id}/applicants/unmasked")
def get_job_applicants_unmasked(job_id: int, db: Session = Depends(database.get_db)):
    """Get all applicants for a specific job with unmasked candidate data for contact purposes"""
    # Check if job exists
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Get all applications for this job with candidate details
    applications = db.query(models.JobApplication).filter(
        models.JobApplication.job_id == job_id
    ).all()
    
    # Include unmasked candidate details for each application
    result = []
    for app in applications:
        candidate = db.query(models.Candidate).filter(models.Candidate.id == app.candidate_id).first()
        
        if candidate:
            result.append({
                "application_id": app.id,
                "status": app.status,
                "applied_at": app.applied_at,
                "notes": app.notes,
                "candidate": {
                    "id": candidate.id,
                    "name": candidate.name,  # Use regular name
                    "email": candidate.email,  # Use regular email
                    "phone": candidate.phone,  # Use regular phone
                    "language": candidate.language,
                    "subtitle": candidate.subtitle,
                    "address": candidate.address,
                    "cv": candidate.cv,
                    "video": candidate.video,
                    "skills": candidate.skills
                }
            })
    
    return result

@router.get("/all")
def get_all_applications(db: Session = Depends(database.get_db)):
    """Get all applications with job and candidate details"""
    applications = db.query(models.JobApplication).all()
    
    result = []
    for app in applications:
        job = db.query(models.Job).filter(models.Job.id == app.job_id).first()
        candidate = db.query(models.Candidate).filter(models.Candidate.id == app.candidate_id).first()
        
        result.append({
            "id": app.id,
            "job_id": app.job_id,
            "candidate_id": app.candidate_id,
            "status": app.status,
            "applied_at": app.applied_at,
            "notes": app.notes,
            "job": {
                "id": job.id,
                "title": job.title,
                "recruiter_id": job.recruiter_id
            } if job else None,
            "candidate": {
                "id": candidate.id,
                "name": candidate.name
            } if candidate else None
        })
    
    return result 

@router.put("/{application_id}/status")
def update_application_status(
    application_id: int,
    status_update: dict,
    db: Session = Depends(database.get_db)
):
    """Update application status (shortlisted, rejected, hired, etc.)"""
    application = db.query(models.JobApplication).filter(models.JobApplication.id == application_id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Update status
    application.status = status_update.get("status", application.status)
    
    # If status is being changed to 'shortlisted', create a shortlist entry
    if status_update.get("status") == "shortlisted" and application.status != "shortlisted":
        # Check if already in shortlist for this specific job
        existing_shortlist = db.query(models.Shortlist).filter(
            models.Shortlist.recruiter_id == application.job.recruiter_id,
            models.Shortlist.candidate_id == application.candidate_id,
            models.Shortlist.job_id == application.job_id,
            models.Shortlist.status.in_(["active", "contacted", "interviewed"])
        ).first()
        
        if not existing_shortlist:
            # Create new shortlist entry
            shortlist = models.Shortlist(
                recruiter_id=application.job.recruiter_id,
                candidate_id=application.candidate_id,
                job_id=application.job_id,
                status="active",
                notes="Shortlisted from job application"
            )
            db.add(shortlist)
            print(f"✅ Created shortlist entry for candidate {application.candidate_id} for job {application.job_id}")
        else:
            print(f"ℹ️ Candidate {application.candidate_id} already shortlisted for job {application.job_id}")
    
    # If status is being changed from 'shortlisted' to something else, remove shortlist entry
    elif application.status == "shortlisted" and status_update.get("status") != "shortlisted":
        # Find and remove the shortlist entry
        shortlist_to_remove = db.query(models.Shortlist).filter(
            models.Shortlist.recruiter_id == application.job.recruiter_id,
            models.Shortlist.candidate_id == application.candidate_id,
            models.Shortlist.job_id == application.job_id
        ).first()
        
        if shortlist_to_remove:
            db.delete(shortlist_to_remove)
    
    db.commit()
    db.refresh(application)
    
    return {
        "message": f"Application status updated to {application.status}",
        "application": {
            "id": application.id,
            "status": application.status,
            "updated_at": application.applied_at
        }
    }

@router.post("/{application_id}/contact")
def contact_candidate(
    application_id: int,
    contact_data: dict,
    db: Session = Depends(database.get_db)
):
    """Record contact attempt with candidate"""
    application = db.query(models.JobApplication).filter(
        models.JobApplication.id == application_id
    ).first()
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Get candidate details
    candidate = db.query(models.Candidate).filter(
        models.Candidate.id == application.candidate_id
    ).first()
    
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Update application with contact information
    if "notes" in contact_data:
        current_notes = application.notes or ""
        application.notes = f"{current_notes}\n[Contacted: {datetime.now().strftime('%Y-%m-%d %H:%M')}] {contact_data['notes']}"
    
    db.commit()
    
    return {
        "message": "Contact recorded successfully",
        "candidate": {
            "id": candidate.id,
            "name": candidate.name,
            "email": candidate.email,
            "phone": candidate.phone
        },
        "contact_method": contact_data.get("method", "email"),
        "notes": contact_data.get("notes", "")
    } 