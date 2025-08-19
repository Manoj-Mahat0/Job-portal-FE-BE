def mask_name(name: str) -> str:
    """Mask a name by showing only first and last character"""
    if not name or len(name) <= 2:
        return name
    
    return f"{name[0]}{'*' * (len(name) - 2)}{name[-1]}"

def mask_email(email: str) -> str:
    """Mask an email by showing only first character and domain"""
    if not email or '@' not in email:
        return email
    
    username, domain = email.split('@', 1)
    if len(username) <= 1:
        return email
    
    masked_username = f"{username[0]}{'*' * (len(username) - 1)}"
    return f"{masked_username}@{domain}"

def mask_phone(phone: str) -> str:
    """Mask a phone number by showing only first 2 and last 2 digits"""
    if not phone or len(phone) <= 4:
        return phone
    
    return f"{phone[:2]}{'*' * (len(phone) - 4)}{phone[-2:]}"

def generate_masked_data(name: str, email: str, phone: str) -> dict:
    """Generate masked versions of candidate data"""
    return {
        "masked_name": mask_name(name),
        "masked_email": mask_email(email),
        "masked_phone": mask_phone(phone)
    } 