from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional

class AdminBase(BaseModel):
    email: EmailStr
    name: str
    phone: str
    address: str

class AdminCreate(AdminBase):
    pass

class MasterAdminCreate(AdminBase):
    pass

class OTPRequest(BaseModel):
    email: EmailStr
    is_master: bool = False

class OTPVerify(BaseModel):
    email: EmailStr
    otp: str
    is_master: bool = False

class AdminResponse(AdminBase):
    id: int
    is_active: bool
    is_master_admin: bool = False
    otp: Optional[str] = None
    otp_created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class MasterAdminResponse(AdminBase):
    id: int
    is_master_admin: bool = True
    otp: Optional[str] = None
    otp_created_at: Optional[datetime] = None

    class Config:
        from_attributes = True