from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import uuid
import razorpay
from ..database import get_db
from .. import models
from ..schemas import subscription as subscription_schemas

# Initialize Razorpay client - temporarily disabled for testing
# razorpay_client = razorpay.Client(auth=("rzp_test_9pW5nP82d6jtnl", "YOUR_SECRET_KEY"))

router = APIRouter(prefix="/subscription-plans", tags=["subscription-plans"])

@router.post("/create")
def create_subscription_plan(
    plan: subscription_schemas.SubscriptionPlanCreate,
    db: Session = Depends(get_db)
):
    """Create a new subscription plan (Admin only)"""
    try:
        new_plan = models.SubscriptionPlan(
            name=plan.name,
            description=plan.description,
            price=plan.price,
            candidate_limit=plan.candidate_limit,
            duration_days=plan.duration_days,
            is_active=plan.is_active,
            created_by=1  # Default admin ID, you can get from session
        )
        db.add(new_plan)
        db.commit()
        db.refresh(new_plan)
        return subscription_schemas.SubscriptionPlanResponse.from_orm(new_plan)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating plan: {str(e)}")

@router.get("/all")
def get_all_subscription_plans(db: Session = Depends(get_db)):
    """Get all subscription plans"""
    print("🔍 Subscription plans endpoint called")
    
    # Test direct SQL query first
    try:
        result = db.execute("SELECT COUNT(*) as total FROM subscription_plans")
        total_count = result.fetchone()[0]
        print(f"🔍 Direct SQL count: {total_count}")
        
        result = db.execute("SELECT id, name, is_active FROM subscription_plans")
        all_plans_sql = result.fetchall()
        print(f"🔍 Direct SQL plans: {all_plans_sql}")
        
        # Test getting specific plans by ID
        result = db.execute("SELECT id, name, is_active FROM subscription_plans WHERE id = 3")
        plan_3 = result.fetchone()
        print(f"🔍 Plan ID 3: {plan_3}")
        
        result = db.execute("SELECT id, name, is_active FROM subscription_plans WHERE id = 5")
        plan_5 = result.fetchone()
        print(f"🔍 Plan ID 5: {plan_5}")
    except Exception as e:
        print(f"❌ Direct SQL error: {e}")
    
    total_plans = db.query(models.SubscriptionPlan).count()
    active_plans = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.is_active == True).count()
    
    print(f"📊 Database counts: Total Plans={total_plans}, Active Plans={active_plans}")
    
    plans = db.query(models.SubscriptionPlan).all()
    print(f"📋 Found {len(plans)} total subscription plans")
    
    # Debug: Print all plans with their details
    for i, plan in enumerate(plans):
        print(f"  Plan {i+1}: ID={plan.id}, Name='{plan.name}', Active={plan.is_active} (type: {type(plan.is_active)}), Price={plan.price}")
        print(f"    Raw is_active value: {plan.is_active}")
        print(f"    Boolean conversion: {bool(plan.is_active)}")
    
    # Test getting plans individually
    try:
        plan_3 = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == 3).first()
        print(f"🔍 ORM Plan ID 3: {plan_3}")
        if plan_3:
            print(f"    Name: {plan_3.name}, Active: {plan_3.is_active}")
        
        plan_5 = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == 5).first()
        print(f"🔍 ORM Plan ID 5: {plan_5}")
        if plan_5:
            print(f"    Name: {plan_5.name}, Active: {plan_5.is_active}")
        
        # Test using raw SQL to get all plans
        result = db.execute("SELECT * FROM subscription_plans")
        raw_plans = result.fetchall()
        print(f"🔍 Raw SQL all plans: {len(raw_plans)} plans found")
        for plan in raw_plans:
            print(f"    Raw: {plan}")
    except Exception as e:
        print(f"❌ Individual plan query error: {e}")
    
    active_plans = [p for p in plans if p.is_active]
    inactive_plans = [p for p in plans if not p.is_active]
    
    print(f"📋 Active plans: {len(active_plans)}")
    for plan in active_plans:
        print(f"  ✅ {plan.name} (ID: {plan.id}) - ₹{plan.price} - {plan.candidate_limit} candidates")
    
    print(f"📋 Inactive plans: {len(inactive_plans)}")
    for plan in inactive_plans:
        print(f"  ❌ {plan.name} (ID: {plan.id}) - ₹{plan.price} - {plan.candidate_limit} candidates")
    
    result = [subscription_schemas.SubscriptionPlanResponse.from_orm(plan) for plan in plans]
    print(f"🎯 Returning {len(result)} subscription plans (all)")
    print(f"🎯 Result data: {result}")
    return result

@router.get("/{plan_id}")
def get_subscription_plan(plan_id: int, db: Session = Depends(get_db)):
    """Get a specific subscription plan"""
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
    return subscription_schemas.SubscriptionPlanResponse.from_orm(plan)

