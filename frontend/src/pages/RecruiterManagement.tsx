import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import { 
  Building, 
  Mail, 
  Phone, 
  MapPin, 
  Search, 
  CheckCircle, 
  XCircle,
  RefreshCw,
  ArrowLeft,
  Shield,
  Users
} from 'lucide-react';
import { ApiService } from '../api/api';

interface Recruiter {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  company_name: string;
  verified: boolean;
  otp_created_at: string | null;
  otp: string | null;
}

const RecruiterManagement: React.FC = () => {
  const navigate = useNavigate();
  const [recruiters, setRecruiters] = useState<Recruiter[]>([]);
  const [filteredRecruiters, setFilteredRecruiters] = useState<Recruiter[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState('');
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  useEffect(() => {
    // Check if user is authenticated as admin
    const userType = localStorage.getItem('user_type');
    const userToken = localStorage.getItem('user_token');
    
    if (!userToken || (userType !== 'admin' && userType !== 'master_admin')) {
      setMessage('Authentication required. Please log in as admin.');
      setLoading(false);
      return;
    }
    
    loadRecruiters();
  }, []);

  useEffect(() => {
    filterRecruiters();
  }, [recruiters, searchTerm]);

  const loadRecruiters = async () => {
    try {
      setLoading(true);
      setMessage('');
      console.log('Loading recruiters...');
      
      const response = await ApiService.adminGetAllRecruiters();
      console.log('Recruiters response:', response);

      const recruitersData = Array.isArray(response.data) ? response.data : [];
      console.log('Recruiters data:', recruitersData);
      
      setRecruiters(recruitersData);
      setMessage(`Successfully loaded ${recruitersData.length} recruiters`);
    } catch (error: any) {
      console.error('Failed to load recruiters:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data
      });
      
      let errorMessage = 'Failed to load recruiters';
      if (error.response?.status === 401) {
        errorMessage = 'Authentication required. Please log in as admin.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Access denied. Admin privileges required.';
      } else if (error.response?.status === 404) {
        errorMessage = 'API endpoint not found. Please check backend configuration.';
      } else if (error.code === 'ERR_NETWORK') {
        errorMessage = 'Network error. Please check if the backend server is running.';
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      }
      
      setMessage(errorMessage);
      setRecruiters([]);
    } finally {
      setLoading(false);
    }
  };

  const filterRecruiters = () => {
    let filtered = recruiters;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(recruiter =>
        recruiter.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recruiter.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recruiter.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recruiter.company_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredRecruiters(filtered);
  };

  const handleVerifyRecruiter = async (recruiterId: number) => {
    try {
      setActionLoading(recruiterId);
      await ApiService.adminVerifyRecruiter(recruiterId);
      setMessage('Recruiter verified successfully!');
      await loadRecruiters(); // Reload recruiters
    } catch (error: any) {
      console.error('Failed to verify recruiter:', error);
      setMessage(error.response?.data?.detail || 'Failed to verify recruiter');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnverifyRecruiter = async (recruiterId: number) => {
    try {
      setActionLoading(recruiterId);
      await ApiService.adminUnverifyRecruiter(recruiterId);
      setMessage('Recruiter unverified successfully!');
      await loadRecruiters(); // Reload recruiters
    } catch (error: any) {
      console.error('Failed to unverify recruiter:', error);
      setMessage(error.response?.data?.detail || 'Failed to unverify recruiter');
    } finally {
      setActionLoading(null);
    }
  };

  const getVerificationStatusColor = (verified: boolean) => {
    return verified 
      ? 'bg-green-100 text-green-800' 
      : 'bg-red-100 text-red-800';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => navigate(-1)}
              className="p-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Recruiter Management</h1>
              <p className="text-gray-600">Verify and manage all recruiter accounts</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <Building className="w-6 h-6 text-white" />
            </div>
            <span className="text-lg font-semibold text-gray-700">
              {recruiters.length} Recruiters
            </span>
          </div>
        </div>

        <Card>
          <div className="p-6">
            {/* Search Controls */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Search by name, email, address, or company..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Button
                onClick={loadRecruiters}
                variant="outline"
                className="flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </Button>
            </div>

            {message && (
              <div className={`p-3 rounded-lg text-sm mb-4 ${
                message.includes('successfully') 
                  ? 'bg-green-100 text-green-700' 
                  : message.includes('Failed') || message.includes('Error')
                  ? 'bg-red-100 text-red-700'
                  : 'bg-blue-100 text-blue-700'
              }`}>
                {message}
              </div>
            )}

            {/* Recruiters Table */}
            {loading ? (
              <div className="text-center py-8">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-500" />
                <p className="text-gray-600">Loading recruiters...</p>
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
                    {filteredRecruiters.map((recruiter) => (
                      <tr key={recruiter.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                              <Building className="w-5 h-5 text-white" />
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {recruiter.name || 'N/A'}
                              </div>
                              <div className="text-sm text-gray-500">
                                ID: {recruiter.id}
                              </div>
                              {recruiter.company_name && (
                                <div className="text-xs text-blue-600 font-medium">
                                  {recruiter.company_name}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            <div className="flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {recruiter.email || 'N/A'}
                            </div>
                            <div className="flex items-center gap-1 mt-1">
                              <Phone className="w-3 h-3" />
                              {recruiter.phone || 'N/A'}
                            </div>
                            {recruiter.address && (
                              <div className="flex items-center gap-1 mt-1">
                                <MapPin className="w-3 h-3" />
                                {recruiter.address}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {recruiter.verified ? (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500" />
                            )}
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${getVerificationStatusColor(recruiter.verified)}`}>
                              {recruiter.verified ? 'Verified' : 'Unverified'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex gap-2">
                            {!recruiter.verified ? (
                              <Button
                                size="sm"
                                onClick={() => handleVerifyRecruiter(recruiter.id)}
                                disabled={actionLoading === recruiter.id}
                                className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                              >
                                {actionLoading === recruiter.id ? (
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
                                onClick={() => handleUnverifyRecruiter(recruiter.id)}
                                disabled={actionLoading === recruiter.id}
                                className="border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-50"
                              >
                                {actionLoading === recruiter.id ? (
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
                
                {filteredRecruiters.length === 0 && (
                  <div className="text-center py-8">
                    <Building className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">
                      {searchTerm ? 'No recruiters match your search' : 'No recruiters found'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default RecruiterManagement;
