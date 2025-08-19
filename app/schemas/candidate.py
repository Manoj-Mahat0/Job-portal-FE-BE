from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CandidateCreate(BaseModel):
    name: str
    email: str
    phone: str
    language: Optional[str] = None
    address: Optional[str] = None
    subtitle: Optional[str] = None
    skills: Optional[str] = None

class CandidateUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    language: Optional[str] = None
    address: Optional[str] = None
    subtitle: Optional[str] = None
    skills: Optional[str] = None
    cv: Optional[str] = None
    video: Optional[str] = None

class CandidateResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    language: Optional[str] = None
    address: Optional[str] = None
    subtitle: Optional[str] = None
    skills: Optional[str] = None
    cv: Optional[str] = None
    video: Optional[str] = None
    masked_name: Optional[str] = None
    masked_email: Optional[str] = None
    masked_phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class CandidateLogin(BaseModel):
    email: str

class CandidateOTP(BaseModel):
    email: str
    otp: str