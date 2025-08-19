from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class JobCreate(BaseModel):
    title: str
    description: str
    language: str
    location: str
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    job_type: str = "full-time"
    experience_level: str = "entry"
    requirements: Optional[str] = None
    benefits: Optional[str] = None
    recruiter_id: int

class JobUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    language: Optional[str] = None
    location: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    job_type: Optional[str] = None
    experience_level: Optional[str] = None
    requirements: Optional[str] = None
    benefits: Optional[str] = None

class Job(BaseModel):
    id: int
    title: str
    description: str
    language: str
    location: str
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    job_type: str
    experience_level: str
    requirements: Optional[str] = None
    benefits: Optional[str] = None
    recruiter_id: int
    created_at: datetime

    class Config:
        from_attributes = True