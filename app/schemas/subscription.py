from pydantic import BaseModel
from datetime import datetime
from typing import Optional

# Subscription Plan Schemas
class SubscriptionPlanCreate(BaseModel):
    name: str
    description: str
    price: int
    candidate_limit: int
    duration_days: int
    is_active: bool = True

class SubscriptionPlanUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[int] = None
    candidate_limit: Optional[int] = None
    duration_days: Optional[int] = None
    is_active: Optional[bool] = None

class SubscriptionPlanResponse(BaseModel):
    id: int
    name: str
    description: str
    price: int
    candidate_limit: int
    duration_days: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Subscription Schemas
class SubscriptionCreate(BaseModel):
    recruiter_id: int
    plan_id: int
    payment_method: str = "upi"
    upi_id: str = "8709790175@ibl"

class SubscriptionUpdate(BaseModel):
    plan_id: Optional[int] = None
    payment_status: Optional[str] = None
    is_active: Optional[bool] = None
    end_date: Optional[datetime] = None
    candidates_viewed: Optional[int] = None

class SubscriptionResponse(BaseModel):
    id: int
    recruiter_id: int
    plan_id: int
    payment_status: str
    payment_method: str
    transaction_id: Optional[str]
    upi_id: str
    start_date: datetime
    end_date: Optional[datetime]
    is_active: bool
    candidates_viewed: int
    plan: SubscriptionPlanResponse
    recruiter: Optional[dict] = None  # Will include recruiter details

    class Config:
        from_attributes = True

class PaymentRequest(BaseModel):
    recruiter_id: int
    plan_id: int
    upi_id: str = "8709790175@ibl"

class PaymentResponse(BaseModel):
    success: bool
    message: str
    transaction_id: Optional[str] = None
    subscription_id: Optional[int] = None

class SubscriptionStatus(BaseModel):
    has_active_subscription: bool
    current_plan: Optional[str] = None
    candidate_limit: Optional[int] = None
    candidates_viewed: int
    remaining_candidates: Optional[int] = None
    subscription_end_date: Optional[datetime] = None
    total_candidates_viewed: int = 0 