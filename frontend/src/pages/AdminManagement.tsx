import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';
import { UserPlus, Building, Mail, Lock, Phone, MapPin, Shield } from 'lucide-react';
import ApiService from '../api/api';

interface AdminSignupData {
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  company_name: string;
}

const AdminManagement: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<AdminSignupData>({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    company_name: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Check if user is master admin
  useEffect(() => {
    const userType = localStorage.getItem('user_type');
    console.log('Current user type:', userType);
    
    if (userType !== 'master_admin') {
      console.log('User is not master admin, redirecting to appropriate dashboard');
      if (userType === 'admin') {
        // Show a message that only master admins can access this page
        alert('Access Denied: Only Master Admins can manage admin accounts. Please log in as a Master Admin to access this feature.');
        navigate('/admin/dashboard');
      } else {
        navigate('/admin/login');
      }
      return;
    }
    
    console.log('User is master admin, proceeding with admin management');
  }, [navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await ApiService.adminSignup(formData);
      console.log('Admin created successfully, redirecting to master admin dashboard...');
      console.log('Current user type:', localStorage.getItem('user_type'));
      console.log('Current user data:', localStorage.getItem('user_data'));
      
      setMessage('Admin created successfully!');
      
      // Immediate redirect without setTimeout to avoid race conditions
      console.log('Navigating to /master-admin/dashboard');
      navigate('/master-admin/dashboard');
    } catch (error: any) {
      setMessage(error.response?.data?.detail || 'Failed to create admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Management</h1>
          <p className="text-gray-600">Create new admin accounts</p>
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <Shield className="w-4 h-4 inline mr-2" />
              <strong>Master Admin Only:</strong> This feature is restricted to Master Admin accounts only.
            </p>
          </div>
        </div>

        <Card className="max-w-2xl mx-auto">
          <div className="p-6">
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                <UserPlus className="w-8 h-8 text-white" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <UserPlus className="w-4 h-4 inline mr-2" />
                    Full Name
                  </label>
                  <Input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Mail className="w-4 h-4 inline mr-2" />
                    Email Address
                  </label>
                  <Input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter email address"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Lock className="w-4 h-4 inline mr-2" />
                    Password
                  </label>
                  <Input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Enter password"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Phone className="w-4 h-4 inline mr-2" />
                    Phone Number
                  </label>
                  <Input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Enter phone number"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="w-4 h-4 inline mr-2" />
                    Address
                  </label>
                  <Input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Enter address"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Building className="w-4 h-4 inline mr-2" />
                    Company Name
                  </label>
                  <Input
                    type="text"
                    name="company_name"
                    value={formData.company_name}
                    onChange={handleInputChange}
                    placeholder="Enter company name"
                    required
                  />
                </div>
              </div>

              {message && (
                <div className={`p-3 rounded-lg text-sm ${
                  message.includes('successfully') 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-red-100 text-red-700'
                }`}>
                  {message}
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                >
                  {loading ? 'Creating Admin...' : 'Create Admin'}
                </Button>
                
              </div>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminManagement; 