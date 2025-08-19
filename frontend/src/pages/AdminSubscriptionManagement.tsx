import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';
import { 
  Crown,
  Users,
  Calendar,
  CreditCard,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Plus,
  ArrowLeft,
  Eye,
  DollarSign,
  Clock
} from 'lucide-react';

interface Subscription {
  id: number;
  recruiter_id: number;
  plan_name: string;
  candidate_limit: number;
  price?: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  payment_status: string;
  payment_method?: string;
  transaction_id?: string;
  upi_id?: string;
  recruiter?: {
    id: number;
    name: string;
    email: string;
    address: string;
    company_name: string;
  };
}

interface SubscriptionPlan {
  id?: number;
  name: string;
  description: string;
  price: number;
  candidate_limit: number;
  duration_days: number;
  is_active: boolean;
  created_at?: string;
}

const AdminSubscriptionManagement: React.FC = () => {
  const navigate = useNavigate();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [plansLoading, setPlansLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCreatePlanModal, setShowCreatePlanModal] = useState(false);
  const [showEditPlanModal, setShowEditPlanModal] = useState(false);
  const [showDeletePlanModal, setShowDeletePlanModal] = useState(false);
  const [createPlanData, setCreatePlanData] = useState<SubscriptionPlan>({
    name: '',
    description: '',
    price: 0,
    candidate_limit: 0,
    duration_days: 0,
    is_active: true
  });
  const [editPlanData, setEditPlanData] = useState<SubscriptionPlan>({
    name: '',
    description: '',
    price: 0,
    candidate_limit: 0,
    duration_days: 0,
    is_active: true
  });
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [deletingPlan, setDeletingPlan] = useState(false);
  const [showInactivePlans, setShowInactivePlans] = useState(true);

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
    });

    // Check if user is logged in and is an admin
    const userType = localStorage.getItem('user_type');
    const userData = localStorage.getItem('user_data');
    
    if (!userData || (userType !== 'admin' && userType !== 'master_admin')) {
      navigate('/admin/login');
      return;
    }

    loadSubscriptions();
    loadSubscriptionPlans();
  }, [navigate]);

  const loadSubscriptions = async () => {
    try {
      setLoading(true);
      console.log('Loading subscriptions...');
      const response = await ApiService.adminGetAllSubscriptions();
      console.log('Subscriptions response:', response);
      console.log('Subscriptions data:', response.data);
      
      // Ensure we have an array and validate the data
      if (response.data && Array.isArray(response.data)) {
        console.log(`✅ Loaded ${response.data.length} subscriptions`);
        setSubscriptions(response.data);
        
        // Log summary calculations
        const totalSubs = response.data.length;
        const activeSubs = response.data.filter((s: any) => s.is_active).length;
        const pendingPayments = response.data.filter((s: any) => s.payment_status === 'pending').length;
        const totalRevenue = response.data.reduce((sum: number, s: any) => sum + (s.price || 0), 0);
        
        console.log('Summary calculations:', {
          totalSubscriptions: totalSubs,
          activeSubscriptions: activeSubs,
          pendingPayments,
          totalRevenue
        });
      } else {
        console.warn('⚠️ Subscriptions response data is not an array:', response.data);
        setSubscriptions([]);
      }
      
    } catch (err: any) {
      console.error('Failed to load subscriptions:', err);
      setError('Failed to load subscriptions. Please try again.');
      setSubscriptions([]);
    } finally {
      setLoading(false);
    }
  };

  const loadSubscriptionPlans = async () => {
    try {
      setPlansLoading(true);
      console.log('Loading subscription plans...');
      const response = await ApiService.getAllSubscriptionPlans();
      console.log('Subscription plans response:', response);
      console.log('Subscription plans data:', response.data);
      
      // Ensure we have an array and validate the data
      if (response.data && Array.isArray(response.data)) {
        console.log(`✅ Loaded ${response.data.length} subscription plans`);
        setSubscriptionPlans(response.data);
      } else {
        console.warn('⚠️ Response data is not an array:', response.data);
        setSubscriptionPlans([]);
      }
    } catch (err: any) {
      console.error('Failed to load subscription plans:', err);
      setError('Failed to load subscription plans. Please try again.');
      setSubscriptionPlans([]);
    } finally {
      setPlansLoading(false);
    }
  };

  const handleUpdatePlan = async () => {
    try {
      setUpdatingPlan(true);
      
      if (!selectedPlan?.id) {
        setError('No plan selected for update.');
        return;
      }

      const response = await ApiService.updateSubscriptionPlan(selectedPlan.id, editPlanData);
      const updatedPlan = response.data;
      setSuccess(`Plan "${updatedPlan.name}" updated successfully!`);
      setShowEditPlanModal(false);
      setSelectedPlan(null);
      
      // Reload plans to show updated data
      await loadSubscriptionPlans();
    } catch (err: any) {
      console.error('Failed to update subscription plan:', err);
      setError(`Failed to update subscription plan: ${err.message}`);
    } finally {
      setUpdatingPlan(false);
    }
  };

  const handleDeletePlan = async () => {
    try {
      setDeletingPlan(true);
      
      if (!selectedPlan?.id) {
        setError('No plan selected for deletion.');
        return;
      }

      const response = await ApiService.deleteSubscriptionPlan(selectedPlan.id);
      const result = response.data;
      setSuccess(`Plan "${selectedPlan.name}" deleted successfully!`);
      setShowDeletePlanModal(false);
      setSelectedPlan(null);
      
      // Reload plans to show updated data
      await loadSubscriptionPlans();
    } catch (err: any) {
      console.error('Failed to delete subscription plan:', err);
      setError(`Failed to delete subscription plan: ${err.message}`);
    } finally {
      setDeletingPlan(false);
    }
  };

  const openEditPlanModal = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setEditPlanData({
      name: plan.name,
      description: plan.description,
      price: plan.price,
      candidate_limit: plan.candidate_limit,
      duration_days: plan.duration_days,
      is_active: plan.is_active
    });
    setShowEditPlanModal(true);
  };

  const openDeletePlanModal = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setShowDeletePlanModal(true);
  };

  const handleConfirmPayment = async (subscriptionId: number) => {
    try {
      await ApiService.adminConfirmSubscriptionPayment(subscriptionId);
      setSuccess('Payment confirmed successfully!');
      loadSubscriptions(); // Reload to get updated data
    } catch (err: any) {
      setError('Failed to confirm payment. Please try again.');
    }
  };

  const handleDeleteSubscription = async (subscriptionId: number) => {
    try {
      await ApiService.adminDeleteSubscription(subscriptionId);
      setSuccess('Subscription deleted successfully!');
      setShowDeleteModal(false);
      setSelectedSubscription(null);
      loadSubscriptions(); // Reload to get updated data
    } catch (err: any) {
      setError('Failed to delete subscription. Please try again.');
    }
  };

  const handleUpdateSubscription = async (subscriptionId: number, updateData: any) => {
    try {
      await ApiService.adminUpdateSubscription(subscriptionId, updateData);
      setSuccess('Subscription updated successfully!');
      setShowEditModal(false);
      setSelectedSubscription(null);
      loadSubscriptions(); // Reload to get updated data
    } catch (err: any) {
      setError('Failed to update subscription. Please try again.');
    }
  };

  const handleCreatePlan = async () => {
    try {
      setCreatingPlan(true);
      
      // Validate required fields
      if (!createPlanData.name || !createPlanData.description || createPlanData.price <= 0 || createPlanData.candidate_limit <= 0 || createPlanData.duration_days <= 0) {
        setError('Please fill in all required fields with valid values.');
        return;
      }

      const response = await ApiService.createSubscriptionPlan(createPlanData);
      const newPlan = response.data;
      setSuccess(`Subscription plan "${newPlan.name}" created successfully!`);
      setShowCreatePlanModal(false);
      
      // Reset form data
      setCreatePlanData({
        name: '',
        description: '',
        price: 0,
        candidate_limit: 0,
        duration_days: 0,
        is_active: true
      });
      
      // Reload subscriptions to show the new plan
      loadSubscriptions();
    } catch (err: any) {
      console.error('Failed to create subscription plan:', err);
      setError(`Failed to create subscription plan: ${err.message}`);
    } finally {
      setCreatingPlan(false);
    }
  };

  const resetCreatePlanForm = () => {
    setCreatePlanData({
      name: '',
      description: '',
      price: 0,
      candidate_limit: 0,
      duration_days: 0,
      is_active: true
    });
    setError('');
  };

  const filteredSubscriptions = subscriptions.filter(subscription => {
    const matchesSearch = 
      subscription.recruiter?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subscription.recruiter?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subscription.recruiter?.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subscription.plan_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      filterStatus === 'all' ||
      (filterStatus === 'active' && subscription.is_active) ||
      (filterStatus === 'inactive' && !subscription.is_active) ||
      (filterStatus === 'pending' && subscription.payment_status === 'pending') ||
      (filterStatus === 'completed' && subscription.payment_status === 'completed');

    return matchesSearch && matchesFilter;
  });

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

  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'trial':
        return 'bg-yellow-100 text-yellow-800';
      case 'basic':
        return 'bg-blue-100 text-blue-800';
      case 'premium':
        return 'bg-purple-100 text-purple-800';
      case 'enterprise':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading subscriptions...</p>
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
              
              <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Subscription Management</h1>
                <p className="text-sm text-gray-600">Manage all recruiter subscriptions</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error and Success Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
            <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
            <p className="text-green-600 text-sm">{success}</p>
          </div>
        )}

        {/* Header with Create Plan Button */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Subscription Plans & Management</h2>
            <p className="text-gray-600">Create new plans and manage existing subscriptions</p>
          </div>
          <Button
            onClick={() => setShowCreatePlanModal(true)}
            className="bg-primary-600 hover:bg-primary-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create New Plan
          </Button>
        </div>

        

        {/* Debug Data Section */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6" data-aos="fade-up">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-800">Debug Data</h3>
            <Button
              onClick={() => {
                console.log('Current state:', {
                  subscriptionPlans,
                  subscriptions,
                  plansLoading,
                  loading
                });
              }}
              variant="outline"
              size="sm"
            >
              Log to Console
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium text-gray-700">Subscription Plans:</p>
              <p className="text-gray-600">Total: {subscriptionPlans.length}</p>
              <p className="text-gray-600">Active: {subscriptionPlans.filter(p => p.is_active).length}</p>
              <p className="text-gray-600">Inactive: {subscriptionPlans.filter(p => !p.is_active).length}</p>
              <p className="text-gray-600">Loading: {plansLoading ? 'Yes' : 'No'}</p>
            </div>
            <div>
              <p className="font-medium text-gray-700">Subscriptions:</p>
              <p className="text-gray-600">Total: {subscriptions.length}</p>
              <p className="text-gray-600">Active: {subscriptions.filter(s => s.is_active).length}</p>
              <p className="text-gray-600">Loading: {loading ? 'Yes' : 'No'}</p>
            </div>
          </div>
          {subscriptionPlans.length > 0 && (
            <div className="mt-3 p-3 bg-white rounded border">
              <p className="font-medium text-gray-700 mb-2">Plan Details:</p>
              {subscriptionPlans.map((plan, index) => (
                <div key={plan.id || index} className={`text-xs mb-1 ${plan.is_active ? 'text-gray-600' : 'text-gray-400'}`}>
                  {plan.name}: ₹{plan.price} - {plan.candidate_limit} candidates - {plan.is_active ? '✅ Active' : '❌ Inactive'}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8" data-aos="fade-up">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Plans</p>
                <p className="text-2xl font-bold text-gray-900">{subscriptionPlans.length}</p>
                <p className="text-xs text-gray-500">All subscription plans</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Crown className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Plans</p>
                <p className="text-2xl font-bold text-gray-900">
                  {subscriptionPlans.filter(p => p.is_active).length}
                </p>
                <p className="text-xs text-gray-500">Currently active plans</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Subscriptions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {subscriptions.length}
                </p>
                <p className="text-xs text-gray-500">Recruiter subscriptions</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-900">
                  ₹{subscriptionPlans.reduce((sum, p) => sum + (p.price || 0), 0).toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">From all plans</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Plans Section */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8" data-aos="fade-up">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Subscription Plans</h3>
              <p className="text-sm text-gray-600">Manage available subscription plans for recruiters</p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="showInactivePlans"
                  checked={showInactivePlans}
                  onChange={(e) => setShowInactivePlans(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="showInactivePlans" className="text-sm text-gray-600">
                  Show Inactive Plans
                </label>
              </div>
              <Button
                onClick={() => setShowCreatePlanModal(true)}
                className="bg-primary-600 hover:bg-primary-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Plan
              </Button>
            </div>
          </div>

          {plansLoading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              <p className="mt-4 text-gray-600">Loading subscription plans...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Plan Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Pricing & Limits
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {subscriptionPlans
                    .filter(plan => showInactivePlans || plan.is_active)
                    .map((plan) => (
                    <tr key={plan.id} className={`hover:bg-gray-50 ${!plan.is_active ? 'bg-gray-50' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 flex items-center">
                            {plan.name}
                            {!plan.is_active && (
                              <span className="ml-2 text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">
                                INACTIVE
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500 max-w-xs truncate" title={plan.description}>
                            {plan.description}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">₹{plan.price.toLocaleString()}</div>
                          <div className="text-xs text-gray-500">{plan.candidate_limit} candidates</div>
                          <div className="text-xs text-gray-500">{plan.duration_days} days</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {plan.is_active ? (
                            <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-500 mr-2" />
                          )}
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                            plan.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {plan.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {plan.created_at ? new Date(plan.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => openEditPlanModal(plan)}
                            className="text-primary-600 hover:text-primary-900"
                            title="Edit Plan"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openDeletePlanModal(plan)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete Plan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {subscriptionPlans.length === 0 && !plansLoading && (
            <div className="text-center py-8">
              <Crown className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No subscription plans found</p>
              <p className="text-sm text-gray-500">Create your first plan to get started</p>
            </div>
          )}
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8" data-aos="fade-up">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search by recruiter name, email, address, or plan..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending Payment</option>
                <option value="completed">Completed Payment</option>
              </select>
            </div>
          </div>
        </div>

        {/* Subscriptions Table */}
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden" data-aos="fade-up">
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
                    Plan
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSubscriptions.map((subscription) => (
                  <tr key={subscription.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {subscription.recruiter?.name || 'Unknown'}
                        </div>
                        <div className="text-xs text-gray-400">
                          {subscription.recruiter?.company_name || 'No company'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm text-gray-500">
                          {subscription.recruiter?.email || 'No email'}
                        </div>
                        <div className="text-xs text-gray-400 max-w-xs truncate" title={subscription.recruiter?.address || 'No address'}>
                          {subscription.recruiter?.address || 'No address'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPlanColor(subscription.plan_name)}`}>
                        {subscription.plan_name}
                      </span>
                      <div className="text-xs text-gray-500 mt-1">
                        {subscription.candidate_limit} candidates
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {subscription.is_active ? (
                          <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500 mr-2" />
                        )}
                        <span className="text-sm text-gray-900">
                          {subscription.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(subscription.payment_status)}`}>
                        {subscription.payment_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{subscription.price ? subscription.price.toLocaleString() : '0'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            setSelectedSubscription(subscription);
                            setShowEditModal(true);
                          }}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {subscription.payment_status === 'pending' && (
                          <button
                            onClick={() => handleConfirmPayment(subscription.id)}
                            className="text-green-600 hover:text-green-900"
                            title="Confirm Payment"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setSelectedSubscription(subscription);
                            setShowDeleteModal(true);
                          }}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredSubscriptions.length === 0 && (
            <div className="text-center py-12">
              <Crown className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No subscriptions found</p>
              <p className="text-sm text-gray-500">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && selectedSubscription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Subscription</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const updateData = {
                plan_name: formData.get('plan_name') as string,
                candidate_limit: parseInt(formData.get('candidate_limit') as string),
                price: parseInt(formData.get('price') as string),
                is_active: formData.get('is_active') === 'true',
                payment_status: formData.get('payment_status') as string,
              };
              handleUpdateSubscription(selectedSubscription.id, updateData);
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Plan Name</label>
                  <input
                    type="text"
                    name="plan_name"
                    defaultValue={selectedSubscription.plan_name}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Candidate Limit</label>
                  <input
                    type="number"
                    name="candidate_limit"
                    defaultValue={selectedSubscription.candidate_limit}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Price</label>
                  <input
                    type="number"
                    name="price"
                    defaultValue={selectedSubscription.price || 0}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <select
                    name="is_active"
                    defaultValue={selectedSubscription.is_active.toString()}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Payment Status</label>
                  <select
                    name="payment_status"
                    defaultValue={selectedSubscription.payment_status}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
              </div>
              <div className="flex space-x-3 mt-6">
                <Button type="submit" className="flex-1">
                  Update Subscription
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedSubscription(null);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedSubscription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center mb-4">
              <AlertCircle className="w-6 h-6 text-red-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Delete Subscription</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this subscription? This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <Button
                onClick={() => handleDeleteSubscription(selectedSubscription.id)}
                className="bg-red-600 hover:bg-red-700 flex-1"
              >
                Delete
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedSubscription(null);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create Plan Modal */}
      {showCreatePlanModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Create New Subscription Plan</h3>
              <button
                onClick={() => {
                  setShowCreatePlanModal(false);
                  resetCreatePlanForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleCreatePlan();
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Plan Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={createPlanData.name}
                    onChange={(e) => setCreatePlanData({...createPlanData, name: e.target.value})}
                    placeholder="e.g., Basic, Professional, Enterprise"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={createPlanData.description}
                    onChange={(e) => setCreatePlanData({...createPlanData, description: e.target.value})}
                    placeholder="Describe the plan features and benefits"
                    rows={3}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={createPlanData.price}
                      onChange={(e) => setCreatePlanData({...createPlanData, price: parseInt(e.target.value) || 0})}
                      placeholder="0"
                      min="0"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Candidate Limit <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={createPlanData.candidate_limit}
                      onChange={(e) => setCreatePlanData({...createPlanData, candidate_limit: parseInt(e.target.value) || 0})}
                      placeholder="0"
                      min="1"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration (Days) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={createPlanData.duration_days}
                    onChange={(e) => setCreatePlanData({...createPlanData, duration_days: parseInt(e.target.value) || 0})}
                    placeholder="30"
                    min="1"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={createPlanData.is_active.toString()}
                    onChange={(e) => setCreatePlanData({...createPlanData, is_active: e.target.value === 'true'})}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <Button
                  type="submit"
                  disabled={creatingPlan}
                  className="flex-1 bg-primary-600 hover:bg-primary-700"
                >
                  {creatingPlan ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    'Create Plan'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCreatePlanModal(false);
                    resetCreatePlanForm();
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Plan Modal */}
      {showEditPlanModal && selectedPlan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Edit Subscription Plan</h3>
              <button
                onClick={() => {
                  setShowEditPlanModal(false);
                  setSelectedPlan(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleUpdatePlan();
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Plan Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editPlanData.name}
                    onChange={(e) => setEditPlanData({...editPlanData, name: e.target.value})}
                    placeholder="e.g., Basic, Professional, Enterprise"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={editPlanData.description}
                    onChange={(e) => setEditPlanData({...editPlanData, description: e.target.value})}
                    placeholder="Describe the plan features and benefits"
                    rows={3}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={editPlanData.price}
                      onChange={(e) => setEditPlanData({...editPlanData, price: parseInt(e.target.value) || 0})}
                      placeholder="0"
                      min="0"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Candidate Limit <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={editPlanData.candidate_limit}
                      onChange={(e) => setEditPlanData({...editPlanData, candidate_limit: parseInt(e.target.value) || 0})}
                      placeholder="0"
                      min="1"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration (Days) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={editPlanData.duration_days}
                    onChange={(e) => setEditPlanData({...editPlanData, duration_days: parseInt(e.target.value) || 0})}
                    placeholder="30"
                    min="1"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editPlanData.is_active.toString()}
                    onChange={(e) => setEditPlanData({...editPlanData, is_active: e.target.value === 'true'})}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <Button
                  type="submit"
                  disabled={updatingPlan}
                  className="flex-1 bg-primary-600 hover:bg-primary-700"
                >
                  {updatingPlan ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    'Update Plan'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEditPlanModal(false);
                    setSelectedPlan(null);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Plan Modal */}
      {showDeletePlanModal && selectedPlan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center mb-4">
              <AlertCircle className="w-6 h-6 text-red-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Delete Subscription Plan</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete the plan "<strong>{selectedPlan.name}</strong>"? This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <Button
                onClick={() => handleDeletePlan()}
                disabled={deletingPlan}
                className="bg-red-600 hover:bg-red-700 flex-1"
              >
                {deletingPlan ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Deleting...
                  </>
                ) : (
                  'Delete Plan'
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeletePlanModal(false);
                  setSelectedPlan(null);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSubscriptionManagement; 