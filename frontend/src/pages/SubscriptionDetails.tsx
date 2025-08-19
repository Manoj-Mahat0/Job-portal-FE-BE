import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { 
  ArrowLeft,
  CreditCard,
  Eye,
  Calendar,
  DollarSign,
  Users,
  TrendingUp,
  CheckCircle,
  Clock,
  AlertCircle,
  RefreshCw,
  Download
} from 'lucide-react';
import { ApiService } from '../api/api';

interface SubscriptionData {
  has_active_subscription: boolean;
  current_plan?: string;
  candidate_limit?: number;
  candidates_viewed: number;
  remaining_candidates?: number;
  subscription_end_date?: string;
  payment_status?: string;
  plan_price?: number;
  plan_duration?: number;
}

const SubscriptionDetails: React.FC = () => {
  const navigate = useNavigate();
  const [subscriptionData, setSubscriptionData] = useState<SubscriptionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    const userDataStr = localStorage.getItem('user_data');
    if (userDataStr && userDataStr !== '{}') {
      const data = JSON.parse(userDataStr);
      setUserData(data);
      loadSubscriptionData(data.id);
    } else {
      navigate('/recruiter/login');
    }
  }, [navigate]);

  const loadSubscriptionData = async (recruiterId: number) => {
    try {
      setLoading(true);
      setError('');

      const response = await ApiService.getRecruiterSubscriptionStatusNew(recruiterId);
      setSubscriptionData(response.data);
    } catch (err: any) {
      console.error('Error loading subscription data:', err);
      setError('Failed to load subscription data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDaysRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getUsagePercentage = () => {
    if (!subscriptionData?.candidate_limit || subscriptionData.candidate_limit === 0) return 0;
    return Math.round((subscriptionData.candidates_viewed / subscriptionData.candidate_limit) * 100);
  };

  const getStatusColor = (hasActive: boolean) => {
    return hasActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
  };

  const getStatusText = (hasActive: boolean) => {
    return hasActive ? 'Active' : 'Inactive';
  };

  const exportSubscriptionData = () => {
    if (!subscriptionData) return;

    const data = {
      'Subscription Status': subscriptionData.has_active_subscription ? 'Active' : 'Inactive',
      'Plan Name': subscriptionData.current_plan || 'No Plan',
      'Candidate Limit': subscriptionData.candidate_limit || 0,
      'Candidates Viewed': subscriptionData.candidates_viewed,
      'Remaining Candidates': subscriptionData.remaining_candidates || 0,
      'Usage Percentage': `${getUsagePercentage()}%`,
      'End Date': subscriptionData.subscription_end_date ? formatDate(subscriptionData.subscription_end_date) : 'N/A',
      'Days Remaining': subscriptionData.subscription_end_date ? getDaysRemaining(subscriptionData.subscription_end_date) : 'N/A'
    };

    const csvContent = [
      Object.keys(data).join(','),
      Object.values(data).join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `subscription_details_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading subscription details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center text-primary-600 hover:text-primary-700"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </button>
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Subscription Details</h1>
                <p className="text-sm text-gray-600">Your subscription information and usage</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button onClick={() => loadSubscriptionData(userData.id)} className="flex items-center space-x-2">
                <RefreshCw className="w-4 h-4" />
                <span>Refresh</span>
              </Button>
              <Button 
                variant="outline" 
                onClick={exportSubscriptionData}
                className="flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Export</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* User Info */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{userData?.name}</h2>
              <p className="text-sm text-gray-600">{userData?.email}</p>
              <p className="text-sm text-gray-600">{userData?.company_name}</p>
            </div>
            <div className="text-right">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(subscriptionData?.has_active_subscription || false)}`}>
                {getStatusText(subscriptionData?.has_active_subscription || false)}
              </span>
            </div>
          </div>
        </div>

        {/* Subscription Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Plan Name */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Current Plan</p>
                <p className="text-2xl font-bold text-gray-900">
                  {subscriptionData?.current_plan || 'No Plan'}
                </p>
                <p className="text-sm text-gray-600">
                  {subscriptionData?.has_active_subscription ? 'Active Subscription' : 'No Active Plan'}
                </p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          {/* Candidate Views */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Candidates Viewed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {subscriptionData?.candidates_viewed || 0}
                </p>
                <p className="text-sm text-gray-600">
                  of {subscriptionData?.candidate_limit || 0} limit
                </p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                <Eye className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          {/* Remaining Views */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Remaining Views</p>
                <p className="text-2xl font-bold text-gray-900">
                  {subscriptionData?.remaining_candidates || 0}
                </p>
                <p className="text-sm text-gray-600">
                  {getUsagePercentage()}% used
                </p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          {/* Subscription End Date */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Expires On</p>
                <p className="text-lg font-bold text-gray-900">
                  {subscriptionData?.subscription_end_date 
                    ? formatDate(subscriptionData.subscription_end_date)
                    : 'N/A'
                  }
                </p>
                <p className="text-sm text-gray-600">
                  {subscriptionData?.subscription_end_date 
                    ? `${getDaysRemaining(subscriptionData.subscription_end_date)} days remaining`
                    : 'No active subscription'
                  }
                </p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Usage Progress */}
        {subscriptionData?.has_active_subscription && (
          <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Usage Progress</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Candidate Views</span>
                  <span>{subscriptionData.candidates_viewed} / {subscriptionData.candidate_limit}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${getUsagePercentage()}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {getUsagePercentage()}% of your candidate view limit used
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4">
          <Button 
            onClick={() => navigate('/recruiter/subscription-plans')}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <CreditCard className="w-4 h-4 mr-2" />
            Manage Subscription
          </Button>
          
          
        </div>
      </div>
    </div>
  );
};

export default SubscriptionDetails;
