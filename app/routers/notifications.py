from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas, database
from datetime import datetime
from typing import List

router = APIRouter(prefix="/notifications", tags=["notifications"])

@router.get("/{user_type}/{user_id}/count")
def get_notification_count(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Get notification count for a user"""
    notifications = db.query(models.Notification).filter(
        models.Notification.user_id == user_id,
        models.Notification.user_type == user_type
    ).all()
    
    unread_count = len([n for n in notifications if not n.is_read])
    total_count = len(notifications)
    
    return schemas.notification.NotificationCount(
        unread_count=unread_count,
        total_count=total_count
    )

@router.get("/{user_type}/{user_id}")
def get_notifications(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Get all notifications for a user"""
    notifications = db.query(models.Notification).filter(
        models.Notification.user_id == user_id,
        models.Notification.user_type == user_type
    ).order_by(models.Notification.created_at.desc()).all()
    
    return [schemas.notification.NotificationResponse.model_validate(n) for n in notifications]

@router.post("/")
def create_notification_endpoint(notification_data: schemas.notification.NotificationCreate, db: Session = Depends(database.get_db)):
    """Create a new notification"""
    notification = models.Notification(
        user_id=notification_data.user_id,
        user_type=notification_data.user_type,
        title=notification_data.title,
        message=notification_data.message,
        type=notification_data.type,
        related_id=notification_data.related_id
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    
    return schemas.notification.NotificationResponse.model_validate(notification)

@router.put("/{notification_id}/read")
def mark_notification_read(notification_id: int, db: Session = Depends(database.get_db)):
    """Mark a notification as read"""
    notification = db.query(models.Notification).filter(models.Notification.id == notification_id).first()
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    
    return {"message": "Notification marked as read"}

@router.put("/{user_type}/{user_id}/read-all")
def mark_all_notifications_read(user_type: str, user_id: int, db: Session = Depends(database.get_db)):
    """Mark all notifications as read for a user"""
    notifications = db.query(models.Notification).filter(
        models.Notification.user_id == user_id,
        models.Notification.user_type == user_type,
        models.Notification.is_read == False
    ).all()
    
    for notification in notifications:
        notification.is_read = True
    
    db.commit()
    
    return {"message": f"Marked {len(notifications)} notifications as read"}

def create_notification(
    db: Session,
    user_id: int,
    user_type: str,
    title: str,
    message: str,
    notification_type: str,
    related_id: int = None
):
    """Helper function to create notifications"""
    notification = models.Notification(
        user_id=user_id,
        user_type=user_type,
        title=title,
        message=message,
        type=notification_type,
        related_id=related_id
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification
