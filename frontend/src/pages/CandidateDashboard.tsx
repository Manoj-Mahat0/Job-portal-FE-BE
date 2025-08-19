import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { ApiService } from '../api/api';
import NotificationBell from '../components/NotificationBell';
import ProfileModal from '../components/ProfileModal';
import { 
  User, 
  LogOut, 
  Briefcase, 
  Bell, 
  Settings, 
  Search, 
  Filter, 
  MapPin, 
  Globe, 
  DollarSign, 
  Building,
  Calendar,
  Eye,
  Send,
  Star,
  TrendingUp,
  Users,
  Award,
  Heart,
  CheckCircle,
  Play,
  Bookmark,
  Mail
} from 'lucide-react';

const CandidateDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [filteredJobs, setFilteredJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [savedJobs, setSavedJobs] = useState<Set<number>>(new Set());
  const [appliedJobs, setAppliedJobs] = useState<Set<number>>(new Set());
  const [applications, setApplications] = useState<any[]>([]);

  // Filter states
  const [filters, setFilters] = useState({
    company: '',
    language: '',
    location: '',
    jobType: '',
    salaryRange: [0, 200000] // [min, max] for slider
  });

  useEffect(() => {
    // Check if user is logged in
    const userType = localStorage.getItem('user_type');
    const userToken = localStorage.getItem('user_token');
    
    // Check if user is properly logged in
    if (!userType || !userToken) {
      navigate('/login');
      return;
    }
    
    // Check if user is a candidate
    if (userType !== 'candidate') {
      navigate('/login');
      return;
    }
    
    const userDataStr = localStorage.getItem('user_data');
    
    if (userDataStr) {
      try {
        const data = JSON.parse(userDataStr);
        
        // Ensure we have valid user data with an ID
        if (!data || !data.id) {
          console.error('Invalid user data structure:', data);
          // Try to load user data from backend
          loadUserDataFromBackend();
          return;
        }
        
        console.log('Setting user data:', data);
        setUserData(data);
        loadJobs();
        
        // Load applications with the valid candidate ID
          loadApplications(data.id);
        
      } catch (parseError) {
        console.error('Error parsing user data:', parseError);
        // Clear corrupted data and redirect to login
        localStorage.removeItem('user_data');
        navigate('/login');
      }
    } else {
      navigate('/login');
    }
  }, [navigate]);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getAllJobs();
      setJobs(response.data);
      setFilteredJobs(response.data);
    } catch (err: any) {
      console.error('Failed to load jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadApplications = async (candidateId: number) => {
    try {
      console.log('Loading applications for candidate ID:', candidateId);
      const response = await ApiService.getCandidateApplications(candidateId);
      console.log('Applications response:', response.data);
      setApplications(response.data);
      // Create a set of applied job IDs for quick lookup
      const appliedJobIds = new Set<number>(response.data.map((app: any) => app.job_id as number));
      setAppliedJobs(appliedJobIds);
    } catch (err: any) {
      console.error('Failed to load applications for candidate ID:', candidateId, 'Error:', err);
      if (err.response) {
        console.error('Response status:', err.response.status);
        console.error('Response data:', err.response.data);
      }
    }
  };

  const loadUserDataFromBackend = async () => {
    try {
      // Get email from localStorage or try to find it in other stored data
      const userDataStr = localStorage.getItem('user_data');
      let email: string | null = null;
      
      if (userDataStr && userDataStr !== '{}') {
        try {
          const data = JSON.parse(userDataStr);
          email = data.email;
        } catch (e) {
          console.error('Error parsing user data for email:', e);
        }
      }
      
      // If no email found, try to get it from other sources
      if (!email) {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            email = user.email;
          } catch (e) {
            console.error('Error parsing user object for email:', e);
          }
        }
      }
      
      if (!email) {
        const adminUserStr = localStorage.getItem('adminUser');
        if (adminUserStr) {
          try {
            const adminUser = JSON.parse(adminUserStr);
            email = adminUser.email;
          } catch (e) {
            console.error('Error parsing adminUser for email:', e);
          }
        }
      }
      
      if (!email) {
        const roleStr = localStorage.getItem('role');
        if (roleStr) {
          try {
            const role = JSON.parse(roleStr);
            email = role.email;
          } catch (e) {
            console.error('Error parsing role for email:', e);
          }
        }
      }
      
      if (!email) {
        // Try to get email from user manually
        const manualEmail = prompt('Please enter your email address to load your profile:');
        if (manualEmail && manualEmail.trim()) {
          email = manualEmail.trim();
        } else {
          alert('Unable to load your profile data. Please log out and log in again.');
          return;
        }
      }
      
      if (!email) {
        console.error('No email found in any localStorage source');
        return;
      }
      
      console.log('Attempting to load candidate data for email:', email);
      
      // Try to get candidate data by email
      const response = await ApiService.getCandidateByEmail(email);
      
      if (response.data) {
        const candidateData = response.data;
        console.log('Successfully loaded candidate data:', candidateData);
        
        // Store the complete data in localStorage
        localStorage.setItem('user_data', JSON.stringify(candidateData));
        setUserData(candidateData);
        
        // Load applications if we have a valid ID
        if (candidateData.id) {
          console.log('Loading applications for candidate ID:', candidateData.id);
          loadApplications(candidateData.id);
        } else {
          console.error('Candidate data missing ID:', candidateData);
        }
      }
    } catch (error: any) {
      console.error('Error loading user data from backend:', error);
      // Show user-friendly error
      if (error.response?.status === 404) {
        alert('Profile not found. Please contact support.');
      } else {
        alert('Failed to load profile data. Please try refreshing the page.');
      }
    }
  };

  const getJobsToDisplay = () => {
    if (activeTab === 'all') {
      return filteredJobs;
    } else if (activeTab === 'saved') {
      return filteredJobs.filter(job => savedJobs.has(job.id));
    } else if (activeTab === 'applied') {
      return applications.map(app => app.job).filter(Boolean);
    }
    return [];
  };

  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleSalaryRangeChange = (values: number[]) => {
    setFilters(prev => ({ ...prev, salaryRange: values }));
  };

  const applyFilters = () => {
    let filtered = jobs;

    if (filters.company) {
      filtered = filtered.filter(job => 
        job.recruiter?.company_name?.toLowerCase().includes(filters.company.toLowerCase())
      );
    }

    if (filters.language) {
      filtered = filtered.filter(job => 
        job.language?.toLowerCase().includes(filters.language.toLowerCase())
      );
    }

    if (filters.location) {
      filtered = filtered.filter(job => 
        job.location?.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    if (filters.jobType) {
      filtered = filtered.filter(job => 
        job.job_type === filters.jobType
      );
    }

    // Salary range filtering
    const [minSalary, maxSalary] = filters.salaryRange;
    if (minSalary > 0 || maxSalary < 200000) {
      filtered = filtered.filter(job => {
        const jobMin = job.salary_min || 0;
        const jobMax = job.salary_max || 0;
        
        // Job has salary range
        if (jobMin > 0 && jobMax > 0) {
          return jobMin <= maxSalary && jobMax >= minSalary;
        }
        // Job has only min salary
        else if (jobMin > 0) {
          return jobMin <= maxSalary;
        }
        // Job has only max salary
        else if (jobMax > 0) {
          return jobMax >= minSalary;
        }
        // Job has no salary info
        return true;
      });
    }

    setFilteredJobs(filtered);
  };

  const clearFilters = () => {
    setFilters({
      company: '',
      language: '',
      location: '',
      jobType: '',
      salaryRange: [0, 200000]
    });
    setFilteredJobs(jobs);
  };

  const handleLogout = () => {
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_type');
    localStorage.removeItem('user_data');
    localStorage.removeItem('saved_jobs'); // Clear saved jobs on logout
    navigate('/');
  };

  const toggleSavedJob = (jobId: number) => {
    setSavedJobs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(jobId)) {
        newSet.delete(jobId);
      } else {
        newSet.add(jobId);
      }
      
      // Save to localStorage
      const savedJobsArray = Array.from(newSet);
      localStorage.setItem('saved_jobs', JSON.stringify(savedJobsArray));
      
      return newSet;
    });
  };

  const handleApplyNow = async (jobId: number) => {
    if (!userData?.id) {
      alert('Please login to apply for jobs');
      return;
    }

    try {
      // Check if already applied
      if (appliedJobs.has(jobId)) {
        alert('You have already applied for this job!');
        return;
      }

      // Apply for the job
      await ApiService.applyForJob(jobId, userData.id);
      
      // Update local state
      setAppliedJobs(prev => new Set([...prev, jobId]));
      
      // Reload applications to get updated data
      await loadApplications(userData.id);
      
      alert('Application submitted successfully!');
    } catch (err: any) {
      console.error('Failed to apply for job:', err);
      alert(err.response?.data?.detail || 'Failed to apply for job. Please try again.');
    }
  };

  const formatSalary = (min: number | null, max: number | null) => {
    if (!min && !max) return 'Not specified';
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
    if (min) return `$${min.toLocaleString()}+`;
    if (max) return `Up to $${max.toLocaleString()}`;
    return 'Not specified';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getJobTypeColor = (jobType: string) => {
    const colors = {
      'full-time': 'bg-blue-100 text-blue-800',
      'part-time': 'bg-green-100 text-green-800',
      'contract': 'bg-purple-100 text-purple-800',
      'internship': 'bg-orange-100 text-orange-800'
    };
    return colors[jobType as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  // Fetch latest candidate profile from backend
  const fetchCandidateProfile = async (id: number) => {
    try {
      const response = await ApiService.getCandidateProfile(id);
      setUserData(response.data);
    } catch (error) {
      console.error('Failed to fetch candidate profile:', error);
    }
  };

  // Open modal and fetch latest profile
  const handleOpenProfileModal = () => {
    if (userData?.id) {
      fetchCandidateProfile(userData.id);
    }
    setIsProfileModalOpen(true);
  };

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Enhanced Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold text-gray-900">JobPortal</span>
                <p className="text-xs text-gray-500">Find Your Dream Job</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <NotificationBell userType="candidate" userId={userData.id} />
              <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Settings className="w-5 h-5" />
              </button>
              
              <Button
                variant="outline"
                onClick={handleOpenProfileModal}
                className="flex items-center space-x-2"
              >
                <User className="w-4 h-4" />
                <span>View Profile</span>
              </Button>
              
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
        <div className="mb-8">
          <div className="bg-gradient-to-r from-primary-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">Welcome back, {userData.name}! 👋</h1>
                <p className="text-primary-100 text-lg">Discover amazing opportunities that match your skills</p>
                <div className="flex items-center space-x-4 mt-4">
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-sm">Active Jobs: {jobs.length}</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">Top Companies</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-white/20 rounded-lg px-3 py-1">
                    <Send className="w-4 h-4" />
                    <span className="text-sm">Applied: {applications.length}</span>
                  </div>
                </div>
              </div>
              <div className="hidden lg:block">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
                  <Briefcase className="w-12 h-12 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Jobs</p>
                <p className="text-3xl font-bold text-gray-900">{jobs.length}</p>
                <p className="text-xs text-green-600 mt-1">Available now</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Jobs Applied</p>
                <p className="text-3xl font-bold text-gray-900">{applications.length}</p>
                <p className="text-xs text-blue-600 mt-1">Applications sent</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                <Send className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Saved Jobs</p>
                <p className="text-3xl font-bold text-gray-900">{savedJobs.size}</p>
                <p className="text-xs text-purple-600 mt-1">Bookmarked</p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Bookmark className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Job Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === 'all'
                  ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              All Jobs ({filteredJobs.length})
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === 'saved'
                  ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Saved Jobs ({savedJobs.size})
            </button>
            <button
              onClick={() => setActiveTab('applied')}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === 'applied'
                  ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Applied Jobs ({applications.length})
            </button>
          </div>
        </div>

        {/* Job Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6 p-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Company</label>
              <input
                type="text"
                value={filters.company}
                onChange={e => handleFilterChange('company', e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Company name"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Language</label>
              <input
                type="text"
                value={filters.language}
                onChange={e => handleFilterChange('language', e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Language"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Location</label>
              <input
                type="text"
                value={filters.location}
                onChange={e => handleFilterChange('location', e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Location"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Job Type</label>
              <select
                value={filters.jobType}
                onChange={e => handleFilterChange('jobType', e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All</option>
                <option value="full-time">Full Time</option>
                <option value="part-time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Salary Range</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={filters.salaryRange[0]}
                  min={0}
                  max={filters.salaryRange[1]}
                  onChange={e => handleSalaryRangeChange([Number(e.target.value), filters.salaryRange[1]])}
                  className="w-20 px-2 py-1 border border-gray-300 rounded-lg focus:outline-none"
                  placeholder="Min"
                />
                <span>-</span>
                <input
                  type="number"
                  value={filters.salaryRange[1]}
                  min={filters.salaryRange[0]}
                  max={200000}
                  onChange={e => handleSalaryRangeChange([filters.salaryRange[0], Number(e.target.value)])}
                  className="w-20 px-2 py-1 border border-gray-300 rounded-lg focus:outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={applyFilters} className="bg-primary-600 hover:bg-primary-700 text-white">Apply Filters</Button>
              <Button onClick={clearFilters} variant="outline">Clear</Button>
            </div>
          </div>
        </div>

        {/* Jobs List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">
                {activeTab === 'all' ? 'Available Jobs' : activeTab === 'saved' ? 'Saved Jobs' : 'Applied Jobs'} (
                  {activeTab === 'all' ? filteredJobs.length : 
                   activeTab === 'saved' ? Array.from(savedJobs).length : 
                   applications.length})
              </h2>
              {loading && (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
                  <span className="text-sm text-gray-600">Loading...</span>
                </div>
              )}
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading jobs...</p>
              </div>
            ) : getJobsToDisplay().length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Briefcase className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {activeTab === 'all' ? 'No jobs found' : activeTab === 'saved' ? 'No saved jobs' : 'No applied jobs'}
                </h3>
                <p className="text-gray-600">
                  {activeTab === 'all' ? 'Try adjusting your filters or check back later.' : 
                   activeTab === 'saved' ? 'Start saving jobs you\'re interested in!' : 
                   'Start applying for jobs you\'re interested in!'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {getJobsToDisplay().map((job) => (
                  <div key={job.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                        <button
                          onClick={() => toggleSavedJob(job.id)}
                        className={`p-1.5 rounded-lg transition-colors ${
                            savedJobs.has(job.id)
                              ? 'text-red-500 bg-red-50 hover:bg-red-100'
                              : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${savedJobs.has(job.id) ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                      
                      <div className="space-y-2 mb-3">
                        <div className="flex items-center space-x-1 text-sm text-gray-600">
                          <Building className="w-3 h-3" />
                        <span>{job.recruiter?.company_name || 'Unknown Company'}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-sm text-gray-600">
                          <MapPin className="w-3 h-3" />
                        <span>{job.location}</span>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                          {job.language}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getJobTypeColor(job.job_type)}`}>
                          {job.job_type.replace('-', ' ')}
                        </span>
                      </div>
                      
                    <p className="text-gray-600 text-sm mb-4">
                        {job.description}
                      </p>

                    <div className="flex flex-col space-y-2">
                      <Button 
                        size="sm" 
                        className="w-full"
                        onClick={() => navigate(`/job/${job.id}`)}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                      {activeTab === 'applied' ? (
                        <div className="flex items-center justify-center space-x-2 px-3 py-2 bg-green-50 text-green-700 rounded-lg">
                          <CheckCircle className="w-4 h-4" />
                          <span className="text-sm font-medium">Applied</span>
                        </div>
                      ) : (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={() => handleApplyNow(job.id)}
                          disabled={appliedJobs.has(job.id)}
                        >
                          <Send className="w-4 h-4 mr-2" />
                          {appliedJobs.has(job.id) ? 'Already Applied' : 'Apply Now'}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        userData={userData}
        userType="candidate"
        onProfileUpdate={(updatedData) => {
          setUserData(updatedData);
          if (updatedData.id) {
            loadApplications(updatedData.id);
          }
        }}
      />

      <style>{`
        .line-clamp-3 {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default CandidateDashboard; 
