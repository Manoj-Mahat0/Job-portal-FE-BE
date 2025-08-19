from datetime import datetime, timedelta
import random

def generate_otp():
    """Generate a 6-digit OTP"""
    return str(random.randint(100000, 999999))

def verify_otp_timeout(otp_created_at: datetime, timeout_minutes: int = 5) -> bool:
    """
    Verify if OTP has expired
    Args:
        otp_created_at: DateTime when OTP was created
        timeout_minutes: Minutes after which OTP expires (default 5)
    Returns:
        bool: True if OTP has expired, False otherwise
    """
    if not otp_created_at:
        return True
    expiry_time = otp_created_at + timedelta(minutes=timeout_minutes)
    return datetime.utcnow() > expiry_time