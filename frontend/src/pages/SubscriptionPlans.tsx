import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';
import { 
  Check,
  Crown,
  Star,
  Zap,
  Building,
  Users,
  Calendar,
  CreditCard,
  ArrowLeft,
  AlertCircle
} from 'lucide-react';

interface SubscriptionPlan {
  name: string;
  candidate_limit: number;
  price: number;
  description: string;
  features: string[];
  duration_days: number;
}

const SubscriptionPlans: React.FC = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<{ [key: string]: SubscriptionPlan }>({});
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
    });

    // Check if user is logged in and is a recruiter
    const userType = localStorage.getItem('user_type');
    const userData = localStorage.getItem('user_data');
    
    if (!userData || userType !== 'recruiter') {
      navigate('/recruiter/login');
      return;
    }

    loadPlans();
  }, [navigate]);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getSubscriptionPlans();
      setPlans(response.data);
    } catch (err: any) {
      setError('Failed to load subscription plans. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePlanSelect = (planName: string) => {
    setSelectedPlan(planName);
    setError('');
    setSuccess('');
  };

  const handlePurchase = async () => {
    if (!selectedPlan) {
      setError('Please select a plan first.');
      return;
    }

    try {
      setProcessingPayment(true);
      setError('');
      setSuccess('');

      const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
      const recruiterId = userData.id;

      const paymentData = {
        recruiter_id: recruiterId,
        plan_name: selectedPlan,
        upi_id: "8709790175@ibl"
      };

      const response = await ApiService.processPayment(paymentData);
      
      if (response.data.success) {
        setSuccess(response.data.message);
        
        // If it's a trial plan, redirect to dashboard
        if (selectedPlan === 'trial') {
          setTimeout(() => {
            navigate('/recruiter/dashboard');
          }, 2000);
        }
      } else {
        setError('Payment processing failed. Please try again.');
      }
    } catch (err: any) {
      setError('Payment processing failed. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const getPlanIcon = (planName: string) => {
    switch (planName) {
      case 'trial':
        return <Star className="w-8 h-8 text-yellow-500" />;
      case 'basic':
        return <Building className="w-8 h-8 text-blue-500" />;
      case 'premium':
        return <Crown className="w-8 h-8 text-purple-500" />;
      case 'enterprise':
        return <Zap className="w-8 h-8 text-green-500" />;
      default:
        return <Building className="w-8 h-8 text-gray-500" />;
    }
  };

  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'trial':
        return 'border-yellow-200 bg-yellow-50';
      case 'basic':
        return 'border-blue-200 bg-blue-50';
      case 'premium':
        return 'border-purple-200 bg-purple-50';
      case 'enterprise':
        return 'border-green-200 bg-green-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading subscription plans...</p>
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
                <h1 className="text-xl font-bold text-gray-900">Choose Your Plan</h1>
                <p className="text-sm text-gray-600">Select the perfect subscription for your hiring needs</p>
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
            <Check className="w-5 h-5 text-green-500 mr-2" />
            <p className="text-green-600 text-sm">{success}</p>
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {Object.entries(plans).map(([planName, plan]) => (
            <div
              key={planName}
              className={`relative rounded-lg border-2 p-6 transition-all duration-300 hover:shadow-lg ${
                selectedPlan === planName 
                  ? 'border-primary-500 bg-primary-50 shadow-lg' 
                  : getPlanColor(planName)
              }`}
              data-aos="fade-up"
            >
              {/* Popular Badge */}
              {planName === 'premium' && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-1 rounded-full text-xs font-semibold">
                    Most Popular
                  </span>
                </div>
              )}

              {/* Plan Header */}
              <div className="text-center mb-6">
                <div className="flex justify-center mb-4">
                  {getPlanIcon(planName)}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-3xl font-bold text-primary-600">
                    ₹{plan.price}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-gray-500 text-sm">/plan</span>
                  )}
                </div>
                <p className="text-gray-600 text-sm">{plan.description}</p>
              </div>

              {/* Features */}
              <div className="space-y-3 mb-6">
                {plan.features.map((feature, index) => (
                  <div key={index} className="flex items-center">
                    <Check className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{feature}</span>
                  </div>
                ))}
              </div>

              {/* Plan Details */}
              <div className="space-y-2 mb-6 text-sm text-gray-600">
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Users className="w-4 h-4 mr-1" />
                    Candidate Access
                  </span>
                  <span className="font-semibold">{plan.candidate_limit} candidates</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    Duration
                  </span>
                  <span className="font-semibold">{plan.duration_days} days</span>
                </div>
              </div>

              {/* Select Button */}
              <Button
                onClick={() => handlePlanSelect(planName)}
                className={`w-full ${
                  selectedPlan === planName
                    ? 'bg-primary-600 hover:bg-primary-700'
                    : 'bg-white border border-primary-600 text-primary-600 hover:bg-primary-50'
                }`}
              >
                {selectedPlan === planName ? 'Selected' : 'Select Plan'}
              </Button>
            </div>
          ))}
        </div>

        {/* Purchase Section */}
        {selectedPlan && (
          <div className="bg-white rounded-lg shadow-sm border p-6" data-aos="fade-up">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Selected Plan: {plans[selectedPlan]?.name}</h3>
                <p className="text-gray-600">Price: ₹{plans[selectedPlan]?.price}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">UPI ID for payment:</p>
                <p className="font-mono text-lg font-semibold text-primary-600">8709790175@ibl</p>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-blue-500 mr-2 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-900 mb-1">Payment Instructions</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Send ₹{plans[selectedPlan]?.price} to the UPI ID above</li>
                    <li>• Use your company name as payment reference</li>
                    <li>• After payment, click "Confirm Payment" below</li>
                    <li>• For trial plan, activation is instant</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex space-x-4">
              <Button
                onClick={handlePurchase}
                disabled={processingPayment}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                {processingPayment ? 'Processing...' : 'Purchase Plan'}
              </Button>
              <Button
                onClick={() => setSelectedPlan('')}
                variant="outline"
                className="flex-1"
              >
                Change Plan
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubscriptionPlans; 