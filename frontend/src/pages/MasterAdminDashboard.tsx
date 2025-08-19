import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Settings, LogOut, Bell, Plus, Eye, CreditCard,
  Building, User, Shield, BarChart3, FileText, Crown,
  CheckCircle, Clock, AlertCircle, DollarSign, Mail, Phone, XCircle, RefreshCw,
  TrendingUp, TrendingDown, Activity, Zap, Edit
} from 'lucide-react';
import Button from '../components/ui/Button';
import NotificationBell from '../components/NotificationBell';
import ProfileModal from '../components/ProfileModal';
import { ApiService } from '../api/api';
import { config } from '../config/config';

const MasterAdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState<any>({});
  const [stats, setStats] = useState({
    totalCandidates: 0,
    totalRecruiters: 0,
    totalJobs: 0,
    totalSubscriptions: 0,
    pendingPayments: 0,
    verifiedRecruiters: 0,
    unverifiedRecruiters: 0
  });
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [statsLoading, setStatsLoading] = useState(false);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [showProfileModal, setShowProfileModal] = useState(false);

  useEffect(() => {
    const userDataStr = localStorage.getItem('user_data');
    if (userDataStr && userDataStr !== '{}') {
      const data = JSON.parse(userDataStr);
      setUserData(data);
      loadAllData();
    }
  }, []);

  const loadAllData = async () => {
    await Promise.all([
      loadStats(),
      loadSubscriptions(),
      loadUsers()
    ]);
    setLastUpdated(new Date());
  };

  const loadStats = async () => {
    try {
      setStatsLoading(true);
      console.log('Loading stats from API...');
      console.log('API Base URL:', config.API_BASE_URL);
      console.log('User Token:', localStorage.getItem('user_token') ? 'Present' : 'Missing');
      
      const [candidatesRes, recruitersRes, jobsRes, subscriptionsRes] = await Promise.all([
        ApiService.adminGetAllCandidates(),
        ApiService.adminGetAllRecruiters(),
        ApiService.getAllJobs(),
        ApiService.adminGetAllSubscriptions()
      ]);

      console.log('API Responses:');
      console.log('Candidates:', candidatesRes);
      console.log('Recruiters:', recruitersRes);
      console.log('Jobs:', jobsRes);
      console.log('Subscriptions:', subscriptionsRes);

      const candidates = Array.isArray(candidatesRes.data) ? candidatesRes.data : [];
      const recruiters = Array.isArray(recruitersRes.data) ? recruitersRes.data : [];
      const jobs = Array.isArray(jobsRes.data) ? jobsRes.data : [];
      const subscriptions = Array.isArray(subscriptionsRes.data) ? subscriptionsRes.data : [];

      console.log('Parsed Data:');
      console.log('Candidates count:', candidates.length);
      console.log('Recruiters count:', recruiters.length);
      console.log('Jobs count:', jobs.length);
      console.log('Subscriptions count:', subscriptions.length);

      const pendingCount = subscriptions.filter((sub: any) => sub.payment_status === 'pending').length;
      const verifiedRecruiters = recruiters.filter((r: any) => r.verified).length;
      const unverifiedRecruiters = recruiters.filter((r: any) => !r.verified).length;

      const newStats = {
        totalCandidates: candidates.length,
        totalRecruiters: recruiters.length,
        totalJobs: jobs.length,
        totalSubscriptions: subscriptions.length,
        pendingPayments: pendingCount,
        verifiedRecruiters,
        unverifiedRecruiters
      };

      console.log('Setting stats:', newStats);
      setStats(newStats);
      setUsersError(''); // Clear any previous errors
      
    } catch (error: any) {
      console.error('Failed to load stats:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data,
        config: error.config
      });
      
      let errorMessage = 'Failed to load dashboard statistics';
      
      // Check for specific error types
      if (error.code === 'ERR_NETWORK') {
        errorMessage = 'Network error: Unable to connect to the server. Please check your internet connection.';
      } else if (error.message.includes('CORS')) {
        errorMessage = 'CORS error: Server is blocking requests from this domain.';
      } else if (error.message.includes('Failed to fetch')) {
        errorMessage = 'Fetch error: Unable to reach the server.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Authentication error: Please log in again.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Access denied: You do not have permission to view this data.';
      } else if (error.response?.status === 404) {
        errorMessage = 'API endpoint not found: Server configuration issue.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error: Internal server error occurred.';
      } else if (error.response?.data?.detail) {
        errorMessage = `Server error: ${error.response.data.detail}`;
      } else {
        errorMessage = `Error: ${error.message || 'Unknown error occurred'}`;
      }
      
      setUsersError(errorMessage);
      
      // Set default values on error
      setStats({
        totalCandidates: 0,
        totalRecruiters: 0,
        totalJobs: 0,
        totalSubscriptions: 0,
        pendingPayments: 0,
        verifiedRecruiters: 0,
        unverifiedRecruiters: 0
      });
    } finally {
      setStatsLoading(false);
    }
  };

  const loadSubscriptions = async () => {
    try {
      setSubscriptionsLoading(true);
      const response = await ApiService.adminGetAllSubscriptions();
      const subscriptionsData = Array.isArray(response.data) ? response.data : [];
      setSubscriptions(subscriptionsData);
    } catch (error: any) {
      console.error('Failed to load subscriptions:', error);
      
      if (error.code === 'ERR_NETWORK' || error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
        console.error('CORS or network error detected');
      }
      
      setSubscriptions([]);
    } finally {
      setSubscriptionsLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      setUsersLoading(true);
      setUsersError('');
      console.log('Loading users...');
      
      const [candidatesResponse, recruitersResponse] = await Promise.all([
        ApiService.adminGetAllCandidates(),
        ApiService.adminGetAllRecruiters()
      ]);

      console.log('Candidates response:', candidatesResponse);
      console.log('Recruiters response:', recruitersResponse);

      const candidates = Array.isArray(candidatesResponse.data) ? candidatesResponse.data : [];
      const recruiters = Array.isArray(recruitersResponse.data) ? recruitersResponse.data : [];

      console.log('Candidates:', candidates);
      console.log('Recruiters:', recruiters);

      const allUsers = [
        ...candidates.map((c: any) => ({ ...c, type: 'candidate' as const })),
        ...recruiters.map((r: any) => ({ ...r, type: 'recruiter' as const }))
      ];

      console.log('All users:', allUsers);
      setUsers(allUsers);
    } catch (error: any) {
      console.error('Failed to load users:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data
      });
      
      let errorMessage = 'Failed to load users';
      
      // Check for CORS or network errors first
      if (error.code === 'ERR_NETWORK' || error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
        errorMessage = 'Network error: Unable to connect to the server. This might be a CORS issue or the server is down.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Authentication required. Please log in as admin.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Access denied. Admin privileges required.';
      } else if (error.response?.status === 404) {
        errorMessage = 'API endpoint not found. Please check backend configuration.';
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      }
      
      setUsersError(errorMessage);
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleConfirmPayment = async (subscriptionId: number) => {
    try {
      setLoading(true);
      await ApiService.adminConfirmSubscriptionPayment(subscriptionId);
      await loadSubscriptions();
      await loadStats();
      alert('Payment confirmed successfully!');
    } catch (error) {
      console.error('Failed to confirm payment:', error);
      alert('Failed to confirm payment');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRecruiter = async (userId: number) => {
    try {
      setLoading(true);
      await ApiService.adminVerifyRecruiter(userId);
      await loadUsers();
      await loadStats(); // Refresh stats to update verified count
      alert('Recruiter verified successfully!');
    } catch (error) {
      console.error('Failed to verify recruiter:', error);
      alert('Failed to verify recruiter');
    } finally {
      setLoading(false);
    }
  };

  const handleUnverifyRecruiter = async (userId: number) => {
    try {
      setLoading(true);
      await ApiService.adminUnverifyRecruiter(userId);
      await loadUsers();
      await loadStats(); // Refresh stats to update verified count
      alert('Recruiter unverified successfully!');
    } catch (error) {
      console.error('Failed to unverify recruiter:', error);
      alert('Failed to unverify recruiter');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_type');
    localStorage.removeItem('user_data');
    navigate('/');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  if (!userData || Object.keys(userData).length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Crown className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900">JobPortal Master Admin</span>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-xs text-gray-500">
                <Activity className="w-3 h-3" />
                <span>Last updated: {formatTimeAgo(lastUpdated)}</span>
              </div>
              
              <NotificationBell userType="master_admin" userId={userData.id} />
              
              <Button
                onClick={loadAllData}
                variant="ghost"
                size="sm"
                className="hover:bg-blue-50 hover:text-blue-600"
                disabled={statsLoading || usersLoading || subscriptionsLoading}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${(statsLoading || usersLoading || subscriptionsLoading) ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              
              <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Settings className="w-5 h-5" />
              </button>
              
              <button 
                onClick={() => setShowProfileModal(true)}
                className="flex items-center space-x-3 bg-gray-50 rounded-lg px-3 py-2 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">{userData.name}</span>
                  <p className="text-xs text-gray-500">Master Admin</p>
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
          <div className="bg-gradient-to-r from-primary-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">Welcome back, {userData.name}! 👑</h1>
                <p className="text-primary-100 text-lg">Complete control over the job portal ecosystem</p>
                <div className="flex items-center space-x-4 mt-4">
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">
                      {statsLoading ? (
                        <span className="inline-block w-20 h-4 bg-white/30 rounded animate-pulse"></span>
                      ) : (
                        `Total Users: ${stats.totalCandidates + stats.totalRecruiters}`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-sm">
                      {statsLoading ? (
                        <span className="inline-block w-24 h-4 bg-white/30 rounded animate-pulse"></span>
                      ) : (
                        `Pending Payments: ${stats.pendingPayments}`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <Building className="w-4 h-4" />
                    <span className="text-sm">
                      {statsLoading ? (
                        <span className="inline-block w-32 h-4 bg-white/30 rounded animate-pulse"></span>
                      ) : (
                        `Recruiters: ${stats.verifiedRecruiters} verified, ${stats.unverifiedRecruiters} pending`
                      )}
                    </span>
                  </div>
                </div>
              </div>
              <div className="hidden lg:block">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
                  <Crown className="w-12 h-12 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>

        

        

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Candidates */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-600 mb-2">Total Candidates</h3>
                {statsLoading ? (
                  <div className="animate-pulse">
                    <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                  </div>
                ) : (
                  <>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{stats.totalCandidates}</div>
                    <p className="text-sm text-green-600">Active users</p>
                  </>
                )}
              </div>
              <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center">
                <Users className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </div>

          {/* Total Recruiters */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-600 mb-2">Total Recruiters</h3>
                {statsLoading ? (
                  <div className="animate-pulse">
                    <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-32"></div>
                  </div>
                ) : (
                  <>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{stats.totalRecruiters}</div>
                    <p className="text-sm text-blue-600">{stats.verifiedRecruiters} verified, {stats.unverifiedRecruiters} pending</p>
                  </>
                )}
              </div>
              <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center">
                <Building className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </div>

          {/* Active Jobs */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-600 mb-2">Active Jobs</h3>
                {statsLoading ? (
                  <div className="animate-pulse">
                    <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                  </div>
                ) : (
                  <>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{stats.totalJobs}</div>
                    <p className="text-sm text-purple-600">Posted jobs</p>
                  </>
                )}
              </div>
              <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center">
                <FileText className="w-8 h-8 text-purple-600" />
              </div>
            </div>
          </div>

          {/* Pending Payments */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-600 mb-2">Pending Payments</h3>
                {statsLoading ? (
                  <div className="animate-pulse">
                    <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-28"></div>
                  </div>
                ) : (
                  <>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{stats.pendingPayments}</div>
                    <p className="text-sm text-orange-600">Require attention</p>
                  </>
                )}
              </div>
              <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center">
                <Clock className="w-8 h-8 text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Payment Management */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8" id="subscription-control">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Subscription Payment Management</h3>
                <p className="text-sm text-gray-600">Manage pending subscription payments</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                {stats.pendingPayments} Pending
              </span>
            </div>
          </div>

          {/* Payment Table */}
          {subscriptionsLoading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-600"></div>
              <p className="mt-4 text-gray-600">Loading subscriptions...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recruiter</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact Info</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {subscriptions.map((subscription) => (
                    <tr key={subscription.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                            <Building className="w-4 h-4 text-white" />
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-900">
                              {subscription.recruiter?.name || 'Unknown'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {subscription.recruiter?.company_name || 'No company'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm text-gray-500">
                            {subscription.recruiter?.email || 'No email'}
                          </p>
                          <p className="text-xs text-gray-400 max-w-xs truncate" title={subscription.recruiter?.address || 'No address'}>
                            {subscription.recruiter?.address || 'No address'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {subscription.plan?.name || 'Unknown Plan'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {subscription.plan?.candidate_limit || 0} candidates
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          ₹{subscription.plan?.price || 0}
                        </div>
                        <div className="text-xs text-gray-500">
                          {subscription.payment_method}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(subscription.payment_status)}`}>
                          {subscription.payment_status === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                          {subscription.payment_status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                          {subscription.payment_status === 'failed' && <AlertCircle className="w-3 h-3 mr-1" />}
                          {subscription.payment_status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(subscription.start_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {subscription.payment_status === 'pending' && (
                          <Button
                            onClick={() => handleConfirmPayment(subscription.id)}
                            disabled={loading}
                            className="bg-green-600 hover:bg-green-700 text-white"
                            size="sm"
                          >
                            {loading ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            ) : (
                              <CheckCircle className="w-4 h-4 mr-1" />
                            )}
                            Confirm Payment
                          </Button>
                        )}
                        {subscription.payment_status === 'completed' && (
                          <span className="text-green-600 flex items-center">
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Confirmed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {subscriptions.length === 0 && !subscriptionsLoading && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No subscriptions found</h3>
              <p className="text-gray-600">Subscriptions will appear here when recruiters purchase plans.</p>
            </div>
          )}
        </div>

        {/* Recruiter Management Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Building className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Recruiter Management</h3>
                <p className="text-sm text-gray-600">Verify and manage recruiter accounts</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => navigate('/recruiter-management')}
                size="sm"
              >
                <Building className="w-4 h-4 mr-2" />
                Full Management
              </Button>
              <Button
                onClick={() => navigate('/admin/users')}
                variant="outline"
                size="sm"
              >
                View All Users
              </Button>
            </div>
          </div>

          {/* Live Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600">Total Recruiters</p>
                  <p className="text-2xl font-bold text-blue-900">{stats.totalRecruiters}</p>
                </div>
                <Building className="w-8 h-8 text-blue-500" />
              </div>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600">Verified</p>
                  <p className="text-2xl font-bold text-green-900">{stats.verifiedRecruiters}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
            </div>
            <div className="bg-yellow-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-600">Pending Verification</p>
                  <p className="text-2xl font-bold text-yellow-900">{stats.unverifiedRecruiters}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-500" />
              </div>
            </div>
          </div>

          {usersLoading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-4 text-gray-600">Loading recruiters...</p>
            </div>
          ) : usersError ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-lg font-medium text-red-900 mb-2">Error Loading Users</h3>
              <p className="text-red-600 mb-4">{usersError}</p>
              <Button onClick={loadUsers} variant="outline">
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Recruiter
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.filter(user => user.type === 'recruiter').slice(0, 5).map((user) => (
                    <tr key={`recruiter-${user.id}`} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                            <Building className="w-5 h-5 text-white" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {user.name || 'N/A'}
                            </div>
                            <div className="text-sm text-gray-500">
                              ID: {user.id}
                            </div>
                            {user.company_name && (
                              <div className="text-xs text-blue-600">
                                {user.company_name}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          <div className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {user.email || 'N/A'}
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <Phone className="w-3 h-3" />
                            {user.phone || 'N/A'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {user.verified ? (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-500" />
                          )}
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                            user.verified 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {user.verified ? 'Verified' : 'Unverified'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex gap-2">
                          {!user.verified ? (
                            <Button
                              size="sm"
                              onClick={() => handleVerifyRecruiter(user.id)}
                              disabled={loading}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {loading ? (
                                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                              ) : (
                                <CheckCircle className="w-3 h-3 mr-1" />
                              )}
                              Verify
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUnverifyRecruiter(user.id)}
                              disabled={loading}
                              className="border-red-300 text-red-700 hover:bg-red-50"
                            >
                              {loading ? (
                                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                              ) : (
                                <XCircle className="w-3 h-3 mr-1" />
                              )}
                              Unverify
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {users.filter(user => user.type === 'recruiter').length === 0 && (
                <div className="text-center py-8">
                  <Building className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No recruiters found</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="admin-management">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">Admin</p>
                <p className="text-sm text-gray-600">Management</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Admin Management</h3>
            <p className="text-gray-600 text-sm mb-4">Create and manage other admin accounts</p>
            <Button 
              onClick={() => navigate('/admin/management')}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              <Shield className="w-4 h-4 mr-2" />
              Manage Admins
            </Button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="user-overview">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{stats.totalCandidates + stats.totalRecruiters}</p>
                <p className="text-sm text-gray-600">Total Users</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">User Overview</h3>
            <p className="text-gray-600 text-sm mb-4">Monitor all candidates and recruiters</p>
            <div className="space-y-2">
              <Button 
                onClick={() => navigate('/admin/users')}
                variant="outline"
                className="w-full"
              >
                <Users className="w-4 h-4 mr-2" />
                View All Users
              </Button>
              <Button 
                onClick={() => navigate('/recruiter-management')}
                variant="outline"
                className="w-full"
              >
                <Building className="w-4 h-4 mr-2" />
                Manage Recruiters
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="subscription-control">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{stats.totalSubscriptions}</p>
                <p className="text-sm text-gray-600">Subscriptions</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Subscription Control</h3>
            <p className="text-gray-600 text-sm mb-4">Manage all subscription plans and payments</p>
            <Button 
              onClick={() => navigate('/admin/subscription-management')}
              variant="outline"
              className="w-full"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Manage Subscriptions
            </Button>
          </div>
        </div>

        {/* System Status */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-gray-500 to-gray-600 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">System Status</h3>
                <p className="text-sm text-gray-600">Real-time dashboard information</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Data Status</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {usersLoading || statsLoading || subscriptionsLoading ? 'Loading...' : 'Live'}
                  </p>
                </div>
                <div className={`w-3 h-3 rounded-full ${
                  usersLoading || statsLoading || subscriptionsLoading ? 'bg-yellow-400' : 'bg-green-400'
                }`}></div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Last Refresh</p>
                  <p className="text-lg font-semibold text-gray-900">{formatTimeAgo(lastUpdated)}</p>
                </div>
                <RefreshCw className="w-5 h-5 text-gray-400" />
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">API Status</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {usersError ? 'Error' : 'Connected'}
                  </p>
                </div>
                <div className={`w-3 h-3 rounded-full ${
                  usersError ? 'bg-red-400' : 'bg-green-400'
                }`}></div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Actions</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {stats.pendingPayments + stats.unverifiedRecruiters}
                  </p>
                </div>
                <Zap className="w-5 h-5 text-gray-400" />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        userData={userData}
        userType="admin"
      />
    </div>
  );
};

export default MasterAdminDashboard; 