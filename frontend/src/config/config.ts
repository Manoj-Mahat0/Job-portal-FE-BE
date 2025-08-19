export const config = {
  // For development, use localhost. Change this to 'https://jobsy.systaio.com' for production
  // To switch environments:
  // - Development: 'https://jobsy.systaio.com'
  // - Production: 'https://jobsy.systaio.com'
  API_BASE_URL: 'https://jobsy.systaio.com',
  APP_NAME: 'Foreign Language Job Portal',
  VERSION: '1.0.0',
  DESCRIPTION: 'A comprehensive job portal for foreign language professionals',
  AUTHOR: 'JobPortal Team',
  CONTACT_EMAIL: 'support@jobportal.com',
  SUPPORT_PHONE: '+1-800-JOB-PORTAL',
  ENDPOINTS: {
    // Admin endpoints
    ADMIN_SEND_OTP: '/admin/send-otp',
    ADMIN_VERIFY_OTP: '/admin/verify-otp',
    ADMIN_SIGNUP: '/admin/signup',
    ADMIN_MASTER_SIGNUP: '/admin/master-signup',
    
    // Candidate endpoints
    CANDIDATE_SIGNUP: '/candidate/signup',
    CANDIDATE_SEND_OTP: '/candidate/send-otp',
    CANDIDATE_VERIFY_OTP: '/candidate/verify-otp',
    CANDIDATE_JOBS: '/candidate/jobs',
    
    // Recruiter endpoints
    RECRUITER_SIGNUP: '/recruiter/signup',
    RECRUITER_SEND_OTP: '/recruiter/send-otp',
    RECRUITER_VERIFY_OTP: '/recruiter/verify-otp',
    
    // Job endpoints
    JOBS: '/jobs',
    JOBS_BY_ID: '/jobs/:id',
    
    // Application endpoints
    APPLICATIONS: '/applications',
    APPLY_FOR_JOB: '/applications/apply',
    
    // Subscription endpoints
    SUBSCRIPTION_PLANS: '/subscription-plans',
    SUBSCRIPTIONS: '/subscriptions',
    
    // User management endpoints
    ADMIN_CANDIDATES: '/admin/candidates',
    ADMIN_RECRUITERS: '/admin/recruiters',
    ADMIN_SUBSCRIPTIONS: '/admin/subscriptions',
    ADMIN_VERIFY_RECRUITER: '/admin/verify-recruiter',
    ADMIN_UNVERIFY_RECRUITER: '/admin/unverify-recruiter',
    
    // Notification endpoints
    NOTIFICATIONS: '/notifications',
    
    // Shortlist endpoints
    SHORTLIST: '/shortlist',
    SHORTLIST_ADD: '/shortlist/add',
    SHORTLIST_RECRUITER: '/shortlist/recruiter',
    
    // Profile endpoints
    CANDIDATE_PROFILE: '/candidate/profile',
    RECRUITER_PROFILE: '/recruiter/profile'
  },
  SOCIAL_LINKS: {
    TWITTER: 'https://twitter.com/jobportal',
    LINKEDIN: 'https://linkedin.com/company/jobportal',
    FACEBOOK: 'https://facebook.com/jobportal'
  },
  FEATURES: {
    MULTI_LANGUAGE: true,
    AI_MATCHING: true,
    VIDEO_INTERVIEWS: true,
    SKILL_ASSESSMENTS: true,
    CERTIFICATION_VERIFICATION: true
  },
  SUBSCRIPTION_PLANS: {
    BASIC: {
      name: 'Basic',
      price: 29.99,
      features: ['Up to 50 candidates', 'Basic analytics', 'Email support']
    },
    PROFESSIONAL: {
      name: 'Professional',
      price: 79.99,
      features: ['Up to 200 candidates', 'Advanced analytics', 'Priority support', 'Custom branding']
    },
    ENTERPRISE: {
      name: 'Enterprise',
      price: 199.99,
      features: ['Unlimited candidates', 'Full analytics suite', '24/7 support', 'Custom integrations']
    }
  },
  COLORS: {
    PRIMARY: '#3B82F6',
    SECONDARY: '#8B5CF6',
    SUCCESS: '#10B981',
    WARNING: '#F59E0B',
    ERROR: '#EF4444',
    INFO: '#06b6d4'
  }
}; 