@router.put("/{plan_id}")
def update_subscription_plan(
    plan_id: int,
    plan_update: subscription_schemas.SubscriptionPlanUpdate,
    db: Session = Depends(get_db)
):
    """Update a subscription plan (Admin only)"""
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
    
    # Update fields
    if plan_update.name is not None:
        plan.name = plan_update.name
    if plan_update.description is not None:
        plan.description = plan_update.description
    if plan_update.price is not None:
        plan.price = plan_update.price
    if plan_update.candidate_limit is not None:
        plan.candidate_limit = plan_update.candidate_limit
    if plan_update.duration_days is not None:
        plan.duration_days = plan_update.duration_days
    if plan_update.is_active is not None:
        plan.is_active = plan_update.is_active
    
    db.commit()
    db.refresh(plan)
    return subscription_schemas.SubscriptionPlanResponse.from_orm(plan)

@router.delete("/{plan_id}")
def delete_subscription_plan(plan_id: int, db: Session = Depends(get_db)):
    """Delete a subscription plan (Admin only)"""
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
    
    db.delete(plan)
    db.commit()
    return {"message": "Subscription plan deleted successfully"}

@router.post("/create-sample-data")
def create_sample_subscription_plans(db: Session = Depends(get_db)):
    """Create sample subscription plans for testing (Admin only)"""
    try:
        print("🔧 Creating sample subscription plans...")
        
        # Check if plans already exist
        existing_plans = db.query(models.SubscriptionPlan).count()
        if existing_plans > 0:
            print(f"⚠️ {existing_plans} subscription plans already exist, skipping creation")
            return {"message": f"{existing_plans} subscription plans already exist"}
        
        # Create sample plans
        sample_plans = [
            {
                "name": "Basic Plan",
                "description": "Perfect for small companies starting with recruitment",
                "price": 999,
                "candidate_limit": 50,
                "duration_days": 30,
                "is_active": True
            },
            {
                "name": "Professional Plan", 
                "description": "Ideal for growing recruitment agencies",
                "price": 2499,
                "candidate_limit": 200,
                "duration_days": 30,
                "is_active": True
            },
            {
                "name": "Enterprise Plan",
                "description": "For large organizations with unlimited needs",
                "price": 4999,
                "candidate_limit": 1000,
                "duration_days": 30,
                "is_active": True
            }
        ]
        
        created_plans = []
        for plan_data in sample_plans:
            plan = models.SubscriptionPlan(
                name=plan_data["name"],
                description=plan_data["description"],
                price=plan_data["price"],
                candidate_limit=plan_data["candidate_limit"],
                duration_days=plan_data["duration_days"],
                is_active=plan_data["is_active"],
                created_by=1  # Default admin ID
            )
            db.add(plan)
            created_plans.append(plan_data["name"])
        
        db.commit()
        print(f"✅ Created {len(created_plans)} sample subscription plans: {', '.join(created_plans)}")
        
        return {
            "message": f"Successfully created {len(created_plans)} sample subscription plans",
            "plans_created": created_plans
        }
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error creating sample plans: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error creating sample plans: {str(e)}")

