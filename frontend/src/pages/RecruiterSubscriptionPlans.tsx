import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';
import { Crown, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';

// Declare Razorpay as a global variable
declare global {
  interface Window {
    Razorpay: any;
  }
}

interface SubscriptionPlan {
  id: number;
  name: string;
  description: string;
  price: number;
  candidate_limit: number;
  duration_days: number;
  is_active: boolean;
  created_at: string;
}

const RecruiterSubscriptionPlans: React.FC = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    loadPlans();
    const userDataStr = localStorage.getItem('user_data');
    if (userDataStr) {
      setUserData(JSON.parse(userDataStr));
    }
    
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const loadPlans = async () => {
    try {
      const response = await ApiService.getAllSubscriptionPlans();
      if (response.status === 200) {
        setPlans(response.data);
      }
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedPlan || !userData) return;

    try {
      const purchaseData = {
        recruiter_id: userData.id,
        plan_id: selectedPlan.id,
        payment_method: "razorpay"
      };

      const response = await ApiService.purchaseSubscription(purchaseData);
      if (response.status === 200) {
        const { order_id, amount, key, plan_name } = response.data;
        
        // For testing purposes, we'll simulate a successful payment
        if (process.env.NODE_ENV === 'development') {
          // Test mode - simulate successful payment
          const testPaymentResponse = {
            razorpay_payment_id: "pay_test_1234567890",
            razorpay_order_id: order_id, // Use the actual order_id from backend
            razorpay_signature: "test_signature_1234567890"
          };
          
          // Simulate payment success
          setTimeout(() => {
            handlePaymentSuccess(testPaymentResponse);
          }, 1000);
          
          alert('Test mode: Payment simulation successful! Redirecting to dashboard...');
        } else {
          // Production mode - use actual Razorpay
          const options = {
            key: key,
            amount: amount * 100, // Razorpay expects amount in paise
            currency: "INR",
            name: "Job Portal",
            description: `Subscription: ${plan_name}`,
            order_id: order_id,
            handler: function (response: any) {
              // Handle successful payment
              handlePaymentSuccess(response);
            },
            prefill: {
              name: userData.name,
              email: userData.email,
              contact: userData.phone
            },
            theme: {
              color: "#3B82F6"
            }
          };

          const razorpay = new window.Razorpay(options);
          razorpay.open();
        }
        
        setShowPaymentModal(false);
        setSelectedPlan(null);
      }
    } catch (error) {
      console.error('Error purchasing subscription:', error);
      alert('Error purchasing subscription. Please try again.');
    }
  };

  const handlePaymentSuccess = async (paymentResponse: any) => {
    try {
      // Verify payment with backend
      const verifyResponse = await ApiService.verifyPayment(paymentResponse);
      if (verifyResponse.status === 200) {
        alert('Payment successful! Your subscription is now active.');
        navigate('/recruiter/dashboard');
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      alert('Payment verification failed. Please contact support.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading subscription plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Subscription Plans</h1>
                <p className="text-gray-600">Choose a plan to access candidate profiles</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-white rounded-lg shadow-lg p-6 border-2 hover:border-blue-500 transition-colors">
              <div className="text-center mb-6">
                <Crown className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="text-4xl font-bold text-blue-600 mb-2">
                  ₹{plan.price.toLocaleString()}
                </div>
                <p className="text-gray-600">{plan.duration_days} days</p>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                  <span>{plan.candidate_limit} candidate profiles</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                  <span>{plan.duration_days} days access</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                  <span>Unlimited job postings</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                  <span>Email support</span>
                </div>
              </div>
              
              <p className="text-gray-600 text-sm mb-6">{plan.description}</p>
              
              <Button
                onClick={() => {
                  setSelectedPlan(plan);
                  setShowPaymentModal(true);
                }}
                className="w-full bg-blue-600 hover:bg-blue-700"
                disabled={!plan.is_active}
              >
                {plan.is_active ? 'Purchase Plan' : 'Plan Unavailable'}
              </Button>
            </div>
          ))}
        </div>

        {plans.length === 0 && (
          <div className="text-center py-12">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No subscription plans available</h3>
            <p className="text-gray-600">Please contact admin to create subscription plans.</p>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedPlan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Purchase {selectedPlan.name}</h3>
            
            <div className="space-y-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-2">Plan Details:</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Price:</span>
                    <span className="font-semibold">₹{selectedPlan.price.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Candidates:</span>
                    <span className="font-semibold">{selectedPlan.candidate_limit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Duration:</span>
                    <span className="font-semibold">{selectedPlan.duration_days} days</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-yellow-50 rounded-lg p-4">
                <h4 className="font-semibold text-yellow-900 mb-2">Payment Instructions:</h4>
                <p className="text-sm text-yellow-800">
                  After clicking "Purchase", you'll be redirected to Razorpay's secure payment gateway to complete your payment.
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button onClick={() => setShowPaymentModal(false)} variant="outline">
                Cancel
              </Button>
              <Button onClick={handlePurchase} className="bg-blue-600 hover:bg-blue-700">
                Purchase Now
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterSubscriptionPlans; 