from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas, database
from ..utils.otp import generate_otp, verify_otp_timeout
from ..utils.email_service import email_service
from datetime import datetime, timedelta
import random
from ..schemas import subscription as subscription_schemas

router = APIRouter(prefix="/admin", tags=["admin"])

@router.post("/master-admin/signup")
def master_admin_signup(payload: schemas.admin.MasterAdminCreate, db: Session = Depends(database.get_db)):
    # Check if master admin already exists
    if db.query(models.MasterAdmin).first():
        raise HTTPException(status_code=400, detail="Master admin already exists")
    
    master_admin = models.MasterAdmin(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        address=payload.address
    )
    db.add(master_admin)
    db.commit()
    db.refresh(master_admin)
    return master_admin

@router.post("/signup")
def admin_signup(payload: schemas.admin.AdminCreate, db: Session = Depends(database.get_db)):
    admin = models.Admin(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        address=payload.address,
        is_active=True
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin

@router.post("/send-otp")
def send_otp(payload: schemas.admin.OTPRequest, db: Session = Depends(database.get_db)):
    if payload.is_master:
        # Handle master admin
        admin = db.query(models.MasterAdmin).filter(models.MasterAdmin.email == payload.email).first()
        if not admin:
            raise HTTPException(status_code=404, detail="Master admin not found")
    else:
        # Handle regular admin
        admin = db.query(models.Admin).filter(models.Admin.email == payload.email).first()
        if not admin:
            raise HTTPException(status_code=404, detail="Admin not found")
    
    # Generate OTP
    otp = generate_otp()
    admin.otp = otp
    admin.otp_created_at = datetime.utcnow()
    db.commit()
    
    # Send OTP via email
    email_sent = email_service.send_otp_email(
        to_email=admin.email,
        otp=otp,
        user_name=admin.name
    )
    
    if email_sent:
        admin_type = "Master Admin" if payload.is_master else "Admin"
        print(f"✅ OTP sent to {admin_type} {admin.name} ({admin.email}): {otp}")
        return {"message": "OTP sent successfully to your email"}
    else:
        print(f"❌ Failed to send OTP to {admin.email}")
        raise HTTPException(status_code=500, detail="Failed to send OTP email")

@router.post("/verify-otp")
def verify_otp(payload: schemas.admin.OTPVerify, db: Session = Depends(database.get_db)):
    if payload.is_master:
        # Handle master admin
        admin = db.query(models.MasterAdmin).filter(models.MasterAdmin.email == payload.email).first()
        if not admin:
            raise HTTPException(status_code=404, detail="Master admin not found")
        
        if not admin.otp or admin.otp != payload.otp:
            raise HTTPException(status_code=400, detail="Invalid OTP")
        
        if verify_otp_timeout(admin.otp_created_at):
            raise HTTPException(status_code=400, detail="OTP expired")
        
        # Clear OTP after successful verification
        admin.otp = None
        admin.otp_created_at = None
        db.commit()
        
        # Convert to response schema
        admin_response = schemas.admin.MasterAdminResponse.model_validate(admin)
        return {"message": "Master admin login successful", "admin": admin_response}
    else:
        # Handle regular admin
        admin = db.query(models.Admin).filter(models.Admin.email == payload.email).first()
        if not admin:
            raise HTTPException(status_code=404, detail="Admin not found")
        
        if not admin.otp or admin.otp != payload.otp:
            raise HTTPException(status_code=400, detail="Invalid OTP")
        
        if verify_otp_timeout(admin.otp_created_at):
            raise HTTPException(status_code=400, detail="OTP expired")
        
        # Clear OTP after successful verification
        admin.otp = None
        admin.otp_created_at = None
        db.commit()
        
        # Convert to response schema
        admin_response = schemas.admin.AdminResponse.model_validate(admin)
        return {"message": "Admin login successful", "admin": admin_response}

@router.get("/recruiters")
def get_recruiters(db: Session = Depends(database.get_db)):
    return db.query(models.Recruiter).all()

@router.get("/candidates")
def get_candidates(db: Session = Depends(database.get_db)):
    return db.query(models.Candidate).all()

@router.get("/candidates/deleted")
def get_deleted_candidates(db: Session = Depends(database.get_db)):
    """Get all deleted candidates"""
    deleted_candidates = db.query(models.Candidate).filter(models.Candidate.is_deleted == True).all()
    return deleted_candidates

@router.put("/verify-recruiter/{recruiter_id}")
def verify_recruiter(recruiter_id: int, db: Session = Depends(database.get_db)):
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    recruiter.verified = True
    db.commit()
    return recruiter

@router.put("/unverify-recruiter/{recruiter_id}")
def unverify_recruiter(recruiter_id: int, db: Session = Depends(database.get_db)):
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    recruiter.verified = False
    db.commit()
    return recruiter

@router.get("/active-admins")
def get_active_admins(db: Session = Depends(database.get_db)):
    return db.query(models.Admin).filter(models.Admin.is_active == True).all()

@router.put("/deactivate-admin/{admin_id}")
def deactivate_admin(admin_id: int, db: Session = Depends(database.get_db)):
    admin = db.query(models.Admin).filter(models.Admin.id == admin_id).first()
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")
    admin.is_active = False
    db.commit()
    return admin

@router.put("/deactivate-user/{user_type}/{user_id}")
def deactivate_user(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Deactivate a user account (mark as inactive)"""
    try:
        print(f"Attempting to deactivate {user_type} with ID {user_id}")
        
        if user_type == "candidate":
            user = db.query(models.Candidate).filter(models.Candidate.id == user_id).first()
        elif user_type == "recruiter":
            user = db.query(models.Recruiter).filter(models.Recruiter.id == user_id).first()
        elif user_type == "admin":
            user = db.query(models.Admin).filter(models.Admin.id == user_id).first()
        else:
            raise HTTPException(status_code=400, detail="Invalid user type")
        
        if not user:
            print(f"User not found: {user_type} with ID {user_id}")
            raise HTTPException(status_code=404, detail="User not found")
        
        print(f"Found user: {user.name} ({user.email})")
        
        # Mark user as inactive
        if hasattr(user, 'is_active'):
            user.is_active = False
            print(f"Marked {user_type} as inactive")
        
        # For recruiters, also unverify them
        if user_type == "recruiter" and hasattr(user, 'verified'):
            user.verified = False
            print(f"Unverified {user_type}")
        
        db.commit()
        
        print(f"Successfully deactivated {user_type} {user.name}")
        return {"message": f"{user_type.capitalize()} account deactivated successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deactivating {user_type} with ID {user_id}: {str(e)}")
        print(f"Error type: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.put("/reactivate-user/{user_type}/{user_id}")
def reactivate_user(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Reactivate a previously deactivated user account"""
    try:
        print(f"Attempting to reactivate {user_type} with ID {user_id}")
        
        if user_type == "candidate":
            user = db.query(models.Candidate).filter(models.Candidate.id == user_id).first()
        elif user_type == "recruiter":
            user = db.query(models.Recruiter).filter(models.Recruiter.id == user_id).first()
        elif user_type == "admin":
            user = db.query(models.Admin).filter(models.Admin.id == user_id).first()
        else:
            raise HTTPException(status_code=400, detail="Invalid user type")
        
        if not user:
            print(f"User not found: {user_type} with ID {user_id}")
            raise HTTPException(status_code=404, detail="User not found")
        
        print(f"Found user: {user.name} ({user.email})")
        
        # Reactivate user
        if hasattr(user, 'is_active'):
            user.is_active = True
            print(f"Marked {user_type} as active")
        
        # For recruiters, also verify them
        if user_type == "recruiter" and hasattr(user, 'verified'):
            user.verified = True
            print(f"Verified {user_type}")
        
        # Clear soft delete flags
        if hasattr(user, 'is_deleted'):
            user.is_deleted = False
            if hasattr(user, 'deleted_at'):
                user.deleted_at = None
            print(f"Cleared deleted flag for {user_type}")
        
        db.commit()
        
        print(f"Successfully reactivated {user_type} {user.name}")
        return {"message": f"{user_type.capitalize()} account reactivated successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error reactivating {user_type} with ID {user_id}: {str(e)}")
        print(f"Error type: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.get("/test-db")
def test_database(db: Session = Depends(database.get_db)):
    """Test database connectivity and basic operations"""
    try:
        # Test basic query
        candidate_count = db.query(models.Candidate).count()
        recruiter_count = db.query(models.Recruiter).count()
        admin_count = db.query(models.Admin).count()
        
        return {
            "status": "Database connection successful",
            "candidate_count": candidate_count,
            "recruiter_count": recruiter_count,
            "admin_count": admin_count,
            "database_url": str(db.bind.url) if db.bind else "No database binding"
        }
    except Exception as e:
        print(f"Database test error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Database test failed: {str(e)}")

@router.put("/fix-deleted-users")
def fix_deleted_users(db: Session = Depends(database.get_db)):
    """Fix users where is_deleted=True but is_active is still True"""
    try:
        print("Fixing deleted users data...")
        
        # Fix candidates
        candidates_to_fix = db.query(models.Candidate).filter(
            models.Candidate.is_deleted == True,
            models.Candidate.is_active == True
        ).all()
        
        for candidate in candidates_to_fix:
            candidate.is_active = False
            print(f"Fixed candidate {candidate.name}: set is_active=False")
        
        # Fix recruiters
        recruiters_to_fix = db.query(models.Recruiter).filter(
            models.Recruiter.is_deleted == True,
            models.Recruiter.is_active == True
        ).all()
        
        for recruiter in recruiters_to_fix:
            recruiter.is_active = False
            print(f"Fixed recruiter {recruiter.name}: set is_active=False")
        
        # Fix admins
        admins_to_fix = db.query(models.Admin).filter(
            models.Admin.is_deleted == True,
            models.Admin.is_active == True
        ).all()
        
        for admin in admins_to_fix:
            admin.is_active = False
            print(f"Fixed admin {admin.name}: set is_active=False")
        
        db.commit()
        
        fixed_count = len(candidates_to_fix) + len(recruiters_to_fix) + len(admins_to_fix)
        print(f"Fixed {fixed_count} users total")
        
        return {"message": f"Fixed {fixed_count} deleted users", "fixed": {
            "candidates": len(candidates_to_fix),
            "recruiters": len(recruiters_to_fix),
            "admins": len(admins_to_fix)
        }}
        
    except Exception as e:
        print(f"Error fixing deleted users: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error fixing deleted users: {str(e)}")

@router.delete("/manual-delete-user/{user_type}/{user_id}")
def manual_delete_user(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Manually delete a user account and all related records (no archive)"""
    try:
        print(f"Attempting to manually delete {user_type} with ID {user_id}")
        
        if user_type == "candidate":
            user = db.query(models.Candidate).filter(models.Candidate.id == user_id).first()
        elif user_type == "recruiter":
            user = db.query(models.Recruiter).filter(models.Recruiter.id == user_id).first()
        elif user_type == "admin":
            user = db.query(models.Admin).filter(models.Admin.id == user_id).first()
        else:
            raise HTTPException(status_code=400, detail="Invalid user type")
        
        if not user:
            print(f"User not found: {user_type} with ID {user_id}")
            raise HTTPException(status_code=404, detail="User not found")
        
        print(f"Found user: {user.name} ({user.email})")
        
        # Delete all related records first (in correct order)
        if user_type == "candidate":
            print("Deleting related records for candidate...")
            
            # Step 1: Delete job applications
            applications = db.query(models.JobApplication).filter(models.JobApplication.candidate_id == user_id).all()
            for app in applications:
                db.delete(app)
            print(f"Deleted {len(applications)} job applications")
            
            # Step 2: Delete candidate views
            views = db.query(models.CandidateView).filter(models.CandidateView.candidate_id == user_id).all()
            for view in views:
                db.delete(view)
            print(f"Deleted {len(views)} candidate views")
            
            # Step 3: Delete shortlist entries
            shortlists = db.query(models.Shortlist).filter(models.Shortlist.candidate_id == user_id).all()
            for shortlist in shortlists:
                db.delete(shortlist)
            print(f"Deleted {len(shortlists)} shortlist entries")
            
            print("All related records deleted successfully")
        
        elif user_type == "recruiter":
            print("Deleting related records for recruiter...")
            
            # Step 1: Delete recruiter's jobs
            jobs = db.query(models.Job).filter(models.Job.recruiter_id == user_id).all()
            for job in jobs:
                db.delete(job)
            print(f"Deleted {len(jobs)} jobs")
            
            # Step 2: Delete recruiter's subscriptions
            subscriptions = db.query(models.Subscription).filter(models.Subscription.recruiter_id == user_id).all()
            for sub in subscriptions:
                db.delete(sub)
            print(f"Deleted {len(subscriptions)} subscriptions")
            
            # Step 3: Delete candidate views
            views = db.query(models.CandidateView).filter(models.CandidateView.recruiter_id == user_id).all()
            for view in views:
                db.delete(view)
            print(f"Deleted {len(views)} candidate views")
            
            # Step 4: Delete shortlist entries
            shortlists = db.query(models.Shortlist).filter(models.Shortlist.recruiter_id == user_id).all()
            for shortlist in shortlists:
                db.delete(shortlist)
            print(f"Deleted {len(shortlists)} shortlist entries")
            
            print("All related records deleted successfully")
        
        # Now delete the user completely
        print(f"Deleting {user_type} {user.name}...")
        db.delete(user)
        db.commit()
        
        print(f"Successfully manually deleted {user_type} {user.name}")
        return {"message": f"{user_type.capitalize()} account completely removed from database", "deleted_records": {
            "applications": len(applications) if user_type == "candidate" else 0,
            "views": len(views) if user_type == "candidate" else 0,
            "shortlists": len(shortlists) if user_type == "candidate" else 0
        }}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error manually deleting {user_type} with ID {user_id}: {str(e)}")
        print(f"Error type: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.delete("/hard-delete-user/{user_type}/{user_id}")
def hard_delete_user(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Hard delete a user account (archive data first, then completely remove)"""
    try:
        print(f"Attempting to hard delete {user_type} with ID {user_id}")
        
        if user_type == "candidate":
            user = db.query(models.Candidate).filter(models.Candidate.id == user_id).first()
        elif user_type == "recruiter":
            user = db.query(models.Recruiter).filter(models.Recruiter.id == user_id).first()
        elif user_type == "admin":
            user = db.query(models.Admin).filter(models.Admin.id == user_id).first()
        else:
            raise HTTPException(status_code=400, detail="Invalid user type")
        
        if not user:
            print(f"User not found: {user_type} with ID {user_id}")
            raise HTTPException(status_code=404, detail="User not found")
        
        print(f"Found user: {user.name} ({user.email})")
        
        # Archive the data first (for candidates)
        if user_type == "candidate":
            # Create archive record
            archive_data = {
                "original_id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": user.phone,
                "language": user.language,
                "address": user.address,
                "cv": user.cv,
                "video": user.video,
                "subtitle": user.subtitle,
                "masked_name": user.masked_name,
                "masked_email": user.masked_email,
                "masked_phone": user.masked_phone,
                "skills": user.skills,
                "archived_by": "admin",
                "archive_reason": "hard_delete_requested"
            }
            
            archived_candidate = models.CandidateArchive(**archive_data)
            db.add(archived_candidate)
            print(f"Archived candidate data: {user.name}")
        
        # Delete all related records first
        if user_type == "candidate":
            # Delete job applications
            applications = db.query(models.JobApplication).filter(models.JobApplication.candidate_id == user_id).all()
            for app in applications:
                db.delete(app)
            print(f"Deleted {len(applications)} job applications")
            
            # Delete candidate views
            views = db.query(models.CandidateView).filter(models.CandidateView.candidate_id == user_id).all()
            for view in views:
                db.delete(view)
            print(f"Deleted {len(views)} candidate views")
            
            # Delete shortlist entries
            shortlists = db.query(models.Shortlist).filter(models.Shortlist.candidate_id == user_id).all()
            for shortlist in shortlists:
                db.delete(shortlist)
            print(f"Deleted {len(shortlists)} shortlist entries")
        
        elif user_type == "recruiter":
            # Delete recruiter's jobs
            jobs = db.query(models.Job).filter(models.Job.recruiter_id == user_id).all()
            for job in jobs:
                db.delete(job)
            print(f"Deleted {len(jobs)} jobs")
            
            # Delete recruiter's subscriptions
            subscriptions = db.query(models.Subscription).filter(models.Subscription.recruiter_id == user_id).all()
            for sub in subscriptions:
                db.delete(sub)
            print(f"Deleted {len(subscriptions)} subscriptions")
            
            # Delete candidate views
            views = db.query(models.CandidateView).filter(models.CandidateView.recruiter_id == user_id).all()
            for view in views:
                db.delete(view)
            print(f"Deleted {len(views)} candidate views")
            
            # Delete shortlist entries
            shortlists = db.query(models.Shortlist).filter(models.Shortlist.recruiter_id == user_id).all()
            for shortlist in shortlists:
                db.delete(shortlist)
            print(f"Deleted {len(shortlists)} shortlist entries")
        
        # Now delete the user completely
        db.delete(user)
        db.commit()
        
        print(f"Successfully hard deleted {user_type} {user.name}")
        return {"message": f"{user_type.capitalize()} account completely removed from database (data archived)"}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error hard deleting {user_type} with ID {user_id}: {str(e)}")
        print(f"Error type: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.delete("/terminate-user/{user_type}/{user_id}")
def terminate_user(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Soft delete a user account (mark as deleted instead of hard delete)"""
    try:
        print(f"Attempting to soft delete {user_type} with ID {user_id}")
        
        if user_type == "candidate":
            user = db.query(models.Candidate).filter(models.Candidate.id == user_id).first()
        elif user_type == "recruiter":
            user = db.query(models.Recruiter).filter(models.Recruiter.id == user_id).first()
        elif user_type == "admin":
            user = db.query(models.Admin).filter(models.Admin.id == user_id).first()
        else:
            raise HTTPException(status_code=400, detail="Invalid user type")
        
        if not user:
            print(f"User not found: {user_type} with ID {user_id}")
            raise HTTPException(status_code=404, detail="User not found")
        
        print(f"Found user: {user.name} ({user.email})")
        
        # Soft delete by marking as deleted and setting timestamp
        if hasattr(user, 'is_deleted'):
            print(f"Setting is_deleted from {user.is_deleted} to True")
            user.is_deleted = True
            if hasattr(user, 'deleted_at'):
                user.deleted_at = datetime.utcnow()
                print(f"Set deleted_at to {user.deleted_at}")
            print(f"Marked {user_type} as deleted")
        
        # Also mark as inactive for proper filtering
        if hasattr(user, 'is_active'):
            print(f"Setting is_active from {user.is_active} to False")
            user.is_active = False
            print(f"Marked {user_type} as inactive")
        
        # Debug: Print the values before commit
        print(f"Before commit - is_deleted: {user.is_deleted}, is_active: {user.is_active}")
        
        # Force the update by explicitly setting the values
        if hasattr(user, 'is_deleted'):
            user.is_deleted = True
        if hasattr(user, 'is_active'):
            user.is_active = False
        
        print(f"After explicit setting - is_deleted: {user.is_deleted}, is_active: {user.is_active}")
        
        db.commit()
        
        # Debug: Refresh and check values after commit
        db.refresh(user)
        print(f"After commit - is_deleted: {user.is_deleted}, is_active: {user.is_active}")
        
        print(f"Successfully soft deleted {user_type} {user.name}")
        return {"message": f"{user_type.capitalize()} account terminated successfully (soft delete)"}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error terminating {user_type} with ID {user_id}: {str(e)}")
        print(f"Error type: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.get("/active-admins")
def get_active_admins(db: Session = Depends(database.get_db)):
    """Get all active admins"""
    admins = db.query(models.Admin).filter(models.Admin.is_active == True).all()
    return admins

@router.get("/candidates")
def get_all_candidates(db: Session = Depends(database.get_db), include_deleted: bool = False):
    """Get all candidates (active by default, or all if include_deleted=True)"""
    query = db.query(models.Candidate)
    
    if not include_deleted:
        # Filter out deleted and inactive candidates
        query = query.filter(models.Candidate.is_deleted == False)
        query = query.filter(models.Candidate.is_active == True)
        print("Filtering out deleted and inactive candidates")
    else:
        print("Including all candidates (including deleted)")
    
    candidates = query.all()
    print(f"Found {len(candidates)} candidates")
    return candidates

@router.get("/recruiters")
def get_all_recruiters(db: Session = Depends(database.get_db), include_deleted: bool = False):
    """Get all recruiters (active by default, or all if include_deleted=True)"""
    query = db.query(models.Recruiter)
    
    if not include_deleted:
        # Filter out deleted and inactive recruiters
        if hasattr(models.Recruiter, 'is_deleted'):
            query = query.filter(models.Recruiter.is_deleted == False)
        if hasattr(models.Recruiter, 'is_active'):
            query = query.filter(models.Recruiter.is_active == True)
    
    recruiters = query.all()
    return recruiters

# Subscription Management Endpoints
@router.get("/subscriptions")
def get_all_subscriptions(db: Session = Depends(database.get_db)):
    """Get all subscriptions (admin only)"""
    print("🔍 Admin subscriptions endpoint called")
    
    # Get total counts for debugging
    total_subscriptions = db.query(models.Subscription).count()
    total_plans = db.query(models.SubscriptionPlan).count()
    total_recruiters = db.query(models.Recruiter).count()
    
    print(f"📊 Database counts: Subscriptions={total_subscriptions}, Plans={total_plans}, Recruiters={total_recruiters}")
    
    subscriptions = db.query(models.Subscription).all()
    print(f"📋 Found {len(subscriptions)} subscriptions")
    
    result = []
    for sub in subscriptions:
        print(f"🔍 Processing subscription {sub.id}")
        
        # Get plan information
        plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == sub.plan_id).first()
        if not plan:
            print(f"⚠️ Plan not found for subscription {sub.id}")
            continue  # Skip if plan not found
            
        # Create subscription data manually
        subscription_data = {
            "id": sub.id,
            "recruiter_id": sub.recruiter_id,
            "plan_id": sub.plan_id,
            "payment_status": sub.payment_status,
            "payment_method": sub.payment_method,
            "transaction_id": sub.transaction_id,
            "upi_id": sub.upi_id,
            "start_date": sub.start_date,
            "end_date": sub.end_date,
            "is_active": sub.is_active,
            "candidates_viewed": sub.candidates_viewed,
            "plan": {
                "id": plan.id,
                "name": plan.name,
                "description": plan.description,
                "price": plan.price,
                "candidate_limit": plan.candidate_limit,
                "duration_days": plan.duration_days,
                "is_active": plan.is_active,
                "created_at": plan.created_at
            }
        }
        
        # Get recruiter information
        recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == sub.recruiter_id).first()
        if recruiter:
            subscription_data["recruiter"] = {
                "id": recruiter.id,
                "name": recruiter.name,
                "email": recruiter.email,
                "address": recruiter.address,
                "company_name": recruiter.company_name
            }
            print(f"✅ Added recruiter {recruiter.name} to subscription {sub.id}")
        else:
            print(f"⚠️ Recruiter not found for subscription {sub.id}")
            
        result.append(subscription_data)
    
    print(f"🎯 Returning {len(result)} processed subscriptions")
    return result

@router.post("/create-sample-subscriptions")
def create_sample_subscriptions(db: Session = Depends(database.get_db)):
    """Create sample subscriptions for testing (Admin only)"""
    try:
        print("🔧 Creating sample subscriptions...")
        
        # Check if subscriptions already exist
        existing_subs = db.query(models.Subscription).count()
        if existing_subs > 0:
            print(f"⚠️ {existing_subs} subscriptions already exist, skipping creation")
            return {"message": f"{existing_subs} subscriptions already exist"}
        
        # Get first recruiter and plan
        recruiter = db.query(models.Recruiter).first()
        plan = db.query(models.SubscriptionPlan).first()
        
        if not recruiter:
            return {"message": "No recruiters found. Please create a recruiter first."}
        
        if not plan:
            return {"message": "No subscription plans found. Please create plans first."}
        
        # Create sample subscription
        subscription = models.Subscription(
            recruiter_id=recruiter.id,
            plan_id=plan.id,
            payment_status="completed",
            payment_method="upi",
            transaction_id="SAMPLE_TXN_001",
            upi_id="sample@upi",
            start_date=datetime.utcnow(),
            end_date=datetime.utcnow() + timedelta(days=30),
            is_active=True,
            candidates_viewed=0
        )
        
        db.add(subscription)
        db.commit()
        
        print(f"✅ Created sample subscription for recruiter {recruiter.name} with plan {plan.name}")
        
        return {
            "message": "Successfully created sample subscription",
            "subscription": {
                "id": subscription.id,
                "recruiter": recruiter.name,
                "plan": plan.name,
                "status": "completed"
            }
        }
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error creating sample subscription: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error creating sample subscription: {str(e)}")

@router.get("/subscriptions/{subscription_id}")
def get_subscription_by_id(subscription_id: int, db: Session = Depends(database.get_db)):
    """Get specific subscription by ID (admin only)"""
    subscription = db.query(models.Subscription).filter(models.Subscription.id == subscription_id).first()
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    # Get plan information
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == subscription.plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
        
    # Create subscription data manually
    subscription_data = {
        "id": subscription.id,
        "recruiter_id": subscription.recruiter_id,
        "plan_id": subscription.plan_id,
        "payment_status": subscription.payment_status,
        "payment_method": subscription.payment_method,
        "transaction_id": subscription.transaction_id,
        "upi_id": subscription.upi_id,
        "start_date": subscription.start_date,
        "end_date": subscription.end_date,
        "is_active": subscription.is_active,
        "candidates_viewed": subscription.candidates_viewed,
        "plan": {
            "id": plan.id,
            "name": plan.name,
            "description": plan.description,
            "price": plan.price,
            "candidate_limit": plan.candidate_limit,
            "duration_days": plan.duration_days,
            "is_active": plan.is_active,
            "created_at": plan.created_at
        }
    }
    
    # Get recruiter information
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == subscription.recruiter_id).first()
    if recruiter:
        subscription_data["recruiter"] = {
            "id": recruiter.id,
            "name": recruiter.name,
            "email": recruiter.email,
            "address": recruiter.address,
            "company_name": recruiter.company_name
        }
    return subscription_data

@router.put("/subscriptions/{subscription_id}")
def update_subscription(
    subscription_id: int, 
    payload: subscription_schemas.SubscriptionUpdate,
    db: Session = Depends(database.get_db)
):
    """Update subscription (admin only)"""
    subscription = db.query(models.Subscription).filter(models.Subscription.id == subscription_id).first()
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    # Update fields
    if payload.plan_id is not None:
        subscription.plan_id = payload.plan_id
    if payload.payment_status is not None:
        subscription.payment_status = payload.payment_status
    if payload.is_active is not None:
        subscription.is_active = payload.is_active
    if payload.end_date is not None:
        subscription.end_date = payload.end_date
    if payload.candidates_viewed is not None:
        subscription.candidates_viewed = payload.candidates_viewed
    
    db.commit()
    db.refresh(subscription)
    
    # Get plan information
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == subscription.plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
        
    # Create subscription data manually
    subscription_data = {
        "id": subscription.id,
        "recruiter_id": subscription.recruiter_id,
        "plan_id": subscription.plan_id,
        "payment_status": subscription.payment_status,
        "payment_method": subscription.payment_method,
        "transaction_id": subscription.transaction_id,
        "upi_id": subscription.upi_id,
        "start_date": subscription.start_date,
        "end_date": subscription.end_date,
        "is_active": subscription.is_active,
        "candidates_viewed": subscription.candidates_viewed,
        "plan": {
            "id": plan.id,
            "name": plan.name,
            "description": plan.description,
            "price": plan.price,
            "candidate_limit": plan.candidate_limit,
            "duration_days": plan.duration_days,
            "is_active": plan.is_active,
            "created_at": plan.created_at
        }
    }
    
    # Get recruiter information
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == subscription.recruiter_id).first()
    if recruiter:
        subscription_data["recruiter"] = {
            "id": recruiter.id,
            "name": recruiter.name,
            "email": recruiter.email,
            "address": recruiter.address,
            "company_name": recruiter.company_name
        }
    return subscription_data

@router.delete("/subscriptions/{subscription_id}")
def delete_subscription(subscription_id: int, db: Session = Depends(database.get_db)):
    """Delete subscription (admin only)"""
    subscription = db.query(models.Subscription).filter(models.Subscription.id == subscription_id).first()
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    db.delete(subscription)
    db.commit()
    return {"message": "Subscription deleted successfully"}

@router.post("/subscriptions/{subscription_id}/confirm-payment")
def confirm_subscription_payment(subscription_id: int, db: Session = Depends(database.get_db)):
    """Confirm payment for a subscription (admin only)"""
    subscription = db.query(models.Subscription).filter(models.Subscription.id == subscription_id).first()
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    subscription.payment_status = "completed"
    subscription.is_active = True
    db.commit()
    
    # Get plan information
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == subscription.plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
        
    # Create subscription data manually
    subscription_data = {
        "id": subscription.id,
        "recruiter_id": subscription.recruiter_id,
        "plan_id": subscription.plan_id,
        "payment_status": subscription.payment_status,
        "payment_method": subscription.payment_method,
        "transaction_id": subscription.transaction_id,
        "upi_id": subscription.upi_id,
        "start_date": subscription.start_date,
        "end_date": subscription.end_date,
        "is_active": subscription.is_active,
        "candidates_viewed": subscription.candidates_viewed,
        "plan": {
            "id": plan.id,
            "name": plan.name,
            "description": plan.description,
            "price": plan.price,
            "candidate_limit": plan.candidate_limit,
            "duration_days": plan.duration_days,
            "is_active": plan.is_active,
            "created_at": plan.created_at
        }
    }
    
    # Get recruiter information
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == subscription.recruiter_id).first()
    if recruiter:
        subscription_data["recruiter"] = {
            "id": recruiter.id,
            "name": recruiter.name,
            "email": recruiter.email,
            "address": recruiter.address,
            "company_name": recruiter.company_name
        }
    return subscription_data

@router.get("/subscriptions/recruiter/{recruiter_id}")
def get_recruiter_subscriptions(recruiter_id: int, db: Session = Depends(database.get_db)):
    """Get all subscriptions for a specific recruiter (admin only)"""
    subscriptions = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == recruiter_id
    ).all()
    result = []
    for sub in subscriptions:
        # Get plan information
        plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == sub.plan_id).first()
        if not plan:
            continue  # Skip if plan not found
            
        # Create subscription data manually
        subscription_data = {
            "id": sub.id,
            "recruiter_id": sub.recruiter_id,
            "plan_id": sub.plan_id,
            "payment_status": sub.payment_status,
            "payment_method": sub.payment_method,
            "transaction_id": sub.transaction_id,
            "upi_id": sub.upi_id,
            "start_date": sub.start_date,
            "end_date": sub.end_date,
            "is_active": sub.is_active,
            "candidates_viewed": sub.candidates_viewed,
            "plan": {
                "id": plan.id,
                "name": plan.name,
                "description": plan.description,
                "price": plan.price,
                "candidate_limit": plan.candidate_limit,
                "duration_days": plan.duration_days,
                "is_active": plan.is_active,
                "created_at": plan.created_at
            }
        }
        
        # Get recruiter information
        recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == sub.recruiter_id).first()
        if recruiter:
            subscription_data["recruiter"] = {
                "id": recruiter.id,
                "name": recruiter.name,
                "email": recruiter.email,
                "address": recruiter.address,
                "company_name": recruiter.company_name
            }
        result.append(subscription_data)
    return result