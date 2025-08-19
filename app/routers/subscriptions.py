from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import uuid
from ..database import get_db
from .. import models
from ..schemas import subscription as subscription_schemas
from .notifications import create_notification

router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])

# Available subscription plans
SUBSCRIPTION_PLANS = {
    "trial": {
        "name": "Trial Plan",
        "candidate_limit": 5,
        "price": 0,
        "description": "Free trial with access to latest 5 candidates",
        "features": ["Access to latest 5 candidates", "Basic job posting", "7 days trial"],
        "duration_days": 7
    },
    "basic": {
        "name": "Basic Plan",
        "candidate_limit": 50,
        "price": 999,
        "description": "Perfect for small businesses",
        "features": ["Access to 50 candidates", "Unlimited job postings", "Email support", "30 days validity"],
        "duration_days": 30
    },
    "premium": {
        "name": "Premium Plan",
        "candidate_limit": 200,
        "price": 2499,
        "description": "Best for growing companies",
        "features": ["Access to 200 candidates", "Unlimited job postings", "Priority support", "Advanced analytics", "60 days validity"],
        "duration_days": 60
    },
    "enterprise": {
        "name": "Enterprise Plan",
        "candidate_limit": 1000,
        "price": 4999,
        "description": "For large organizations",
        "features": ["Access to 1000 candidates", "Unlimited job postings", "24/7 support", "Custom integrations", "90 days validity"],
        "duration_days": 90
    }
}

@router.get("/plans")
def get_subscription_plans():
    """Get all available subscription plans"""
    return SUBSCRIPTION_PLANS

@router.get("/plans/{plan_name}")
def get_subscription_plan(plan_name: str):
    """Get specific subscription plan details"""
    if plan_name not in SUBSCRIPTION_PLANS:
        raise HTTPException(status_code=404, detail="Plan not found")
    return SUBSCRIPTION_PLANS[plan_name]

@router.post("/create")
def create_subscription(
    payload: subscription_schemas.SubscriptionCreate,
    db: Session = Depends(get_db)
):
    """Create a new subscription for a recruiter"""
    # Check if recruiter exists
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == payload.recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    # Check if plan exists
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == payload.plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    # Deactivate any existing active subscription
    existing_subscription = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == payload.recruiter_id,
        models.Subscription.is_active == True
    ).first()
    
    if existing_subscription:
        existing_subscription.is_active = False
        db.commit()
    
    # Create new subscription
    end_date = datetime.utcnow() + timedelta(days=plan.duration_days)
    
    subscription = models.Subscription(
        recruiter_id=payload.recruiter_id,
        plan_id=payload.plan_id,
        end_date=end_date,
        payment_method=payload.payment_method,
        upi_id=payload.upi_id,
        transaction_id=str(uuid.uuid4()) if plan.price > 0 else None,
        payment_status="completed" if plan.price == 0 else "pending",
        candidates_viewed=0
    )
    
    db.add(subscription)
    db.commit()
    db.refresh(subscription)
    
    # Create notification for admins
    try:
        # Get all admins and master admins
        admins = db.query(models.Admin).filter(models.Admin.is_active == True).all()
        master_admins = db.query(models.MasterAdmin).all()
        
        # Notify regular admins
        for admin in admins:
            create_notification(
                db=db,
                user_id=admin.id,
                user_type="admin",
                title="New Subscription Created",
                message=f"Recruiter {recruiter.name} has created a new subscription",
                notification_type="subscription",
                related_id=subscription.id
            )
        
        # Notify master admins
        for master_admin in master_admins:
            create_notification(
                db=db,
                user_id=master_admin.id,
                user_type="master_admin",
                title="New Subscription Created",
                message=f"Recruiter {recruiter.name} has created a new subscription",
                notification_type="subscription",
                related_id=subscription.id
            )
    except Exception as e:
        print(f"Failed to create subscription notifications: {e}")
    
    return {
        "message": "Subscription created successfully",
        "subscription_id": subscription.id,
        "plan_name": plan.name,
        "candidate_limit": plan.candidate_limit,
        "price": plan.price,
        "end_date": subscription.end_date,
        "payment_status": subscription.payment_status
    }

