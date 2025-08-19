import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import { 
  Users, 
  User, 
  Building, 
  Mail, 
  Phone, 
  MapPin, 
  Search, 
  Trash2, 
  Eye,
  Filter,
  RefreshCw,
  Shield,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { ApiService } from '../api/api';

interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  company_name?: string;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  type: 'candidate' | 'recruiter';
  is_deleted?: boolean; // Added for deleted users
}

const AdminUsers: React.FC = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'candidates' | 'recruiters'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showDeleted, setShowDeleted] = useState(false);

  useEffect(() => {
    // Check if user is authenticated as admin
    const userType = localStorage.getItem('user_type');
    const userToken = localStorage.getItem('user_token');
    
    if (!userToken || (userType !== 'admin' && userType !== 'master_admin')) {
      setMessage('Authentication required. Please log in as admin.');
      setLoading(false);
      return;
    }
    
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchTerm, activeTab, statusFilter, showDeleted]);

  useEffect(() => {
    loadUsers();
  }, [showDeleted]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setMessage('');
      
      console.log('Loading users from API...');
      
      // Fetch both candidates and recruiters with include_deleted parameter
      const [candidatesResponse, recruitersResponse] = await Promise.all([
        ApiService.adminGetAllCandidatesWithDeleted(showDeleted), // Use new method
        ApiService.adminGetAllRecruitersWithDeleted(showDeleted)  // Use new method
      ]);

      console.log('Candidates response:', candidatesResponse);
      console.log('Recruiters response:', recruitersResponse);

      const candidates = Array.isArray(candidatesResponse.data) ? candidatesResponse.data : [];
      const recruiters = Array.isArray(recruitersResponse.data) ? recruitersResponse.data : [];

      const allUsers = [
        ...candidates.map((c: any) => ({ 
          ...c, 
          type: 'candidate' as const,
          is_active: c.is_active !== undefined ? c.is_active : true,
          is_deleted: c.is_deleted || false
        })),
        ...recruiters.map((r: any) => ({ 
          ...r, 
          type: 'recruiter' as const,
          is_active: r.is_active !== undefined ? r.is_active : true,
          is_deleted: r.is_deleted || false
        }))
      ];

      console.log('Combined users:', allUsers);
      setUsers(allUsers);
      setMessage(`Successfully loaded ${allUsers.length} users (${candidates.length} candidates, ${recruiters.length} recruiters)`);
    } catch (error: any) {
      console.error('Failed to load users:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data
      });
      
      let errorMessage = 'Failed to load users';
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
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;

    // Filter by active tab
    if (activeTab === 'candidates') {
      filtered = filtered.filter(user => user.type === 'candidate');
    } else if (activeTab === 'recruiters') {
      filtered = filtered.filter(user => user.type === 'recruiter');
    }

    // Filter by status
    if (statusFilter === 'active') {
      filtered = filtered.filter(user => user.is_active === true);
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter(user => user.is_active === false);
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.company_name && user.company_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    setFilteredUsers(filtered);
  };

  const handleDeleteUser = async (userId: number, userType: string) => {
    const user = users.find(u => u.id === userId && u.type === userType);
    const isDeleted = user?.is_deleted;
    
    if (isDeleted) {
      if (!window.confirm(`Are you sure you want to PERMANENTLY delete this ${userType}? This action cannot be undone and will remove all data completely.`)) {
        return;
      }
      
      try {
        await ApiService.adminManualDeleteUser(userType, userId);
        setMessage(`${userType} permanently deleted successfully`);
        loadUsers(); // Reload users
      } catch (error: any) {
        setMessage(error.response?.data?.detail || `Failed to permanently delete ${userType}`);
      }
    } else {
      if (!window.confirm(`Are you sure you want to delete this ${userType}?`)) {
        return;
      }
      
      try {
        await ApiService.adminTerminateUser(userType, userId);
        setMessage(`${userType} deleted successfully`);
        loadUsers(); // Reload users
      } catch (error: any) {
        setMessage(error.response?.data?.detail || `Failed to delete ${userType}`);
      }
    }
  };

  const getTabCount = (type: 'candidate' | 'recruiter') => {
    return users.filter(user => user.type === type).length;
  };

  const getAllCount = () => {
    return users.length;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">User Management</h1>
          <p className="text-gray-600">Manage all candidates and recruiters in the system</p>
          
         
        </div>

        <Card>
          <div className="p-6">
            {/* Tab Navigation */}
            <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('all')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'all'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                All Users ({getAllCount()})
              </button>
              <button
                onClick={() => setActiveTab('candidates')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'candidates'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Candidates ({getTabCount('candidate')})
              </button>
              <button
                onClick={() => setActiveTab('recruiters')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'recruiters'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Recruiters ({getTabCount('recruiter')})
              </button>
            </div>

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
              
              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
              
              {/* Show Deleted Toggle */}
              <label className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-md text-sm cursor-pointer hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={showDeleted}
                  onChange={(e) => setShowDeleted(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Show Inactive
              </label>
              
              <Button
                onClick={loadUsers}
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
                  : 'bg-red-100 text-red-700'
              }`}>
                {message}
              </div>
            )}

            {/* Users Table */}
            {loading ? (
              <div className="text-center py-8">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-500" />
                <p className="text-gray-600">Loading users...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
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
                    {filteredUsers.map((user) => (
                      <tr key={`${user.type}-${user.id}`} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              user.type === 'candidate' 
                                ? 'bg-gradient-to-r from-green-500 to-green-600' 
                                : 'bg-gradient-to-r from-blue-500 to-blue-600'
                            }`}>
                              {user.type === 'candidate' ? (
                                <User className="w-5 h-5 text-white" />
                              ) : (
                                <Building className="w-5 h-5 text-white" />
                              )}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {user.name || 'N/A'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {user.type === 'candidate' ? 'Candidate' : 'Recruiter'} • ID: {user.id}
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
                            {user.address && (
                              <div className="flex items-center gap-1 mt-1">
                                <MapPin className="w-3 h-3" />
                                {user.address}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {/* Verification Status */}
                            <div className="flex items-center gap-1">
                              {user.is_verified ? (
                                <CheckCircle className="w-3 h-3 text-green-500" />
                              ) : (
                                <XCircle className="w-3 h-3 text-red-500" />
                              )}
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                user.is_verified 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {user.is_verified ? 'Verified' : 'Unverified'}
                              </span>
                            </div>
                            
                            {/* Active Status */}
                            <div className="flex items-center gap-1">
                              {user.is_active ? (
                                <CheckCircle className="w-3 h-3 text-green-500" />
                              ) : (
                                <XCircle className="w-3 h-3 text-red-500" />
                              )}
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                user.is_active 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {user.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                            
                            {/* Deleted Status */}
                            {user.is_deleted && (
                              <div className="flex items-center gap-1">
                                <XCircle className="w-3 h-3 text-red-500" />
                                <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-800">
                                  Deleted
                                </span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex gap-2">
                            {user.is_deleted ? (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeleteUser(user.id, user.type)}
                              >
                                <Trash2 className="w-3 h-3" />
                                Hard Delete
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeleteUser(user.id, user.type)}
                              >
                                <Trash2 className="w-3 h-3" />
                                In Active
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {filteredUsers.length === 0 && (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">
                      {activeTab === 'all' ? 'No users found' : 
                       activeTab === 'candidates' ? 'No candidates found' : 'No recruiters found'}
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

export default AdminUsers; 