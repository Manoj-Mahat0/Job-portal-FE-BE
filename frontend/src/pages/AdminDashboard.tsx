import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Settings, LogOut, Bell, Plus, Eye, CreditCard,
  Building, User, Shield, BarChart3, FileText, Crown,
  CheckCircle, Clock, AlertCircle, DollarSign, TrendingUp, Database, RefreshCw, XCircle, Mail
} from 'lucide-react';
import Button from '../components/ui/Button';
import NotificationBell from '../components/NotificationBell';
import ProfileModal from '../components/ProfileModal';
import { ApiService } from '../api/api';

const AdminDashboard: React.FC = () => {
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
  
  // Recruiter management states
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [recruitersLoading, setRecruitersLoading] = useState(false);
  const [recruitersError, setRecruitersError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'verified' | 'unverified'>('all');
  
  // Profile modal state
  const [showProfileModal, setShowProfileModal] = useState(false);

  useEffect(() => {
    const userDataStr = localStorage.getItem('user_data');
    if (userDataStr && userDataStr !== '{}') {
      const data = JSON.parse(userDataStr);
      setUserData(data);
      loadStats();
      loadSubscriptions();
      loadRecruiters();
    }
  }, []);

  const loadRecruiters = async () => {
    try {
      setRecruitersLoading(true);
      setRecruitersError('');
      
      const response = await ApiService.adminGetAllRecruiters();
      console.log('Recruiters response:', response);
      
      const recruitersData = Array.isArray(response.data) ? response.data : [];
      setRecruiters(recruitersData);
      
      // Update stats with verified/unverified counts
      const verifiedCount = recruitersData.filter((r: any) => r.verified).length;
      const unverifiedCount = recruitersData.filter((r: any) => !r.verified).length;
      
      setStats(prev => ({
        ...prev,
        verifiedRecruiters: verifiedCount,
        unverifiedRecruiters: unverifiedCount
      }));
      
    } catch (error: any) {
      console.error('Failed to load recruiters:', error);
      setRecruitersError('Failed to load recruiters. Please try again.');
      setRecruiters([]);
    } finally {
      setRecruitersLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const [candidatesRes, recruitersRes, jobsRes, subscriptionsRes] = await Promise.all([
        ApiService.getAllCandidates(),
        ApiService.getAllRecruiters(),
        ApiService.getAllJobs(),
        ApiService.adminGetAllSubscriptions()
      ]);

      const pendingCount = subscriptionsRes.data.filter((sub: any) => sub.payment_status === 'pending').length;

      setStats({
        totalCandidates: candidatesRes.data.length,
        totalRecruiters: recruitersRes.data.length,
        totalJobs: jobsRes.data.length,
        totalSubscriptions: subscriptionsRes.data.length,
        pendingPayments: pendingCount,
        verifiedRecruiters: recruitersRes.data.filter((r: any) => r.verified).length,
        unverifiedRecruiters: recruitersRes.data.filter((r: any) => !r.verified).length
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const loadSubscriptions = async () => {
    try {
      const response = await ApiService.adminGetAllSubscriptions();
      setSubscriptions(response.data);
    } catch (error) {
      console.error('Failed to load subscriptions:', error);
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

  const handleVerifyRecruiter = async (recruiterId: number) => {
    try {
      setLoading(true);
      await ApiService.adminVerifyRecruiter(recruiterId);
      await loadRecruiters(); // Refresh recruiters list
      await loadStats(); // Refresh stats
      alert('Recruiter verified successfully!');
    } catch (error) {
      console.error('Failed to verify recruiter:', error);
      alert('Failed to verify recruiter');
    } finally {
      setLoading(false);
    }
  };

  const handleUnverifyRecruiter = async (recruiterId: number) => {
    try {
      setLoading(true);
      await ApiService.adminUnverifyRecruiter(recruiterId);
      await loadRecruiters(); // Refresh recruiters list
      await loadStats(); // Refresh stats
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

  const getFilteredRecruiters = () => {
    let filtered = recruiters;
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter((recruiter) =>
        recruiter.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recruiter.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recruiter.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recruiter.address?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Filter by verification status
    if (filterStatus === 'verified') {
      filtered = filtered.filter((recruiter) => recruiter.verified);
    } else if (filterStatus === 'unverified') {
      filtered = filtered.filter((recruiter) => !recruiter.verified);
    }
    
    return filtered;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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
                <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900">JobPortal Admin</span>
              </div>
            </div>

            <div className="flex items-center space-x-4">


              <NotificationBell userType="admin" userId={userData.id} />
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
                  <p className="text-xs text-gray-500">Admin</p>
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
                <h1 className="text-3xl font-bold mb-2">Welcome back, {userData.name}! 👨‍💼</h1>
                <p className="text-primary-100 text-lg">Manage the job portal ecosystem and support users</p>
                <div className="flex items-center space-x-4 mt-4">
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">Total Users: {stats.totalCandidates + stats.totalRecruiters}</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-sm">Pending Payments: {stats.pendingPayments}</span>
                  </div>
                </div>
              </div>
              <div className="hidden lg:block">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
                  <Shield className="w-12 h-12 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Candidates</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalCandidates}</p>
                <p className="text-xs text-green-600 mt-1">Active users</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Recruiters</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalRecruiters}</p>
                <p className="text-xs text-blue-600 mt-1">
                  {stats.verifiedRecruiters} verified, {stats.unverifiedRecruiters} pending
                </p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Building className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Active Jobs</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalJobs}</p>
                <p className="text-xs text-purple-600 mt-1">Posted jobs</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Subscriptions</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalSubscriptions}</p>
                <p className="text-xs text-orange-600 mt-1">Active plans</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Pending Payments</p>
                <p className="text-3xl font-bold text-gray-900">{stats.pendingPayments}</p>
                <p className="text-xs text-yellow-600 mt-1">Require attention</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Clock className="w-6 h-6 text-white" />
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

          {subscriptions.length === 0 && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No subscriptions found</h3>
              <p className="text-gray-600">Subscriptions will appear here when recruiters purchase plans.</p>
            </div>
          )}
        </div>

        {/* Recruiter Management */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8" id="recruiter-management">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Building className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Recruiter Management</h3>
                <p className="text-sm text-gray-600">View and verify recruiter accounts</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                {stats.verifiedRecruiters || 0} Verified
              </span>
              <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                {stats.unverifiedRecruiters || 0} Pending
              </span>
            </div>
          </div>

          {/* Search and Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search recruiters by name, email, company, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'all' | 'verified' | 'unverified')}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Recruiters</option>
                <option value="verified">Verified Only</option>
                <option value="unverified">Pending Verification</option>
              </select>
              <Button
                onClick={loadRecruiters}
                disabled={recruitersLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                size="sm"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${recruitersLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Error Message */}
          {recruitersError && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-red-400 mr-2" />
                <p className="text-red-600 text-sm">{recruitersError}</p>
              </div>
            </div>
          )}

          {/* Recruiters Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recruiter</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recruitersLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center">
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                        <span className="text-gray-600">Loading recruiters...</span>
                      </div>
                    </td>
                  </tr>
                ) : getFilteredRecruiters().length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Building className="w-8 h-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No recruiters found</h3>
                      <p className="text-gray-600">
                        {searchTerm || filterStatus !== 'all' 
                          ? 'Try adjusting your search or filter criteria.' 
                          : 'Recruiters will appear here when they register.'
                        }
                      </p>
                    </td>
                  </tr>
                ) : (
                  getFilteredRecruiters().map((recruiter) => (
                    <tr key={recruiter.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-white" />
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-900">
                              {recruiter.name || 'Unknown'}
                            </p>
                            <p className="text-xs text-gray-500">
                              ID: #{recruiter.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {recruiter.company_name || 'No company'}
                          </p>
                          <p className="text-xs text-gray-500 max-w-xs truncate" title={recruiter.address || 'No address'}>
                            {recruiter.address || 'No address'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm text-gray-900">
                            {recruiter.email || 'No email'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {recruiter.phone || 'No phone'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          recruiter.verified 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {recruiter.verified ? (
                            <>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Verified
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 mr-1" />
                              Pending
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {recruiter.verified ? (
                            <Button
                              onClick={() => handleUnverifyRecruiter(recruiter.id)}
                              disabled={loading}
                              variant="outline"
                              className="border-yellow-300 text-yellow-700 hover:bg-yellow-50"
                              size="sm"
                            >
                              <AlertCircle className="w-4 h-4 mr-1" />
                              Unverify
                            </Button>
                          ) : (
                            <Button
                              onClick={() => handleVerifyRecruiter(recruiter.id)}
                              disabled={loading}
                              className="bg-green-600 hover:bg-green-700 text-white"
                              size="sm"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Verify
                            </Button>
                          )}
                          
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="user-management">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{stats.totalCandidates + stats.totalRecruiters}</p>
                <p className="text-sm text-gray-600">Users</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">User Management</h3>
            <p className="text-gray-600 text-sm mb-4">Monitor and manage all users</p>
            <Button 
              onClick={() => navigate('/admin/users')}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              <Users className="w-4 h-4 mr-2" />
              Manage Users
            </Button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="subscription-management">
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

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group cursor-pointer" id="job-management">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{stats.totalJobs}</p>
                <p className="text-sm text-gray-600">Jobs</p>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Job Management</h3>
            <p className="text-gray-600 text-sm mb-4">Monitor all job postings</p>
            <Button 
              onClick={() => navigate('/admin/jobs')}
              variant="outline"
              className="w-full"
            >
              <FileText className="w-4 h-4 mr-2" />
              View Jobs
            </Button>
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

export default AdminDashboard; 