@router.post("/payment")
def process_payment(
    payload: subscription_schemas.PaymentRequest,
    db: Session = Depends(get_db)
):
    """Process payment for a subscription"""
    # Check if recruiter exists
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == payload.recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    # Check if plan exists
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == payload.plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    # Create or update subscription
    existing_subscription = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == payload.recruiter_id,
        models.Subscription.is_active == True
    ).first()
    
    if existing_subscription:
        # Update existing subscription
        existing_subscription.plan_id = payload.plan_id
        existing_subscription.end_date = datetime.utcnow() + timedelta(days=plan.duration_days)
        existing_subscription.payment_status = "pending"
        existing_subscription.transaction_id = str(uuid.uuid4())
        existing_subscription.candidates_viewed = 0
        subscription = existing_subscription
    else:
        # Create new subscription
        subscription = models.Subscription(
            recruiter_id=payload.recruiter_id,
            plan_id=payload.plan_id,
            end_date=datetime.utcnow() + timedelta(days=plan.duration_days),
            payment_method="upi",
            upi_id=payload.upi_id,
            transaction_id=str(uuid.uuid4()),
            payment_status="pending",
            candidates_viewed=0
        )
        db.add(subscription)
    
    db.commit()
    db.refresh(subscription)
    
    return {
        "success": True,
        "message": "Payment processed successfully",
        "transaction_id": subscription.transaction_id,
        "subscription_id": subscription.id,
        "amount": plan.price,
        "plan_name": plan.name,
        "payment_instructions": f"Please pay ₹{plan.price} to {payload.upi_id} and mention transaction ID: {subscription.transaction_id}"
    }

@router.post("/confirm-payment/{subscription_id}")
def confirm_payment(
    subscription_id: int,
    db: Session = Depends(get_db)
):
    """Confirm payment for a subscription"""
    subscription = db.query(models.Subscription).filter(models.Subscription.id == subscription_id).first()
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    subscription.payment_status = "completed"
    subscription.is_active = True
    db.commit()
    
    # Create notification for admins about payment verification
    try:
        recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == subscription.recruiter_id).first()
        
        # Get all admins and master admins
        admins = db.query(models.Admin).filter(models.Admin.is_active == True).all()
        master_admins = db.query(models.MasterAdmin).all()
        
        # Notify regular admins
        for admin in admins:
            create_notification(
                db=db,
                user_id=admin.id,
                user_type="admin",
                title="Payment Verified",
                message=f"Payment verified for {recruiter.name}'s subscription",
                notification_type="payment",
                related_id=subscription.id
            )
        
        # Notify master admins
        for master_admin in master_admins:
            create_notification(
                db=db,
                user_id=master_admin.id,
                user_type="master_admin",
                title="Payment Verified",
                message=f"Payment verified for {recruiter.name}'s subscription",
                notification_type="payment",
                related_id=subscription.id
            )
    except Exception as e:
        print(f"Failed to create payment verification notifications: {e}")
    
    return {
        "success": True,
        "message": "Payment confirmed successfully",
        "subscription_id": subscription.id
    }

@router.get("/recruiter/{recruiter_id}/status")
def get_recruiter_subscription_status(
    recruiter_id: int,
    db: Session = Depends(get_db)
):
    """Get subscription status for a recruiter"""
    active_subscription = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == recruiter_id,
        models.Subscription.is_active == True,
        models.Subscription.payment_status == "completed"
    ).first()
    
    if not active_subscription:
        return {
            "has_active_subscription": False,
            "current_plan": None,
            "candidate_limit": None,
            "candidates_viewed": 0,
            "remaining_candidates": None,
            "subscription_end_date": None
        }
    
    return {
        "has_active_subscription": True,
        "current_plan": active_subscription.plan.name,
        "candidate_limit": active_subscription.plan.candidate_limit,
        "candidates_viewed": active_subscription.candidates_viewed,
        "remaining_candidates": active_subscription.plan.candidate_limit - active_subscription.candidates_viewed,
        "subscription_end_date": active_subscription.end_date
    }

@router.get("/admin/all")
def get_all_subscriptions_admin(db: Session = Depends(get_db)):
    """Get all subscriptions (admin only)"""
    subscriptions = db.query(models.Subscription).all()
    return [subscription_schemas.SubscriptionResponse.from_orm(sub) for sub in subscriptions]

@router.get("/admin/recruiter/{recruiter_id}")
def get_recruiter_subscriptions_admin(
    recruiter_id: int,
    db: Session = Depends(get_db)
):
    """Get all subscriptions for a specific recruiter (admin only)"""
    subscriptions = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == recruiter_id
    ).all()
    return [subscription_schemas.SubscriptionResponse.from_orm(sub) for sub in subscriptions]