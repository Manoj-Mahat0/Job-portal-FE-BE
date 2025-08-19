import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { ApiService } from '../api/api';
import { User, Mail, Phone, ArrowLeft, CheckCircle, Building } from 'lucide-react';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';

const RecruiterSignup: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState<'signup' | 'otp'>('signup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    company_name: ''
  });

  const [otpData, setOtpData] = useState({
    email: '',
    otp: ''
  });

  // Validation states
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [phoneError, setPhoneError] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
    });
  }, []);

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    } else if (emailAvailable === false) {
      newErrors.email = 'This email is already registered. Please use a different email or login instead.';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (phoneError) {
      newErrors.phone = phoneError;
    }

    if (!formData.company_name.trim()) {
      newErrors.company_name = 'Company name is required';
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Address is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
    
    // Check email availability when email field changes
    if (field === 'email' && value.trim()) {
      checkEmailAvailability(value.trim());
    }
  };

  const handlePhoneChange = (phone: string, country: any) => {
    const localNumber = phone.replace(country.dialCode, '');
    if (localNumber.length !== 10) {
      setPhoneError('Phone number must be exactly 10 digits after country code');
    } else {
      setPhoneError('');
    }
    setFormData(prev => ({ ...prev, phone }));
    if (errors.phone) {
      setErrors(prev => ({ ...prev, phone: '' }));
    }
  };

  const checkEmailAvailability = async (email: string) => {
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      setEmailAvailable(null);
      return;
    }

    setCheckingEmail(true);
    try {
      // Try to check if email exists as a recruiter
      await ApiService.recruiterSendOTP(email);
      // If no error, email exists as recruiter
      setEmailAvailable(false);
      setErrors(prev => ({ ...prev, email: 'Email already registered as a recruiter. Please login instead.' }));
    } catch (err: any) {
      if (err.response?.status === 404) {
        // Email not found as recruiter, now check candidate
        try {
          // Try to check if email exists as a candidate
          await ApiService.candidateSendOTP(email);
          // If no error, email exists as candidate
          setEmailAvailable(false);
          setErrors(prev => ({ ...prev, email: 'Email already registered as a candidate. Please use a different email.' }));
        } catch (candidateErr: any) {
          if (candidateErr.response?.status === 404) {
            // Email not found in either table, available for signup
            setEmailAvailable(true);
            setErrors(prev => ({ ...prev, email: '' }));
          } else {
            // Some other error, assume available
            setEmailAvailable(true);
            setErrors(prev => ({ ...prev, email: '' }));
          }
        }
      } else {
        // Some other error, assume available
        setEmailAvailable(true);
        setErrors(prev => ({ ...prev, email: '' }));
      }
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) return;

    setLoading(true);
    try {
      const fullPhone = countryCode + phone;
      const response = await ApiService.recruiterSignup({ ...formData, phone: fullPhone });
      setSuccess('Account created successfully! Please check your email for OTP.');
      setOtpData(prev => ({ ...prev, email: formData.email }));
      setStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await ApiService.recruiterSendOTP(formData.email);
      // Check if OTP is in the response message (for development)
      const message = response.data.message;
      if (message.includes('For development, your OTP is:')) {
        setSuccess(message);
      } else {
        setSuccess('OTP sent successfully! Please check your email.');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await ApiService.recruiterVerifyOTP(otpData.email, otpData.otp);
      setSuccess('Login successful! Redirecting to dashboard...');
      
      // Store user data in localStorage
      localStorage.setItem('user_token', 'recruiter_token'); // In real app, use actual token
      localStorage.setItem('user_type', 'recruiter');
      localStorage.setItem('user_data', JSON.stringify(response.data.recruiter));
      
      setTimeout(() => {
        navigate('/recruiter/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 shadow-xl rounded-2xl bg-white p-8" data-aos="fade-up">
        {/* Logo/Icon */}
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center mb-4 shadow-lg">
            <Building className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            {step === 'signup' ? 'Create Your Recruiter Account' : 'Verify Your Email'}
          </h2>
          <p className="text-gray-600 mb-2">
            {step === 'signup'
              ? 'Create your recruiter profile and start hiring'
              : 'Enter the OTP sent to your email'}
          </p>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
            <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
            <p className="text-green-600 text-sm">{success}</p>
          </div>
        )}

        {/* Signup Form */}
        {step === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-6">
            {/* Required Fields */}
            <div className="space-y-4">
              <Input
                label={<span>Full Name <span className="text-red-500">*</span></span>}
                type="text"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                error={errors.name}
                required
                icon={<User className="w-5 h-5" />}
              />
              <Input
                label={<span>Email Address <span className="text-red-500">*</span></span>}
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                error={errors.email}
                required
                icon={<Mail className="w-5 h-5" />}
                helperText="We'll never share your email."
              />
              {/* Email availability indicator */}
              {formData.email.trim() && (
                <div className="flex items-center space-x-2 text-sm">
                  {checkingEmail ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <span className="text-blue-600">Checking email availability...</span>
                    </>
                  ) : emailAvailable === true ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-green-600">Email available for signup</span>
                    </>
                  ) : emailAvailable === false ? (
                    <>
                      <div className="w-4 h-4 bg-red-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">×</span>
                      </div>
                      <span className="text-red-600">Email already registered</span>
                    </>
                  ) : null}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number <span className="text-red-500">*</span></label>
                <div className="flex gap-2">
                  <select
                    className="block w-28 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:ring-blue-500 focus:border-blue-500"
                    value={countryCode}
                    onChange={e => setCountryCode(e.target.value)}
                    required
                  >
                    <option value="+91">🇮🇳 India (+91)</option>
                    <option value="+1">🇺🇸 United States (+1)</option>
                    <option value="+44">🇬🇧 United Kingdom (+44)</option>
                    <option value="+61">🇦🇺 Australia (+61)</option>
                    <option value="+81">🇯🇵 Japan (+81)</option>
                    <option value="+49">🇩🇪 Germany (+49)</option>
                    <option value="+33">🇫🇷 France (+33)</option>
                    <option value="+39">🇮🇹 Italy (+39)</option>
                    <option value="+7">🇷🇺 Russia (+7)</option>
                    <option value="+55">🇧🇷 Brazil (+55)</option>
                    <option value="+86">🇨🇳 China (+86)</option>
                  </select>
                  <input
                    type="text"
                    className={`block w-full px-3 py-2 border ${errors.phone ? 'border-red-500' : 'border-gray-300'} rounded-lg bg-gray-50 text-sm focus:ring-blue-500 focus:border-blue-500`}
                    placeholder="Enter 10-digit phone number"
                    value={phone}
                    onChange={e => {
                      const value = e.target.value.replace(/[^0-9]/g, '');
                      setPhone(value);
                      setFormData(prev => ({ ...prev, phone: value }));
                    }}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    required
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select your country code and enter a 10-digit phone number.
                </p>
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
              </div>
              <Input
                label={<span>Company Name <span className="text-red-500">*</span></span>}
                type="text"
                placeholder="Enter your company name"
                value={formData.company_name}
                onChange={(e) => handleInputChange('company_name', e.target.value)}
                error={errors.company_name}
                required
                icon={<Building className="w-5 h-5" />}
              />
              <Input
                label={<span>Address <span className="text-red-500">*</span></span>}
                type="text"
                placeholder="Enter your address"
                value={formData.address}
                onChange={e => handleInputChange('address', e.target.value)}
                required
                error={errors.address}
              />
            </div>
            <Button
              type="submit"
              loading={loading}
              className="w-full text-lg py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg shadow"
              size="lg"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>
            <div className="text-center">
              <p className="text-gray-600">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/recruiter/login')}
                  className="text-primary-600 hover:text-primary-700 font-medium"
                >
                  Sign in
                </button>
              </p>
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
              value={otpData.otp}
              onChange={(e) => setOtpData(prev => ({ ...prev, otp: e.target.value }))}
              maxLength={6}
              required
            />
            <div className="space-y-4">
              <Button
                type="submit"
                loading={loading}
                className="w-full"
                size="lg"
              >
                Verify OTP
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleSendOTP}
                loading={loading}
                className="w-full"
              >
                Resend OTP
              </Button>
            </div>
            <div className="text-center">
              <p className="text-gray-600">
                Didn't receive the code?{' '}
                <button
                  type="button"
                  onClick={handleSendOTP}
                  disabled={loading}
                  className="text-primary-600 hover:text-primary-700 font-medium disabled:opacity-50"
                >
                  Resend
                </button>
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default RecruiterSignup; 