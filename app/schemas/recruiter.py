from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List

class RecruiterBase(BaseModel):
    name: str
    email: EmailStr
    phone: str
    address: str
    company_name: str

class RecruiterCreate(RecruiterBase):
    pass

class OTPRequest(BaseModel):
    email: EmailStr

class OTPVerify(BaseModel):
    email: EmailStr
    otp: str

class Recruiter(RecruiterBase):
    id: int
    verified: bool
    otp: Optional[str] = None
    otp_created_at: Optional[datetime] = None

    class Config:
        from_attributes = True