@router.post("/purchase")
def purchase_subscription(
    purchase: subscription_schemas.SubscriptionCreate,
    db: Session = Depends(get_db)
):
    """Purchase a subscription (Recruiter)"""
    # Check if recruiter exists
    recruiter = db.query(models.Recruiter).filter(models.Recruiter.id == purchase.recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    
    # Check if plan exists
    plan = db.query(models.SubscriptionPlan).filter(models.SubscriptionPlan.id == purchase.plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    # Deactivate any existing active subscription
    existing_subscription = db.query(models.Subscription).filter(
        models.Subscription.recruiter_id == purchase.recruiter_id,
        models.Subscription.is_active == True
    ).first()
    
    if existing_subscription:
        existing_subscription.is_active = False
        db.commit()
    
    # Create new subscription
    end_date = datetime.utcnow() + timedelta(days=plan.duration_days)
    
    subscription = models.Subscription(
        recruiter_id=purchase.recruiter_id,
        plan_id=purchase.plan_id,
        end_date=end_date,
        payment_method="razorpay",
        payment_status="pending",
        transaction_id=str(uuid.uuid4()),
        candidates_viewed=0
    )
    
    db.add(subscription)
    db.commit()
    db.refresh(subscription)
    
    # Create Razorpay order
    try:
        order_data = {
            "amount": plan.price * 100,  # Razorpay expects amount in paise
            "currency": "INR",
            "receipt": f"subscription_{subscription.id}",
            "notes": {
                "subscription_id": str(subscription.id),
                "plan_name": plan.name,
                "recruiter_id": str(purchase.recruiter_id)
            }
        }
        
        # razorpay_order = razorpay_client.order.create(data=order_data) # Temporarily commented out
        # For testing, we'll simulate a successful order creation
        razorpay_order = {"id": "order_1234567890abcdef1234567890abcdef"}
        
        return {
            "success": True,
            "message": "Payment initiated successfully",
            "subscription_id": subscription.id,
            "order_id": razorpay_order["id"],
            "amount": plan.price,
            "currency": "INR",
            "key": "rzp_test_9pW5nP82d6jtnl",  # Your Razorpay key ID
            "plan_name": plan.name,
            "candidate_limit": plan.candidate_limit,
            "duration_days": plan.duration_days
        }
        
    except Exception as e:
        # If Razorpay order creation fails, delete the subscription
        db.delete(subscription)
        db.commit()
        raise HTTPException(status_code=500, detail=f"Payment gateway error: {str(e)}")

@router.post("/confirm-payment/{subscription_id}")
def confirm_payment(subscription_id: int, db: Session = Depends(get_db)):
    """Confirm payment for a subscription (Admin only)"""
    subscription = db.query(models.Subscription).filter(models.Subscription.id == subscription_id).first()
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    subscription.payment_status = "completed"
    subscription.is_active = True
    db.commit()
    
    return {"message": "Payment confirmed successfully"}

@router.get("/recruiter/{recruiter_id}/status")
def get_recruiter_subscription_status(recruiter_id: int, db: Session = Depends(get_db)):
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

@router.post("/increment-view/{subscription_id}")
def increment_candidate_view(subscription_id: int, db: Session = Depends(get_db)):
    """Increment candidate view count for a subscription"""
    subscription = db.query(models.Subscription).filter(models.Subscription.id == subscription_id).first()
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    if subscription.candidates_viewed >= subscription.plan.candidate_limit:
        raise HTTPException(status_code=400, detail="Candidate view limit reached")
    
    subscription.candidates_viewed += 1
    db.commit()
    
    return {
        "message": "Candidate view incremented",
        "candidates_viewed": subscription.candidates_viewed,
        "remaining_candidates": subscription.plan.candidate_limit - subscription.candidates_viewed
    } 

@router.post("/webhook")
def razorpay_webhook(request: dict, db: Session = Depends(get_db)):
    """Handle Razorpay webhook for payment verification"""
    try:
        # Verify webhook signature (you should implement proper signature verification)
        # For now, we'll process the webhook directly
        
        event = request.get("event")
        payload = request.get("payload", {})
        
        if event == "payment.captured":
            payment = payload.get("payment", {})
            order_id = payment.get("order_id")
            
            # Find subscription by order_id (stored in transaction_id)
            subscription = db.query(models.Subscription).filter(
                models.Subscription.transaction_id == order_id
            ).first()
            
            if subscription:
                subscription.payment_status = "completed"
                subscription.is_active = True
                db.commit()
                
                return {"status": "success", "message": "Payment verified successfully"}
        
        return {"status": "success", "message": "Webhook processed"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Webhook processing error: {str(e)}")

@router.post("/verify-payment")
def verify_payment(payment_data: dict, db: Session = Depends(get_db)):
    """Verify Razorpay payment manually"""
    try:
        payment_id = payment_data.get("razorpay_payment_id")
        order_id = payment_data.get("razorpay_order_id")
        signature = payment_data.get("razorpay_signature")
        
        print(f"Debug: Received payment data - order_id: {order_id}, payment_id: {payment_id}")
        
        # Verify payment signature - temporarily disabled for testing
        # razorpay_client.utility.verify_payment_signature(payment_data)
        
        # Find subscription by order_id
        subscription = db.query(models.Subscription).filter(
            models.Subscription.transaction_id == order_id
        ).first()
        
        print(f"Debug: Found subscription: {subscription}")
        
        if subscription:
            subscription.payment_status = "completed"
            subscription.is_active = True
            db.commit()
            
            return {
                "success": True,
                "message": "Payment verified successfully",
                "subscription_id": subscription.id
            }
        else:
            # For testing, let's try to find any pending subscription for the recruiter
            print(f"Debug: No subscription found with order_id: {order_id}")
            print(f"Debug: Available subscriptions:")
            all_subs = db.query(models.Subscription).all()
            for sub in all_subs:
                print(f"  - ID: {sub.id}, transaction_id: {sub.transaction_id}, status: {sub.payment_status}")
            
            # Try to find any pending subscription
            pending_subscription = db.query(models.Subscription).filter(
                models.Subscription.payment_status == "pending"
            ).first()
            
            if pending_subscription:
                print(f"Debug: Found pending subscription: {pending_subscription.id}")
                pending_subscription.payment_status = "completed"
                pending_subscription.is_active = True
                db.commit()
                
                return {
                    "success": True,
                    "message": "Payment verified successfully (test mode)",
                    "subscription_id": pending_subscription.id
                }
            
            raise HTTPException(status_code=404, detail="Subscription not found")
            
    except Exception as e:
        print(f"Debug: Error in verify_payment: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Payment verification failed: {str(e)}") 