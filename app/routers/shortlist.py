from fastapi import APIRouter, Depends, HTTPException, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from .. import models, schemas
from ..database import get_db
from ..utils.email_service import email_service
from datetime import datetime

router = APIRouter(prefix="/shortlist", tags=["shortlist"])

@router.post("/add")
def add_to_shortlist(
    recruiter_id: int = Form(...),
    candidate_id: int = Form(...),
    job_id: Optional[int] = Form(None),
    notes: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Add a candidate to recruiter's shortlist
    
    Args:
        recruiter_id: ID of the recruiter
        candidate_id: ID of the candidate to shortlist
        job_id: Optional job ID if shortlisting for specific position
        notes: Optional notes about the candidate
        db: Database session
    """
    # Check if recruiter exists
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    # Check if candidate exists
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Check if job exists (if provided)
    if job_id:
        job = db.query(models.Job).filter(models.Job.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        if job.recruiter_id != recruiter_id:
            raise HTTPException(status_code=403, detail="Job does not belong to this recruiter")
    
    # Check if already shortlisted
    # If job_id is provided, check for job-specific shortlist
    # If no job_id, check for general shortlist
    if job_id:
        existing_shortlist = db.query(models.Shortlist).filter(
            models.Shortlist.recruiter_id == recruiter_id,
            models.Shortlist.candidate_id == candidate_id,
            models.Shortlist.job_id == job_id,
            models.Shortlist.status.in_(["active", "contacted", "interviewed"])
        ).first()
    else:
        existing_shortlist = db.query(models.Shortlist).filter(
            models.Shortlist.recruiter_id == recruiter_id,
            models.Shortlist.candidate_id == candidate_id,
            models.Shortlist.job_id.is_(None),
            models.Shortlist.status.in_(["active", "contacted", "interviewed"])
        ).first()
    
    if existing_shortlist:
        if job_id:
            raise HTTPException(status_code=400, detail="Candidate is already shortlisted for this specific job")
        else:
            raise HTTPException(status_code=400, detail="Candidate is already in general shortlist")
    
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
    
    return {
        "message": "Candidate added to shortlist successfully",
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

@router.get("/recruiter/{recruiter_id}")
def get_recruiter_shortlist(
    recruiter_id: int,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Get all shortlisted candidates for a recruiter
    
    Args:
        recruiter_id: ID of the recruiter
        status: Optional filter by status (active, contacted, interviewed, hired, removed)
        db: Database session
    """
    # Check if recruiter exists
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    # Build query
    query = db.query(models.Shortlist).filter(models.Shortlist.recruiter_id == recruiter_id)
    
    if status:
        query = query.filter(models.Shortlist.status == status)
    
    shortlists = query.all()
    
    result = []
    for shortlist in shortlists:
        candidate = db.query(models.Candidate).filter(models.Candidate.id == shortlist.candidate_id).first()
        job = db.query(models.Job).filter(models.Job.id == shortlist.job_id).first() if shortlist.job_id else None
        
        result.append({
            "id": shortlist.id,
            "candidate": {
                "id": candidate.id,
                "name": candidate.name,
                "email": candidate.email,
                "phone": candidate.phone,
                "language": candidate.language,
                "address": candidate.address,
                "skills": candidate.skills,
                "subtitle": candidate.subtitle,
                "cv": candidate.cv,
                "video": candidate.video,
                "created_at": candidate.created_at
            },
            "job": {
                "id": job.id,
                "title": job.title,
                "company": job.recruiter.company_name if job and job.recruiter else None
            } if job else None,
            "notes": shortlist.notes,
            "shortlisted_at": shortlist.shortlisted_at,
            "status": shortlist.status
        })
    
    return result

@router.put("/{shortlist_id}/status")
def update_shortlist_status(
    shortlist_id: int,
    status: str = Form(...),
    notes: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Update shortlist status (active, contacted, interviewed, hired, removed)
    
    Args:
        shortlist_id: ID of the shortlist entry
        status: New status
        notes: Optional additional notes
        db: Database session
    """
    shortlist = db.query(models.Shortlist).filter(models.Shortlist.id == shortlist_id).first()
    if not shortlist:
        raise HTTPException(status_code=404, detail="Shortlist entry not found")
    
    # Validate status
    valid_statuses = ["active", "contacted", "interviewed", "hired", "rejected", "removed"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}")
    
    # Update status
    shortlist.status = status
    
    # Update notes if provided
    if notes:
        current_notes = shortlist.notes or ""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
        shortlist.notes = f"{current_notes}\n[{timestamp}] Status changed to {status}: {notes}"
    
    db.commit()
    db.refresh(shortlist)
    
    # Send email notification if status is rejected
    if status == "rejected":
        try:
            # Get candidate and recruiter details
            candidate = db.query(models.Candidate).filter(models.Candidate.id == shortlist.candidate_id).first()
            recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == shortlist.recruiter_id).first()
            job = db.query(models.Job).filter(models.Job.id == shortlist.job_id).first() if shortlist.job_id else None
            
            if candidate and recruiter:
                email_sent = email_service.send_rejection_notification(
                    candidate_email=candidate.email,
                    candidate_name=candidate.name,
                    recruiter_name=recruiter.name,
                    company_name=recruiter.company_name or "Company",
                    job_title=job.title if job else None,
                    rejection_reason=notes
                )
                
                if email_sent:
                    print(f"✅ Rejection notification email sent to candidate {candidate.name} ({candidate.email})")
                else:
                    print(f"❌ Failed to send rejection notification email to candidate {candidate.email}")
        except Exception as e:
            print(f"❌ Error sending rejection notification email: {e}")
    
    return {
        "message": f"Shortlist status updated to {status}",
        "shortlist": {
            "id": shortlist.id,
            "status": shortlist.status,
            "notes": shortlist.notes,
            "updated_at": shortlist.shortlisted_at
        }
    }

@router.put("/{shortlist_id}/reject")
def reject_candidate(
    shortlist_id: int,
    rejection_reason: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Reject a shortlisted candidate
    
    Args:
        shortlist_id: ID of the shortlist entry
        rejection_reason: Optional reason for rejection
        db: Database session
    """
    shortlist = db.query(models.Shortlist).filter(models.Shortlist.id == shortlist_id).first()
    if not shortlist:
        raise HTTPException(status_code=404, detail="Shortlist entry not found")
    
    # Update status to rejected
    shortlist.status = "rejected"
    
    # Update notes with rejection reason
    current_notes = shortlist.notes or ""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    rejection_note = f"Rejected on {timestamp}"
    if rejection_reason:
        rejection_note += f": {rejection_reason}"
    
    shortlist.notes = f"{current_notes}\n{rejection_note}" if current_notes else rejection_note
    
    db.commit()
    db.refresh(shortlist)
    
    # Send email notification
    try:
        # Get candidate and recruiter details
        candidate = db.query(models.Candidate).filter(models.Candidate.id == shortlist.candidate_id).first()
        recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == shortlist.recruiter_id).first()
        job = db.query(models.Job).filter(models.Job.id == shortlist.job_id).first() if shortlist.job_id else None
        
        if candidate and recruiter:
            email_sent = email_service.send_rejection_notification(
                candidate_email=candidate.email,
                candidate_name=candidate.name,
                recruiter_name=recruiter.name,
                company_name=recruiter.company_name or "Company",
                job_title=job.title if job else None,
                rejection_reason=rejection_reason
            )
            
            if email_sent:
                print(f"✅ Rejection notification email sent to candidate {candidate.name} ({candidate.email})")
            else:
                print(f"❌ Failed to send rejection notification email to candidate {candidate.email}")
    except Exception as e:
        print(f"❌ Error sending rejection notification email: {e}")
    
    return {
        "message": "Candidate rejected successfully",
        "shortlist": {
            "id": shortlist.id,
            "status": shortlist.status,
            "notes": shortlist.notes
        }
    }

@router.delete("/{shortlist_id}")
def remove_from_shortlist(
    shortlist_id: int,
    db: Session = Depends(get_db)
):
    """
    Remove candidate from shortlist (hard delete from database)
    
    Args:
        shortlist_id: ID of the shortlist entry
        db: Database session
    """
    shortlist = db.query(models.Shortlist).filter(models.Shortlist.id == shortlist_id).first()
    if not shortlist:
        raise HTTPException(status_code=404, detail="Shortlist entry not found")
    
    # Actually delete the record from database
    db.delete(shortlist)
    db.commit()
    
    return {
        "message": "Candidate removed from shortlist successfully",
        "shortlist_id": shortlist_id
    }

@router.get("/stats/{recruiter_id}")
def get_shortlist_stats(
    recruiter_id: int,
    db: Session = Depends(get_db)
):
    """
    Get shortlist statistics for a recruiter
    
    Args:
        recruiter_id: ID of the recruiter
        db: Database session
    """
    # Check if recruiter exists
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    # Get counts by status
    total_shortlisted = db.query(models.Shortlist).filter(
        models.Shortlist.recruiter_id == recruiter_id
    ).count()
    
    active_shortlisted = db.query(models.Shortlist).filter(
        models.Shortlist.recruiter_id == recruiter_id,
        models.Shortlist.status == "active"
    ).count()
    
    contacted = db.query(models.Shortlist).filter(
        models.Shortlist.recruiter_id == recruiter_id,
        models.Shortlist.status == "contacted"
    ).count()
    
    interviewed = db.query(models.Shortlist).filter(
        models.Shortlist.recruiter_id == recruiter_id,
        models.Shortlist.status == "interviewed"
    ).count()
    
    hired = db.query(models.Shortlist).filter(
        models.Shortlist.recruiter_id == recruiter_id,
        models.Shortlist.status == "hired"
    ).count()
    
    rejected = db.query(models.Shortlist).filter(
        models.Shortlist.recruiter_id == recruiter_id,
        models.Shortlist.status == "rejected"
    ).count()
    
    return {
        "recruiter_id": recruiter_id,
        "recruiter_name": recruiter.name,
        "company": recruiter.company_name,
        "stats": {
            "total_shortlisted": total_shortlisted,
            "active_shortlisted": active_shortlisted,
            "contacted": contacted,
            "interviewed": interviewed,
            "hired": hired,
            "rejected": rejected
        }
    }
