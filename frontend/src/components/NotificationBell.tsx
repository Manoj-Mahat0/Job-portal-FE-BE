import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { ApiService } from '../api/api';

interface NotificationBellProps {
  userType: string;
  userId: number;
  className?: string;
}

const NotificationBell: React.FC<NotificationBellProps> = ({ 
  userType, 
  userId, 
  className = "" 
}) => {
  const [notificationCount, setNotificationCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotificationCount = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getNotificationCount(userType, userId);
      setNotificationCount(response.data.unread_count);
    } catch (error) {
      console.error('Failed to fetch notification count:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchNotificationCount();
      
      // Poll for new notifications every 30 seconds
      const interval = setInterval(fetchNotificationCount, 30000);
      return () => clearInterval(interval);
    }
  }, [userType, userId]);

  return (
    <div className={`relative ${className}`}>
      <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
        <Bell className="w-5 h-5" />
        {notificationCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
            {notificationCount > 99 ? '99+' : notificationCount}
          </span>
        )}
        {loading && (
          <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
            <div className="animate-spin rounded-full h-3 w-3 border-b border-white"></div>
          </span>
        )}
      </button>
    </div>
  );
};

export default NotificationBell;
