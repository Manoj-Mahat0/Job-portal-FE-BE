from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, database, schemas
from datetime import datetime
from .notifications import create_notification

router = APIRouter(prefix="/jobs", tags=["jobs"])

@router.post("/")
def create_job(job_data: schemas.job.JobCreate, db: Session = Depends(database.get_db)):
    # Check if recruiter is verified
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == job_data.recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    if not recruiter.verified:
        raise HTTPException(status_code=400, detail="Recruiter not verified")
    
    # Check if recruiter has active subscription
    active_subscription = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == job_data.recruiter_id,
        models.Subscription.is_active == True,
        models.Subscription.payment_status == "completed"
    ).first()
    
    if not active_subscription:
        raise HTTPException(status_code=400, detail="Active subscription required to post jobs")
    
    job = models.Job(
        title=job_data.title,
        description=job_data.description,
        language=job_data.language,
        location=job_data.location,
        salary_min=job_data.salary_min,
        salary_max=job_data.salary_max,
        job_type=job_data.job_type,
        experience_level=job_data.experience_level,
        requirements=job_data.requirements,
        benefits=job_data.benefits,
        recruiter_id=job_data.recruiter_id
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    
    # Create notifications for candidates with matching skills
    try:
        # Get all candidates
        candidates = db.query(models.Candidate).all()
        
        for candidate in candidates:
            # Check if candidate has skills and if they match job requirements
            if candidate.skills:
                candidate_skills = [skill.strip().lower() for skill in candidate.skills.split(',')]
                job_requirements = job_data.requirements.lower() if job_data.requirements else ""
                job_title = job_data.title.lower()
                
                # Check if any candidate skill matches job requirements or title
                skill_match = any(skill in job_requirements or skill in job_title for skill in candidate_skills)
                
                if skill_match:
                    create_notification(
                        db=db,
                        user_id=candidate.id,
                        user_type="candidate",
                        title="New Job Match",
                        message=f"A new job matching your skills has been posted: {job.title}",
                        notification_type="job_match",
                        related_id=job.id
                    )
    except Exception as e:
        print(f"Failed to create job match notifications: {e}")
    
    return job

@router.get("/")
def get_jobs(db: Session = Depends(database.get_db)):
    jobs = db.query(models.Job).all()
    # Include recruiter information for each job
    for job in jobs:
        if job.recruiter_id:
            job.recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == job.recruiter_id).first()
    return jobs

@router.get("/recruiter/{recruiter_id}")
def get_recruiter_jobs(recruiter_id: int, db: Session = Depends(database.get_db)):
    jobs = db.query(models.Job).filter(models.Job.recruiter_id == recruiter_id).all()
    # Include recruiter information for each job
    for job in jobs:
        if job.recruiter_id:
            job.recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == job.recruiter_id).first()
    return jobs

@router.get("/{job_id}")
def get_job(job_id: int, db: Session = Depends(database.get_db)):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Include recruiter information
    if job.recruiter_id:
        job.recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == job.recruiter_id).first()
    
    return job

@router.put("/{job_id}")
def update_job(job_id: int, job_data: schemas.job.JobUpdate, db: Session = Depends(database.get_db)):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Update job fields
    for field, value in job_data.dict(exclude_unset=True).items():
        setattr(job, field, value)
    
    db.commit()
    db.refresh(job)
    return job

@router.delete("/{job_id}")
def delete_job(job_id: int, db: Session = Depends(database.get_db)):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    db.delete(job)
    db.commit()
    return {"message": "Job deleted successfully"}