import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { ApiService } from '../api/api';
import { 
  Building, 
  Briefcase, 
  MapPin, 
  DollarSign, 
  Calendar,
  ArrowLeft,
  CheckCircle,
  Globe,
  FileText,
  Edit,
  Trash2,
  Plus,
  X,
  Eye
} from 'lucide-react';

const PostJob: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [jobs, setJobs] = useState<any[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingJob, setEditingJob] = useState<any>(null);
  const [deletingJob, setDeletingJob] = useState<number | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    language: '',
    location: '',
    salary_min: '',
    salary_max: '',
    job_type: 'full-time',
    experience_level: 'entry',
    requirements: '',
    benefits: ''
  });

  const [errors, setErrors] = useState<{[key: string]: string}>({});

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

    const user = JSON.parse(userData);
    // Check if recruiter is verified
    checkRecruiterStatus(user.email);
    // Check subscription status
    checkSubscriptionStatus(user.id);
    // Load recruiter's jobs
    loadJobs();
  }, [navigate]);

  const loadJobs = async () => {
    try {
      const response = await ApiService.getRecruiterJobs();
      setJobs(response.data);
    } catch (err: any) {
      console.error('Failed to load jobs:', err);
    }
  };

  const checkRecruiterStatus = async (email: string) => {
    try {
      const response = await ApiService.recruiterGetStatus(email);
      if (!response.data.verified) {
        setError('Your account needs to be verified by admin before you can post jobs.');
      }
    } catch (err: any) {
      console.error('Failed to check recruiter status:', err);
    }
  };

  const checkSubscriptionStatus = async (recruiterId: number) => {
    try {
      const response = await ApiService.getRecruiterSubscriptionStatusNew(recruiterId);
      setSubscriptionStatus(response.data);
    } catch (err: any) {
      console.error('Failed to check subscription status:', err);
      setSubscriptionStatus({
        has_active_subscription: false,
        candidates_viewed: 0
      });
    }
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Job title is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Job description is required';
    }

    if (!formData.language.trim()) {
      newErrors.language = 'Language requirement is required';
    }

    if (!formData.location.trim()) {
      newErrors.location = 'Job location is required';
    }

    if (formData.salary_min && formData.salary_max) {
      const min = parseInt(formData.salary_min);
      const max = parseInt(formData.salary_max);
      if (min > max) {
        newErrors.salary_max = 'Maximum salary should be greater than minimum salary';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      language: '',
      location: '',
      salary_min: '',
      salary_max: '',
      job_type: 'full-time',
      experience_level: 'entry',
      requirements: '',
      benefits: ''
    });
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Check if recruiter has active subscription
    if (!subscriptionStatus?.has_active_subscription) {
      setError('You need an active subscription to post jobs. Please purchase a subscription plan first.');
      return;
    }

    if (!validateForm()) return;

    setLoading(true);
    try {
      const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
      const jobData = {
        ...formData,
        recruiter_id: userData.id,
        salary_min: formData.salary_min ? parseInt(formData.salary_min) : null,
        salary_max: formData.salary_max ? parseInt(formData.salary_max) : null
      };

      await ApiService.createJob(jobData);
      setSuccess('Job posted successfully!');
      
      // Reset form and close modal
      resetForm();
      setShowCreateModal(false);
      
      // Reload jobs
      await loadJobs();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to post job. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditJob = (job: any) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      description: job.description,
      language: job.language,
      location: job.location,
      salary_min: job.salary_min?.toString() || '',
      salary_max: job.salary_max?.toString() || '',
      job_type: job.job_type,
      experience_level: job.experience_level,
      requirements: job.requirements || '',
      benefits: job.benefits || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !editingJob) return;

    setLoading(true);
    try {
      const jobData = {
        ...formData,
        salary_min: formData.salary_min ? parseInt(formData.salary_min) : null,
        salary_max: formData.salary_max ? parseInt(formData.salary_max) : null
      };

      await ApiService.updateJob(editingJob.id, jobData);
      setSuccess('Job updated successfully!');
      setShowEditModal(false);
      setEditingJob(null);
      await loadJobs();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update job. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteJob = async (jobId: number) => {
    if (!confirm('Are you sure you want to delete this job?')) return;

    setDeletingJob(jobId);
    try {
      await ApiService.deleteJob(jobId);
      setSuccess('Job deleted successfully!');
      await loadJobs();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete job. Please try again.');
    } finally {
      setDeletingJob(null);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              
              <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Job Management</h1>
                <p className="text-sm text-gray-600">Manage your job postings</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error/Success Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
              <p className="text-green-600 text-sm">{success}</p>
            </div>
          </div>
        )}

        {/* Subscription Status */}
        {subscriptionStatus && (
          <div className="mb-6" data-aos="fade-up">
            <div className={`rounded-lg p-4 ${
              subscriptionStatus.has_active_subscription 
                ? 'bg-blue-50 border border-blue-200' 
                : 'bg-orange-50 border border-orange-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {subscriptionStatus.has_active_subscription ? (
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                  ) : (
                    <X className="w-5 h-5 text-orange-600" />
                  )}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">
                      Subscription Status: {subscriptionStatus.has_active_subscription ? 'Active' : 'No Active Plan'}
                    </h3>
                    <p className="text-xs text-gray-600">
                      {subscriptionStatus.has_active_subscription 
                        ? `Current Plan: ${subscriptionStatus.current_plan} - ${subscriptionStatus.remaining_candidates} candidates remaining`
                        : 'You need an active subscription to post jobs and access candidate profiles.'
                      }
                    </p>
                  </div>
                </div>
                {!subscriptionStatus.has_active_subscription && (
                  <Button
                    onClick={() => navigate('/recruiter/subscription-plans')}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2"
                  >
                    Get Subscription
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Jobs List Section */}
        <div className="mb-8" data-aos="fade-up">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Your Job Postings</h2>
            <Button
              onClick={() => {
                resetForm();
                setShowCreateModal(true);
              }}
              className="flex items-center space-x-2"
              disabled={!subscriptionStatus?.has_active_subscription}
            >
              <Plus className="w-4 h-4" />
              <span>Post New Job</span>
            </Button>
          </div>

          {jobs.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Jobs Posted Yet</h3>
              <p className="text-gray-600 mb-6">Start by posting your first job to attract candidates.</p>
              <Button
                onClick={() => {
                  resetForm();
                  setShowCreateModal(true);
                }}
                className="flex items-center space-x-2 mx-auto"
                disabled={!subscriptionStatus?.has_active_subscription}
              >
                <Plus className="w-4 h-4" />
                <span>Post Your First Job</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map((job) => (
                <div key={job.id} className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">{job.title}</h3>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <MapPin className="w-4 h-4" />
                        <span>{job.location}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <Globe className="w-4 h-4" />
                        <span>{job.language}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <Briefcase className="w-4 h-4" />
                        <span className="capitalize">{job.job_type.replace('-', ' ')}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <DollarSign className="w-4 h-4" />
                        <span>{formatSalary(job.salary_min, job.salary_max)}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <Calendar className="w-4 h-4" />
                        <span>Posted {formatDate(job.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditJob(job)}
                      className="flex-1"
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteJob(job.id)}
                      loading={deletingJob === job.id}
                      className="flex-1 text-red-600 hover:text-red-700 hover:border-red-300"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Job Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-2xl font-bold text-gray-900">Post New Job</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Job Title"
                    type="text"
                    placeholder="e.g., Senior React Developer"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    error={errors.title}
                    required
                    icon={<Briefcase className="w-5 h-5" />}
                  />

                  <Input
                    label="Language Requirement"
                    type="text"
                    placeholder="e.g., English, Spanish"
                    value={formData.language}
                    onChange={(e) => handleInputChange('language', e.target.value)}
                    error={errors.language}
                    required
                    icon={<Globe className="w-5 h-5" />}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Location"
                    type="text"
                    placeholder="e.g., Remote, New York, London"
                    value={formData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    error={errors.location}
                    required
                    icon={<MapPin className="w-5 h-5" />}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Job Type
                    </label>
                    <select
                      value={formData.job_type}
                      onChange={(e) => handleInputChange('job_type', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="full-time">Full Time</option>
                      <option value="part-time">Part Time</option>
                      <option value="contract">Contract</option>
                      <option value="internship">Internship</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Input
                    label="Minimum Salary (USD)"
                    type="number"
                    placeholder="50000"
                    value={formData.salary_min}
                    onChange={(e) => handleInputChange('salary_min', e.target.value)}
                    error={errors.salary_min}
                    icon={<DollarSign className="w-5 h-5" />}
                  />

                  <Input
                    label="Maximum Salary (USD)"
                    type="number"
                    placeholder="80000"
                    value={formData.salary_max}
                    onChange={(e) => handleInputChange('salary_max', e.target.value)}
                    error={errors.salary_max}
                    icon={<DollarSign className="w-5 h-5" />}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Experience Level
                    </label>
                    <select
                      value={formData.experience_level}
                      onChange={(e) => handleInputChange('experience_level', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="entry">Entry Level</option>
                      <option value="mid">Mid Level</option>
                      <option value="senior">Senior Level</option>
                      <option value="lead">Lead</option>
                      <option value="executive">Executive</option>
                    </select>
                  </div>
                </div>

                {/* Job Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Job Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Describe the role, responsibilities, and what you're looking for..."
                    required
                  />
                  {errors.description && (
                    <p className="text-red-600 text-sm mt-1">{errors.description}</p>
                  )}
                </div>

                {/* Requirements */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Requirements & Skills
                  </label>
                  <textarea
                    value={formData.requirements}
                    onChange={(e) => handleInputChange('requirements', e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="List the required skills, qualifications, and experience..."
                  />
                </div>

                {/* Benefits */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Benefits & Perks
                  </label>
                  <textarea
                    value={formData.benefits}
                    onChange={(e) => handleInputChange('benefits', e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="List the benefits, perks, and what makes your company great..."
                  />
                </div>

                {/* Submit Button */}
                <div className="flex justify-end space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={loading}
                    className="min-w-[120px]"
                  >
                    Post Job
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Job Modal */}
      {showEditModal && editingJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-2xl font-bold text-gray-900">Edit Job</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingJob(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              <form onSubmit={handleUpdateJob} className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Job Title"
                    type="text"
                    placeholder="e.g., Senior React Developer"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    error={errors.title}
                    required
                    icon={<Briefcase className="w-5 h-5" />}
                  />

                  <Input
                    label="Language Requirement"
                    type="text"
                    placeholder="e.g., English, Spanish"
                    value={formData.language}
                    onChange={(e) => handleInputChange('language', e.target.value)}
                    error={errors.language}
                    required
                    icon={<Globe className="w-5 h-5" />}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Location"
                    type="text"
                    placeholder="e.g., Remote, New York, London"
                    value={formData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    error={errors.location}
                    required
                    icon={<MapPin className="w-5 h-5" />}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Job Type
                    </label>
                    <select
                      value={formData.job_type}
                      onChange={(e) => handleInputChange('job_type', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="full-time">Full Time</option>
                      <option value="part-time">Part Time</option>
                      <option value="contract">Contract</option>
                      <option value="internship">Internship</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Input
                    label="Minimum Salary (USD)"
                    type="number"
                    placeholder="50000"
                    value={formData.salary_min}
                    onChange={(e) => handleInputChange('salary_min', e.target.value)}
                    error={errors.salary_min}
                    icon={<DollarSign className="w-5 h-5" />}
                  />

                  <Input
                    label="Maximum Salary (USD)"
                    type="number"
                    placeholder="80000"
                    value={formData.salary_max}
                    onChange={(e) => handleInputChange('salary_max', e.target.value)}
                    error={errors.salary_max}
                    icon={<DollarSign className="w-5 h-5" />}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Experience Level
                    </label>
                    <select
                      value={formData.experience_level}
                      onChange={(e) => handleInputChange('experience_level', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="entry">Entry Level</option>
                      <option value="mid">Mid Level</option>
                      <option value="senior">Senior Level</option>
                      <option value="lead">Lead</option>
                      <option value="executive">Executive</option>
                    </select>
                  </div>
                </div>

                {/* Job Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Job Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Describe the role, responsibilities, and what you're looking for..."
                    required
                  />
                  {errors.description && (
                    <p className="text-red-600 text-sm mt-1">{errors.description}</p>
                  )}
                </div>

                {/* Requirements */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Requirements & Skills
                  </label>
                  <textarea
                    value={formData.requirements}
                    onChange={(e) => handleInputChange('requirements', e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="List the required skills, qualifications, and experience..."
                  />
                </div>

                {/* Benefits */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Benefits & Perks
                  </label>
                  <textarea
                    value={formData.benefits}
                    onChange={(e) => handleInputChange('benefits', e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="List the benefits, perks, and what makes your company great..."
                  />
                </div>

                {/* Submit Button */}
                <div className="flex justify-end space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingJob(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={loading}
                    className="min-w-[120px]"
                  >
                    Update Job
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostJob; 