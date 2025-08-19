import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { config } from '../config/config';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: config.API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const skipAuthHeader = (config.headers as any)?.['X-Skip-Auth'] === 'true' || (config.headers as any)?.['X-Skip-Auth'] === true;
    const token = localStorage.getItem('user_token');
    if (token && !skipAuthHeader) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error) => {
    const requestHeaders = (error?.config as any)?.headers || {};
    const skipAuthRedirect = requestHeaders['X-Skip-Auth-Redirect'] === 'true' || requestHeaders['X-Skip-Auth-Redirect'] === true;

    if (error.response?.status === 401 && !skipAuthRedirect) {
      localStorage.removeItem('user_token');
      localStorage.removeItem('user_data');
      localStorage.removeItem('user_type');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API Service class
export class ApiService {
  // Admin APIs
  static async adminSendOTP(email: string, isMaster: boolean = false) {
    return api.post(config.ENDPOINTS.ADMIN_SEND_OTP, {
      email,
      is_master: isMaster,
    });
  }

  static async adminVerifyOTP(email: string, otp: string, isMaster: boolean = false) {
    return api.post(config.ENDPOINTS.ADMIN_VERIFY_OTP, {
      email,
      otp,
      is_master: isMaster,
    });
  }

  static async adminSignup(data: any) {
    return api.post(config.ENDPOINTS.ADMIN_SIGNUP, data);
  }

  static async masterAdminSignup(data: any) {
    return api.post(config.ENDPOINTS.ADMIN_MASTER_SIGNUP, data);
  }

  // Candidate APIs
  static async candidateSignup(data: any) {
    return api.post(config.ENDPOINTS.CANDIDATE_SIGNUP, data);
  }

  static async candidateSendOTP(email: string) {
    return api.post(
      config.ENDPOINTS.CANDIDATE_SEND_OTP,
      { email },
      { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } }
    );
  }

  static async candidateVerifyOTP(email: string, otp: string) {
    return api.post(
      config.ENDPOINTS.CANDIDATE_VERIFY_OTP,
      { email, otp },
      { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } }
    );
  }

  static async getCandidateJobs() {
    return api.get(config.ENDPOINTS.CANDIDATE_JOBS);
  }

  static async getAllCandidatesMasked() {
    return api.get('/candidate/all/masked', { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } });
  }

  static async getLatestCandidatesMasked(limit: number = 5) {
    return api.get(`/candidate/latest/masked?limit=${limit}`, { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } });
  }

  // Recruiter APIs
  static async recruiterSignup(data: any) {
    return api.post(config.ENDPOINTS.RECRUITER_SIGNUP, data);
  }

  static async recruiterSendOTP(email: string) {
    return api.post(
      config.ENDPOINTS.RECRUITER_SEND_OTP,
      { email },
      { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } }
    );
  }

  static async recruiterVerifyOTP(email: string, otp: string) {
    return api.post(
      config.ENDPOINTS.RECRUITER_VERIFY_OTP,
      { email, otp },
      { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } }
    );
  }

  static async recruiterGetStatus(email: string) {
    return api.get(`/recruiter/status/${email}`, { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } });
  }

  static async getJobsByRecruiter(recruiterId: number) {
    return api.get(`/jobs/recruiter/${recruiterId}`);
  }

  static async getAllApplications() {
    return api.get('/applications/all');
  }

  static async getRecruiterJobs() {
    const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
    return api.get(`/jobs/recruiter/${userData.id}`);
  }

  // Job APIs
  static async getAllJobs() {
    return api.get('/jobs');
  }

  static async getJobById(jobId: number) {
    return api.get(`/jobs/${jobId}`);
  }

  static async createJob(data: any) {
    return api.post('/jobs', data);
  }

  // Candidate Profile APIs
  static async getCandidateProfile(candidateId: number) {
    return api.get(`/candidate/profile/${candidateId}`);
  }

  static async getMaskedCandidateProfile(candidateId: number) {
    return api.get(`/candidate/profile/${candidateId}/masked`);
  }

  static async updateCandidateProfile(candidateId: number, formData: FormData) {
    // For FormData requests, we need to let the browser set the content-type
    return api.post(`/candidate/profile/${candidateId}`, formData, {
      headers: {
        'Content-Type': undefined // Let browser set the correct content-type for FormData
      },
      timeout: 60000 // 60 seconds
    });
  }

  static async updateJob(jobId: number, data: any) {
    return api.put(`/jobs/${jobId}`, data);
  }

  static async deleteJob(jobId: number) {
    return api.delete(`/jobs/${jobId}`);
  }

  // Admin Management APIs
  static async getAllAdmins() {
    return api.get('/admin/active-admins');
  }

  static async getAllCandidates() {
    return api.get('/admin/candidates');
  }

  static async getAllRecruiters() {
    return api.get('/admin/recruiters');
  }

  static async verifyRecruiter(recruiterId: number) {
    return api.put(`/admin/verify-recruiter/${recruiterId}`);
  }

  static async terminateUser(userId: number, userType: string) {
    return api.delete(`/admin/terminate-user/${userType}/${userId}`);
  }

  // Application APIs
  static async applyForJob(jobId: number, candidateId: number) {
    return api.post(`/applications/apply/${jobId}?candidate_id=${candidateId}`);
  }

  static async getCandidateApplications(candidateId: number) {
    return api.get(`/applications/candidate/${candidateId}`);
  }

  static async checkApplicationStatus(jobId: number, candidateId: number) {
    return api.get(`/applications/check/${jobId}/${candidateId}`);
  }

  static async getJobApplicants(jobId: number) {
    return api.get(`/applications/job/${jobId}/applicants`);
  }

  static async getJobApplicantsUnmasked(jobId: number) {
    return api.get(`/applications/job/${jobId}/applicants/unmasked`);
  }

  static async updateApplicationStatus(applicationId: number, status: string, notes?: string) {
    return api.put(`/applications/${applicationId}/status`, {
      status,
      notes
    });
  }

  static async syncShortlistedApplications() {
    return api.post('/applications/sync-shortlisted');
  }

  static async contactCandidate(applicationId: number, method: string, notes: string) {
    return api.post(`/applications/${applicationId}/contact`, {
      method,
      notes
    });
  }

  // Subscription APIs
  static async getSubscriptionPlans() {
    return api.get('/subscriptions/plans');
  }

  static async getSubscriptionPlan(planName: string) {
    return api.get(`/subscriptions/plans/${planName}`);
  }

  static async createSubscription(subscriptionData: any) {
    return api.post('/subscriptions/create', subscriptionData);
  }

  static async processPayment(paymentData: any) {
    return api.post('/subscriptions/payment', paymentData);
  }

  static async confirmPayment(subscriptionId: number) {
    return api.post(`/subscriptions/confirm-payment/${subscriptionId}`);
  }

  static async getRecruiterSubscriptionStatus(recruiterId: number) {
    return api.get(`/subscriptions/recruiter/${recruiterId}/status`);
  }

  static async getAllSubscriptionsAdmin() {
    return api.get('/subscriptions/admin/all');
  }

  static async getRecruiterSubscriptionsAdmin(recruiterId: number) {
    return api.get(`/subscriptions/admin/recruiter/${recruiterId}`);
  }

          // Admin Subscription Management APIs
        static async adminGetAllSubscriptions() {
            return api.get('/admin/subscriptions');
        }

        static async adminGetSubscriptionById(subscriptionId: number) {
            return api.get(`/admin/subscriptions/${subscriptionId}`);
        }

        static async adminUpdateSubscription(subscriptionId: number, updateData: any) {
            return api.put(`/admin/subscriptions/${subscriptionId}`, updateData);
        }

        static async adminDeleteSubscription(subscriptionId: number) {
            return api.delete(`/admin/subscriptions/${subscriptionId}`);
        }

        static async adminConfirmSubscriptionPayment(subscriptionId: number) {
            return api.post(`/admin/subscriptions/${subscriptionId}/confirm-payment`);
        }

        static async adminGetRecruiterSubscriptions(recruiterId: number) {
            return api.get(`/admin/subscriptions/recruiter/${recruiterId}`);
        }

        // Subscription Plan Management APIs
        static async getAllSubscriptionPlans() {
            return api.get('/subscription-plans/all');
        }

        static async getSubscriptionPlanById(planId: number) {
            return api.get(`/subscription-plans/${planId}`);
        }

        static async createSubscriptionPlan(planData: any) {
            return api.post('/subscription-plans/create', planData);
        }

        static async updateSubscriptionPlan(planId: number, planData: any) {
            return api.put(`/subscription-plans/${planId}`, planData);
        }

        static async deleteSubscriptionPlan(planId: number) {
            return api.delete(`/subscription-plans/${planId}`);
        }

        static async purchaseSubscription(purchaseData: any) {
            return api.post('/subscription-plans/purchase', purchaseData);
        }

        static async confirmSubscriptionPaymentNew(subscriptionId: number) {
            return api.post(`/subscription-plans/confirm-payment/${subscriptionId}`);
        }

        static async getRecruiterSubscriptionStatusNew(recruiterId: number) {
            return api.get(`/subscriptions/recruiter/${recruiterId}/status`);
        }

        static async incrementCandidateView(subscriptionId: number) {
            return api.post(`/subscription-plans/increment-view/${subscriptionId}`);
        }

        static async verifyPayment(paymentData: any) {
            return api.post('/subscription-plans/verify-payment', paymentData);
        }

        static async getCandidateProfileForRecruiter(candidateId: number, recruiterId: number) {
            return api.get(`/candidate/recruiter/view/${candidateId}?recruiter_id=${recruiterId}`);
        }

        static async testCandidateData(candidateId: number) {
            return api.get(`/candidate/test-view/${candidateId}`);
        }

        static async testGetCandidate(candidateId: number) {
            return api.get(`/candidate/test/${candidateId}`);
        }

        static async getCandidateByEmail(email: string) {
            return api.get(`/candidate/by-email/${email}`, { headers: { 'X-Skip-Auth-Redirect': 'true', 'X-Skip-Auth': 'true' } });
        }

        // Admin User Management APIs
        static async adminGetAllRecruiters() {
            return api.get('/admin/recruiters');
        }

        static async adminGetAllCandidates() {
            return api.get('/admin/candidates');
        }

        static async adminGetAllRecruitersWithDeleted(includeDeleted: boolean = false) {
            return api.get(`/admin/recruiters?include_deleted=${includeDeleted}`);
        }

        static async adminGetAllCandidatesWithDeleted(includeDeleted: boolean = false) {
            return api.get(`/admin/candidates?include_deleted=${includeDeleted}`);
        }

        static async adminVerifyRecruiter(recruiterId: number) {
            return api.put(`/admin/verify-recruiter/${recruiterId}`);
        }

        static async adminUnverifyRecruiter(recruiterId: number) {
            return api.put(`/admin/unverify-recruiter/${recruiterId}`);
        }

        static async adminTerminateUser(userType: string, userId: number) {
            return api.delete(`/admin/terminate-user/${userType}/${userId}`);
        }

        static async adminManualDeleteUser(userType: string, userId: number) {
            return api.delete(`/admin/manual-delete-user/${userType}/${userId}`);
        }

        static async adminHardDeleteUser(userType: string, userId: number) {
            return api.delete(`/admin/hard-delete-user/${userType}/${userId}`);
        }

        static async adminDeactivateUser(userType: string, userId: number) {
            return api.put(`/admin/deactivate-user/${userType}/${userId}`);
        }

        static async adminReactivateUser(userType: string, userId: number) {
            return api.put(`/admin/reactivate-user/${userType}/${userId}`);
        }

        // Notification APIs
        static async getNotificationCount(userType: string, userId: number) {
            return api.get(`/notifications/${userType}/${userId}/count`);
        }

        static async getNotifications(userType: string, userId: number) {
            return api.get(`/notifications/${userType}/${userId}`);
        }

        static async markNotificationRead(notificationId: number) {
            return api.put(`/notifications/${notificationId}/read`);
        }

        static async markAllNotificationsRead(userType: string, userId: number) {
            return api.put(`/notifications/${userType}/${userId}/read-all`);
        }

        // Shortlist APIs
        static async addToShortlist(recruiterId: number, candidateId: number, jobId?: number, notes?: string) {
            const formData = new FormData();
            formData.append('recruiter_id', recruiterId.toString());
            formData.append('candidate_id', candidateId.toString());
            if (jobId) formData.append('job_id', jobId.toString());
            if (notes) formData.append('notes', notes);
            
            // For FormData requests, we need to let the browser set the content-type
            return api.post('/shortlist/add', formData, {
                headers: {
                    'Content-Type': undefined // Let browser set the correct content-type for FormData
                }
            });
        }

        static async getRecruiterShortlist(recruiterId: number, status?: string) {
            const url = status ? `/shortlist/recruiter/${recruiterId}?status=${status}` : `/shortlist/recruiter/${recruiterId}`;
            return api.get(url);
        }

        static async updateShortlistStatus(shortlistId: number, status: string, notes?: string) {
            const formData = new FormData();
            formData.append('status', status);
            if (notes) formData.append('notes', notes);
            
            // For FormData requests, we need to let the browser set the content-type
            return api.put(`/shortlist/${shortlistId}/status`, formData, {
                headers: {
                    'Content-Type': undefined // Let browser set the correct content-type for FormData
                }
            });
        }

        static async rejectCandidate(shortlistId: number, rejectionReason?: string) {
            const formData = new FormData();
            if (rejectionReason) formData.append('rejection_reason', rejectionReason);
            
            // For FormData requests, we need to let the browser set the content-type
            return api.put(`/shortlist/${shortlistId}/reject`, formData, {
                headers: {
                    'Content-Type': undefined // Let browser set the correct content-type for FormData
                }
            });
        }

        static async removeFromShortlist(shortlistId: number) {
            return api.delete(`/shortlist/${shortlistId}`);
        }

        static async getShortlistStats(recruiterId: number) {
            return api.get(`/shortlist/stats/${recruiterId}`);
        }

        static async quickShortlistCandidate(candidateId: number, recruiterId: number, jobId?: number, notes?: string) {
            const formData = new FormData();
            formData.append('recruiter_id', recruiterId.toString());
            if (jobId) formData.append('job_id', jobId.toString());
            if (notes) formData.append('notes', notes);
            
            // For FormData requests, we need to let the browser set the correct content-type
            return api.post(`/candidate/${candidateId}/quick-shortlist`, formData, {
                headers: {
                    'Content-Type': undefined // Let browser set the correct content-type for FormData
                }
            });
        }

}

export default ApiService; 