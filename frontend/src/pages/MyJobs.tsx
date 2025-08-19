import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';
import { 
  Building, 
  Briefcase, 
  MapPin, 
  DollarSign, 
  Calendar,
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Eye,
  Globe,
  Clock,
  Users,
  Mail,
  User
} from 'lucide-react';

interface Job {
  id: number;
  title: string;
  description: string;
  language: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  job_type: string;
  experience_level: string;
  requirements?: string;
  benefits?: string;
  created_at: string;
  recruiter_id: number;
  recruiter?: {
    id: number;
    name: string;
    email: string;
    company_name: string;
  };
}



const MyJobs: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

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

    loadJobs();
  }, [navigate]);

  const loadJobs = async () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
      const response = await ApiService.getRecruiterJobs();
      setJobs(response.data);
    } catch (err: any) {
      setError('Failed to load jobs. Please try again.');
    } finally {
      setLoading(false);
    }
  };



  const handleViewApplicants = (job: Job) => {
    navigate(`/job/${job.id}/applicants`);
  };

  const handleDeleteJob = async (jobId: number) => {
    if (!window.confirm('Are you sure you want to delete this job?')) {
      return;
    }

    try {
      await ApiService.deleteJob(jobId);
      setSuccess('Job deleted successfully!');
      loadJobs(); // Reload jobs
    } catch (err: any) {
      setError('Failed to delete job. Please try again.');
    }
  };

  const handleEditJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    try {
      await ApiService.updateJob(selectedJob.id, selectedJob);
      setSuccess('Job updated successfully!');
      setShowEditModal(false);
      setSelectedJob(null);
      loadJobs(); // Reload jobs
    } catch (err: any) {
      setError('Failed to update job. Please try again.');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return 'Not specified';
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
    if (min) return `$${min.toLocaleString()}+`;
    if (max) return `Up to $${max.toLocaleString()}`;
    return 'Not specified';
  };

  const getJobTypeColor = (jobType: string) => {
    const colors: { [key: string]: string } = {
      'full-time': 'bg-blue-100 text-blue-800',
      'part-time': 'bg-green-100 text-green-800',
      'contract': 'bg-purple-100 text-purple-800',
      'internship': 'bg-yellow-100 text-yellow-800'
    };
    return colors[jobType] || 'bg-gray-100 text-gray-800';
  };



  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading jobs...</p>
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
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">My Job Postings</h1>
                <p className="text-sm text-gray-600">Manage your job postings</p>
              </div>
            </div>
            <Button onClick={() => navigate('/post-job')} className="flex items-center space-x-2">
              <Plus className="w-4 h-4" />
              <span>Post New Job</span>
            </Button>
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
            <p className="text-green-600 text-sm">{success}</p>
          </div>
        )}

        {/* Jobs List */}
        <div className="space-y-6">
          {jobs.length === 0 ? (
            <div className="text-center py-12">
              <Briefcase className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs posted yet</h3>
              <p className="text-gray-600 mb-6">Start by posting your first job to attract candidates</p>
              <Button onClick={() => navigate('/post-job')}>
                Post Your First Job
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {jobs.map((job) => (
                <div key={job.id} className="bg-white rounded-lg shadow-sm border p-6" data-aos="fade-up">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">{job.title}</h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getJobTypeColor(job.job_type)}`}>
                          {job.job_type.replace('-', ' ')}
                        </span>
                        <span className="flex items-center">
                          <MapPin className="w-4 h-4 mr-1" />
                          {job.location}
                        </span>
                        <span className="flex items-center">
                          <Globe className="w-4 h-4 mr-1" />
                          {job.language}
                        </span>
                      </div>image.png
                    </div>
                    
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center text-sm text-gray-600">
                      <DollarSign className="w-4 h-4 mr-2" />
                      <span>{formatSalary(job.salary_min, job.salary_max)}</span>
                    </div>
                    
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="w-4 h-4 mr-2" />
                      <span>Posted {formatDate(job.created_at)}</span>
                    </div>

                    <div className="text-sm text-gray-600 line-clamp-3">
                      {job.description}
                    </div>
                    
                    {/* Recruiter Contact Information */}
                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                      <h4 className="text-xs font-medium text-blue-900 mb-2">Your Contact Information</h4>
                      <div className="space-y-1">
                        <div className="flex items-center text-xs text-blue-800">
                          <User className="w-3 h-3 mr-1" />
                          <span>Recruiter: {job.recruiter?.name || 'N/A'}</span>
                        </div>
                        <div className="flex items-center text-xs text-blue-800">
                          <Mail className="w-3 h-3 mr-1" />
                          <span>Email: {job.recruiter?.email || 'N/A'}</span>
                        </div>
                        <div className="flex items-center text-xs text-blue-800">
                          <Building className="w-3 h-3 mr-1" />
                          <span>Company: {job.recruiter?.company_name || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewApplicants(job)}
                      className="w-full bg-green-50 text-green-700 hover:bg-green-100 border-green-200"
                    >
                      <Users className="w-4 h-4 mr-2" />
                      View Applicants
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Job Modal */}
      {showEditModal && selectedJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Edit Job</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedJob(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditJob} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
                  <input
                    type="text"
                    value={selectedJob.title}
                    onChange={(e) => setSelectedJob({ ...selectedJob, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
                  <input
                    type="text"
                    value={selectedJob.language}
                    onChange={(e) => setSelectedJob({ ...selectedJob, language: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={selectedJob.location}
                    onChange={(e) => setSelectedJob({ ...selectedJob, location: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Job Type</label>
                  <select
                    value={selectedJob.job_type}
                    onChange={(e) => setSelectedJob({ ...selectedJob, job_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="full-time">Full Time</option>
                    <option value="part-time">Part Time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={selectedJob.description}
                  onChange={(e) => setSelectedJob({ ...selectedJob, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div className="flex justify-end space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedJob(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Update Job
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}


    </div>
  );
};

export default MyJobs; 