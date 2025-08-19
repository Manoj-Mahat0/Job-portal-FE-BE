import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { ApiService } from '../api/api';
import { Shield, Mail, ArrowLeft, CheckCircle, Lock } from 'lucide-react';
import { config } from '../config/config';

const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isMaster, setIsMaster] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');

  // Validation states
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
    });
  }, []);

  const validateEmail = () => {
    if (!email.trim()) {
      setEmailError('Email is required');
      return false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Please enter a valid email');
      return false;
    }
    setEmailError('');
    return true;
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateEmail()) return;

    setLoading(true);
    try {
      console.log('Sending OTP request...');
      console.log('Email:', email);
      console.log('Is Master:', isMaster);
      console.log('API Base URL:', config.API_BASE_URL);
      console.log('Endpoint:', config.ENDPOINTS.ADMIN_SEND_OTP);
      
      const response = await ApiService.adminSendOTP(email, isMaster);
      
      console.log('OTP Response:', response);
      console.log('Response status:', response.status);
      console.log('Response data:', response.data);
      
      // Check if OTP is in the response message (for development)
      const message = response.data.message;
      if (message.includes('For development, your OTP is:')) {
        setSuccess(message);
      } else {
        setSuccess('OTP sent successfully! Please check your email.');
      }
      setStep('otp');
    } catch (err: any) {
      console.error('OTP Error:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response,
        status: err.response?.status,
        data: err.response?.data,
        config: err.config
      });
      
      let errorMessage = 'Failed to send OTP. Please try again.';
      
      if (err.response?.data?.detail) {
        errorMessage = err.response.data.detail;
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!otp.trim()) {
      setError('Please enter the OTP');
      setLoading(false);
      return;
    }

    try {
      const response = await ApiService.adminVerifyOTP(email, otp, isMaster);
      setSuccess('Login successful! Redirecting to dashboard...');
      
      // Store user data in localStorage
      localStorage.setItem('user_token', 'admin_token'); // In real app, use actual token
      localStorage.setItem('user_type', isMaster ? 'master_admin' : 'admin');
      localStorage.setItem('user_data', JSON.stringify(response.data.admin));
      
      setTimeout(() => {
        navigate(isMaster ? '/master-admin/dashboard' : '/admin/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await ApiService.adminSendOTP(email, isMaster);
      // Check if OTP is in the response message (for development)
      const message = response.data.message;
      if (message.includes('For development, your OTP is:')) {
        setSuccess(message);
      } else {
        setSuccess('OTP resent successfully! Please check your email.');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to resend OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8" data-aos="fade-up">
        {/* Header */}
        <div className="text-center">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </button>
          <div className="w-16 h-16 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            {step === 'email' ? 'Admin Login' : 'Verify Your Email'}
          </h2>
          <p className="text-gray-600">
            {step === 'email' 
              ? 'Sign in to your admin account' 
              : 'Enter the OTP sent to your email'
            }
          </p>
        </div>

        {/* Admin Type Toggle */}
        {step === 'email' && (
          <div className="bg-white rounded-lg p-4 border">
            <p className="text-sm font-medium text-gray-700 mb-3">Login as:</p>
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => setIsMaster(false)}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  !isMaster
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Regular Admin
              </button>
              <button
                type="button"
                onClick={() => setIsMaster(true)}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  isMaster
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Master Admin
              </button>
            </div>
          </div>
        )}

        {/* Error/Success Messages */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
              <p className="text-green-600 text-sm">{success}</p>
            </div>
          </div>
        )}

      

        {/* Email Form */}
        {step === 'email' && (
          <form onSubmit={handleSendOTP} className="space-y-6">
            <Input
              label="Email Address"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
              error={emailError}
              required
              icon={<Mail className="w-5 h-5" />}
            />

            <Button
              type="submit"
              loading={loading}
              className="w-full"
              size="lg"
            >
              Send OTP
            </Button>

            <div className="text-center space-y-4">
              
              
              <div className="flex items-center justify-center space-x-4">
                <div className="flex-1 h-px bg-gray-300"></div>
                <span className="text-gray-500 text-sm">or</span>
                <div className="flex-1 h-px bg-gray-300"></div>
              </div>
              
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-gray-600 hover:text-gray-700 font-medium"
              >
                Sign in as Candidate
              </button>
            </div>
          </form>
        )}

        {/* OTP Verification Form */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOTP} className="space-y-6">
            <Input
              label="OTP Code"
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              required
              icon={<Lock className="w-5 h-5" />}
            />

            <div className="space-y-4">
              <Button
                type="submit"
                loading={loading}
                className="w-full"
                size="lg"
              >
                Verify & Login
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleResendOTP}
                loading={loading}
                className="w-full"
              >
                Resend OTP
              </Button>
            </div>

            <div className="text-center space-y-4">
              <p className="text-gray-600">
                Didn't receive the code?{' '}
                <button
                  type="button"
                  onClick={handleResendOTP}
                  className="text-primary-600 hover:text-primary-700 font-medium"
                >
                  Resend
                </button>
              </p>
              
              <button
                type="button"
                onClick={() => setStep('email')}
                className="text-gray-600 hover:text-gray-700 font-medium"
              >
                ← Back to Email
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminLogin; 