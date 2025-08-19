import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Settings, LogOut, Bell, Plus, Eye, CreditCard,
  Building, User, Shield, BarChart3, FileText, Crown,
  CheckCircle, Clock, AlertCircle, DollarSign, TrendingUp,
  Briefcase, UserCheck, Calendar, RefreshCw
} from 'lucide-react';
import Button from '../components/ui/Button';
import NotificationBell from '../components/NotificationBell';
import ProfileModal from '../components/ProfileModal';
import { ApiService } from '../api/api';

const RecruiterDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState<any>({});
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [stats, setStats] = useState({
    totalJobs: 0,
    totalApplications: 0,
    activeJobs: 0,
    candidatesViewed: 0,
    shortlistedCount: 0
  });

  useEffect(() => {
    const userDataStr = localStorage.getItem('user_data');
    if (userDataStr && userDataStr !== '{}') {
      const data = JSON.parse(userDataStr);
      setUserData(data);
      checkSubscriptionStatus(data.id);
      loadStats(data.id);
    }
  }, []);

  const checkSubscriptionStatus = async (recruiterId: number) => {
    try {
      console.log('Fetching subscription status for recruiter ID:', recruiterId);
      const response = await ApiService.getRecruiterSubscriptionStatusNew(recruiterId);
      console.log('Subscription response:', response.data);
      setSubscriptionStatus(response.data);
    } catch (error) {
      console.error('Failed to fetch subscription status:', error);
      setSubscriptionStatus({
        has_active_subscription: false,
        current_plan: 'No Plan',
        candidate_limit: 0,
        candidates_viewed: 0,
        remaining_candidates: 0,
        subscription_end_date: null
      });
    }
  };

  const loadStats = async (recruiterId: number) => {
    try {
      const [jobsRes, applicationsRes, shortlistRes] = await Promise.all([
        ApiService.getJobsByRecruiter(recruiterId),
        ApiService.getAllApplications(),
        ApiService.getShortlistStats(recruiterId)
      ]);

      const recruiterJobs = jobsRes.data;
      const recruiterApplications = applicationsRes.data.filter((app: any) =>
        recruiterJobs.some((job: any) => job.id === app.job_id)
      );

      setStats({
        totalJobs: recruiterJobs.length,
        totalApplications: recruiterApplications.length,
        activeJobs: recruiterJobs.filter((job: any) => job.status === 'active').length,
        candidatesViewed: subscriptionStatus?.candidates_viewed || 0,
        shortlistedCount: shortlistRes.data?.stats?.total_shortlisted || 0
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_type');
    localStorage.removeItem('user_data');
    navigate('/');
  };

  const getSubscriptionStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'expired':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                  <Building className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900">Recruiter Dashboard</span>
              </div>
            </div>

            <div className="flex items-center space-x-4">


              <NotificationBell userType="recruiter" userId={userData.id} />
              <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsProfileModalOpen(true)}
                className="flex items-center space-x-3 bg-gray-50 rounded-lg px-3 py-2 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">{userData.name}</span>
                  <p className="text-xs text-gray-500">Recruiter</p>
                </div>
              </button>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="hover:bg-red-50 hover:text-red-600">
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-8" id="welcome-section">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">Welcome back, {userData.name}! 🎯</h1>
                <p className="text-blue-100 text-lg">Manage your job postings and find the perfect candidates</p>
                <div className="flex items-center space-x-4 mt-4">
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <Briefcase className="w-4 h-4" />
                    <span className="text-sm">Active Jobs: {stats.activeJobs}</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <UserCheck className="w-4 h-4" />
                    <span className="text-sm">Applications: {stats.totalApplications}</span>
                  </div>
                </div>
              </div>
              <div className="hidden lg:block">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
                  <Building className="w-12 h-12 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Status */}
        <div className="mb-8" id="subscription-status">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Subscription Status</h3>
                  <p className="text-sm text-gray-600">View your subscription details and usage</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => checkSubscriptionStatus(userData.id)}
                  className="flex items-center space-x-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh</span>
                </Button>
                {subscriptionStatus ? (
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSubscriptionStatusColor(subscriptionStatus.has_active_subscription ? 'active' : 'inactive')}`}>
                    {subscriptionStatus.has_active_subscription ? 'Active' : 'Inactive'}
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                    No Subscription
                  </span>
                )}
              </div>
            </div>

            {subscriptionStatus ? (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Calendar className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Plan Name</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">
                      {subscriptionStatus.current_plan || 'Unknown Plan'}
                    </p>
                    <p className="text-sm text-gray-600">
                      Active Plan
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Eye className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Views Used</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">
                      {subscriptionStatus.candidates_viewed || 0} / {subscriptionStatus.candidate_limit || 0}
                    </p>
                    <p className="text-sm text-gray-600">
                      {subscriptionStatus.remaining_candidates || 0} remaining
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <DollarSign className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Price</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">
                      ₹{subscriptionStatus.plan_price || 0}
                    </p>
                    <p className="text-sm text-gray-600">
                      Plan Cost
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Clock className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Usage</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">
                      {subscriptionStatus.candidate_limit ?
                        Math.round(((subscriptionStatus.candidates_viewed || 0) / subscriptionStatus.candidate_limit) * 100) : 0}%
                    </p>
                    <p className="text-sm text-gray-600">
                      {subscriptionStatus.candidates_viewed || 0} candidates viewed
                    </p>
                  </div>
                </div>
                
               
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Subscription</h3>
                <p className="text-gray-600 mb-4">Subscribe to a plan to start posting jobs and viewing candidates</p>
                <Button
                  onClick={() => navigate('/recruiter/subscription-plans')}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Get Subscription
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8" id="stats-section">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Jobs</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalJobs}</p>
                <p className="text-xs text-blue-600 mt-1">Posted jobs</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Applications</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalApplications}</p>
                <p className="text-xs text-green-600 mt-1">Received</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <UserCheck className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Active Jobs</p>
                <p className="text-3xl font-bold text-gray-900">{stats.activeJobs}</p>
                <p className="text-xs text-purple-600 mt-1">Currently open</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Candidates Viewed</p>
                <p className="text-3xl font-bold text-gray-900">{stats.candidatesViewed}</p>
                <p className="text-xs text-orange-600 mt-1">Profile views</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Eye className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="post-job-section">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Plus className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">+</p>
                <p className="text-sm text-gray-600">New Job</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Post New Job</h3>
            <p className="text-gray-600 text-sm mb-4">Create and publish new job opportunities</p>
            <Button
              onClick={() => navigate('/post-job')}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Post Job
            </Button>

          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="my-jobs-section">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{stats.totalJobs}</p>
                <p className="text-sm text-gray-600">Jobs</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">My Jobs</h3>
            <p className="text-gray-600 text-sm mb-4">Manage your job postings and applications</p>
            <Button
              onClick={() => navigate('/my-jobs')}
              variant="outline"
              className="w-full"
            >
              <Briefcase className="w-4 h-4 mr-2" />
              View Jobs
            </Button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="view-candidates-section">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">∞</p>
                <p className="text-sm text-gray-600">Candidates</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Browse Candidates</h3>
            <p className="text-gray-600 text-sm mb-4">Search and view candidate profiles</p>
            <Button
              onClick={() => navigate('/recruiter/view-candidates')}
              variant="outline"
              className="w-full"
            >
              <Users className="w-4 h-4 mr-2" />
              View Candidates
            </Button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="shortlisted-candidates-section">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{stats.shortlistedCount || 0}</p>
                <p className="text-sm text-gray-600">Shortlisted</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Shortlisted Candidates</h3>
            <p className="text-gray-600 text-sm mb-4">Manage your shortlisted candidate profiles</p>
            <Button
              onClick={() => navigate('/recruiter/shortlisted-candidates')}
              variant="outline"
              className="w-full"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              View Shortlisted
            </Button>
          </div>


        </div>

        {/* Recent Applications */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8" id="applications-section">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Recent Applications</h3>
                <p className="text-sm text-gray-600">Latest job applications from candidates</p>
              </div>
            </div>
            <Button
              onClick={() => navigate('/my-jobs')}
              variant="outline"
              size="sm"
            >
              View All
            </Button>
          </div>

          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserCheck className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No applications yet</h3>
            <p className="text-gray-600">Applications will appear here when candidates apply to your jobs</p>
          </div>
        </div>
      </main>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        userData={userData}
        userType="recruiter"
        onProfileUpdate={(updatedData) => {
          setUserData(updatedData);
        }}
      />
    </div>
  );
};

export default RecruiterDashboard; 